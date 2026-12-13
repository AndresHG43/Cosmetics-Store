# Cosmetic store 

## Steps for Execute in Linux

1. **Environment & configuration files**:
   - Copy `.env.docker.example` to `.env` (and `.env.example` if needed) and fill in the database credentials (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`):
     ```bash
     cp .env.docker.example .env
     ```
     - It's recommended that the root password variable be different from that of the read user.
   - Copy `application.example.yaml` to `application.yaml` in `cosmetic/src/main/resources/` and replace the username/password fields with your `POSTGRES_READ_USER` and `POSTGRES_READ_PASSWORD` values if running locally outside Docker.
2. **Create the RSA keys (PKCS#8 PEM format) for JWT encryption/signing**:
   - Generate the private key in PKCS#8 format:
     ```bash
     openssl genpkey -algorithm RSA -out private_key.pem -pkeyopt rsa_keygen_bits:2048
     ```
   - Extract the public key in X.509 format:
     ```bash
     openssl rsa -pubout -in private_key.pem -out public_key.pem
     ```
   - Copy both files (`private_key.pem` and `public_key.pem`) into `cosmetic/src/main/resources/keys/`.
3. **Build the backend JAR**:
   ```bash
   cd cosmetic && ./gradlew bootJar && cd ..
   ```
4. **Build and start all services with Docker Compose**:
   ```bash
   docker compose pull
   docker compose up -d --build
   ```
   - `postgre` starts first and passes its `pg_isready` healthcheck.
   - `cosmetic` (backend on port `8080`) waits for `postgre` to be healthy, connects using `SPRING_DATASOURCE_URL=jdbc:postgresql://postgre:5432/${POSTGRES_DB}`, and configures CORS via `APP_CORS`.
   - `node` (Angular + Nginx frontend on `http://localhost:4200/`) waits for both `postgre` and `cosmetic` to be healthy.
5. **First-time database & initial user setup** (if starting with an empty database):
   - Run `./initDataBase.sh` and `./InitUserDb.sh`.
   - Generate an encrypted password with the `generate-password` endpoint in `AuthController` and add it to `data.sql` along with your first user's credentials.
   - Run `./insertData.sh`.
   - *(Optional, if running the backend directly without Docker)*: run `./executeApp.sh`.

## Steps for Execute in Windows

1. **Environment & configuration files**:
   - Copy `.env.docker.example` to `.env` (and `.env.example` if needed) and fill in the database credentials (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`):
     ```cmd
     copy .env.docker.example .env
     ```
     - It's recommended that the root password variable be different from that of the read user.
   - Copy `application.example.yaml` to `application.yaml` in `cosmetic/src/main/resources/` and replace the username/password fields with your `POSTGRES_READ_USER` and `POSTGRES_READ_PASSWORD` values if running locally outside Docker.
2. **Create the RSA keys (PKCS#8 PEM format) for JWT encryption/signing**:
   - Generate the private key in PKCS#8 format:
     ```cmd
     openssl genpkey -algorithm RSA -out private_key.pem -pkeyopt rsa_keygen_bits:2048
     ```
   - Extract the public key in X.509 format:
     ```cmd
     openssl rsa -pubout -in private_key.pem -out public_key.pem
     ```
   - Copy both files (`private_key.pem` and `public_key.pem`) into `cosmetic/src/main/resources/keys/`.
3. **Build the backend JAR**:
   ```powershell
   cd cosmetic
   .\gradlew.bat bootJar
   cd ..
   ```
4. **Build and start all services with Docker Compose**:
   ```powershell
   docker compose pull
   docker compose up -d --build
   ```
   - `postgre` starts first and passes its `pg_isready` healthcheck.
   - `cosmetic` (backend on port `8080`) waits for `postgre` to be healthy, connects using `SPRING_DATASOURCE_URL=jdbc:postgresql://postgre:5432/${POSTGRES_DB}`, and configures CORS via `APP_CORS`.
   - `node` (Angular + Nginx frontend on `http://localhost:4200/`) waits for both `postgre` and `cosmetic` to be healthy.
5. **First-time database & initial user setup** (if starting with an empty database):
   - Run `initDataBase.bat` and `InitUserDb.bat`.
   - Generate an encrypted password with the `generate-password` endpoint in `AuthController` and add it to `data.sql` along with your first user's credentials.
   - Run `insertData.bat`.
   - *(Optional, if running the backend directly without Docker)*: run `executeApp.bat`.

## CSRF Protection

This API uses Spring Security's CSRF protection with a cookie-based strategy compatible with both browser front-ends and JWT-authenticated API clients.

### How CSRF works in this API

| Client type | How to authenticate |
|-------------|---------------------|
| **Authentication endpoints** (`/auth/**`) | No CSRF token required. These endpoints issue JWT tokens and are exempt from CSRF. |
| **Browser / SPA clients** | Must include the `X-XSRF-TOKEN` header on every `POST`, `PUT`, `DELETE`, or `PATCH` request. The token value is provided in the `XSRF-TOKEN` cookie returned by the server. |
| **Mobile / external API clients** | Only send the `Authorization: Bearer <token>` header. CSRF does not affect non-browser clients. |

### Getting the CSRF token (SPA / browser)

1. Make any `GET` request to the API (e.g., `GET /cosmetic/api/products`). The server will set the `XSRF-TOKEN` cookie automatically.
2. Read the cookie value in JavaScript:
   ```javascript
   function getCookie(name) {
     return document.cookie.split('; ')
       .find(row => row.startsWith(name + '='))
       ?.split('=')[1];
   }
   const csrfToken = getCookie('XSRF-TOKEN');
   ```
3. Send it as a header on every state-changing request:
   ```javascript
   fetch('/cosmetic/api/products', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       'Authorization': 'Bearer <your-jwt>',
       'X-XSRF-TOKEN': csrfToken
     },
     body: JSON.stringify({ ... })
   });
   ```

### Testing with Postman

1. Make a `GET` request to any protected endpoint — Postman will store the `XSRF-TOKEN` cookie automatically.
2. Add a **Pre-request Script** to read and forward it:
   ```javascript
   const xsrf = pm.cookies.get('XSRF-TOKEN');
   if (xsrf) pm.request.headers.add({ key: 'X-XSRF-TOKEN', value: xsrf });
   ```
3. All subsequent `POST/PUT/DELETE` requests will include the CSRF token automatically.

> **Note for SonarQube:** CSRF is *not* disabled. The `@SuppressWarnings("java:S4502")` annotation on `securityFilterChain` in `SecurityConfig.java` is used because the CSRF strategy is explicit and intentional — it uses `CookieCsrfTokenRepository` and exempts only the stateless token-issuance endpoints (`/auth/**`).

### About Application 
- JDK 25
- PostgreSQL 18.6
- SpringBoot 4.1.1

### Useful commands 
- `docker compose down -v --rmi all --remove-orphans` for completly drop of the containers
- `docker compose build --no-cache` for build from scratch the images
