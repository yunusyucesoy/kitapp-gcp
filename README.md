# Kitapp on Google Cloud Platform

CMPE 48A Cloud Computing term project: a cloud-native deployment of **Kitapp**, an
educational application where students solve book-based tests and track their results,
on Google Cloud Platform.

The application code comes from an existing project; the cloud architecture, the changes
needed to run it as multiple replicas, and the deployment are the work of this project.

## Architecture

![Cloud architecture](docs/architecture.svg)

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
| `Makefile` | Entry point for every deployment and experiment step (`make` lists them) |
| `terraform/` | Infrastructure as Code: network, GKE, database VM, storage, Pub/Sub, Cloud Function, service accounts (`iam.tf`), optional load-generator VM |
| `k8s/` | Kubernetes manifests (Kustomize base): Deployments, Services, HPAs, Ingress, BackendConfigs |
| `cloudbuild.yaml` | Builds all images on Cloud Build |
| `scripts/` | `build-push.sh`, `deploy.sh`, `seed.sh`, `experiments.sh`, `pause.sh`, `resume.sh`, `db-sql.sh` |
| `locust/` | Seed script, Locust scenario, step load profile, experiment runner for the VM, metrics recorder, analysis, raw results (`locust/results/`) |
| `docs/` | Architecture diagram and the charts of the report |

## Deploying on GCP

Prerequisites: `gcloud`, `terraform` (>= 1.6), `kubectl`, `gke-gcloud-auth-plugin`, `make`,
Python 3 with `pip install -r locust/requirements.txt`, and a GCP project with billing.

```bash
gcloud auth login
gcloud auth application-default login
gcloud config set project <PROJECT_ID>
cp terraform/terraform.tfvars.example terraform/terraform.tfvars   # set project_id

make infra    # infrastructure with Terraform (~15 min)
make build    # images on Cloud Build (~2 min)
make deploy   # GKE: user-service first (database migrations), then the rest (~10 min)
make seed     # admin account, 8 books / 480 questions, 500 student accounts (~5 min)
# -> http://<ingress_ip>   (terraform -chdir=terraform output ingress_ip)
#    admin panel user kitapp_admin, password in .build/admin-password
```

`make all` runs the four steps in order. Saving credit between work sessions:

```bash
make pause     # nodes to 0, VMs stopped; data and load balancer kept
make resume    # back in ~10 min
make destroy   # remove everything (database content is lost)
```

Useful commands:

```bash
kubectl -n kitapp get pods,hpa              # pods and autoscalers
kubectl -n kitapp logs deploy/user-service  # service logs
gcloud functions logs read email-sender --region us-central1   # email function
gcloud compute ssh kitapp-db --zone us-central1-a --tunnel-through-iap   # database VM
```

## Load testing

The test data comes from `make seed` (or `make local-seed` for the docker compose stack).
Locust can also be run directly:

```bash
HOST=http://$(terraform -chdir=terraform output -raw ingress_ip)   # or http://localhost:8080

# Interactive (web UI on http://localhost:8089)
locust -f locust/locustfile.py --host $HOST

# Step load for the autoscaling experiment: 50 -> 100 -> 200 -> 300 -> 400 users,
# 5 minutes each, then 10 minutes at 20 users to observe the scale-down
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

The experiments run entirely on a separate load-generator VM in the same region (outside
the cluster), so that the measurements are not distorted by a home internet connection
(~190 ms round trip from Turkey to us-central1) or by the load generator sharing CPU with the
pods under test. The VM reaches the application through the public load balancer, like real
users. It also switches between autoscaling and fixed replicas and records the cluster state
(its service account may use the GKE API), so the laptop can be turned off while the
experiments run. The VM exists only during the experiments.

```bash
make loadgen-up       # e2-standard-4, Locust with 3 processes
make experiments      # starts on the VM and returns (~80 min):
                      #   hpa-step     step load, HPA on (each service starts from 1 replica)
                      #   fixed1-step  same load, HPAs removed, 1 replica per service
                      #   then the HPAs are restored
make status           # progress
make results          # download finished runs, add database VM metrics, draw charts
make compare RUNS="hpa-step fixed1-step" LABELS="HPA Fixed"
make loadgen-down     # after make results: the runs on the VM are deleted with it

# A single run, e.g. a fixed load level with the current scaling:
make experiment NAME=u200 ARGS="-u 200 -r 10 -t 10m"
make experiment NAME=fixed2-step SCALING=fixed-2
```

Experiment 2 uses a bigger database VM. Set `db_machine_type = "e2-standard-4"` in
`terraform/terraform.tfvars`, run `make loadgen-up` (it also resizes the database VM: the VM restarts,
the data is kept), and repeat the runs:

```bash
scripts/experiments.sh start "warmup-db4 keep -u 50 -r 5 -t 3m" "hpa-step-db4 hpa" "fixed1-step-db4 fixed-1"
```

| Output (`locust/results/<name>/`) | Source |
|---|---|
| `locust_stats*.csv`, `locust_failures.csv` | Locust: requests/s, response-time percentiles, errors |
| `config.txt`, `start`, `end` | What was tested (scaling, HPAs, deployments, nodes, image) and when |
| `pods.csv` | `metrics_recorder.py`: replicas (current/desired/ready), HPA CPU utilisation, pod CPU and memory, every 15 s |
| `nodes.csv` | `metrics_recorder.py`: node count, node CPU/memory, pending pods |
| `vm.csv` | `fetch_vm_metrics.py`: database VM CPU and memory from Cloud Monitoring |
| `charts/timeline.png` | users, throughput, latency, errors, replicas, CPU, nodes and VM CPU on one time axis |
| `charts/endpoints.png` | median and 95th percentile response time per endpoint |
| `steps.csv`, `steps.md` | one row per load level (the first quarter of each level is excluded as warm-up) |

### Results

![HPA and one fixed replica](docs/charts/comparison.png)

At 400 users:

| Database VM | Scaling | Successful req/s | Error rate | Database VM CPU |
|---|---|---|---|---|
| e2-medium | HPA (1-5 pods) | 56 | 0.17 % | 100 % |
| e2-medium | 1 fixed replica | 22 | 80 % | 48 % |
| e2-standard-4 | HPA (1-5 pods) | 108 | 0 % | 100 % |
| e2-standard-4 | 1 fixed replica | 38 | 76 % | 60 % |

- One fixed replica reaches its CPU limit, fails the liveness probe and is restarted; the load
  balancer returns 502 errors until it is back.
- With the HPA the system stays available, but the shared database becomes the bottleneck.

The raw data is in [`locust/results/`](locust/results/README.md). `python locust/report_charts.py`
draws the charts again.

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
| `STORAGE_PROVIDER`, `GCS_BUCKET` | `gcs` on GCP: private Cloud Storage bucket, accessed through Workload Identity (no keys) |

On GKE these values are set by `scripts/deploy.sh` from the Terraform outputs.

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
