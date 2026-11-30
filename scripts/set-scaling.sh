#!/usr/bin/env bash
# Switches the backend services between autoscaling and a fixed number of
# replicas, for comparing the two in the experiments.
#
#   scripts/set-scaling.sh fixed 1    # remove the HPAs, run 1 replica per backend service
#   scripts/set-scaling.sh hpa        # restore the HPAs from the deployed manifests
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SERVICES="user-service content-service exam-service commerce-service"

case "${1:-}" in
  fixed)
    REPLICAS="${2:?usage: $0 fixed <replicas>}"
    kubectl -n kitapp delete hpa --all --ignore-not-found
    # shellcheck disable=SC2086
    for s in $SERVICES; do kubectl -n kitapp scale "deployment/$s" --replicas="$REPLICAS"; done
    for s in $SERVICES; do kubectl -n kitapp rollout status "deployment/$s" --timeout=10m; done
    ;;
  hpa)
    if [ ! -f .build/k8s/kustomization.yaml ]; then
      echo "No overlay in .build/k8s: run scripts/deploy.sh first." >&2
      exit 1
    fi
    kubectl apply -k .build/k8s
    # Start the comparison from the same state: one replica each, the HPA scales from there.
    for s in $SERVICES; do kubectl -n kitapp scale "deployment/$s" --replicas=1; done
    ;;
  *)
    echo "Usage: $0 fixed <replicas> | hpa" >&2
    exit 1
    ;;
esac

kubectl -n kitapp get deployments,hpa
