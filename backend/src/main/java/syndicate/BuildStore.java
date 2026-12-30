package syndicate;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Service
class BuildStore {
    record Result(UUID id, boolean created) {}
    private final JdbcTemplate db;
    private final ObjectMapper json;

    BuildStore(JdbcTemplate db, ObjectMapper json, @Value("${syndicate.initialize-schema:true}") boolean initializeSchema) throws IOException {
        this.db=db; this.json=json;
        if (initializeSchema) {
            for (var script : List.of("db/builds.sql","db/skill-analogs.sql","db/guide-variants.sql","db/visits.sql","db/daily-visitors.sql","db/zoya.sql"))
                db.execute(new ClassPathResource(script).getContentAsString(StandardCharsets.UTF_8));
        }
    }

    // Serialize the duplicate check with publications and admin edits across API instances.
    private void lockCompositionRules() {
        db.execute("select pg_advisory_xact_lock(572301948)");
    }

    @Transactional
    public void analog(String a,String b,boolean add) {
        lockCompositionRules();
        var pair=List.of(a,b).stream().sorted().toList();
        db.update(add ? "insert into skill_analogs(first_id,second_id) values (?,?) on conflict do nothing"
                      : "delete from skill_analogs where first_id=? and second_id=?",pair.getFirst(),pair.getLast());
    }

    @Transactional
    public Result publish(Map<String,Object> document) {
        var data=json.writeValueAsString(document);
        lockCompositionRules();
        return saveComposition(data,null);
    }

    private Result saveComposition(String data,UUID id) {
        var matches=db.queryForList("""
            select id from builds cross join (select ?::jsonb as candidate) input
            where id is distinct from ?::uuid and data->'unit'=candidate->'unit'
              and public.equivalent_role(data->'commander',candidate->'commander')
              and public.equivalent_role(data->'adjutant',candidate->'adjutant')
            order by (build_composition(data)=build_composition(candidate)) desc, data->>'createdAt',id
            limit 1
            """,UUID.class,data,id);
        if(id!=null) {
            Catalog.require(matches.isEmpty(),"DUPLICATE_BUILD","duplicate");
            db.update("update builds set data=(data-'nickname'-'description'-'sourcePages') || ?::jsonb where id=?",data,id);
            return new Result(id,false);
        }
        if (!matches.isEmpty()) return new Result(matches.getFirst(),false);
        var ids=db.queryForList("insert into builds(data) values (?::jsonb) on conflict (build_composition(data)) do nothing returning id",UUID.class,data);
        if (!ids.isEmpty()) return new Result(ids.getFirst(),true);
        var existing=db.queryForObject("select id from builds where build_composition(data)=build_composition(?::jsonb)",UUID.class,data);
        return new Result(existing,false);
    }

    @Transactional
    public Result edit(UUID id,Map<String,Object> document,String version) {
        lockCompositionRules();
        var rows=db.queryForList("select data::text from builds where id=? for update",String.class,id);
        if(rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var previous=json.readTree(rows.getFirst());
        Catalog.require(Objects.equals(previous.path("updatedAt").asString(null),version),"STALE_BUILD","staleBuild");
        document.remove("createdAt");
        document.remove("status");
        // Suppress the bundled copy after moving the edited card to its current unit and task.
        for(var source:previous.path("sourcePages")) {
            var parts=source.asString().split("#",2);
            if(parts.length==2) archiveVariant(parts[1],"deleted:original",true);
        }
        return saveComposition(json.writeValueAsString(document),id);
    }

    @Transactional
    public Result editGuide(String anchor,String variant,Map<String,Object> document) {
        lockCompositionRules();
        var flags=db.queryForList("select variant from archived_guide_variants where anchor=?",String.class,anchor);
        Catalog.require(!flags.contains("deleted:"+variant),"STALE_BUILD","staleBuild");
        if(flags.contains(variant)) document.put("status","official_outdated");
        var result=publish(document);
        Catalog.require(result.created(),"DUPLICATE_BUILD","duplicate");
        archiveVariant(anchor,"deleted:"+variant,true);
        return result;
    }

    @Transactional
    public void transition(UUID id, String from, String to) {
        var count=db.update("""
            update builds set data=data || jsonb_build_object('status',?::text,'updatedAt',?::text)
            where id=? and data->>'status'=?
            """,to,Instant.now().toString(),id,from);
        if (count==0) {
            if (Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from builds where id=?)",Boolean.class,id)))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"INVALID_TRANSITION");
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    @Transactional
    public void delete(UUID id) {
        lockCompositionRules();
        db.update("""
            insert into public.archived_guide_variants(anchor,variant)
            select split_part(source,'#',2),'deleted:original' from builds
            cross join lateral jsonb_array_elements_text(data->'sourcePages') as sources(source)
            where id=? on conflict do nothing
            """,id);
        if(db.update("delete from builds where id=?",id)==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    boolean deletedSource(String source) {
        return Boolean.TRUE.equals(db.queryForObject("""
            select exists(select 1 from public.archived_guide_variants
            where anchor=split_part(?,'#',2) and variant='deleted:original')
            """,Boolean.class,source));
    }

    void archiveVariant(String anchor,String variant,boolean archive) {
        db.update(archive?"insert into public.archived_guide_variants(anchor,variant) values (?,?) on conflict do nothing"
                         :"delete from public.archived_guide_variants where anchor=? and variant=?",anchor,variant);
    }

    void optionalText(UUID id,String field,String text) {
        int count=db.update("""
            UPDATE builds SET data=(data - ?::text) || jsonb_strip_nulls(jsonb_build_object(
                ?::text,nullif(?::text,''),'updatedAt',?::text)) WHERE id=?
            """,field,field,text,Instant.now().toString(),id);
        if(count==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    public void tasks(UUID id, Catalog.Tasks tasks) {
        var count=db.update("update builds set data=data || jsonb_build_object('tasks',?::jsonb,'updatedAt',?::text) where id=?",
            json.writeValueAsString(tasks),Instant.now().toString(),id);
        if (count==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
