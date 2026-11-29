package syndicate;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;

@Configuration
class SiteCors implements WebMvcConfigurer {
    private final String origin;
    SiteCors(@Value("${syndicate.site-url}") URI site) {
        origin=site.getScheme()+"://"+site.getAuthority();
    }
    @Override public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**").allowedOrigins(origin).allowedMethods("GET","POST","PUT","DELETE","PATCH")
            .allowedHeaders("Authorization","Content-Type");
    }
}
