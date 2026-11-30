#!/usr/bin/env bash
# Stops the expensive parts between work sessions without losing data:
# GKE nodes go to 0 and the VMs are stopped. The cluster, its workloads, the
# database disk and the load balancer stay (only disks, the static IP and the
# forwarding rule are billed while paused). Undo with scripts/resume.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ZONE="$(terraform -chdir=terraform output -raw zone)"

# Autoscaling first, otherwise the pending pods bring the nodes back.
echo "==> Scaling the GKE node pool to 0"
gcloud container clusters update kitapp-gke --node-pool main-pool --no-enable-autoscaling --zone "$ZONE" --quiet
gcloud container clusters resize kitapp-gke --node-pool main-pool --num-nodes 0 --zone "$ZONE" --quiet

echo "==> Stopping the VMs"
for vm in kitapp-db kitapp-locust; do
  if gcloud compute instances describe "$vm" --zone "$ZONE" >/dev/null 2>&1; then
    gcloud compute instances stop "$vm" --zone "$ZONE" --quiet
  fi
done

echo "==> Paused. Resume with scripts/resume.sh"
