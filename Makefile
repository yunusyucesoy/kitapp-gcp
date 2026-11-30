# Kitapp on GCP: every step of the deployment and the experiments.
# Run `make` to list the targets. The scripts they call are in scripts/.

PYTHON ?= python3
TF     := terraform -chdir=terraform
export PYTHON

.DEFAULT_GOAL := help
.PHONY: help infra build deploy seed all loadgen-up loadgen-down experiment compare \
        scaling-hpa scaling-fixed pause resume destroy local-up local-seed local-down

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

loadgen-up: ## Create the Locust load-generator VM
	$(TF) apply -var locust_vm_enabled=true

loadgen-down: ## Remove the load-generator VM
	$(TF) apply -var locust_vm_enabled=false

experiment: ## Run an experiment: make experiment NAME=hpa-step [ARGS="-u 200 -r 10 -t 10m"]
	@test -n "$(NAME)" || (echo "NAME is required, e.g. make experiment NAME=hpa-step" && exit 1)
	scripts/run-experiment.sh $(NAME) $(ARGS)

compare: ## Compare runs: make compare RUNS="hpa-step fixed1-step" LABELS="HPA Fixed"
	$(PYTHON) locust/analyze.py compare $(addprefix locust/results/,$(RUNS)) \
		--labels $(LABELS) --out locust/results/compare

scaling-hpa: ## Autoscaling on (HPA)
	scripts/set-scaling.sh hpa

scaling-fixed: ## Autoscaling off: make scaling-fixed REPLICAS=1
	scripts/set-scaling.sh fixed $(or $(REPLICAS),1)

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
