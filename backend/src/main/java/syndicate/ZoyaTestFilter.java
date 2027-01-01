package syndicate;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@ConditionalOnProperty(name="ZOYA_TEST_ONLY",havingValue="true")
class ZoyaTestFilter extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
        throws ServletException, IOException {
        String path=req.getRequestURI();
        res.setHeader("Cache-Control","private, no-store");
        res.setHeader("X-Robots-Tag","noindex, nofollow");
        if(path.equals("/api/ready")||path.equals("/api/v1/unit-roster/sync")||
            (path.startsWith("/api/v1/bot/")&&path.matches("/api/v1/bot/[A-Za-z0-9_/-]+"))){
            chain.doFilter(req,res);
        }else res.setStatus(404);
    }
}
