package syndicate;

import static syndicate.BotService.*;
import jakarta.servlet.http.HttpServletRequest;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.*;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.*;
import tools.jackson.databind.node.*;

@Service
@EnableScheduling
class BotStats {
    static final Map<String,String> AF=Map.of("power","power","max_power","maxpower","kills","sumkill",
        "deaths","die","score","score","assists","bz","resources","caiji","tech","gx");
    static final List<String> METRICS=List.of("power","max_power","kills","deaths","growth","score","assists","resources","tech","atp","efficiency");
    static final DateTimeFormatter DAY=DateTimeFormatter.BASIC_ISO_DATE;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final Environment env;
    private final TransactionTemplate tx;
    BotStats(JdbcTemplate db,ObjectMapper json,Environment env,TransactionTemplate tx){
        this.db=db;this.json=json;this.env=env;this.tx=tx;
    }
    private String cfg(String name){return env.getProperty("ZOYA_"+name,"").trim();}
    private JsonNode fetch(String url)throws Exception{
        var uri=URI.create(url);
        valid("https".equals(uri.getScheme())&&uri.getHost()!=null&&uri.getUserInfo()==null);
        var response=client.send(HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(18)).header("Accept","application/json").build(),
            HttpResponse.BodyHandlers.ofInputStream());
        try(var stream=response.body()){
            valid(response.statusCode()==200);
            var bytes=stream.readNBytes(5000001);
            valid(bytes.length<=5000000);
            return json.readTree(bytes);
        }
    }
    private JsonNode af(String query)throws Exception{
        var envelope=fetch("https://yx.dmzgame.com/intl_warpath/"+query);
        valid(envelope.path("Code").asInt(-1)==0&&envelope.has("Data"));
        return envelope.get("Data");
    }
    private boolean identity(JsonNode row){
        return cfg("GUILD_ID").equals(row.path("gid").asString(""))&&cfg("SERVER").equals(row.path("wid").asString(""));
    }
    List<ObjectNode> normalize(JsonNode rows,LocalDate day,boolean afuns){
        valid(rows.isArray()&&!rows.isEmpty()&&rows.size()<=1000);
        Set<String> seen=new HashSet<>();
        var out=new ArrayList<ObjectNode>();
        for(var row:rows){
            valid(cfg("TAG").equalsIgnoreCase(row.path(afuns?"gnick":"alliance").asString("")));
            if(afuns)valid(identity(row)&&day.format(DAY).equals(row.path("day").asString("")));
            String id=row.path(afuns?"pid":"id").asString(""),name=row.path(afuns?"nick":"name").asString("");
            valid(id.matches("[0-9]{1,20}")&&seen.add(id)&&!name.isBlank()&&name.length()<=128);
            var p=json.createObjectNode().put("id",id).put("name",name);
            for(var metric:METRICS){
                var v=row.path(afuns?AF.getOrDefault(metric,""):metric);
                if(v.isMissingNode()||v.isNull())continue;
                if(v.isNumber())p.set(metric,v);
                else if(v.asString("").matches("-?[0-9]{1,24}(\\.[0-9]{1,8})?"))p.put(metric,new java.math.BigDecimal(v.asString()));
            }
            out.add(p);
        }
        return out;
    }
    @Scheduled(initialDelay=30000,fixedDelay=3600000)
    void refresh(){
        String alliance=cfg("ALLIANCE"),provider=cfg("PROVIDER");
        if(alliance.isBlank()||!Set.of("afuns","s208").contains(provider))return;
        try{
            valid(!cfg("TAG").isBlank());
            var batches=new TreeMap<LocalDate,List<ObjectNode>>();
            var today=LocalDate.now(ZoneOffset.UTC);
            if(provider.equals("afuns")){
                var gid=cfg("GUILD_ID");
                valid(gid.matches("[0-9]+")&&cfg("SERVER").matches("[0-9]+")&&!cfg("GUILD_NAME").isBlank());
                var guild=af("guild_detail?gid="+gid+"&page=1&perPage=1").path(0);
                valid(identity(guild)&&cfg("TAG").equalsIgnoreCase(guild.path("sname").asString(""))&&cfg("GUILD_NAME").equalsIgnoreCase(guild.path("fname").asString("")));
                var last=LocalDate.parse(guild.path("day").asString(),DAY);
                valid(!last.isAfter(today)&&!last.isBefore(today.minusDays(30)));
                var days=new TreeSet<LocalDate>();
                for(var date:af("day_list"))if(date.asString("").matches("[0-9]{8}"))days.add(LocalDate.parse(date.asString(),DAY));
                valid(days.contains(last));
                var base=days.contains(last.minusDays(7))?last.minusDays(7):days.lower(last);
                valid(base!=null);
                var pairs=new LinkedHashSet<Map.Entry<LocalDate,LocalDate>>();
                pairs.add(Map.entry(base,last));
                var seasons=db.queryForList("select body::text from zoya.documents where alliance=? and kind='season' and body is not null",String.class,alliance);
                if(!seasons.isEmpty()){
                    var season=json.readTree(seasons.getFirst());
                    var start=LocalDate.parse(season.get("start").asString());
                    var end=LocalDate.parse(season.get("end").asString());
                    var until=days.floor(end.isBefore(last)?end:last);
                    if(days.contains(start)&&until!=null&&until.isAfter(start))pairs.add(Map.entry(start,until));
                }
                for(var pair:pairs){
                    String key=pair.getKey().format(DAY)+","+pair.getValue().format(DAY);
                    var records=af("guild_2days_member?gid="+gid+"&days="+key);
                    for(var day:List.of(pair.getKey(),pair.getValue()))batches.put(day,normalize(records.path(day.format(DAY)),day,true));
                }
            }else{
                valid(provider.equals("s208"));
                var data=fetch(cfg("STATS_URL")+"/api/players?limit=1000&offset=0&alliance="+URLEncoder.encode(cfg("TAG"),StandardCharsets.UTF_8));
                var players=data.path("players");
                valid(data.path("total").asInt(players.size())==players.size());
                batches.put(today,normalize(players,today,false));
            }
            tx.executeWithoutResult(status->batches.forEach((day,list)->{
                db.update("delete from zoya.stats where alliance=? and provider=? and day=?",alliance,provider,day);
                db.batchUpdate("insert into zoya.stats values(?,?,?,?,?::jsonb)",list,100,(ps,row)->{
                    ps.setString(1,alliance);ps.setString(2,provider);ps.setObject(3,day);ps.setString(4,row.get("id").asString());ps.setString(5,row.toString());
                });
            }));
        }catch(Exception ex){
            if(ex instanceof InterruptedException)Thread.currentThread().interrupt();
            System.getLogger("zoya.stats").log(System.Logger.Level.WARNING,"Refresh failed: "+ex.getClass().getSimpleName());
        }
    }
    Object read(String alliance,String path,HttpServletRequest req,JsonNode season){
        String provider=cfg("PROVIDER");
        boolean c4=path.equals("alliance/c4");
        require(!c4||season!=null,409,"NO_SEASON");
        LocalDate end=c4?LocalDate.parse(season.get("end").asString()):LocalDate.now(ZoneOffset.UTC);
        var last=db.queryForObject("select max(day) from zoya.stats where alliance=? and provider=? and day<=?",LocalDate.class,alliance,provider,end);
        require(last!=null,503,"NO_SNAPSHOT");
        var base=c4?LocalDate.parse(season.get("start").asString()):last.minusDays(7);
        require(last.isAfter(base),503,"NO_PERIOD");
        var rows=db.query("""
            select p.body::text,b.body::text from zoya.stats p left join zoya.stats b
              on p.alliance=b.alliance and p.provider=b.provider and p.player=b.player and b.day=?
            where p.alliance=? and p.provider=? and p.day=? order by p.player
            """,(rs,i)->{
                var row=(ObjectNode)json.readTree(rs.getString(1));
                var delta=row.putObject("delta");
                if(rs.getString(2)!=null){
                    var before=json.readTree(rs.getString(2));
                    for(var k:METRICS)if(row.has(k)&&before.has(k))delta.put(k,row.get(k).decimalValue().subtract(before.get(k).decimalValue()));
                }
                return row;
            },base,alliance,provider,last);
        String q=Objects.toString(req.getParameter("q"),"").strip();
        if(!q.isEmpty())rows.removeIf(r->!r.get("id").asString().equals(q)&&!r.get("name").asString().equalsIgnoreCase(q));
        String metric=req.getParameter("metric");
        boolean changes=c4||path.endsWith("activity");
        if(metric!=null){
            valid(METRICS.contains(metric));
            rows.sort(Comparator.comparing((ObjectNode r)->{
                var v=(changes?r.path("delta"):r).path(metric);
                return v.isNumber()?v.decimalValue():null;
            },Comparator.nullsLast(Comparator.reverseOrder())));
        }
        var cursor=Objects.toString(req.getParameter("cursor"),"0");
        valid(cursor.matches("[0-9]{1,6}"));
        int offset=Integer.parseInt(cursor),to=Math.min(rows.size(),offset+100);
        valid(offset<=to);
        var result=json.createObjectNode().put("source",provider).put("asOf",last.toString()).put("period",base+"/"+last)
            .put("status",last.isBefore(end)||rows.stream().anyMatch(r->r.path("delta").isEmpty())?"partial":"ok")
            .put("nextCursor",to<rows.size()?String.valueOf(to):null);
        result.set("items",json.valueToTree(rows.subList(offset,to)));
        return result;
    }
}
