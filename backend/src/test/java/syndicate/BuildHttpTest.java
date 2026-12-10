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

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class BuildHttpTest {
    static final Network network=Network.newNetwork();
    static final PostgreSQLContainer pg=new PostgreSQLContainer("postgres:16-alpine");
    static HttpServer auth;
    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry props) throws Exception {
        pg.withNetwork(network).withNetworkAliases("postgres").start();
        var createReader=pg.execInContainer("psql","-v","ON_ERROR_STOP=1","-U",pg.getUsername(),"-d",pg.getDatabaseName(),"-c",
            "create role anon; create role web_reader login password 'local-reader'; grant anon to web_reader;");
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
    @LocalServerPort int port;
    RestTestClient client;
    ObjectNode build;
    @BeforeEach void reset() throws Exception {
        db.execute("truncate builds");
        client=RestTestClient.bindToServer().baseUrl("http://localhost:"+port).build();
        build=(ObjectNode)json.readTree(new ClassPathResource("light-tank.json").getInputStream());
    }
    EntityExchangeResult<JsonNode> send(HttpMethod method,String path,JsonNode body,String token){
        var request=client.method(method).uri(path);
        if(token!=null)request.header("Authorization","Bearer "+token);
        if(body!=null)request.contentType(MediaType.APPLICATION_JSON).body(body.toString());
        return request.exchange().returnResult(JsonNode.class);
    }
    EntityExchangeResult<JsonNode> post(ObjectNode b){return send(HttpMethod.POST,"/api/builds",b,null);}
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
