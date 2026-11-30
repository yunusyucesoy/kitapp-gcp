# syntax=docker/dockerfile:1
# One Dockerfile for every backend microservice:
#   docker build --build-arg SERVICE=user-service -t user-service .
ARG SERVICE=user-service

# ---- Build stage ----
FROM maven:3.9-eclipse-temurin-21 AS build
ARG SERVICE
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -pl ${SERVICE} -am package -DskipTests

# ---- Runtime stage ----
FROM eclipse-temurin:21-jre-alpine
ARG SERVICE
WORKDIR /app
RUN addgroup -S spring && adduser -S spring -G spring \
    && mkdir -p /app/uploads && chown spring:spring /app/uploads
COPY --from=build /app/${SERVICE}/target/${SERVICE}.jar app.jar
USER spring:spring
EXPOSE 8080
# Size the heap from the container memory limit (Kubernetes resources.limits.memory)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
