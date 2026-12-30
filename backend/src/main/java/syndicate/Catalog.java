package syndicate;

import java.io.IOException;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
class Catalog {
    record Tasks(String primary, List<String> additional) {}
    record Role(String officer, List<String> skills, String item) {}
    record Publication(String unit, Role commander, Role adjutant, Tasks tasks, String nickname, String description) {}
    static class Invalid extends RuntimeException {
        final String field;
        Invalid(String code, String field) { super(code); this.field = field; }
    }
    private final JsonNode rules;
    private final Map<String, JsonNode> officers = new HashMap<>(), skills = new HashMap<>();
    private final Map<String, Set<String>> skillCategories = new HashMap<>();

    Catalog(ObjectMapper mapper) throws IOException {
        rules = read(mapper, "build-rules");
        for (var skill : read(mapper, "skills")) skills.put(skill.get("id").asString(), skill);
        for (var officer : read(mapper, "officers")) {
            officers.put(officer.get("id").asString(), officer);
            for (var key : List.of("skills", "enhancedSkills")) {
                for (var slot : officer.path(key)) for (var id : slot)
                    skillCategories.computeIfAbsent(id.asString(), ignored -> new HashSet<>())
                        .add(officer.get("category").asString());
            }
        }
    }

    private JsonNode read(ObjectMapper mapper, String name) throws IOException {
        try (var stream = new ClassPathResource("catalog/" + name + ".json").getInputStream()) {
            return mapper.readTree(stream);
        }
    }

    boolean hasUnit(String id) { return rules.path("units").has(id); }
    String branch(String id) { return rules.path("units").get(id).get("category").asString(); }
    boolean hasOfficer(String id) { return officers.containsKey(id); }
    boolean hasSkill(String id) { return skills.containsKey(id); }

    private static boolean contains(JsonNode array, String value) {
        for (var n : array) if (n.asString().equals(value)) return true;
        return false;
    }

    static void require(boolean valid, String code, String field) {
        if (!valid) throw new Invalid(code, field);
    }

    // PostgreSQL JSONB cannot represent NUL or isolated UTF-16 surrogate halves.
    static boolean validText(String text) {
        return text != null && text.codePoints().noneMatch(c ->
            c == 0 || (c >= Character.MIN_SURROGATE && c <= Character.MAX_SURROGATE));
    }

    static String nickname(String text) {
        require(validText(text), "INVALID_NICKNAME", "nickname");
        return text.strip();
    }

    static String description(String text) {
        require(validText(text) && text.codePointCount(0, text.length()) <= 400,
            "INVALID_DESCRIPTION", "description");
        return text.strip();
    }

    Tasks tasks(Tasks value) {
        require(value != null && contains(rules.get("tasks"), value.primary()), "INVALID_TASK", "tasks.primary");
        var additional = value.additional() == null ? List.<String>of() : value.additional();
        var seen = new HashSet<String>();
        seen.add(value.primary());
        for (String task : additional)
            require(contains(rules.get("tasks"), task) && seen.add(task), "INVALID_TASK", "tasks.additional");
        return new Tasks(value.primary(), additional);
    }

    Map<String,Object> document(Publication p, String status) {
        if ("artillery".equals(p.unit())) {
            validateRoles(p, "rocket-artillery");
            validateRoles(p, "howitzer");
        } else {
            validateRoles(p, p.unit());
        }
        var commander = officers.get(p.commander().officer());
        var adjutant = officers.get(p.adjutant().officer());
        var result = new LinkedHashMap<String,Object>();
        result.put("unit", p.unit());
        result.put("commander", p.commander()); result.put("adjutant", p.adjutant());
        result.put("tasks", tasks(p.tasks())); result.put("status", status);
        result.put("tier", commander.path("specialBar").asBoolean() || adjutant.path("specialBar").asBoolean() ? "P2W" : "F2P");
        if (p.nickname()!=null) {
            var text=nickname(p.nickname());
            if (!text.isEmpty()) result.put("nickname",text);
        }
        if (p.description()!=null) {
            var text=description(p.description());
            if (!text.isEmpty()) result.put("description",text);
        }
        var now = java.time.Instant.now().toString();
        result.put("createdAt",now); result.put("updatedAt",now);
        return result;
    }

    private void validateRoles(Publication p, String unitId) {
        var unit = unitId == null ? null : rules.get("units").get(unitId);
        require(unit != null,"UNKNOWN_UNIT","unit");
        var usedSkills = new HashSet<String>();
        role("commander", p.commander(), unit, usedSkills, false);
        var donor = p.adjutant() == null ? null : officers.get(p.adjutant().officer());
        boolean donated = false;
        if (donor != null) {
            for (var key : List.of("skills", "enhancedSkills"))
                for (var slot : donor.path(key)) for (var id : slot)
                    if (usedSkills.contains(id.asString())) donated = true;
        }
        role("adjutant", p.adjutant(), unit, usedSkills, donated);
        require(!p.commander().officer().equals(p.adjutant().officer()), "REPEATED_OFFICER","adjutant.officer");
        require(!p.commander().item().equals(p.adjutant().item()), "REPEATED_ITEM","adjutant.item");
    }

    private void role(String name, Role role, JsonNode unit, Set<String> usedSkills, boolean donated) {
        require(role != null,"MISSING_ROLE",name);
        var category = unit.get("category").asString();
        var officer = officers.get(role.officer());
        require(officer != null && category.equals(officer.get("category").asString()) &&
            contains(unit.get("specializations"), officer.get("specialization").asString()),"INCOMPATIBLE_OFFICER",name+".officer");
        var item = role.item()==null ? null : rules.get("items").get(role.item());
        require(item != null && category.equals(item.get("category").asString()),"INCOMPATIBLE_ITEM",name+".item");
        var field = name+".skills";
        require(role.skills()!=null && role.skills().size()==(donated ? 0 : category.equals("naval") ? 1 : 2),"SKILL_COUNT",field);
        var groups = new HashSet<String>();
        for (var id : role.skills()) {
            var s = skills.get(id);
            require(s != null && s.get("additionalEligible").asBoolean(),"INVALID_ADDITIONAL_SKILL",field);
            require(skillCategories.getOrDefault(id,Set.of()).contains(category) && matchesUnit(s,unit),
                "INCOMPATIBLE_SKILL",field);
            var group = s.get("additionalGroup").asString();
            require(!name.equals("adjutant") || !group.equals("action"),"ACTION_ON_ADJUTANT",field);
            require(usedSkills.add(id),"REPEATED_SKILL",field);
            require(groups.add(group),"REPEATED_GROUP",field);
        }
    }

    void validateAnalog(String a,String b) {
        require(!a.equals(b),"REPEATED_SKILL","skills");
        for (var id : List.of(a,b)) {
            var s=skills.get(id);
            require(s!=null && s.get("additionalEligible").asBoolean(),"INVALID_ADDITIONAL_SKILL","skills");
        }
    }
    private boolean matchesUnit(JsonNode skill, JsonNode unit) {
        var labels=skill.get("applicableUnits");
        if(labels.isEmpty() || contains(labels,unit.get("clientLabel").asString())) return true;
        for(var label:unit.path("relatedClientLabels")) if(contains(labels,label.asString())) return true;
        return false;
    }
}
