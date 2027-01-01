FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY backend/pom.xml backend/pom.xml
COPY backend/src/main backend/src/main
COPY public/catalog/*.json public/catalog/
COPY backend/local/zoya-render.sql /tmp/fixtures.sql
RUN cat /tmp/fixtures.sql >> backend/src/main/resources/db/zoya.sql && mvn -B -ntp -f backend/pom.xml -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/backend/target/builds-api-*.jar app.jar
USER 10001
ENTRYPOINT ["sh","-ec","export DATABASE_JDBC_URL=jdbc:postgresql://${TEST_DATABASE_URL##*@}; unset TEST_DATABASE_URL; exec java -XX:MaxRAMPercentage=57 -XX:ActiveProcessorCount=2 -jar app.jar"]
