#!/usr/bin/env bash
# Runs SQL from stdin on the Kitapp database.
#
#   scripts/db-sql.sh local < file.sql   # docker compose PostgreSQL
#   scripts/db-sql.sh gcp   < file.sql   # database VM on GCP (SSH through IAP)
#   echo "SELECT count(*) FROM users;" | scripts/db-sql.sh gcp
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

case "${1:-}" in
  local)
    exec docker compose -f backend/docker-compose.yml exec -T postgres \
      psql -U kitapp -d kitapp -v ON_ERROR_STOP=1
    ;;
  gcp)
    ZONE="$(terraform -chdir=terraform output -raw zone)"
    exec gcloud compute ssh kitapp-db --zone "$ZONE" --tunnel-through-iap --quiet \
      --command "sudo -u postgres psql -d kitapp -v ON_ERROR_STOP=1"
    ;;
  *)
    echo "Usage: $0 local|gcp < file.sql" >&2
    exit 1
    ;;
esac
