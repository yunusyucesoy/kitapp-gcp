# Kitapp on Google Cloud Platform

CMPE 48A Cloud Computing term project: a cloud-native deployment of **Kitapp**, an
educational application where students solve book-based tests and track their results,
on Google Cloud Platform.

The application code comes from an existing project; the cloud architecture, the changes
needed to run it as multiple replicas, and the deployment are the work of this project.

## Architecture

The backend is split into four Spring Boot microservices that share a common module
and a PostgreSQL database.

| Component | GCP service | Role |
|---|---|---|
| **user-service** | GKE Deployment + HPA | Registration, login (issues JWTs), profiles, parents, classrooms, user admin, feedback. Runs the database migrations. |
| **content-service** | GKE Deployment + HPA | Book store and library, book codes, reviews, publishers, topics, tests, questions, daily questions, files, content admin. Read-heavy. |
| **exam-service** | GKE Deployment + HPA | Test result submission, statistics, notes. Write-heavy. |
| **commerce-service** | GKE Deployment + HPA | Cart, checkout, purchases, discount codes. |
| Admin panel | GKE Deployment | React single-page app served by Nginx |
| Database + shared state | **Compute Engine VM** | PostgreSQL 16 and Redis, reachable only from the VPC |
| Email delivery | **Pub/Sub + Cloud Functions** | user-service publishes email jobs, the function sends them |
| File storage | Cloud Storage | Book covers, question images |
| Images | Artifact Registry | Service and admin-panel container images |
| Load testing | Locust | Simulated student traffic against the API |

### Request routing

A single entry point (GKE Ingress on GCP, the `gateway` Nginx container locally) routes by path,
so clients use one host and the API paths are unchanged:

| Path prefix | Service |
|---|---|
| `/api/users`, `/api/profile`, `/api/parent`, `/api/feedback`, `/api/student/`, `/api/teacher/`, `/api/admin/users` | user-service |
| `/api/books`, `/api/topics`, `/api/tests`, `/api/questions`, `/api/daily-questions`, `/api/files`, `/api/publishers`, other `/api/admin/` | content-service |
| `/api/test-results`, `/api/v1/notes` | exam-service |
| `/api/cart`, `/api/purchases`, `/api/admin/purchases`, `/api/admin/discount-codes` | commerce-service |
| `/` | admin panel |

### Service interaction

- **Authentication**: only user-service issues tokens. Every service validates JWTs locally with
  the shared signing key, and checks the shared Redis blacklist, so a logout in user-service is
  immediately rejected by all other services. No synchronous service-to-service calls are needed.
- **Data**: shared-database pattern. Each service only writes the tables of its own domain.
  The domain model is strongly connected (e.g. a student profile is referenced by carts,
  purchases and test results), so separate databases would require rewriting most entity
  relations; this is a deliberate trade-off. Only user-service runs Flyway migrations.
- **Asynchronous work**: email jobs go through Pub/Sub to a Cloud Function.

## Repository layout

| Path | Content |
|---|---|
| `backend/common/` | Shared module: entities, repositories, DTOs, security (JWT), configuration, storage, Redis helpers, email dispatcher |
| `backend/user-service/` | user-service controllers and services |
| `backend/content-service/` | content-service controllers and services |
| `backend/exam-service/` | exam-service controllers, services and nightly job |
| `backend/commerce-service/` | commerce-service controllers and services |
| `backend/Dockerfile` | One Dockerfile for all services (`--build-arg SERVICE=...`) |
| `backend/gateway/` | Local Nginx gateway reproducing the Ingress routing |
| `admin-panel/` | React + TypeScript (Vite) admin panel, Dockerfile, Nginx config |
| `functions/email-sender/` | Pub/Sub-triggered Cloud Function (Python 3.12) |

Kubernetes manifests, Terraform files and Locust scripts are added in the next stages.

## Changes made for the cloud deployment

The backend was adapted so that it can run as several Kubernetes replicas and be load tested freely:

- **Removed rate limiting**: all request throttling (Bucket4j filter, `@RateLimit` annotations)
  was removed so that Locust traffic, which originates from a few IP addresses, is never throttled.
- **Removed AI features**: question chat, voice chat and AI question analysis called the paid
  OpenAI API. They are not part of this project and were removed together with their daily
  usage limit and temporary audio cleanup job. Question hints/solutions are entered manually
  or through bulk import.
- **Redis-backed token blacklist** (`TokenBlacklistService`): a logout on one pod is
  immediately effective on every pod; entries expire with the token.
- **Scheduler locks** (`SchedulerLockService`): the nightly job (exam-service) runs on one replica only.
- **Email via Pub/Sub** (`EmailDispatcher`): the backend publishes email jobs instead of
  talking to SMTP; `functions/email-sender` delivers them.
- **Kubernetes readiness**: liveness/readiness probe endpoints
  (`/actuator/health/liveness`, `/actuator/health/readiness`), graceful shutdown; SMTP
  availability no longer affects pod health.

With `REDIS_ENABLED=false` and `EMAIL_TRANSPORT=smtp` the backend runs as a single
instance without Redis or Pub/Sub (local development).

## Configuration

Backend environment variables (see `backend/.env.example`):

| Variable | Description |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL connection |
| `JWT_SECRET` | JWT signing key |
| `REDIS_ENABLED`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Shared state |
| `EMAIL_TRANSPORT` | `smtp` or `pubsub` |
| `GCP_PROJECT_ID`, `EMAIL_TOPIC` | Pub/Sub topic for email jobs |
| `DO_SPACES_*` | S3-compatible storage; on GCP `storage.googleapis.com` with HMAC keys |

## Running locally

```bash
# All services + PostgreSQL + Redis + admin panel + gateway
cd backend
docker compose up --build
# -> http://localhost:8080        admin panel
# -> http://localhost:8080/api/... API (routed to the right service)

# Build a single service image
docker build --build-arg SERVICE=content-service -t content-service backend

# Build / test all modules
cd backend && ./mvnw package

# Email function tests
cd functions/email-sender
pip install -r requirements.txt pytest
pytest
```
