#!/usr/bin/env bash
# Runs one load-test experiment against the GKE deployment and collects all data.
#
#   scripts/run-experiment.sh step                          # step profile (locust/shapes.py)
#   scripts/run-experiment.sh u200 -u 200 -r 10 -t 10m      # fixed load: extra args go to Locust
#
# Output in locust/results/<name>/:
#   locust_*.csv, locust.log    Locust statistics
#   pods.csv, nodes.csv         replicas, CPU, memory, nodes every 15 s (metrics_recorder.py)
#   vm.csv                      database VM CPU and memory (Cloud Monitoring)
#   config.txt                  what was tested (image, HPA settings, Locust arguments)
#   charts/, steps.csv/.md      produced by analyze.py
#
# Environment: HOST (default: Ingress IP), PYTHON (default python3), LOCUST (default locust),
#              SKIP_VM_METRICS=1 to skip the Cloud Monitoring download.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

NAME="${1:?usage: $0 <name> [locust arguments]}"
shift
OUT="locust/results/${NAME}"
PYTHON="${PYTHON:-python3}"
LOCUST="${LOCUST:-locust}"

tf_out() { terraform -chdir=terraform output -raw "$1"; }
PROJECT_ID="$(tf_out project_id)"
ZONE="$(tf_out zone)"
HOST="${HOST:-http://$(tf_out ingress_ip)}"

if [ -e "$OUT" ]; then
  echo "$OUT already exists: choose another name." >&2
  exit 1
fi
mkdir -p "$OUT"

if [ $# -eq 0 ]; then
  FILES="locust/locustfile.py,locust/shapes.py"   # step profile
else
  FILES="locust/locustfile.py"
fi

{
  echo "experiment: ${NAME}"
  echo "date:       $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "host:       ${HOST}"
  echo "image tag:  $(cat .build/image-tag 2>/dev/null || echo unknown)"
  echo "locust:     -f ${FILES} $*"
  env | grep '^KITAPP_' || true
  echo
  kubectl -n kitapp get hpa 2>/dev/null || echo "(no HPA: fixed replicas)"
  echo
  kubectl -n kitapp get deployments
  echo
  kubectl get nodes
} > "$OUT/config.txt"
cat "$OUT/config.txt"

START="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
"$PYTHON" locust/metrics_recorder.py --out "$OUT" > "$OUT/recorder.log" 2>&1 &
RECORDER=$!
trap 'kill "$RECORDER" 2>/dev/null || true' EXIT

echo "==> Running Locust (results in ${OUT})"
# --csv-full-history: the history then holds response-time percentiles of the last
# 10 seconds instead of cumulative ones, so latency changes under load stay visible.
# Locust exits with 1 when any request failed; the run is still analysed.
"$LOCUST" -f "$FILES" --host "$HOST" --headless --csv "$OUT/locust" --csv-full-history --only-summary "$@" 2>&1 \
  | tee "$OUT/locust.log" || true

# Keep recording for one more minute to capture the state right after the load.
sleep 60
kill -TERM "$RECORDER" 2>/dev/null || true
wait "$RECORDER" 2>/dev/null || true
END="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

if [ "${SKIP_VM_METRICS:-0}" != "1" ]; then
  echo "==> Waiting 4 minutes for Cloud Monitoring to report the VM metrics"
  sleep 240
  "$PYTHON" locust/fetch_vm_metrics.py --project "$PROJECT_ID" --zone "$ZONE" \
    --start "$START" --end "$END" --out "$OUT/vm.csv" \
    || echo "VM metrics not downloaded; retry later with locust/fetch_vm_metrics.py --start $START --end $END"
fi

echo "==> Analysing"
"$PYTHON" locust/analyze.py run "$OUT"
