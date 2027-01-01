package syndicate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.Instant;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.core.env.Environment;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.*;
import tools.jackson.databind.node.*;
import static syndicate.BotService.*;

@RestController
@RequestMapping("/api")
class BotSheetController {
    private final Environment env;
    private final ObjectMapper mapper;
    private final JdbcTemplate db;
    BotSheetController(Environment env,ObjectMapper mapper,JdbcTemplate db){
        this.env=env;this.mapper=mapper;this.db=db;
    }
    static final List<String> HEADERS=List.of("Аккаунт / ник","Войска","Модель (исходная)","Звёзды","Уровень","Ранг","Слот","Тип / фракция","Командир","Адъютант");
    static String accountKey(String name){
        String normalized=Normalizer.normalize(name,Normalizer.Form.NFKC).strip();
        return hash(com.ibm.icu.lang.UCharacter.foldCase(normalized,true));
    }
    private ObjectNode parse(byte[] bytes,String sheetId){
        var doc=mapper.readTree(bytes);
        valid(sheetId.equals(doc.path("sheet_id").asString(""))&&doc.path("sheets").isArray()&&doc.get("sheets").size()==2);
        var accounts=mapper.createObjectNode();
        for(int s=0;s<2;s++){
            var rows=doc.get("sheets").get(s);
            valid(rows.isArray()&&rows.size()<=5000&&rows.path(0).isArray());
            int width=rows.path(0).size();
            valid(width==8||width==10);
            for(int c=0;c<width;c++)valid(HEADERS.get(c).equals(rows.get(0).get(c).asString("")));
            for(int i=1;i<rows.size();i++){
                var row=rows.get(i);
                valid(row.isArray()&&row.size()<=width);
                var cells=new String[10];
                for(int c=0;c<10;c++){
                    valid(!row.path(c).isContainer());
                    cells[c]=row.path(c).asString("").strip();
                    valid(cells[c].length()<=200);
                }
                if(Arrays.stream(cells).allMatch(String::isEmpty))continue;
                valid(!cells[0].isEmpty()&&!cells[2].isEmpty()&&!cells[7].isEmpty());
                valid(Set.of("Наземные","Воздушные","Морские").contains(cells[1]));
                valid(cells[3].matches("(?:[1-9]|1[0-9])(?:[.,][0-9])?|20(?:[.,]0)?"));
                valid(cells[4].matches("|[1-9][0-9]{0,5}")&&cells[6].matches("|[1-9][0-9]?|100"));
                valid(cells[8].isEmpty()||!cells[8].equalsIgnoreCase(cells[9]));
                var key=accountKey(cells[0]);
                if(!accounts.has(key))accounts.putObject(key).put("nickname",cells[0]).putArray("units");
                var account=accounts.get(key);
                valid(cells[0].equals(account.get("nickname").asString()));
                var unit=((ArrayNode)account.get("units")).addObject().put("group",s==0?"main":"reserve");
                for(int c=1;c<10;c++)unit.put(HEADERS.get(c),cells[c]);
            }
        }
        valid(!accounts.isEmpty());
        return accounts;
    }
    private JsonNode latest(String alliance,String kind){
        return db.query("select body::text from zoya.documents where alliance=? and kind=? and owner_id='sheet' and body is not null",
            (rs,i)->mapper.readTree(rs.getString(1)),alliance,kind).stream().findFirst().orElse(null);
    }
    private String reviewReason(String alliance,JsonNode live,ObjectNode accounts){
        if(live==null)return "INITIAL_IMPORT";
        var previous=live.path("accounts");
        int before=0,retained=0;
        boolean hadOfficers=false,hasOfficers=false;
        for(var key:previous.propertyNames()){
            if(!accounts.has(key))return "ACCOUNT_REMOVED";
            var old=previous.path(key);
            if(!old.path("nickname").equals(accounts.path(key).path("nickname")))return "NAME_CHANGED";
            int size=old.path("units").size();
            for(var unit:old.path("units"))hadOfficers|=assigned(unit);
            for(var unit:accounts.path(key).path("units"))hasOfficers|=assigned(unit);
            before+=size;
            retained+=Math.min(size,accounts.path(key).path("units").size());
        }
        if(retained*100L<before*65L)return "UNIT_LOSS";
        if(hadOfficers&&!hasOfficers)return "OFFICERS_CLEARED";
        var ids=new HashSet<String>();
        for(var binding:db.queryForList("select owner_id,body->>'gameId' as gid from zoya.documents where alliance=? and kind='binding' and body is not null",alliance)){
            var key=(String)binding.get("owner_id");
            if(!ids.add((String)binding.get("gid")))return "BINDING_CONFLICT";
            if(accounts.has(key)&&!previous.has(key))return "RETURNING_BINDING";
        }
        return null;
    }
    private boolean assigned(JsonNode unit){
        return !unit.path("Командир").asString("").isBlank()||!unit.path("Адъютант").asString("").isBlank();
    }
    @PostMapping("/v1/unit-roster/sync")
    @Transactional
    public ResponseEntity<?> sync(@RequestHeader(value="X-Roster-Timestamp",defaultValue="") String stamp,
        @RequestHeader(value="X-Roster-Signature",defaultValue="") String signature,@RequestBody byte[] bytes)throws Exception{
        String secret=env.getProperty("ZOYA_SHEET_KEY",""),sheet=env.getProperty("ZOYA_SHEET_ID",""),alliance=env.getProperty("ZOYA_ALLIANCE","");
        if(secret.length()<32||sheet.isBlank()||alliance.isBlank())return ResponseEntity.status(503).build();
        if(bytes.length>750000)return ResponseEntity.status(413).build();
        if(!stamp.matches("[0-9]{10}")||Math.abs(Instant.now().getEpochSecond()-Long.parseLong(stamp))>300||
            !signature.matches("[a-f0-9]{64}"))return ResponseEntity.status(401).build();
        var mac=Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
        mac.update((stamp+"\n").getBytes(StandardCharsets.US_ASCII));
        if(!MessageDigest.isEqual(mac.doFinal(bytes),HexFormat.of().parseHex(signature)))return ResponseEntity.status(401).build();
        ObjectNode accounts;
        try{accounts=parse(bytes,sheet);}catch(Failure|tools.jackson.core.JacksonException ex){
            return ResponseEntity.unprocessableContent().body(Map.of("code","INVALID_SHEET"));
        }
        // Same transaction lock as manual approval and binding changes in BotService.
        db.queryForList("select pg_advisory_xact_lock(hashtextextended(?,17))",alliance);
        var previous=latest(alliance,"preview");
        var live=latest(alliance,"roster");
        var revision=hash(accounts.toString());
        for(var snapshot:new JsonNode[]{previous,live}){
            if(snapshot==null)continue;
            int order=stamp.compareTo(snapshot.path("stamp").asString(""));
            if(order<0 || (order==0&&!revision.equals(snapshot.path("revision").asString(""))))
                return ResponseEntity.status(409).body(Map.of("code","STALE_SHEET"));
        }
        boolean same=live!=null&&revision.equals(live.path("revision").asString(""));
        var reason=same?null:reviewReason(alliance,live,accounts);
        var preview=mapper.createObjectNode().put("revision",revision).put("stamp",stamp);
        if(reason!=null)preview.put("reviewReason",reason);
        preview.set("accounts",accounts);
        db.update("""
            insert into zoya.documents(alliance,kind,owner_id,body) values(?,'preview','sheet',?::jsonb)
            on conflict(alliance,kind,owner_id) do update set body=excluded.body,rev=zoya.documents.rev+1,updated_at=now()
            where zoya.documents.body->>'stamp'<excluded.body->>'stamp'
            """,alliance,preview.toString());
        if(reason!=null)return ResponseEntity.ok(Map.of("status","preview","reviewReason",reason,"revision",revision,"players",accounts.size()));
        if(!same){
            var rev=db.queryForObject("""
                update zoya.documents set body=?::jsonb,rev=rev+1,updated_at=now()
                where alliance=? and kind='roster' and owner_id='sheet' returning rev
                """,Long.class,preview.toString(),alliance);
            db.update("insert into zoya.audit(alliance,uid,kind,owner_id,rev) values(?,'sheet','roster','sheet',?)",alliance,rev);
        }
        return ResponseEntity.ok(Map.of("status",same?"unchanged":"updated","revision",revision,"players",accounts.size()));
    }
}
