# syntax=docker/dockerfile:1

FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /build

COPY pom.xml ./pom.xml
COPY ruoyi-admin/pom.xml ./ruoyi-admin/pom.xml
COPY ruoyi-app/pom.xml ./ruoyi-app/pom.xml
COPY ruoyi-common/pom.xml ./ruoyi-common/pom.xml
COPY ruoyi-framework/pom.xml ./ruoyi-framework/pom.xml
COPY ruoyi-generator/pom.xml ./ruoyi-generator/pom.xml
COPY ruoyi-quartz/pom.xml ./ruoyi-quartz/pom.xml
COPY ruoyi-system/pom.xml ./ruoyi-system/pom.xml

COPY . .
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app

# fontconfig/fonts-dejavu-core ensure Kaptcha AWT rendering works on Linux; curl supports healthcheck.
RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core curl \
    && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /app/logs /app/uploadPath

COPY --from=builder /build/ruoyi-admin/target/ruoyi-admin.jar /app/app.jar

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java -Djava.awt.headless=true ${JAVA_OPTS:-} -jar /app/app.jar"]
