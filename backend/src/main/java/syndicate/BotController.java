package syndicate;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.dao.DuplicateKeyException;
import tools.jackson.databind.JsonNode;
import java.util.Map;

@RestController
@RequestMapping("/api")
class BotController {
    private final BotService service;
    BotController(BotService service) { this.service=service; }

    @ModelAttribute
    void preventCaching(jakarta.servlet.http.HttpServletResponse response) {
        response.setHeader("Cache-Control","private, no-store");
    }

    @ExceptionHandler({BotService.Failure.class, DuplicateKeyException.class, java.time.DateTimeException.class,
        org.springframework.http.converter.HttpMessageNotReadableException.class})
    ResponseEntity<?> error(Exception ex,HttpServletRequest request) {
        var failure = ex instanceof BotService.Failure f ? f :
            ex instanceof DuplicateKeyException ? new BotService.Failure(409,"CONFLICT") : new BotService.Failure(400,"INVALID_INPUT");
        return ResponseEntity.status(failure.status).body(Map.of("code",failure.getMessage(),"requestId",BotService.requestId(request)));
    }

    @GetMapping("/v1/bot/alliance/roster/cards")
    Object rosterCard(HttpServletRequest req) {
        return service.handle(req,"alliance/roster/cards","",null);
    }

    @GetMapping("/v1/bot/capabilities")
    Object getCapabilities(HttpServletRequest req) {
        return service.handle(req,"capabilities","",null);
    }

    @GetMapping("/v1/bot/subscriptions")
    Object subscriptions(HttpServletRequest req) {
        return service.handle(req,"subscriptions","",null);
    }

    @GetMapping("/v1/bot/me/profile")
    Object getMeProfile(HttpServletRequest req) {
        return service.handle(req,"me/profile","",null);
    }

    @PatchMapping("/v1/bot/me/profile")
    Object patchMeProfile(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"me/profile","",body);
    }

    @DeleteMapping("/v1/bot/me/profile")
    Object deleteMeProfile(HttpServletRequest req) {
        return service.handle(req,"me/profile","",null);
    }

    @GetMapping("/v1/bot/me/game-link")
    Object getMeGamelink(HttpServletRequest req) {
        return service.handle(req,"me/game-link","",null);
    }

    @PutMapping("/v1/bot/me/game-link")
    Object putMeGamelink(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"me/game-link","",body);
    }

    @DeleteMapping("/v1/bot/me/game-link")
    Object deleteMeGamelink(HttpServletRequest req) {
        return service.handle(req,"me/game-link","",null);
    }

    @GetMapping("/v1/bot/me/loadouts")
    Object getMeLoadouts(HttpServletRequest req) {
        return service.handle(req,"me/loadouts","",null);
    }

    @PutMapping("/v1/bot/me/loadouts")
    Object putMeLoadouts(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"me/loadouts","",body);
    }

    @GetMapping("/v1/bot/players/{id}/card")
    Object getPlayersCard(HttpServletRequest req, @PathVariable String id) {
        return service.handle(req,"players/{id}/card",id,null);
    }

    @GetMapping("/v1/bot/players/cards")
    Object findCards(HttpServletRequest req) {
        return service.handle(req,"players/cards","",null);
    }

    @GetMapping("/v1/bot/alliance/stats")
    Object getAllianceStats(HttpServletRequest req) {
        return service.handle(req,"alliance/stats","",null);
    }

    @GetMapping("/v1/bot/alliance/players")
    Object getAlliancePlayers(HttpServletRequest req) {
        return service.handle(req,"alliance/players","",null);
    }

    @GetMapping("/v1/bot/alliance/activity")
    Object getAllianceActivity(HttpServletRequest req) {
        return service.handle(req,"alliance/activity","",null);
    }

    @GetMapping("/v1/bot/alliance/c4")
    Object getAllianceC4(HttpServletRequest req) {
        return service.handle(req,"alliance/c4","",null);
    }

    @GetMapping("/v1/bot/alliance/c4/season")
    Object getAllianceC4Season(HttpServletRequest req) {
        return service.handle(req,"alliance/c4/season","",null);
    }

    @PutMapping("/v1/bot/alliance/c4/season")
    Object putAllianceC4Season(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"alliance/c4/season","",body);
    }

    @GetMapping("/v1/bot/alliance/roster")
    Object getAllianceRoster(HttpServletRequest req) {
        return service.handle(req,"alliance/roster","",null);
    }

    @PutMapping("/v1/bot/alliance/roster/{id}/binding")
    Object putAllianceRosterBinding(HttpServletRequest req, @PathVariable String id, @RequestBody JsonNode body) {
        return service.handle(req,"alliance/roster/{id}/binding",id,body);
    }

    @GetMapping("/v1/bot/alliance/ratings")
    Object getAllianceRatings(HttpServletRequest req) {
        return service.handle(req,"alliance/ratings","",null);
    }

    @PostMapping("/v1/bot/alliance/ratings")
    Object postAllianceRatings(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"alliance/ratings","",body);
    }

    @GetMapping("/v1/bot/alliance/export")
    Object getAllianceExport(HttpServletRequest req) {
        return service.handle(req,"alliance/export","",null);
    }

    @GetMapping("/v1/bot/subscriptions/{kind}")
    Object getSubscriptions(HttpServletRequest req, @PathVariable String kind) {
        return service.handle(req,"subscriptions/{kind}",kind,null);
    }

    @PutMapping("/v1/bot/subscriptions/{kind}")
    Object putSubscriptions(HttpServletRequest req, @PathVariable String kind, @RequestBody JsonNode body) {
        return service.handle(req,"subscriptions/{kind}",kind,body);
    }

    @DeleteMapping("/v1/bot/subscriptions/{kind}")
    Object deleteSubscriptions(HttpServletRequest req, @PathVariable String kind) {
        return service.handle(req,"subscriptions/{kind}",kind,null);
    }

    @PostMapping("/v1/bot/deliveries/claim")
    Object postDeliveriesClaim(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"deliveries/claim","",body);
    }

    @PostMapping("/v1/bot/deliveries/{id}/result")
    Object postDeliveriesResult(HttpServletRequest req, @PathVariable String id, @RequestBody JsonNode body) {
        return service.handle(req,"deliveries/{id}/result",id,body);
    }

    @GetMapping("/v1/bot/alliance/import")
    Object getAllianceImport(HttpServletRequest req) {
        return service.handle(req,"alliance/import","",null);
    }

    @PostMapping("/v1/bot/alliance/import")
    Object postAllianceImport(HttpServletRequest req, @RequestBody JsonNode body) {
        return service.handle(req,"alliance/import","",body);
    }

}
