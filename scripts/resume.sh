#!/usr/bin/env bash
# Undoes scripts/pause.sh: starts the database VM, brings the nodes back and
# waits until every service is ready again.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ZONE="$(terraform -chdir=terraform output -raw zone)"

echo "==> Starting the database VM"
gcloud compute instances start kitapp-db --zone "$ZONE" --quiet

# Terraform restores the node pool with its autoscaling settings (3-4 nodes).
echo "==> Restoring the GKE node pool"
gcloud container clusters resize kitapp-gke --node-pool main-pool --num-nodes 3 --zone "$ZONE" --quiet
terraform -chdir=terraform apply

echo "==> Waiting for the services"
gcloud container clusters get-credentials kitapp-gke --zone "$ZONE" >/dev/null
kubectl -n kitapp wait --for=condition=Available deployment --all --timeout=15m
kubectl -n kitapp get pods

echo "==> Resumed: http://$(terraform -chdir=terraform output -raw ingress_ip)"
