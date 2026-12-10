package syndicate;

import java.io.IOException;
import java.util.List;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Component
@ConditionalOnProperty(name="syndicate.import-recommendations",havingValue="true")
class RecommendationImport implements ApplicationRunner {
    record Entry(List<String> sources,Catalog.Publication build) {}
    private final Catalog catalog;
    private final BuildStore store;
    private final ObjectMapper json;
    RecommendationImport(Catalog catalog,BuildStore store,ObjectMapper json) {
        this.catalog=catalog; this.store=store; this.json=json;
    }
    @Override @Transactional
    public void run(ApplicationArguments arguments) throws IOException {
        int added=0;
        try(var stream=new ClassPathResource("db/recommendations.json").getInputStream()){
            for(var entry:json.readValue(stream,Entry[].class)){
                var sources=entry.sources().stream().filter(source->!store.deletedSource(source)).toList();
                if(sources.isEmpty()) continue;
                var doc=catalog.document(entry.build(),"official");
                doc.put("sourcePages",sources);
                if(store.publish(doc).created()) added++;
            }
        }
        LoggerFactory.getLogger(getClass()).info("Imported {} new official builds",added);
    }
}
