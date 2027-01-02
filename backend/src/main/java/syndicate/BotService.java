package syndicate;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.*;
import tools.jackson.databind.node.*;

@Service
class BotService {
    static class Failure extends RuntimeException {
        final int status;
        Failure(int status,String code) { super(code); this.status=status; }
    }
    static void require(boolean ok,int status,String code) { if(!ok) throw new Failure(status,code); }
    static void valid(boolean ok) { require(ok,422,"INVALID_INPUT"); }
    static void allowed(boolean ok) { require(ok,403,"DENIED"); }
    static String requestId(HttpServletRequest req) {
        String id=req.getHeader("X-Request-Id");
        return id!=null && id.matches("[a-zA-Z0-9_.:-]{1,100}") ? id : "";
    }
    static String hash(String data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data.getBytes(StandardCharsets.UTF_8)));
        } catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    record Actor(String alliance,String uid,String player,String chat,boolean officer) {
        boolean personal(){return uid.equals(chat);}
    }
    record Doc(JsonNode body,long revision) {}
    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    private final Catalog catalog;
    private final String secret;
    private final BotStats stats;
    BotService(JdbcTemplate db,ObjectMapper mapper,Catalog catalog,BotStats stats,@Value("${ZOYA_SERVICE_KEY:}") String secret) {
        this.db=db; this.mapper=mapper; this.catalog=catalog; this.stats=stats; this.secret=secret;
    }
    private Actor actor(HttpServletRequest req) {
        require(secret.length()>=32,503,"NOT_CONFIGURED");
        var token=req.getHeader("Authorization");
        require(token!=null && MessageDigest.isEqual(("Bearer "+secret).getBytes(StandardCharsets.UTF_8),
            token.getBytes(StandardCharsets.UTF_8)),401,"UNAUTHORIZED");
        String uid=req.getHeader("X-Telegram-User-Id"),chat=req.getHeader("X-Chat-Id");
        require(uid!=null&&uid.matches("[1-9][0-9]{0,18}")&&chat!=null&&chat.matches("-?[1-9][0-9]{0,18}")&&!requestId(req).isEmpty(),400,"CONTEXT");
        var a=db.query("select alliance,player,rank from zoya.members where uid=? and active for share",
            (rs,i)->new Actor(rs.getString(1),uid,rs.getString(2),chat,!rs.getString(3).equals("member")),uid)
            .stream().findFirst().orElseThrow(()->new Failure(403,"NOT_MEMBER"));
        if(!a.personal())allowed(chat.startsWith("-")&&!db.queryForList(
            "select chat from zoya.chats where chat=? and alliance=? and active and (not officers_only or ?) for share",chat,a.alliance,a.officer).isEmpty());
        return a;
    }
    private boolean inOfficerRoom(Actor a){
        return a.officer&&!a.personal()&&!db.queryForList(
            "select chat from zoya.chats where chat=? and alliance=? and active and officers_only",a.chat,a.alliance).isEmpty();
    }
    private boolean canReadOfficerProfiles(Actor a){
        return (a.officer&&a.personal())||inOfficerRoom(a);
    }
    private void officerRoom(Actor a){
        allowed(inOfficerRoom(a));
    }
    private Doc doc(Actor a,String kind,String owner) {
        return db.query("select body::text,rev from zoya.documents where alliance=? and kind=? and owner_id=?",
            (rs,i)->new Doc(rs.getString(1)==null?null:mapper.readTree(rs.getString(1)),rs.getLong(2)),a.alliance,kind,owner)
            .stream().findFirst().orElse(new Doc(null,0));
    }
    private ObjectNode save(Actor a,String kind,String owner,JsonNode body) {
        long rev=db.queryForObject("""
            insert into zoya.documents(alliance,kind,owner_id,body) values(?,?,?,?::jsonb)
            on conflict(alliance,kind,owner_id) do update set body=excluded.body,rev=zoya.documents.rev+1,updated_at=now()
            returning rev
            """,Long.class,a.alliance,kind,owner,body==null?null:body.toString());
        db.update("insert into zoya.audit(alliance,uid,kind,owner_id,rev) values(?,?,?,?,?)",a.alliance,a.uid,kind,owner,rev);
        return mapper.createObjectNode().put("revision",rev);
    }
    private ObjectNode view(Doc d) {
        var result=mapper.createObjectNode().put("revision",d.revision);
        result.set("data",d.body);
        return result;
    }
    @Transactional
    public Object handle(HttpServletRequest req,String path,String id,JsonNode body) {
        Actor a=actor(req);
        valid(id.matches("[a-zA-Z0-9_-]{0,100}"));
        if(req.getMethod().equals("GET"))return read(req,a,path,id);
        if(!req.getMethod().equals("DELETE"))valid(body!=null&&body.isObject()&&body.toString().length()<65536);
        String key=req.getHeader("Idempotency-Key");
        require(key!=null&&key.matches("[A-Za-z0-9_.:-]{1,128}"),400,"IDEMPOTENCY_KEY");
        // Keep the receipt, revision check and all mutations in a single transaction.
        db.queryForList("select pg_advisory_xact_lock(hashtextextended(?,17))",a.alliance);
        String fingerprint=hash(req.getMethod()+"|"+path+"|"+id+"|"+a.chat+"|"+body+"|"+req.getHeader("If-Match"));
        var previous=db.query("select fingerprint,receipt::text from zoya.requests where alliance=? and uid=? and request_key=?",
            (rs,i)->{require(fingerprint.equals(rs.getString(1)),409,"KEY_REUSED");return mapper.readTree(rs.getString(2));},a.alliance,a.uid,key);
        if(!previous.isEmpty()){
            if(path.equals("deliveries/claim"))throw new Failure(409,"ALREADY_CLAIMED");
            return previous.getFirst();
        }
        ObjectNode receipt=write(req,a,path,id,body);
        db.update("insert into zoya.requests(alliance,uid,request_key,fingerprint,receipt) values(?,?,?,?,?::jsonb)",
            a.alliance,a.uid,key,fingerprint,receipt.toString());
        return receipt;
    }
    private Object read(HttpServletRequest req,Actor a,String path,String id) {
        if(path.startsWith("me/")) {
            allowed(a.personal());
            return view(doc(a,path.substring(3),a.player));
        }
        return switch(path) {
            case "capabilities" -> Map.of("playerId",a.player,"allianceId",a.alliance,"officer",a.officer,"personal",a.personal(),"schemaVersion",1,
                "roster",inOfficerRoom(a),
                "statistics",!db.queryForList("select 1 from zoya.stats where alliance=? limit 1",a.alliance).isEmpty());
            case "players/{id}/card" -> card(a,id);
            case "players/cards" -> {
                String nickname=req.getParameter("nickname");
                valid(nickname!=null&&!nickname.isBlank()&&nickname.length()<=64);
                var results=db.queryForList("""
                    select m.player from zoya.members m join zoya.documents d on m.alliance=d.alliance and m.player=d.owner_id
                    where m.active and m.alliance=? and d.kind='profile' and lower(d.body->>'nickname')=lower(?)
                    and (d.body->>'shareAlliance'='true' or (? and d.body->>'shareRoster'='true') or m.player=?)
                    order by m.player limit 100
                    """,String.class,a.alliance,nickname.strip(),canReadOfficerProfiles(a),a.personal()?a.player:"");
                yield Map.of("items",results);
            }
            case "alliance/export" -> {
                allowed(a.officer&&a.personal());
                var ids=db.queryForList("""
                    select m.player from zoya.members m join zoya.documents d on d.alliance=m.alliance and d.owner_id=m.player
                    where m.alliance=? and m.active and d.kind='profile' and d.body->>'shareRoster'='true' order by m.player
                    """,String.class,a.alliance);
                var rows=new ArrayList<List<String>>();
                rows.add(List.of("ID","Nickname","Unit","Stars","Commander","Adjutant"));
                for(String player:ids) {
                    var profile=doc(a,"profile",player).body;
                    var loadouts=doc(a,"loadouts",player).body;
                    if(profile==null||!profile.path("shareRoster").asBoolean(false)||loadouts==null)continue;
                    for(var unit:loadouts.path("units"))rows.add(List.of(player,profile.path("nickname").asString(""),
                        unit.path("unit").asString(""),unit.path("stars").asString(""),unit.path("commander").asString(""),unit.path("adjutant").asString("")));
                }
                yield org.springframework.http.ResponseEntity.ok().header("Content-Disposition","attachment; filename=roster.xlsx")
                    .header("Content-Type","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").body(BotWorkbook.xlsx(rows));
            }
            case "alliance/roster/cards" -> rosterCard(req,a);
            case "alliance/roster","alliance/import" -> {
                boolean preview=path.endsWith("import");
                if(preview)allowed(a.officer&&a.personal());else officerRoom(a);
                var result=view(doc(a,preview?"preview":"roster","sheet"));
                if(!preview&&a.officer)result.set("bindings",mapper.valueToTree(db.queryForList(
                    "select owner_id as account,body->>'gameId' as \"gameId\",rev as revision from zoya.documents where alliance=? and kind='binding'",a.alliance)));
                yield result;
            }
            case "alliance/c4/season" -> view(doc(a,"season","c4"));
            case "subscriptions" -> {
                allowed(a.officer&&a.personal());
                yield Map.of("items",db.query("""
                    select chat,kind,body::text,rev,updated_at from zoya.documents d join zoya.chats c
                      on c.chat=d.owner_id and c.alliance=d.alliance and c.active
                    where d.alliance=? and kind in ('weekly','jurisdiction') and body->>'enabled'='true'
                    order by chat,kind
                    """,(rs,i)->Map.of("chatId",rs.getString(1),"kind",rs.getString(2),"settings",mapper.readTree(rs.getString(3)),
                        "revision",rs.getLong(4),"updatedAt",rs.getTimestamp(5).toInstant().toString()),a.alliance));
            }
            case "subscriptions/{kind}" -> {allowed(a.officer&&!a.personal());validKind(id);yield view(doc(a,id,a.chat));}
            case "alliance/ratings" -> {
                allowed(!a.personal());
                var result=view(doc(a,"rating",a.chat));
                var since="week".equals(req.getParameter("period"))?LocalDate.now(ZoneOffset.UTC).minusDays(6):LocalDate.of(1970,1,1);
                result.set("items",mapper.valueToTree(db.queryForList("""
                    select m.player,sum(p.points) as points from zoya.points p join zoya.members m on m.uid=p.uid and m.alliance=p.alliance
                    where p.alliance=? and p.chat=? and p.day>=? and m.active group by m.player order by points desc,m.player
                    """,a.alliance,a.chat,since)));
                yield result;
            }
            default -> stats.read(a.alliance,path,req,doc(a,"season","c4").body);
        };
    }
    private ObjectNode rosterCard(HttpServletRequest req,Actor a) {
        officerRoom(a);
        String name=req.getParameter("nickname"), game=req.getParameter("gameId");
        valid((name==null)!=(game==null));
        valid(req.getParameterMap().size()==1 && req.getParameterValues(name==null?"gameId":"nickname").length==1);
        if(name!=null)valid(!name.isBlank()&&name.length()<=200);
        else valid(game.matches("[1-9][0-9]{3,14}"));
        // Read the roster and its binding together, never a personal questionnaire.
        var rows=db.query("""
            select r.rev,kv.key,kv.value::text,b.body->>'gameId'
            from zoya.documents r cross join lateral jsonb_each(r.body->'accounts') kv
            left join zoya.documents b on b.alliance=r.alliance and b.kind='binding' and b.owner_id=kv.key
            where r.alliance=? and r.kind='roster' and r.owner_id='sheet'
            and (kv.key=? or b.body->>'gameId'=?) limit 2
            """,(rs,i)->{
                var result=mapper.createObjectNode().put("revision",rs.getLong(1)).put("account",rs.getString(2));
                result.set("data",mapper.readTree(rs.getString(3)));
                if(rs.getString(4)!=null)result.put("gameId",rs.getString(4));
                return result;
            },a.alliance,name==null?null:BotSheetController.accountKey(name),game);
        require(!rows.isEmpty(),404,"NOT_FOUND");
        require(rows.size()==1,409,"AMBIGUOUS_BINDING");
        return rows.getFirst();
    }
    private ObjectNode card(Actor a,String id) {
        var profile=doc(a,"profile",id).body;
        var loadouts=doc(a,"loadouts",id).body;
        require(profile!=null&&!db.queryForList("select player from zoya.members where player=? and active and alliance=?",id,a.alliance).isEmpty(),404,"NOT_FOUND");
        allowed((a.personal()&&a.player.equals(id))||profile.path("shareAlliance").asBoolean(false)||
            (canReadOfficerProfiles(a)&&profile.path("shareRoster").asBoolean(false)));
        var result=mapper.createObjectNode().put("playerId",id);
        for(var field:List.of("nickname","vip"))if(profile.has(field))result.set(field,profile.get(field));
        result.set("loadouts",loadouts);
        return result;
    }
    private static void fields(JsonNode body,String...keys) {
        valid(body!=null&&body.isObject()&&Set.of(keys).containsAll(body.propertyNames()));
    }
    private static void check(HttpServletRequest req,Doc old) {
        require(("\""+old.revision+"\"").equals(req.getHeader("If-Match")),412,"VERSION");
    }
    private static void validKind(String kind){valid(Set.of("weekly","jurisdiction").contains(kind));}
    private static String str(JsonNode body,String key){
        valid(body.path(key).isString());
        return body.get(key).asString();
    }
    private ObjectNode write(HttpServletRequest req,Actor a,String path,String id,JsonNode b) {
        if(path.startsWith("me/")){
            allowed(a.personal());
            String kind=path.substring(3);
            var old=doc(a,kind,a.player);
            check(req,old);
            if(b==null){
                if(kind.equals("profile"))save(a,"loadouts",a.player,null);
                return save(a,kind,a.player,null);
            }
            if(kind.equals("profile")){
                fields(b,"nickname","vip","shareRoster","shareAlliance","unit","tier","faction","style");
                var merged=old.body==null?mapper.createObjectNode():(ObjectNode)old.body.deepCopy();
                b=b.deepCopy();
                for(String key:List.of("nickname","vip","unit","tier","faction","style")){
                    if(b.path(key).isNull()){
                        ((ObjectNode)b).remove(key);
                        merged.remove(key);
                    }
                }
                if(b.has("nickname"))valid(str(b,"nickname").matches("[^\\p{Cntrl}]{1,64}"));
                if(b.has("vip"))valid(b.path("vip").isInt()&&b.get("vip").asInt()>=1&&b.get("vip").asInt()<=25);
                if(b.has("style"))valid(Set.of("field","base","garrison","turtle_land","turtle_water").contains(str(b,"style")));
                for(var k:List.of("shareRoster","shareAlliance"))if(b.has(k))valid(b.path(k).isBoolean());
                if(b.has("tier"))valid(Set.of("F2P","P2W").contains(str(b,"tier")));
                if(b.has("unit"))valid(catalog.hasUnit(str(b,"unit"))||"artillery".equals(str(b,"unit")));
                faction(b);
                merged.setAll((ObjectNode)b);
                return save(a,kind,a.player,merged);
            }
            if(kind.equals("loadouts")){
                fields(b,"units");
                valid(b.path("units").isArray()&&b.get("units").size()<=36);
                var counts=new HashMap<String,Integer>();
                for(var row:b.get("units")){
                    fields(row,"unit","faction","stars","commander","adjutant","skills","id");
                    if(row.has("id"))valid(str(row,"id").matches("[A-Za-z0-9_-]{1,64}"));
                    valid(catalog.hasUnit(str(row,"unit")));
                    valid(counts.merge(catalog.branch(str(row,"unit")),1,Integer::sum)<=12);
                    faction(row);
                    if(row.has("stars"))valid(str(row,"stars").matches("(?:[1-9]|1[0-9])\\.[0-9]|20\\.0"));
                    for(String role:List.of("commander","adjutant"))if(row.has(role))valid(catalog.hasOfficer(str(row,role)));
                    valid(!row.has("commander")||!row.get("commander").equals(row.get("adjutant")));
                    if(row.has("skills")){
                        valid(row.get("skills").isArray());
                        for(var skill:row.get("skills"))valid(skill.isString()&&catalog.hasSkill(skill.asString()));
                    }
                }
            }else{
                fields(b,"gameId");
                String gameId=str(b,"gameId");
                valid(gameId.matches("[1-9][0-9]{3,14}"));
                b=mapper.createObjectNode().put("gameId",gameId).put("verified",false);
            }
            return save(a,kind,a.player,b);
        }
        if(path.equals("alliance/ratings"))return rating(a,b);
        allowed(a.officer);
        switch(path) {
            case "alliance/import" -> {
                allowed(a.personal());
                db.queryForList("select rev from zoya.documents where alliance=? and kind='preview' and owner_id='sheet' for update",a.alliance);
                var preview=doc(a,"preview","sheet");
                require(preview.body!=null&&str(b,"revision").equals(preview.body.path("revision").asString()),409,"STALE_PREVIEW");
                var current=doc(a,"roster","sheet");
                if(current.body!=null&&current.body.path("revision").equals(preview.body.path("revision")))
                    return mapper.createObjectNode().put("revision",current.revision);
                require(db.queryForList("""
                    select 1 from zoya.documents where alliance=? and kind='binding' and body is not null
                    group by body->>'gameId' having count(*)>1
                    """,a.alliance).isEmpty(),409,"AMBIGUOUS_BINDING");
                var accepted=(ObjectNode)preview.body.deepCopy();
                accepted.remove("reviewReason");
                return save(a,"roster","sheet",accepted);
            }
            case "alliance/roster/{id}/binding" -> {
                officerRoom(a);
                fields(b,"gameId");
                var roster=doc(a,"roster","sheet").body;
                valid(roster!=null&&roster.path("accounts").has(id));
                valid(str(b,"gameId").matches("[1-9][0-9]{3,14}"));
                check(req,doc(a,"binding",id));
                require(db.queryForList("select 1 from zoya.documents where alliance=? and kind='binding' and owner_id<>? and body->>'gameId'=?",
                    a.alliance,id,str(b,"gameId")).isEmpty(),409,"AMBIGUOUS_BINDING");
                return save(a,"binding",id,b);
            }
            case "alliance/c4/season" -> {
                check(req,doc(a,"season","c4"));
                fields(b,"start","end");
                valid(!LocalDate.parse(str(b,"start")).isAfter(LocalDate.parse(str(b,"end"))));
                return save(a,"season","c4",b);
            }
            case "subscriptions/{kind}" -> {
                allowed(!a.personal());
                validKind(id);
                check(req,doc(a,id,a.chat));
                if(b!=null){
                    fields(b,"topicId","enabled","weekday","hourMsk");
                    valid(b.path("enabled").isBoolean()&&str(b,"topicId").matches("[0-9]{1,18}"));
                    if(id.equals("weekly"))valid(b.path("weekday").isInt()&&b.path("hourMsk").isInt()
                        &&b.get("weekday").asInt()>=0&&b.get("weekday").asInt()<7&&b.get("hourMsk").asInt()>=0&&b.get("hourMsk").asInt()<24);
                }
                return save(a,id,a.chat,b);
            }
            case "deliveries/claim" -> {
                allowed(!a.personal());
                fields(b,"kind","period","subscriptionRevision","topicId");
                var kind=str(b,"kind");validKind(kind);
                String period=str(b,"period");
                if(kind.equals("weekly"))valid(LocalDate.parse(period).getDayOfWeek()==DayOfWeek.MONDAY);
                else valid(Instant.parse(period).toString().equals(period));
                var sub=doc(a,kind,a.chat);
                require(sub.body!=null&&sub.body.path("enabled").asBoolean(false)&&sub.revision==b.path("subscriptionRevision").asLong(-1)
                    &&sub.body.path("topicId").equals(b.path("topicId")),409,"SUBSCRIPTION_CHANGED");
                var key=hash(kind+"|"+a.chat+"|"+period);
                var delivery=doc(a,"delivery",key);
                require(delivery.body==null||"failed".equals(delivery.body.path("status").asString()),409,"ALREADY_CLAIMED");
                return save(a,"delivery",key,mapper.createObjectNode().put("chat",a.chat).put("status","claimed")
                    .put("period",period).put("kind",kind)).put("id",key);
            }
            case "deliveries/{id}/result" -> {
                var old=doc(a,"delivery",id);
                require(old.body!=null&&a.chat.equals(old.body.path("chat").asString())&&"claimed".equals(old.body.path("status").asString())
                    &&old.revision==b.path("claimRevision").asLong(-1),409,"NOT_CLAIMED");
                String status=str(b,"status");
                valid(Set.of("sent","failed","unknown","skipped").contains(status));
                return save(a,"delivery",id,((ObjectNode)old.body).put("status",status));
            }
            default -> throw new Failure(404,"NOT_FOUND");
        }
    }
    private void faction(JsonNode row){
        if(row.has("faction"))valid(Set.of("liberty","vanguard","martyrs").contains(str(row,"faction")));
    }
    private ObjectNode rating(Actor a,JsonNode b){
        allowed(!a.personal());
        var action=str(b,"action");
        var owner=a.chat+":"+a.uid;
        switch(action){
            case "on","off" -> {
                allowed(a.officer);
                return save(a,"rating",a.chat,mapper.createObjectNode().put("enabled",action.equals("on")));
            }
            case "hide","join" -> {
                if(action.equals("hide"))db.update("delete from zoya.points where alliance=? and chat=? and uid=?",a.alliance,a.chat,a.uid);
                return save(a,"hidden",owner,action.equals("hide")?mapper.createObjectNode():null);
            }
            case "message" -> {
                var state=doc(a,"rating",a.chat).body;
                if(state==null||!state.path("enabled").asBoolean(false)||doc(a,"hidden",owner).body!=null)
                    return mapper.createObjectNode().put("counted",false);
                int n=db.update("""
                    insert into zoya.points values(?,?,?,(now() at time zone 'UTC')::date,1,now())
                    on conflict(alliance,chat,uid,day) do update set points=zoya.points.points+1,last_at=now()
                    where zoya.points.points<100 and zoya.points.last_at<=now()-interval '30 seconds'
                    """,a.alliance,a.chat,a.uid);
                return mapper.createObjectNode().put("counted",n==1);
            }
            default -> throw new Failure(422,"ACTION");
        }
    }
}
