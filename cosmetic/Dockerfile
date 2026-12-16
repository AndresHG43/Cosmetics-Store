# --- Stage 1: Build the Spring Boot Application ---
FROM amazoncorretto:25-alpine3.24-jdk AS builder

WORKDIR /app

COPY gradlew .
COPY gradle gradle
COPY build.gradle settings.gradle ./
COPY src src

ENV TZ=America/El_Salvador

RUN chmod +x gradlew && \
    ./gradlew clean build --no-daemon \
    -Djava.net.preferIPv4Stack=true

# --- Stage 2: Run the Application ---
FROM amazoncorretto:25-alpine3.24-jdk

WORKDIR /app

RUN mkdir -p /app/data

COPY --from=builder /app/build/libs/cosmetic-1.0.0.jar ./application.jar

EXPOSE 8080

CMD ["java", "-Duser.timezone=America/El_Salvador", "-Djava.io.tmpdir=/app/data", "-jar", "application.jar"]
