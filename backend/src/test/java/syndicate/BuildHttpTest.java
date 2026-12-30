package syndicate;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.*;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.*;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.Network;
import org.testcontainers.containers.wait.strategy.Wait;
import tools.jackson.databind.*;
import tools.jackson.databind.node.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT, properties={
    "server.address=127.0.0.1", "syndicate.import-recommendations=false",
    "syndicate.site-url=http://127.0.0.1:4795/"
})
class BuildHttpTest {
    static final Network network=Network.newNetwork();
    static final PostgreSQLContainer pg=new PostgreSQLContainer("postgres:16-alpine");
    static HttpServer auth;
    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry props) throws Exception {
        pg.withNetwork(network).withNetworkAliases("postgres").start();
        var createReader=pg.execInContainer("psql","-v","ON_ERROR_STOP=1","-U",pg.getUsername(),"-d",pg.getDatabaseName(),"-c",
            "create role anon; create role authenticated; create role web_reader login password 'local-reader'; grant anon to web_reader;");
        assertEquals(0,createReader.getExitCode(),createReader.getStderr());
        auth=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        auth.createContext("/auth/v1/user", exchange -> {
            String token=exchange.getRequestHeaders().getFirst("Authorization");
            byte[] body=(token.equals("Bearer admin")?"{\"id\":\"shared-admin\"}":"{\"id\":\"player\"}").getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type","application/json");
            exchange.sendResponseHeaders(token.equals("Bearer expired")?401:200,body.length);
            try (var out=exchange.getResponseBody()){out.write(body);}
        });
        auth.start();
        props.add("spring.datasource.url",pg::getJdbcUrl);
        props.add("spring.datasource.username",pg::getUsername);
        props.add("spring.datasource.password",pg::getPassword);
        props.add("syndicate.supabase-url",()->"http://127.0.0.1:"+auth.getAddress().getPort());
        props.add("syndicate.public-key",()->"local-test");
        props.add("syndicate.admin-id",()->"shared-admin");
    }
    @AfterAll static void stop(){if(auth!=null)auth.stop(0);pg.stop();network.close();}
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper json;
    @Autowired Catalog catalog;
    @Autowired BuildStore store;
    @LocalServerPort int port;
    RestTestClient client;
    ObjectNode build;
    @BeforeEach void reset() throws Exception {
        db.execute("truncate builds, archived_guide_variants");
        client=RestTestClient.bindToServer().baseUrl("http://127.0.0.1:"+port).build();
        build=(ObjectNode)json.readTree(new ClassPathResource("light-tank.json").getInputStream());
    }
    EntityExchangeResult<JsonNode> send(HttpMethod method,String path,JsonNode body,String token){
        var request=client.method(method).uri(path);
        if(token!=null)request.header("Authorization","Bearer "+token);
        if(body!=null)request.contentType(MediaType.APPLICATION_JSON).body(body.toString());
        return request.exchange().returnResult(JsonNode.class);
    }
    EntityExchangeResult<JsonNode> post(ObjectNode b){return send(HttpMethod.POST,"/api/builds",b,null);}
    @Test void publicKnowledgeTracksContentAndKeepsStatusesSeparate() {
        var path="/api/v1/knowledge";
        var before=send(HttpMethod.GET,path,null,null);
        var id=post(build.put("nickname","PrivateName")).getResponseBody().get("id").asString();
        var result=send(HttpMethod.GET,path,null,null);
        var tag=result.getResponseHeaders().getETag();
        assertNotNull(tag);
        assertNotEquals(before.getResponseHeaders().getETag(),tag);
        assertFalse(result.getResponseBody().toString().contains("PrivateName"));
        assertEquals(id,result.getResponseBody().get("builds").get(0).get("id").asString());
        client.get().uri(path).header("If-None-Match",tag).exchange().expectStatus().isEqualTo(304);
        assertEquals(tag.replace("\"",""),send(HttpMethod.GET,path+"/version",null,null).getResponseBody().get("revision").asString());
        assertEquals(200,send(HttpMethod.GET,"/api/v1/builds/"+id,null,null).getStatus().value());
        assertEquals(1,send(HttpMethod.GET,"/api/v1/builds?unit=light-tank&task=field",null,null).getResponseBody().size());
        assertEquals(0,send(HttpMethod.GET,"/api/v1/recommendations",null,null).getResponseBody().size());
        db.update("update builds set data=jsonb_set(data,'{status}','\"official\"')");
        assertEquals(1,send(HttpMethod.GET,"/api/v1/recommendations?task=field",null,null).getResponseBody().size());
        assertEquals(0,send(HttpMethod.GET,"/api/v1/recommendations?task=missing",null,null).getResponseBody().size());
        assertEquals(200,send(HttpMethod.GET,"/api/v1/skill-analogs",null,null).getStatus().value());
        var official=send(HttpMethod.GET,path,null,null);
        store.archiveVariant("pair-test","deleted:original",true);
        var flagged=send(HttpMethod.GET,path,null,null);
        assertNotEquals(official.getResponseHeaders().getETag(),flagged.getResponseHeaders().getETag());
        assertEquals("deleted:original",flagged.getResponseBody().get("variantFlags").get(0).get("variant").asString());
        db.update("update builds set data=jsonb_set(data,'{status}','\"official_outdated\"')");
        assertEquals(0,send(HttpMethod.GET,"/api/v1/recommendations",null,null).getResponseBody().size());
        assertEquals(1,send(HttpMethod.GET,"/api/v1/builds",null,null).getResponseBody().size());
    }
    @Test void fullEditPreservesIdentityAndRejectsStaleWrites() {
        var id=post(build).getResponseBody().get("id").asString();
        var path="/api/admin/builds/"+id;
        var version=db.queryForObject("select data->>'updatedAt' from builds",String.class);
        var request=json.createObjectNode().put("updatedAt",version);
        request.set("build",build.put("nickname","Edited").put("unit","medium-tank"));
        assertEquals(403,send(HttpMethod.PUT,path,request,"player").getStatus().value());
        assertEquals(200,send(HttpMethod.PUT,path,request,"admin").getStatus().value());
        assertEquals(422,send(HttpMethod.PUT,path,request,"admin").getStatus().value());
        assertEquals(1,db.queryForObject("""
            select count(*) from builds where id=?::uuid and data->>'status'='community'
              and data->>'unit'='medium-tank' and data->>'nickname'='Edited'
            """,Integer.class,id));
    }

    @Test void guideEditReplacesOnlySelectedVariant() {
        var request=json.createObjectNode();
        request.set("build",build);
        request.set("source",json.createObjectNode().put("anchor","pair-test").put("variant","pair"));
        var path="/api/admin/guide-variants/build";
        assertEquals(200,send(HttpMethod.PUT,path,request,"admin").getStatus().value());
        assertEquals(422,send(HttpMethod.PUT,path,request,"admin").getStatus().value());
        assertEquals("deleted:pair",db.queryForObject("select variant from archived_guide_variants",String.class));
    }

    @Test void textValidationBeforePublicationOrAdminEdits() {
        for (String field : List.of("nickname", "description")) {
            var invalid=build.deepCopy().put(field, "a\0b");
            for (var result : List.of(post(invalid), send(HttpMethod.POST,"/api/admin/builds",invalid,"admin"))) {
                assertEquals(422, result.getStatus().value());
                assertEquals(field, result.getResponseBody().get("field").asString());
            }
        }
        assertEquals(0,db.queryForObject("select count(*) from builds",Integer.class));
        var id=post(build.put("nickname","  🎯  ")).getResponseBody().get("id").asString();
        for (String field : List.of("nickname", "description")) {
            var patch=json.createObjectNode().put(field,"a\0b");
            var result=send(HttpMethod.PATCH,"/api/admin/builds/"+id+"/"+field,patch,"admin");
            assertEquals(422,result.getStatus().value());
            assertEquals(field,result.getResponseBody().get("field").asString());
        }
        assertEquals("🎯",db.queryForObject("select data->>'nickname' from builds",String.class));
        assertThrows(Catalog.Invalid.class, () -> Catalog.nickname(String.valueOf(Character.MIN_HIGH_SURROGATE)));
        assertThrows(Catalog.Invalid.class, () -> Catalog.description(String.valueOf(Character.MAX_LOW_SURROGATE)));
    }

    @Test void dailyVisitsCountViewsAndOnlyDistinctIdentifiedVisitors() {
        db.execute("truncate daily_visitor_ids, site_visits");
        db.execute("insert into daily_visitor_ids values ((now() at time zone 'UTC')::date-1,gen_random_uuid())");
        db.execute("insert into site_visits(day,views) values ((now() at time zone 'UTC')::date-1,5)");
        String first=UUID.randomUUID().toString();
        for (String visitor : List.of(first,first,UUID.randomUUID().toString(),"")) {
            client.post().uri("/api/visits").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(visitor.isEmpty()?"":"visitor="+visitor).exchange().expectStatus().isNoContent();
        }
        assertEquals(2,db.queryForObject("select count(*) from daily_visitor_ids",Integer.class));
        String report="/api/admin/visits";
        assertEquals(401,send(HttpMethod.GET,report,null,null).getStatus().value());
        assertEquals(401,send(HttpMethod.GET,report,null,"expired").getStatus().value());
        assertEquals(403,send(HttpMethod.GET,report,null,"player").getStatus().value());
        var result=send(HttpMethod.GET,report,null,"admin");
        assertEquals(200,result.getStatus().value());
        assertEquals("no-store",result.getResponseHeaders().getCacheControl());
        var days=result.getResponseBody();
        assertEquals(30,days.size());
        assertEquals(5,days.get(28).get("views").asInt());
        assertTrue(days.get(28).get("visitors").isNull());
        var today=days.get(29);
        assertEquals(4,today.get("views").asInt());
        assertEquals(2,today.get("visitors").asInt());
        assertEquals(Set.of("date","views","visitors"),today.propertyNames());
    }

    @Test void readerRolesCanOnlyReadPublishedTables() {
        for (String role : List.of("anon","authenticated")) {
            for (String table : List.of("builds","archived_guide_variants","skill_analogs","daily_visitor_ids","site_visits")) {
                boolean publicTable=!List.of("daily_visitor_ids","site_visits").contains(table);
                assertEquals(publicTable,db.queryForObject("select has_table_privilege(?,?,'SELECT')",Boolean.class,role,table));
                assertFalse(db.queryForObject("select has_table_privilege(?,?,'INSERT, UPDATE, DELETE, TRUNCATE')",Boolean.class,role,table));
                assertTrue(db.queryForObject("select relrowsecurity from pg_class where oid=?::regclass",Boolean.class,table));
            }
        }
    }

    @Test void buildDescriptionLimitsAndDuplicates() {
        String text="🎯".repeat(400);
        build.put("description",text+"!");
        assertEquals(422,post(build).getStatus().value());
        assertEquals(422,send(HttpMethod.POST,"/api/admin/builds",build,"admin").getStatus().value());
        build.put("description",text);
        assertEquals(201,post(build).getStatus().value());
        build.put("description","Another description");
        assertEquals(409,post(build).getStatus().value());
        assertEquals(text,db.queryForObject("select data->>'description' from builds",String.class));
    }

    @Test void archiveAndRestoreOneGuideVariant() {
        String path="/api/admin/guide-variants/outdated";
        var variant=json.createObjectNode().put("anchor","pair-light-f2p-rapier-haymaker").put("variant","skills:[[1],[2]]");
        assertEquals(403,send(HttpMethod.PUT,path,variant,"player").getStatus().value());
        assertEquals(204,send(HttpMethod.PUT,path,variant,"admin").getStatus().value());
        assertEquals(204,send(HttpMethod.PUT,path,variant,"admin").getStatus().value());
        assertEquals(1,db.queryForObject("select count(*) from archived_guide_variants",Integer.class));
        assertEquals(204,send(HttpMethod.DELETE,path,variant,"admin").getStatus().value());
        assertEquals(0,db.queryForObject("select count(*) from archived_guide_variants",Integer.class));
    }

    @Test void concurrentDuplicates() throws Exception {
        verifyConcurrentDuplicate("31540");
    }

    @Test void concurrentAnalogDuplicates() throws Exception {
        var path="/api/admin/skill-analogs/31540/10120";
        assertEquals(204,send(HttpMethod.PUT,path,null,"admin").getStatus().value());
        try {
            verifyConcurrentDuplicate("10120");
        } finally {
            assertEquals(204,send(HttpMethod.DELETE,path,null,"admin").getStatus().value());
        }
        var alternative=build.deepCopy();
        alternative.withObject("commander").putArray("skills").add("21530").add("10120");
        var codes=List.of(post(build).getStatus().value(),post(alternative).getStatus().value());
        assertTrue(codes.containsAll(List.of(201,409)));
    }

    private void verifyConcurrentDuplicate(String replacement) throws Exception {
        var a=build.deepCopy().put("nickname","one");
        var b=build.deepCopy().put("nickname","two");
        b.withObject("commander").putArray("skills").add(replacement).add("21530");
        b.withObject("adjutant").putArray("skills").add("13540").add("33120");
        b.withObject("tasks").put("primary","siege");
        var barrier=new CyclicBarrier(2);
        try(var pool=Executors.newFixedThreadPool(2)){
            var one=pool.submit(()->{barrier.await();return post(a);});
            var two=pool.submit(()->{barrier.await();return post(b);});
            var results=List.of(one.get(20,TimeUnit.SECONDS),two.get(20,TimeUnit.SECONDS));
            assertEquals(List.of(201,409),results.stream().map(r->r.getStatus().value()).sorted().toList());
            var first=results.getFirst();var second=results.getLast();
            assertEquals(first.getResponseBody().get("id"),second.getResponseBody().get("id"));
            assertEquals(first.getResponseHeaders().getLocation(),second.getResponseHeaders().getLocation());
            var duplicate=results.stream().filter(r->r.getStatus().value()==409).findFirst().orElseThrow();
            assertEquals("DUPLICATE_BUILD",duplicate.getResponseBody().get("code").asString());
            assertEquals(1,db.queryForObject("select count(*) from builds",Integer.class));
        }
    }
    @Test void adminManagesSkillAnalogs() {
        var path="/api/admin/skill-analogs/";
        var pair=path+"31540/21530";
        assertEquals(403,send(HttpMethod.PUT,pair,null,"player").getStatus().value());
        assertEquals(422,send(HttpMethod.PUT,path+"31540/31540",null,"admin").getStatus().value());
        assertEquals(422,send(HttpMethod.PUT,path+"unknown/31540",null,"admin").getStatus().value());
        assertEquals(204,send(HttpMethod.PUT,pair,null,"admin").getStatus().value());
        assertEquals(204,send(HttpMethod.PUT,path+"21530/31540",null,"admin").getStatus().value());
        assertEquals(1,db.queryForObject("select count(*) from skill_analogs",Integer.class));
        assertEquals(204,send(HttpMethod.DELETE,pair,null,"admin").getStatus().value());
        assertEquals(0,db.queryForObject("select count(*) from skill_analogs",Integer.class));
    }
    @Test void adjutantDonatesSkill() {
        build.put("unit","howitzer");
        var c=build.withObject("commander").put("officer","futurus-venturer").put("item","sand-table-kit");
        c.putArray("skills").add("20240").add("11120");
        var a=build.withObject("adjutant").put("officer","eye-of-providence").put("item","all-seer-drone");
        a.putArray("skills");
        assertEquals(201,post(build).getStatus().value());
        a.putArray("skills").add("13540");assertInvalid(build);
        a.putArray("skills").add("13540").add("33120");assertInvalid(build);
    }

    @Test void validatesComposition() {
        for(String role:List.of("commander","adjutant")){
            for(String id:List.of("21610","21650","unknown")){
                var b=build.deepCopy();b.withObject(role).putArray("skills").add(id).add("13540");
                var response=post(b);assertEquals(422,response.getStatus().value());assertEquals(role+".skills",response.getResponseBody().get("field").asString());
            }
        }
        var b=build.deepCopy();b.withObject("adjutant").putArray("skills").add("21530").add("13540");assertInvalid(b);
        b=build.deepCopy();b.withObject("commander").putArray("skills").add("31540").add("33120");assertInvalid(b);
        b=build.deepCopy();b.withObject("adjutant").putArray("skills").add("31540").add("13540");assertInvalid(b);
        b=build.deepCopy();b.withObject("adjutant").put("officer","haymaker");assertInvalid(b);
        b=build.deepCopy();b.withObject("adjutant").put("item","painter-rocket-launcher");assertInvalid(b);
        b=build.deepCopy();b.withObject("commander").remove("item");assertInvalid(b);
        b=build.deepCopy();b.withObject("commander").put("item","air-flare-gun");assertInvalid(b);
        b=build.deepCopy();b.withObject("tasks").putArray("additional").add("field");assertInvalid(b);
        b=build.deepCopy();b.withObject("commander").put("officer","ol-stache");assertInvalid(b);
        assertEquals(0,db.queryForObject("select count(*) from builds",Integer.class));
    }
    void assertInvalid(ObjectNode b){assertEquals(422,post(b).getStatus().value());}
    @Test void differentCompositionsAndAnonymousPublication() {
        assertEquals(201,post(build).getStatus().value());
        build.withObject("commander").put("item","sheriff-shotgun");assertEquals(201,post(build).getStatus().value());
        build.withObject("commander").put("officer","lady-shadow");
        build.withObject("adjutant").put("officer","haymaker");assertEquals(201,post(build).getStatus().value());
    }
    @Test void navalSlot() {
        build.put("unit","missile-destroyer");
        var commander=build.withObject("commander");commander.put("officer","skiptide").put("item","naval-tactical-watch");
        commander.putArray("skills").add("33040");
        var adjutant=build.withObject("adjutant");adjutant.put("officer","liberty-blaze").put("item","naval-frogman-sonar");
        adjutant.putArray("skills").add("12420");
        assertEquals(201,post(build).getStatus().value());
        adjutant.putArray("skills").add("12420").add("22520");assertInvalid(build);
        adjutant.putArray("skills").add("32420");
        assertInvalid(build);
        build.put("unit","aircraft-carrier");
        commander.put("officer","dame-sombra").putArray("skills").add("22520");
        assertEquals(201,post(build).getStatus().value());
    }
    @Test void publicRestReadsButCannotWrite() {
        var created=post(build);
        var id=created.getResponseBody().get("id").asString();
        try(var rest=new GenericContainer<>("postgrest/postgrest:v13.0.7")
                .withNetwork(network).withExposedPorts(3000)
                .withEnv("PGRST_DB_URI","postgres://web_reader:local-reader@postgres:5432/"+pg.getDatabaseName())
                .withEnv("PGRST_DB_ANON_ROLE","anon")
                .waitingFor(Wait.forHttp("/builds?limit=0").forStatusCode(200))){
            rest.start();
            var reader=RestTestClient.bindToServer().baseUrl("http://"+rest.getHost()+":"+rest.getMappedPort(3000)).build();
            var found=reader.get().uri("/builds?id=eq."+id).exchange().expectStatus().isOk().returnResult(JsonNode.class);
            assertEquals(id,found.getResponseBody().get(0).get("id").asString());
            for(var method:List.of(HttpMethod.POST,HttpMethod.PATCH,HttpMethod.DELETE)){
                var request=reader.method(method).uri(method==HttpMethod.POST?"/builds":"/builds?id=eq."+id);
                if(method!=HttpMethod.DELETE) request.contentType(MediaType.APPLICATION_JSON).body("{\"data\":{}}");
                int status=request.exchange().returnResult().getStatus().value();
                assertTrue(status==401 || status==403);
            }
            assertEquals(1,db.queryForObject("select count(*) from builds",Integer.class));
        }
    }
    @Test void onlyAdminCanDeleteSelectedBuild() {
        var id=post(build).getResponseBody().get("id").asString();
        var path="/api/admin/builds/"+id;
        assertEquals(401,send(HttpMethod.DELETE,path,null,null).getStatus().value());
        assertEquals(403,send(HttpMethod.DELETE,path,null,"player").getStatus().value());
        assertEquals(204,send(HttpMethod.DELETE,path,null,"admin").getStatus().value());
        assertEquals(0,db.queryForObject("select count(*) from builds where id=?::uuid",Integer.class,id));
        assertEquals(404,send(HttpMethod.DELETE,path,null,"admin").getStatus().value());
    }

    @Test void deletingRecommendationKeepsOtherBuildsAndSurvivesReimport() throws Exception {
        var importer=new RecommendationImport(catalog,store,json);
        importer.run(null);
        var original=db.queryForList("select id from builds order by id",UUID.class);
        assertTrue(original.size()>1);
        var id=db.queryForObject("select id from builds where jsonb_array_length(data->'sourcePages')>1 limit 1",UUID.class);
        var sources=db.queryForList("select jsonb_array_elements_text(data->'sourcePages') from builds where id=?",String.class,id);
        assertEquals(204,send(HttpMethod.DELETE,"/api/admin/builds/"+id,null,"admin").getStatus().value());
        assertTrue(sources.stream().allMatch(store::deletedSource));
        importer.run(null);
        assertEquals(original.stream().filter(other->!other.equals(id)).toList(),
            db.queryForList("select id from builds order by id",UUID.class));
    }

    @Test void onlyAdminCanSuppressOneGuideVariant() {
        var path="/api/admin/guide-variants/deleted";
        var body=json.createObjectNode().put("anchor","pair-example").put("variant","original");
        assertEquals(401,send(HttpMethod.PUT,path,body,null).getStatus().value());
        assertEquals(403,send(HttpMethod.PUT,path,body,"player").getStatus().value());
        assertFalse(store.deletedSource("artillery#pair-example"));
        assertEquals(204,send(HttpMethod.PUT,path,body,"admin").getStatus().value());
        assertTrue(store.deletedSource("artillery#pair-example"));
        assertFalse(store.deletedSource("artillery#pair-other"));
    }

    @Test void onlyAdminsCanRenameOrClearBuildAuthor() {
        var id=post(build).getResponseBody().get("id").asString();
        var url="/api/admin/builds/"+id+"/nickname";
        var body=json.createObjectNode().put("nickname","  Автор  ");
        for(String token:new String[]{null,"expired","player"})
            assertEquals("player".equals(token)?403:401,send(HttpMethod.PATCH,url,body,token).getStatus().value());
        assertEquals(204,send(HttpMethod.PATCH,url,body,"admin").getStatus().value());
        assertEquals("Автор",db.queryForObject("select data->>'nickname' from builds where id=?::uuid",String.class,id));
        assertEquals(204,send(HttpMethod.PATCH,url,body.put("nickname","  "),"admin").getStatus().value());
        assertNull(db.queryForObject("select data->>'nickname' from builds where id=?::uuid",String.class,id));
    }

    @Test void adminTransitionsAndAuthorization() {
        build.put("nickname","author");
        var created=post(build);
        var url="/api/admin/builds/"+created.getResponseBody().get("id").asString();
        for(String token:new String[]{null,"expired","player"})
            assertEquals("player".equals(token)?403:401,send(HttpMethod.PUT,url+"/approval",null,token).getStatus().value());
        assertEquals(204,send(HttpMethod.PUT,url+"/approval",null,"admin").getStatus().value());
        assertEquals(409,send(HttpMethod.PUT,url+"/approval",null,"admin").getStatus().value());
        assertEquals(204,send(HttpMethod.DELETE,url+"/approval",null,"admin").getStatus().value());
        assertEquals(409,send(HttpMethod.POST,"/api/admin/builds",build,"admin").getStatus().value());
        assertEquals(409,send(HttpMethod.PUT,url+"/outdated",null,"admin").getStatus().value());
        build.withObject("commander").put("item","sheriff-shotgun");
        var official=send(HttpMethod.POST,"/api/admin/builds",build,"admin");
        assertEquals(201,official.getStatus().value());
        var officialId=official.getResponseBody().get("id").asString();
        url="/api/admin/builds/"+officialId;
        assertEquals(204,send(HttpMethod.PUT,url+"/outdated",null,"admin").getStatus().value());
        assertEquals(409,post(build).getStatus().value());
        assertEquals(204,send(HttpMethod.DELETE,url+"/outdated",null,"admin").getStatus().value());
        var tasks=build.withObject("tasks").put("primary","siege");tasks.putArray("additional").add("field");
        assertEquals(204,send(HttpMethod.PATCH,url+"/tasks",tasks,"admin").getStatus().value());
        var saved=json.readTree(db.queryForObject("select data::text from builds where id=?::uuid",String.class,officialId));
        assertEquals("author",saved.get("nickname").asString());assertEquals(tasks,saved.get("tasks"));
        assertEquals("official",saved.get("status").asString());
    }
}
