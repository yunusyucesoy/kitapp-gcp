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
| `terraform/` | Infrastructure as Code: VPC, Cloud NAT, firewall, GKE cluster, database VM, Artifact Registry, Cloud Storage, Pub/Sub, Cloud Function, service accounts, optional load-generator VM |
| `k8s/` | Kubernetes manifests (Kustomize base): Deployments, Services, HPAs, Ingress, BackendConfigs |
| `cloudbuild.yaml` | Builds all images on Cloud Build |
| `scripts/build-push.sh` | Builds and pushes the images |
| `scripts/deploy.sh` | Generates the environment overlay from Terraform outputs and deploys to GKE |
| `scripts/create-admin.sh` | Creates the first SUPER_ADMIN account |
| `scripts/db-sql.sh` | Runs SQL on the database (local container or the GCP VM over IAP) |
| `locust/` | Seed script, Locust scenario and step load profile |

## Deploying on GCP

Prerequisites: `gcloud`, `terraform` (>= 1.6), `kubectl`, `gke-gcloud-auth-plugin`, a GCP project with billing.

```bash
# 0. Authenticate
gcloud auth login
gcloud auth application-default login
gcloud config set project <PROJECT_ID>

# 1. Infrastructure (~15 min)
cd terraform
cp terraform.tfvars.example terraform.tfvars   # set project_id
terraform init
terraform apply
cd ..

# 2. Build and push the images on Cloud Build (~10 min)
scripts/build-push.sh

# 3. Deploy to GKE: user-service first (database migrations), then the rest
scripts/deploy.sh
# -> http://<ingress_ip>   (terraform -chdir=terraform output ingress_ip)
```

Useful commands:

```bash
kubectl -n kitapp get pods,hpa              # pods and autoscalers
kubectl -n kitapp logs deploy/user-service  # service logs
gcloud functions logs read email-sender --region us-central1   # email function
gcloud compute ssh kitapp-db --zone us-central1-a --tunnel-through-iap   # database VM
```

Saving credit between work sessions:

```bash
terraform -chdir=terraform destroy   # remove everything (database content is lost)
# or keep the database and stop only the expensive parts
# (autoscaling must be disabled first, otherwise pending pods bring the nodes back):
gcloud container clusters update kitapp-gke --node-pool main-pool --no-enable-autoscaling --zone us-central1-a
gcloud container clusters resize kitapp-gke --node-pool main-pool --num-nodes 0 --zone us-central1-a --quiet
gcloud compute instances stop kitapp-db --zone us-central1-a
# resume: start the VM, then `terraform apply` restores the node pool and its autoscaling
gcloud compute instances start kitapp-db --zone us-central1-a
terraform -chdir=terraform apply
```

## Load testing

The scripts in `locust/` work the same way against the local stack (`local`, `http://localhost:8080`)
and the GKE deployment (`gcp`, `http://<ingress_ip>`).

```bash
pip install -r locust/requirements.txt
TARGET=gcp                                   # or local
HOST=http://$(terraform -chdir=terraform output -raw ingress_ip)   # or http://localhost:8080

# 1. First admin account (the API cannot create admins)
ADMIN_PASSWORD='<Strong!Pass1>' scripts/create-admin.sh $TARGET

# 2. Content (8 books x 3 topics x 2 tests x 10 questions) and 500 student accounts
python locust/seed.py --host $HOST --admin-user kitapp_admin --admin-password '<Strong!Pass1>' --students 500
scripts/db-sql.sh $TARGET < locust/verify-users.sql   # checkout requires a verified email

# 3a. Interactive (web UI on http://localhost:8089)
locust -f locust/locustfile.py --host $HOST

# 3b. Fixed load, headless
locust -f locust/locustfile.py --host $HOST --headless -u 200 -r 10 -t 10m --csv locust/results/u200 --csv-full-history

# 3c. Step load for the autoscaling experiment: 50 -> 100 -> 200 -> 300 -> 400 users,
#     5 minutes each, then 10 minutes at 20 users to observe the scale-down
locust -f locust/locustfile.py,locust/shapes.py --host $HOST --headless --csv locust/results/step --csv-full-history
```

**Scenario.** Each simulated user is a student with its own account (a new login ends the
previous session of an account, so accounts are never shared between running users).
After logging in, it opens the home screen (profile, library) and then repeats weighted
tasks with 1–5 s think time:

| Task | Weight | Requests | Services |
|---|---|---|---|
| Browse the store | 4 | store page, book detail, reviews | content |
| Open the library | 3 | library, topics of a book, tests of a topic | content |
| Solve a test | 4 | test, its questions, submit answers (70% correct) | content, exam |
| View progress | 2 | statistics, past results, profile statistics | exam, user |
| Buy a book | 1 | cart, add a paid book, checkout | commerce |

Step profile settings: `KITAPP_STEPS`, `KITAPP_STEP_SECONDS`, `KITAPP_SPAWN_RATE`,
`KITAPP_COOLDOWN`, `KITAPP_COOLDOWN_USERS` (see `locust/shapes.py`).
Seed at least as many students as the maximum number of Locust users.

### Experiments

`scripts/run-experiment.sh` runs Locust and collects everything needed for the report.

The load is generated from a separate VM in the same region (outside the cluster), so that the
measurements are not distorted by a home internet connection (~150-200 ms round trip to
us-central1) or by the load generator sharing CPU with the pods under test. The VM reaches the
application through the public load balancer, like real users. It exists only during experiments:

```bash
terraform -chdir=terraform apply -var locust_vm_enabled=true   # e2-standard-4, Locust with 3 processes
# ... experiments below (run-experiment.sh uses the VM automatically; LOCAL_LOCUST=1 to run locally)
terraform -chdir=terraform apply                                # remove the VM again
```

```bash
# Autoscaling under a step load
scripts/set-scaling.sh hpa
scripts/run-experiment.sh hpa-step

# Same load with autoscaling disabled (1 replica per service)
scripts/set-scaling.sh fixed 1
scripts/run-experiment.sh fixed1-step
scripts/set-scaling.sh hpa

# Fixed load levels
scripts/run-experiment.sh u200 -u 200 -r 10 -t 10m

# Compare runs
python locust/analyze.py compare locust/results/hpa-step locust/results/fixed1-step \
  --labels "HPA (1-5 replicas)" "Fixed (1 replica)" --out locust/results/compare
```

| Output (`locust/results/<name>/`) | Source |
|---|---|
| `locust_stats*.csv`, `locust_failures.csv` | Locust: requests/s, response-time percentiles, errors |
| `pods.csv` | `metrics_recorder.py`: replicas (current/desired/ready), HPA CPU utilisation, pod CPU and memory, every 15 s |
| `nodes.csv` | `metrics_recorder.py`: node count, node CPU/memory, pending pods |
| `vm.csv` | `fetch_vm_metrics.py`: database VM CPU and memory from Cloud Monitoring |
| `charts/timeline.png` | users, throughput, latency, errors, replicas, CPU, nodes and VM CPU on one time axis |
| `charts/endpoints.png` | median and 95th percentile response time per endpoint |
| `steps.csv`, `steps.md` | one row per load level (the first quarter of each level is excluded as warm-up) |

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
