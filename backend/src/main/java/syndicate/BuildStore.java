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
            db.execute(new ClassPathResource("db/builds.sql").getContentAsString(StandardCharsets.UTF_8));
        }
    }

    @Transactional
    public Result publish(Map<String,Object> document) {
        var data=json.writeValueAsString(document);
        var ids=db.queryForList("insert into builds(data) values (?::jsonb) on conflict (build_composition(data)) do nothing returning id",UUID.class,data);
        if (!ids.isEmpty()) return new Result(ids.getFirst(),true);
        var existing=db.queryForObject("select id from builds where build_composition(data)=build_composition(?::jsonb)",UUID.class,data);
        return new Result(existing,false);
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

    public void tasks(UUID id, Catalog.Tasks tasks) {
        var count=db.update("update builds set data=data || jsonb_build_object('tasks',?::jsonb,'updatedAt',?::text) where id=?",
            json.writeValueAsString(tasks),Instant.now().toString(),id);
        if (count==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
