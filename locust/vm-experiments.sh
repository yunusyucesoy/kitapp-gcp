#!/usr/bin/env bash
# Runs on the load-generator VM: every experiment in plan.txt, one after the
# other, so the laptop is not needed while they run. Copied to the VM and
# started by scripts/experiments.sh, together with:
#
#   plan.txt       one experiment per line: <name> <scaling> [locust arguments]
#                  scaling: hpa | fixed-<replicas> | keep
#                  no locust arguments = step profile (shapes.py)
#   settings.env   HOST, GET_CREDENTIALS, PROCESSES, IMAGE_TAG and KITAPP_* variables
#   hpa.yaml       the HPAs of the deployed manifests (restored for "hpa")
#   locustfile.py, shapes.py, metrics_recorder.py, data/users.csv
#
# Each run ends up in results/<name>/ with the files listed in scripts/experiments.sh.
#
#   bash vm-experiments.sh           run the plan
#   bash vm-experiments.sh --check   only check the cluster access
set -uo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./settings.env
export PATH="/opt/locust/bin:$PATH"
SERVICES="user-service content-service exam-service commerce-service"

log() { echo "$(date -u +%H:%M:%S) $*"; }
now() { date -u +%Y-%m-%dT%H:%M:%SZ; }

check() {
  $GET_CREDENTIALS --quiet >/dev/null 2>&1 || { log "get-credentials failed"; return 1; }
  kubectl -n kitapp get deployments >/dev/null || return 1
  kubectl -n kitapp top pods >/dev/null || return 1
  log "cluster access ok"
}

set_scaling() {
  case "$1" in
    keep) return 0 ;;
    hpa)
      kubectl apply -f hpa.yaml
      # Every run starts from the same state: one replica each, the HPA scales from there.
      for s in $SERVICES; do kubectl -n kitapp scale "deployment/$s" --replicas=1; done
      ;;
    fixed-*)
      kubectl -n kitapp delete hpa --all --ignore-not-found
      for s in $SERVICES; do kubectl -n kitapp scale "deployment/$s" --replicas="${1#fixed-}"; done
      ;;
    *) log "unknown scaling: $1"; return 1 ;;
  esac
  for s in $SERVICES; do kubectl -n kitapp rollout status "deployment/$s" --timeout=10m || return 1; done
  sleep 60   # let the pods settle before the load starts
}

run_one() {
  local name="$1" scaling="$2"
  shift 2
  local out="results/$name"
  if [ -e "$out" ]; then
    log "$name: already exists, skipped"
    return
  fi
  mkdir -p "$out"

  log "$name: scaling $scaling"
  if ! set_scaling "$scaling" > "$out/scaling.log" 2>&1; then
    log "$name: scaling failed (see $out/scaling.log)"
    return
  fi

  local files="locustfile.py,shapes.py"   # step profile
  [ $# -gt 0 ] && files="locustfile.py"
  {
    echo "experiment: $name"
    echo "date:       $(now)"
    echo "host:       $HOST"
    echo "load from:  load-generator VM ($PROCESSES processes)"
    echo "image tag:  $IMAGE_TAG"
    echo "scaling:    $scaling"
    echo "locust:     -f $files $*"
    env | grep '^KITAPP_' || true
    echo
    kubectl -n kitapp get hpa 2>/dev/null | grep -q . && kubectl -n kitapp get hpa || echo "(no HPA: fixed replicas)"
    echo
    kubectl -n kitapp get deployments
    echo
    kubectl get nodes
  } > "$out/config.txt" 2>&1

  now > "$out/start"
  python3 metrics_recorder.py --out "$out" > "$out/recorder.log" 2>&1 &
  local recorder=$!

  # --csv-full-history: the history then holds response-time percentiles of the last
  # 10 seconds instead of cumulative ones. Locust exits with 1 when any request failed.
  log "$name: locust running"
  (
    ulimit -n 65535
    KITAPP_WORKER_COUNT="$PROCESSES" locust -f "$files" --host "$HOST" --headless \
      --csv "$out/locust" --csv-full-history --only-summary --processes "$PROCESSES" "$@"
  ) > "$out/locust.log" 2>&1 < /dev/null

  # Keep recording for one more minute to capture the state right after the load.
  sleep 60
  kill -TERM "$recorder" 2>/dev/null
  wait "$recorder" 2>/dev/null
  now > "$out/end"
  log "$name: done"
}

if [ "${1:-}" = "--check" ]; then
  check
  exit
fi

check || exit 1
PLAN=()
while IFS= read -r line; do PLAN+=("$line"); done < plan.txt
for line in "${PLAN[@]}"; do
  [ -n "$line" ] || continue
  # shellcheck disable=SC2086
  run_one $line
done

# Leave the cluster autoscaling after a fixed-replica run.
if printf '%s\n' "${PLAN[@]}" | awk '{print $2}' | grep -q '^fixed-'; then
  log "restoring the HPAs"
  set_scaling hpa > results/restore-hpa.log 2>&1 || log "restoring the HPAs failed"
fi
log "all experiments finished"
