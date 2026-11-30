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
# Where Locust runs: on the load-generator VM when it exists
# (terraform apply -var locust_vm_enabled=true), otherwise on this machine.
# The metrics recorder always runs here (it needs kubectl).
#
# Environment: HOST (default: Ingress IP), PYTHON (default python3), LOCUST (default locust),
#              LOCAL_LOCUST=1 to run Locust here even if the VM exists,
#              LOCUST_PROCESSES (default 3) worker processes on the VM,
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
LOCUST_VM=""
if [ "${LOCAL_LOCUST:-0}" != "1" ]; then
  LOCUST_VM="$(tf_out locust_vm_name 2>/dev/null || true)"
fi
LOCUST_PROCESSES="${LOCUST_PROCESSES:-3}"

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
  echo "load from:  ${LOCUST_VM:-this machine}${LOCUST_VM:+ (${LOCUST_PROCESSES} processes)}"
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

# --csv-full-history: the history then holds response-time percentiles of the last
# 10 seconds instead of cumulative ones, so latency changes under load stay visible.
# Locust exits with 1 when any request failed; the run is still analysed.
if [ -z "$LOCUST_VM" ]; then
  echo "==> Running Locust on this machine (results in ${OUT})"
  "$LOCUST" -f "$FILES" --host "$HOST" --headless --csv "$OUT/locust" --csv-full-history --only-summary "$@" 2>&1 \
    | tee "$OUT/locust.log" || true
else
  echo "==> Running Locust on ${LOCUST_VM} with ${LOCUST_PROCESSES} processes (results in ${OUT})"
  vm_ssh() { gcloud compute ssh "$LOCUST_VM" --zone "$ZONE" --tunnel-through-iap --quiet --command "$1"; }
  REMOTE_DIR="kitapp-locust"

  # Copy the scenario and the seeded accounts
  vm_ssh "rm -rf ~/${REMOTE_DIR} && mkdir -p ~/${REMOTE_DIR}"
  gcloud compute scp --zone "$ZONE" --tunnel-through-iap --quiet --recurse \
    locust/locustfile.py locust/shapes.py locust/data "${LOCUST_VM}:~/${REMOTE_DIR}/"

  # Locust runs detached on the VM, so a dropped SSH connection does not stop the test.
  REMOTE_FILES="${FILES//locust\//}"
  REMOTE_ENV="KITAPP_WORKER_COUNT=${LOCUST_PROCESSES}"
  while IFS= read -r var; do REMOTE_ENV+=" $(printf '%q' "$var")"; done < <(env | grep '^KITAPP_' || true)
  REMOTE_ARGS=""
  for a in "$@"; do REMOTE_ARGS+=" $(printf '%q' "$a")"; done
  vm_ssh "cd ~/${REMOTE_DIR} && mkdir -p out && ulimit -n 65535 && \
    nohup bash -c 'env ${REMOTE_ENV} /opt/locust/bin/locust -f ${REMOTE_FILES} --host ${HOST} --headless \
      --csv out/locust --csv-full-history --only-summary --processes ${LOCUST_PROCESSES}${REMOTE_ARGS} \
      > out/locust.log 2>&1; echo \$? > out/done' > /dev/null 2>&1 &"

  # Wait for the test to finish
  STARTED=$SECONDS
  until vm_ssh "test -f ~/${REMOTE_DIR}/out/done" 2>/dev/null; do
    printf '    running: %d min\r' $(( (SECONDS - STARTED) / 60 ))
    sleep 30
  done
  echo

  # Copy the results back
  gcloud compute scp --zone "$ZONE" --tunnel-through-iap --quiet --recurse \
    "${LOCUST_VM}:~/${REMOTE_DIR}/out" "$OUT/"
  mv "$OUT"/out/* "$OUT"/ && rmdir "$OUT/out"
  tail -n 30 "$OUT/locust.log"
fi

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
