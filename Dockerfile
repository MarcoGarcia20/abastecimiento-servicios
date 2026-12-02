# ==============================================================================
# Stage 1: Compilar Frontend React (Vite) -> /workspace/src/main/resources/static
# ==============================================================================
FROM node:22-alpine AS frontend-build
WORKDIR /workspace/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
ENV NODE_OPTIONS="--max-old-space-size=1024"
RUN npm run build

# ==============================================================================
# Stage 2: Empaquetar Backend Spring Boot (Java 17 + Maven)
# ==============================================================================
FROM maven:3.9.9-eclipse-temurin-17-alpine AS backend-build
WORKDIR /workspace

COPY pom.xml ./
RUN mvn -B -q dependency:go-offline

COPY src ./src
COPY --from=frontend-build /workspace/src/main/resources/static ./src/main/resources/static
RUN mvn -B package -DskipTests

# ==============================================================================
# Stage 3: Imagen final liviana optimizada para Render Free Tier (512 MB RAM)
# ==============================================================================
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

COPY --from=backend-build /workspace/target/abastecimiento-servicios-*.jar /app/app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-Djava.awt.headless=true", "-Xms128m", "-Xmx340m", "-Djava.security.egd=file:/dev/./urandom", "-jar", "/app/app.jar"]
