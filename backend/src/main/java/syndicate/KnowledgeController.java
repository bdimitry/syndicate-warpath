package syndicate;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;

@RestController
@RequestMapping("/api")
class KnowledgeController {
    private final JdbcTemplate db;
    private final ObjectMapper json;

    KnowledgeController(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    // Explicit projection keeps future private columns and author names out of the feed.
    private static final String ROWS = """
        select id, jsonb_build_object(
          'id',id,'status',data->'status','unit',data->'unit','tier',data->'tier',
          'tasks',data->'tasks','commander',data->'commander','adjutant',data->'adjutant',
          'description',data->'description','sourcePages',data->'sourcePages',
          'updatedAt',data->'updatedAt') as entry
        from builds where data->>'status' in ('official','official_outdated','community','community_approved')
        """;
    private static final String ANALOGS = """
        select coalesce(jsonb_agg(jsonb_build_array(first_id,second_id) order by first_id,second_id),'[]')
        from skill_analogs
        """;

    // One PostgreSQL statement gives all three collections the same MVCC snapshot.
    private JsonNode snapshot() {
        var result = (tools.jackson.databind.node.ObjectNode)json.readTree(db.queryForObject("""
            with entries as (%s)
            select jsonb_build_object('schemaVersion',1,
              'builds',(select coalesce(jsonb_agg(entry order by id),'[]') from entries),
              'analogs',(%s),
              'variantFlags',(select coalesce(jsonb_agg(jsonb_build_object(
                'anchor',anchor,'variant',variant) order by anchor,variant),'[]') from archived_guide_variants)
            )::text
            """.formatted(ROWS, ANALOGS), String.class));
        var required = new TreeMap<String,Set<String>>();
        for (String type : List.of("units","officers","skills","items")) required.put(type,new TreeSet<>());
        for (var build : result.path("builds")) {
            required.get("units").add(build.path("unit").asString());
            for (String role : List.of("commander","adjutant")) {
                var member = build.path(role);
                for (String key : List.of("officer","item"))
                    if (member.path(key).isString()) required.get(key+"s").add(member.path(key).asString());
                for (var skill : member.path("skills")) required.get("skills").add(skill.asString());
            }
        }
        for (var pair : result.path("analogs")) for (var id : pair) required.get("skills").add(id.asString());
        result.set("requiredIds",json.valueToTree(required));
        return result;
    }

    private String revision(JsonNode data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(json.writeValueAsBytes(data)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    @GetMapping("/v1/knowledge")
    ResponseEntity<JsonNode> knowledge() {
        var data = snapshot();
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).eTag(revision(data)).body(data);
    }

    @GetMapping("/v1/knowledge/version")
    Map<String,Object> version() {
        return Map.of("schemaVersion",1,"revision",revision(snapshot()));
    }

    @GetMapping("/v1/skill-analogs")
    JsonNode analogs() {
        return json.readTree(db.queryForObject("select (" + ANALOGS + ")::text", String.class));
    }

    @GetMapping("/v1/builds/{id}")
    JsonNode byId(@PathVariable UUID id) {
        return db.query(ROWS + " and id=?", (rs,i) -> json.readTree(rs.getString("entry")),id)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/v1/builds")
    List<JsonNode> builds(@RequestParam(required=false) String unit, @RequestParam(required=false) String tier,
                          @RequestParam(required=false) String task) {
        return select(false,unit,tier,task);
    }

    @GetMapping("/v1/recommendations")
    List<JsonNode> recommendations(@RequestParam(required=false) String unit, @RequestParam(required=false) String tier,
                                   @RequestParam(required=false) String task) {
        return select(true,unit,tier,task);
    }

    private List<JsonNode> select(boolean official,String unit,String tier,String task) {
        var sql = new StringBuilder(ROWS);
        var args = new ArrayList<String>();
        if (official) sql.append(" and data->>'status'='official'");
        if (unit != null) {
            sql.append(" and data->>'unit'=?");
            args.add(unit);
        }
        if (tier != null) {
            sql.append(" and data->>'tier'=?");
            args.add(tier.toUpperCase(Locale.ROOT));
        }
        if (task != null) {
            sql.append(" and (data->'tasks'->>'primary'=? or jsonb_exists(data->'tasks'->'additional',?))");
            args.add(task);
            args.add(task);
        }
        return db.query(sql+" order by id", (rs,i) -> json.readTree(rs.getString("entry")),args.toArray());
    }
}
