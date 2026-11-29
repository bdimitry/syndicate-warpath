FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY backend/pom.xml backend/pom.xml
COPY backend/src/main backend/src/main
COPY public/catalog/*.json public/catalog/
RUN mvn -B -ntp -f backend/pom.xml -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
COPY backend/supabase-prod-ca.crt /tmp/supabase-prod-ca.crt
RUN keytool -importcert -noprompt -cacerts -storepass changeit -alias supabase-prod-ca -file /tmp/supabase-prod-ca.crt
WORKDIR /app
COPY --from=build /workspace/backend/target/builds-api-*.jar app.jar
USER 10001
ENTRYPOINT ["java","-XX:MaxRAMPercentage=65","-jar","app.jar"]
