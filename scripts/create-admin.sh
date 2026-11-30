#!/usr/bin/env bash
# Creates the first SUPER_ADMIN account. The API does not allow registering
# admin accounts, so the account is registered as a normal user and then
# promoted with SQL on the database.
#
#   ADMIN_PASSWORD='...' scripts/create-admin.sh local   # docker compose (http://localhost:8080)
#   ADMIN_PASSWORD='...' scripts/create-admin.sh gcp     # GKE deployment (database VM over IAP)
#
# Optional: ADMIN_USERNAME (default kitapp_admin), ADMIN_EMAIL (default admin@example.com).
# The password must contain upper and lower case letters, a digit and a symbol (min. 8).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

TARGET="${1:-}"
ADMIN_USERNAME="${ADMIN_USERNAME:-kitapp_admin}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"

if [ -z "$ADMIN_PASSWORD" ]; then
  echo "Set ADMIN_PASSWORD (upper + lower case, digit, symbol, min. 8 characters)." >&2
  exit 1
fi
# The username is used in SQL below: allow only the characters the API allows.
if ! [[ "$ADMIN_USERNAME" =~ ^[a-zA-Z0-9_]{3,30}$ ]]; then
  echo "ADMIN_USERNAME may contain only letters, digits and underscores (3-30)." >&2
  exit 1
fi

case "$TARGET" in
  local) HOST="http://localhost:8080" ;;
  gcp)   HOST="http://$(terraform -chdir=terraform output -raw ingress_ip)" ;;
  *)
    echo "Usage: ADMIN_PASSWORD='...' $0 local|gcp" >&2
    exit 1
    ;;
esac

json_body() {
  python3 -c 'import json,sys; print(json.dumps(dict(zip(sys.argv[1::2], sys.argv[2::2]))))' "$@"
}

echo "==> Registering ${ADMIN_USERNAME} at ${HOST}"
BODY="$(json_body firstName Kitapp lastName Admin email "$ADMIN_EMAIL" phoneNumber "+905550000001" \
         username "$ADMIN_USERNAME" password "$ADMIN_PASSWORD" role TEACHER)"
STATUS="$(curl -s -o /tmp/kitapp-register.out -w '%{http_code}' -X POST "${HOST}/api/users/register" \
           -H 'Content-Type: application/json' -d "$BODY")"
case "$STATUS" in
  200|201) echo "    registered" ;;
  409)     echo "    already registered, promoting the existing account" ;;
  *)       echo "    registration failed (HTTP ${STATUS}):"; cat /tmp/kitapp-register.out; echo; exit 1 ;;
esac

echo "==> Promoting to SUPER_ADMIN"
scripts/db-sql.sh "$TARGET" <<SQL
UPDATE users SET role = 'SUPER_ADMIN', email_verified = true WHERE username = '${ADMIN_USERNAME}';
INSERT INTO super_admin_profiles (user_id)
  SELECT id FROM users WHERE username = '${ADMIN_USERNAME}'
  ON CONFLICT (user_id) DO NOTHING;
SQL

echo "==> Checking login"
LOGIN="$(json_body identifier "$ADMIN_USERNAME" password "$ADMIN_PASSWORD")"
ROLE="$(curl -sf -X POST "${HOST}/api/users/login" -H 'Content-Type: application/json' -d "$LOGIN" \
         | python3 -c 'import json,sys; print(json.load(sys.stdin).get("role"))')"
echo "    role: ${ROLE}"
[ "$ROLE" = "SUPER_ADMIN" ] && echo "==> Done. Admin panel: ${HOST}/"
