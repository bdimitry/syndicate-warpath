package syndicate;

import java.util.Map;
import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import org.springframework.web.server.ResponseStatusException;

@Component
class AdminAccess {
    private final String url, key, admin;
    private final RestClient client;
    AdminAccess(@Value("${syndicate.supabase-url}") String url,@Value("${syndicate.public-key}") String key,
                @Value("${syndicate.admin-id}") String admin) {
        this.url=url; this.key=key; this.admin=admin;
        var http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
        var factory=new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(8));
        client=RestClient.builder().requestFactory(factory).build();
    }
    void check(String header) {
        if (header==null || !header.startsWith("Bearer ") || header.substring(7).isBlank())
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (url.isBlank() || key.isBlank() || admin.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        Map<?,?> user;
        try {
            user=client.get().uri(url+"/auth/v1/user").header("Authorization",header).header("apikey",key)
                .retrieve().body(Map.class);
        } catch (HttpClientErrorException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED); }
        catch (RestClientException e) { throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE); }
        if (user==null || !admin.equals(user.get("id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
}
