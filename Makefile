# Kitapp on GCP: every step of the deployment and the experiments.
# Run `make` to list the targets. The scripts they call are in scripts/.

PYTHON ?= python3
TF     := terraform -chdir=terraform
export PYTHON

.DEFAULT_GOAL := help
.PHONY: help infra build deploy seed all loadgen-up loadgen-down experiments experiment \
        status results compare pause resume destroy local-up local-seed local-down

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-14s %s\n", $$1, $$2}'

# ---- Deployment -------------------------------------------------------------

infra: ## Create or update the infrastructure (Terraform)
	$(TF) init -input=false
	$(TF) apply

build: ## Build all images on Cloud Build and push them
	scripts/build-push.sh

deploy: ## Deploy the application to GKE
	scripts/deploy.sh

seed: ## Admin account, content and 500 students (STUDENTS=n to change)
	scripts/seed.sh gcp

all: infra build deploy seed ## Everything above, in order

# ---- Experiments --------------------------------------------------------------

loadgen-up: ## Create the load-generator VM (the experiments run there)
	$(TF) apply -var locust_vm_enabled=true

loadgen-down: ## Remove the load-generator VM (make results first)
	$(TF) apply -var locust_vm_enabled=false

experiments: ## HPA vs 1 fixed replica under the step load, on the VM (~80 min)
	scripts/experiments.sh start "hpa-step hpa" "fixed1-step fixed-1"

experiment: ## One run: make experiment NAME=u200 [SCALING=hpa|fixed-N|keep] [ARGS="-u 200 -r 10 -t 10m"]
	@test -n "$(NAME)" || (echo "NAME is required, e.g. make experiment NAME=u200" && exit 1)
	scripts/experiments.sh start "$(NAME) $(or $(SCALING),keep) $(ARGS)"

status: ## Progress of the experiments on the VM
	scripts/experiments.sh status

results: ## Download the finished runs, add VM metrics, draw the charts
	scripts/experiments.sh results

compare: ## Compare runs: make compare RUNS="hpa-step fixed1-step" LABELS="HPA Fixed"
	$(PYTHON) locust/analyze.py compare $(addprefix locust/results/,$(RUNS)) \
		--labels $(LABELS) --out locust/results/compare

# ---- Cost control ---------------------------------------------------------------

pause: ## Nodes to 0 and VMs stopped, data kept
	scripts/pause.sh

resume: ## Undo pause
	scripts/resume.sh

destroy: ## Delete everything (database content is lost)
	$(TF) destroy

# ---- Local ----------------------------------------------------------------------

local-up: ## Run everything locally with docker compose (http://localhost:8080)
	cd backend && docker compose up --build -d

local-seed: ## Test data for the local stack
	scripts/seed.sh local

local-down: ## Stop the local stack
	cd backend && docker compose down
