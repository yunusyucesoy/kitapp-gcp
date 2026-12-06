#!/usr/bin/env bash
# Runs the load-test experiments on the load-generator VM, so the laptop can be
# turned off while they run (make loadgen-up first).
#
#   scripts/experiments.sh start "hpa-step hpa" "fixed1-step fixed-1"
#   scripts/experiments.sh start "u200 keep -u 200 -r 10 -t 10m"
#   scripts/experiments.sh status
#   scripts/experiments.sh results
#
# start:   one argument per experiment: <name> <scaling> [locust arguments]
#          (scaling: hpa | fixed-<replicas> | keep; no locust arguments = step profile).
#          Copies the scenario to the VM, starts locust/vm-experiments.sh there and returns.
# status:  progress on the VM
# results: downloads the finished runs to locust/results/<name>/, adds the database VM
#          metrics and draws the charts. Run it before make loadgen-down.
#
# Output in locust/results/<name>/:
#   locust_*.csv, locust.log    Locust statistics
#   pods.csv, nodes.csv         replicas, CPU, memory, nodes every 15 s (metrics_recorder.py)
#   vm.csv                      database VM CPU and memory (Cloud Monitoring)
#   config.txt, start, end      what was tested and when
#   charts/, steps.csv/.md      produced by analyze.py
#
# Environment: LOCUST_PROCESSES (default 3), PYTHON (default python3), KITAPP_* (passed to Locust).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PYTHON="${PYTHON:-python3}"
REMOTE_DIR="kitapp-locust"

tf_out() { terraform -chdir=terraform output -raw "$1"; }
ZONE="$(tf_out zone)"
VM="$(tf_out locust_vm_name)"
if [ -z "$VM" ]; then
  echo "No load-generator VM: run make loadgen-up first." >&2
  exit 1
fi
vm_ssh() { gcloud compute ssh "$VM" --zone "$ZONE" --tunnel-through-iap --quiet --command "$1"; }
vm_scp() { gcloud compute scp --zone "$ZONE" --tunnel-through-iap --quiet --recurse "$@"; }

case "${1:-}" in
  start)
    shift
    [ $# -gt 0 ] || { echo "No experiments given." >&2; exit 1; }
    [ -f locust/data/users.csv ] || { echo "locust/data/users.csv missing: run make seed." >&2; exit 1; }
    [ -f .build/k8s/kustomization.yaml ] || { echo "No overlay in .build/k8s: run make deploy." >&2; exit 1; }
    if vm_ssh "pgrep -f '[v]m-experiments.sh'" >/dev/null 2>&1; then
      echo "Experiments are already running on $VM (make status)." >&2
      exit 1
    fi
    for e in "$@"; do
      name="${e%% *}"
      if [ -e "locust/results/$name" ]; then
        echo "locust/results/$name already exists: choose another name." >&2
        exit 1
      fi
    done

    STAGE=".build/experiments"
    rm -rf "$STAGE" && mkdir -p "$STAGE"
    cp locust/locustfile.py locust/shapes.py locust/metrics_recorder.py locust/vm-experiments.sh "$STAGE/"
    cp -R locust/data "$STAGE/"
    printf '%s\n' "$@" > "$STAGE/plan.txt"
    # Only the HPAs of the deployed manifests (no secrets leave the laptop)
    kubectl kustomize .build/k8s | "$PYTHON" -c '
import sys
docs = sys.stdin.read().split("\n---\n")
print("\n---\n".join(d for d in docs if "kind: HorizontalPodAutoscaler" in d))' > "$STAGE/hpa.yaml"
    {
      printf 'HOST=%q\n' "http://$(tf_out ingress_ip)"
      printf 'GET_CREDENTIALS=%q\n' "$(tf_out gke_get_credentials)"
      printf 'PROCESSES=%q\n' "${LOCUST_PROCESSES:-3}"
      printf 'IMAGE_TAG=%q\n' "$(cat .build/image-tag 2>/dev/null || echo unknown)"
      env | grep '^KITAPP_' | while IFS= read -r v; do printf 'export %q\n' "$v"; done || true
    } > "$STAGE/settings.env"

    echo "==> Copying the scenario to $VM"
    vm_ssh "mkdir -p ~/${REMOTE_DIR}/results"
    vm_scp "$STAGE"/* "${VM}:~/${REMOTE_DIR}/"

    echo "==> Checking the cluster access from the VM"
    vm_ssh "bash ~/${REMOTE_DIR}/vm-experiments.sh --check"

    echo "==> Starting"
    vm_ssh "cd ~/${REMOTE_DIR} && nohup bash vm-experiments.sh >> experiments.log 2>&1 < /dev/null &"
    printf '    %s\n' "$@"
    echo "==> Running on $VM; the laptop can be turned off."
    echo "    make status    progress"
    echo "    make results   download and analyse the finished runs"
    ;;

  status)
    vm_ssh "tail -n 15 ~/${REMOTE_DIR}/experiments.log; \
      pgrep -f '[v]m-experiments.sh' >/dev/null && echo '--> running' || echo '--> not running'"
    ;;

  results)
    FINISHED="$(vm_ssh "cd ~/${REMOTE_DIR}/results 2>/dev/null && for d in */; do [ -f \"\$d/end\" ] && echo \"\${d%/}\"; done" || true)"
    if [ -z "$FINISHED" ]; then
      echo "No finished runs on $VM yet (make status)."
      exit 0
    fi
    PROJECT_ID="$(tf_out project_id)"
    mkdir -p locust/results
    for name in $FINISHED; do
      OUT="locust/results/$name"
      echo "==> $name"
      [ -f "$OUT/end" ] || vm_scp "${VM}:~/${REMOTE_DIR}/results/${name}" locust/results/
      if [ -f "$OUT/vm.csv" ] && [ -d "$OUT/charts" ]; then
        echo "    already downloaded"
        continue
      fi
      "$PYTHON" locust/fetch_vm_metrics.py --project "$PROJECT_ID" --zone "$ZONE" \
        --start "$(cat "$OUT/start")" --end "$(cat "$OUT/end")" --out "$OUT/vm.csv" \
        || echo "    database VM metrics not available yet (Cloud Monitoring lags a few minutes): run make results again"
      "$PYTHON" locust/analyze.py run "$OUT"
    done
    ;;

  *)
    echo "Usage: $0 start <experiment>... | status | results" >&2
    exit 1
    ;;
esac
