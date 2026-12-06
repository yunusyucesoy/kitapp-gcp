#!/usr/bin/env bash
# Prepares all test data in one step:
#   1. the first SUPER_ADMIN account: the API cannot create admins, so it is
#      registered as a normal user and promoted with SQL
#   2. content and student accounts (locust/seed.py, through the API)
#   3. marks the student accounts email-verified (checkout requires it)
#
#   scripts/seed.sh gcp      # GKE deployment
#   scripts/seed.sh local    # docker compose
#
# Environment: STUDENTS (default 500), PYTHON (default python3),
#              ADMIN_USERNAME (default kitapp_admin), ADMIN_PASSWORD (default:
#              generated once and kept in .build/admin-password),
#              LB_STABLE_ROUNDS (default 30, gcp only: see wait_for_ingress).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

TARGET="${1:-}"
PYTHON="${PYTHON:-python3}"
STUDENTS="${STUDENTS:-500}"
ADMIN_USERNAME="${ADMIN_USERNAME:-kitapp_admin}"

case "$TARGET" in
  local) HOST="http://localhost:8080" ;;
  gcp)   HOST="http://$(terraform -chdir=terraform output -raw ingress_ip)" ;;
  *)     echo "Usage: $0 local|gcp" >&2; exit 1 ;;
esac

# After the first deploy the Google load balancer takes 5-15 minutes to be
# programmed on every front end: until then some requests are reset or get a
# 502 while others already succeed. Seeding during that window fails halfway
# (and a half-created book is skipped by the next run), so wait until every
# service answers through the load balancer with its expected status code,
# LB_STABLE_ROUNDS times in a row.
wait_for_ingress() {
  local rounds="${LB_STABLE_ROUNDS:-30}" ok=0 deadline=$((SECONDS + 1800)) got
  echo "==> Waiting for the load balancer at ${HOST} to route every service"
  while [ "$ok" -lt "$rounds" ]; do
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "    load balancer not stable after 30 minutes (last round: ${got})" >&2
      exit 1
    fi
    # content: public catalogue; user: login without body; commerce, exam: no token
    got="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${HOST}/api/books/store" || true)"
    got+=" $(curl -s -o /dev/null -w '%{http_code}' --max-time 10 -X POST -H 'Content-Type: application/json' -d '{}' "${HOST}/api/users/login" || true)"
    got+=" $(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${HOST}/api/cart" || true)"
    got+=" $(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${HOST}/api/test-results/my-stats" || true)"
    if [ "$got" = "200 400 401 401" ]; then
      ok=$((ok + 1))
    else
      [ "$ok" -gt 0 ] && echo "    not stable yet (${got}), counting again"
      ok=0
      sleep 10
      continue
    fi
    sleep 2
  done
  echo "    stable"
}
[ "$TARGET" = gcp ] && wait_for_ingress

# The username is used in SQL below: allow only what the API allows.
if ! [[ "$ADMIN_USERNAME" =~ ^[a-zA-Z0-9_]{3,30}$ ]]; then
  echo "ADMIN_USERNAME may contain only letters, digits and underscores (3-30)." >&2
  exit 1
fi

if [ -z "${ADMIN_PASSWORD:-}" ]; then
  if [ ! -f .build/admin-password ]; then
    mkdir -p .build
    # Random password that satisfies the policy (upper, lower, digit, symbol, 8+)
    (umask 077; "$PYTHON" -c 'import secrets,string
a=string.ascii_letters+string.digits
print("".join(secrets.choice(a) for _ in range(16)) + "Aa1!")' > .build/admin-password)
    echo "==> Admin password generated in .build/admin-password"
  fi
  ADMIN_PASSWORD="$(cat .build/admin-password)"
fi

json() { "$PYTHON" -c 'import json,sys; print(json.dumps(dict(zip(sys.argv[1::2], sys.argv[2::2]))))' "$@"; }

# ---- 1. Admin account ----
echo "==> Admin account ${ADMIN_USERNAME} at ${HOST}"
STATUS="$(curl -s -o /dev/null -w '%{http_code}' -X POST "${HOST}/api/users/register" \
  -H 'Content-Type: application/json' \
  -d "$(json firstName Kitapp lastName Admin email admin@example.com phoneNumber +905550000001 \
                username "$ADMIN_USERNAME" password "$ADMIN_PASSWORD" role TEACHER)")"
case "$STATUS" in
  200|201|409) ;;
  *) echo "    registration failed (HTTP ${STATUS})" >&2; exit 1 ;;
esac
scripts/db-sql.sh "$TARGET" <<SQL
UPDATE users SET role = 'SUPER_ADMIN', email_verified = true WHERE username = '${ADMIN_USERNAME}';
INSERT INTO super_admin_profiles (user_id)
  SELECT id FROM users WHERE username = '${ADMIN_USERNAME}' ON CONFLICT (user_id) DO NOTHING;
SQL

# ---- 2. Content and students ----
"$PYTHON" locust/seed.py --host "$HOST" --admin-user "$ADMIN_USERNAME" \
  --admin-password "$ADMIN_PASSWORD" --students "$STUDENTS"

# ---- 3. Verified emails for the test accounts ----
echo "==> Marking the test accounts email-verified"
scripts/db-sql.sh "$TARGET" <<'SQL'
UPDATE users SET email_verified = true, email_verified_at = NOW()
WHERE username LIKE 'loadtest\_%' AND email_verified = false;
SQL

echo "==> Done. Admin panel: ${HOST}/  (user ${ADMIN_USERNAME}, password in .build/admin-password)"
