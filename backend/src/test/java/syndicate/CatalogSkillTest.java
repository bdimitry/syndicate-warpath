package syndicate;

import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.assertEquals;

class CatalogSkillTest {
    @Test
    void acceptsLearnedSkillsFromChiefJusticeAndRusty() throws Exception {
        var catalog = new Catalog(new ObjectMapper());
        var tasks = new Catalog.Tasks("field", List.of());
        var artillery = new Catalog.Publication("howitzer",
            new Catalog.Role("chief-justice", List.of("artillery-punishment", "maximum-alert"), "tactical-knife"),
            new Catalog.Role("steel-angel", List.of("rusty-armor", "zero-tolerance"), "tiger-knuckles"),
            tasks, null, null);
        var tank = new Catalog.Publication("light-tank",
            new Catalog.Role("rusty", List.of("rusty-temper", "rusty-craft"), "tactical-knife"),
            new Catalog.Role("uncle-ivankov", List.of("rusty-armor", "zero-tolerance"), "tiger-knuckles"),
            tasks, null, null);
        var shared = new Catalog.Publication("artillery", artillery.commander(), artillery.adjutant(), tasks, null, null);
        var rocket = new Catalog.Publication("rocket-artillery", artillery.commander(), artillery.adjutant(), tasks, null, null);
        for (var build : List.of(artillery, rocket, shared, tank)) {
            var document = catalog.document(build, "community");
            assertEquals(build.unit(), document.get("unit"));
            assertEquals(build.commander(), document.get("commander"));
            assertEquals(build.adjutant(), document.get("adjutant"));
        }
    }
}
