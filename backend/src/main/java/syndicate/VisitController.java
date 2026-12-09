package syndicate;

import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class VisitController {
    private final JdbcTemplate db;
    private final AdminAccess admin;

    VisitController(JdbcTemplate db, AdminAccess admin) {
        this.db = db;
        this.admin = admin;
    }

    @PostMapping("/visits")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void recordVisit() {
        db.update("""
            INSERT INTO public.site_visits(day, views) VALUES ((now() AT TIME ZONE 'UTC')::date, 1)
            ON CONFLICT(day) DO UPDATE SET views = site_visits.views + 1
            """);
    }

    record Day(String date, long views) {}

    @GetMapping("/admin/visits")
    ResponseEntity<List<Day>> report(@RequestHeader(value="Authorization", required=false) String token) {
        admin.check(token);
        var days = db.query("""
            SELECT d.day, coalesce(v.views, 0) AS views
            FROM (SELECT (now() AT TIME ZONE 'UTC')::date - n AS day FROM generate_series(0,29) AS n) d
            LEFT JOIN public.site_visits v USING(day)
            ORDER BY d.day
            """, (row, index) -> new Day(row.getString("day"), row.getLong("views")));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(days);
    }
}
