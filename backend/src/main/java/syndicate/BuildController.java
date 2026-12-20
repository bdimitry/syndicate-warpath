package syndicate;

import java.net.URI;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class BuildController {
    private final Catalog catalog;
    private final BuildStore store;
    private final AdminAccess admin;
    private final URI site;
    BuildController(Catalog catalog,BuildStore store,AdminAccess admin,@Value("${syndicate.site-url}") URI site) {
        this.catalog=catalog;this.store=store;this.admin=admin;this.site=site;
    }
    @RequestMapping(value="/admin/skill-analogs/{a}/{b}",method={RequestMethod.PUT,RequestMethod.DELETE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void analog(@PathVariable String a,@PathVariable String b,@RequestHeader(value="Authorization",required=false) String token,
               jakarta.servlet.http.HttpServletRequest request) {
        admin.check(token);
        catalog.validateAnalog(a,b);
        store.analog(a,b,request.getMethod().equals("PUT"));
    }
    record GuideVariant(String anchor,String variant) {}
    @RequestMapping(value="/admin/guide-variants/outdated",method={RequestMethod.PUT,RequestMethod.DELETE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void archiveVariant(@RequestHeader(value="Authorization",required=false) String token,@RequestBody GuideVariant v,
                        jakarta.servlet.http.HttpServletRequest request) {
        admin.check(token);
        validateVariant(v);
        store.archiveVariant(v.anchor(),v.variant(),request.getMethod().equals("PUT"));
    }
    @PutMapping("/admin/guide-variants/deleted")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteVariant(@RequestHeader(value="Authorization",required=false) String token,@RequestBody GuideVariant v) {
        admin.check(token);
        validateVariant(v);
        store.archiveVariant(v.anchor(),"deleted:"+v.variant(),true);
    }
    private void validateVariant(GuideVariant v) {
        Catalog.require(v.anchor()!=null && v.anchor().matches("pair-[a-z0-9-]{1,200}"),"INVALID_VARIANT","anchor");
        Catalog.require(Catalog.validText(v.variant()) && v.variant().length()<=1000 && (v.variant().equals("original") ||
            v.variant().equals("pair") || v.variant().startsWith("skills:[")),"INVALID_VARIANT","variant");
    }

    @GetMapping("/ready")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void ready() {}

    @PostMapping("/builds")
    ResponseEntity<?> publish(@RequestBody Catalog.Publication build) {return save(build,"community");}
    @PostMapping("/admin/builds")
    ResponseEntity<?> official(@RequestHeader(value="Authorization",required=false) String token,@RequestBody Catalog.Publication build) {
        admin.check(token);return save(build,"official");
    }
    private ResponseEntity<?> save(Catalog.Publication p,String status) {
        var r=store.publish(catalog.document(p,status));
        var link=site.resolve("ru/builds/?id="+r.id());
        return ResponseEntity.status(r.created()?201:409).location(link).body(r.created()?Map.of("id",r.id(),"url",link):
            Map.of("id",r.id(),"url",link,"code","DUPLICATE_BUILD"));
    }
    @RequestMapping(value="/admin/builds/{id}/approval",method={RequestMethod.PUT,RequestMethod.DELETE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void approval(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,
                  jakarta.servlet.http.HttpServletRequest request) {
        admin.check(token);boolean add=request.getMethod().equals("PUT");
        store.transition(id,add?"community":"community_approved",add?"community_approved":"community");
    }
    @RequestMapping(value="/admin/builds/{id}/outdated",method={RequestMethod.PUT,RequestMethod.DELETE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void outdated(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,
                  jakarta.servlet.http.HttpServletRequest request) {
        admin.check(token);boolean mark=request.getMethod().equals("PUT");
        store.transition(id,mark?"official":"official_outdated",mark?"official_outdated":"official");
    }
    record Edit(Catalog.Publication build, String updatedAt, GuideVariant source) {}
    @PutMapping("/admin/builds/{id}")
    BuildStore.Result edit(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,
                           @RequestBody Edit edit) {
        admin.check(token);
        Catalog.require(edit.build()!=null,"MISSING_BUILD","build");
        return store.edit(id,catalog.document(edit.build(),"official"),edit.updatedAt());
    }

    @PutMapping("/admin/guide-variants/build")
    BuildStore.Result editGuide(@RequestHeader(value="Authorization",required=false) String token,@RequestBody Edit edit) {
        admin.check(token);
        Catalog.require(edit.source()!=null && edit.build()!=null,"MISSING_BUILD","build");
        validateVariant(edit.source());
        return store.editGuide(edit.source().anchor(),edit.source().variant(),catalog.document(edit.build(),"official"));
    }

    @DeleteMapping("/admin/builds/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token) {
        admin.check(token);
        store.delete(id);
    }

    record Nickname(String nickname) {}
    @PatchMapping("/admin/builds/{id}/nickname")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void nickname(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,@RequestBody Nickname body) {
        admin.check(token);
        store.optionalText(id,"nickname",Catalog.nickname(body.nickname()));
    }

    record Description(String description) {}
    @PatchMapping("/admin/builds/{id}/description")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void description(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,@RequestBody Description body) {
        admin.check(token);
        store.optionalText(id,"description",Catalog.description(body.description()));
    }

    @PatchMapping("/admin/builds/{id}/tasks")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void tasks(@PathVariable UUID id,@RequestHeader(value="Authorization",required=false) String token,@RequestBody Catalog.Tasks tasks) {
        admin.check(token);store.tasks(id,catalog.tasks(tasks));
    }
    @ExceptionHandler(Catalog.Invalid.class)
    ResponseEntity<?> invalid(Catalog.Invalid e) {
        return ResponseEntity.status(422).body(Map.of("code",e.getMessage(),"field",e.field));
    }
}
