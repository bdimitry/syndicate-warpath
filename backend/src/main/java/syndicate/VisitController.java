package syndicate;

import java.util.List;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;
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
    @Transactional
    public void recordVisit(@RequestParam(required=false) UUID visitor) {
        db.update("DELETE FROM public.daily_visitor_ids WHERE day < (now() AT TIME ZONE 'UTC')::date");
        db.update("""
            WITH first_visit AS (
                INSERT INTO public.daily_visitor_ids(day, visitor)
                SELECT (now() AT TIME ZONE 'UTC')::date, id FROM (SELECT ?::uuid AS id) input WHERE id IS NOT NULL
                ON CONFLICT DO NOTHING RETURNING 1
            )
            INSERT INTO public.site_visits(day, views, visitors)
            SELECT (now() AT TIME ZONE 'UTC')::date, 1, count(*) FROM first_visit
            ON CONFLICT(day) DO UPDATE SET views = site_visits.views + 1,
                visitors = coalesce(site_visits.visitors, 0) + excluded.visitors
            """, visitor);
    }

    record Day(String date, long views, Long visitors) {}

    @GetMapping("/admin/visits")
    ResponseEntity<List<Day>> report(@RequestHeader(value="Authorization", required=false) String token) {
        admin.check(token);
        var days = db.query("""
            SELECT d.day, coalesce(v.views, 0) AS views,
                CASE WHEN d.day >= (SELECT min(day) FROM public.site_visits WHERE visitors IS NOT NULL)
                     THEN coalesce(v.visitors, 0) END AS visitors
            FROM (SELECT (now() AT TIME ZONE 'UTC')::date - n AS day FROM generate_series(0,29) AS n) d
            LEFT JOIN public.site_visits v USING(day)
            ORDER BY d.day
            """, (row, index) -> new Day(row.getString("day"), row.getLong("views"), row.getObject("visitors",Long.class)));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(days);
    }
}
