#!/usr/bin/env bash
# Puts one image into one environment, and goes back by itself if it does not come up.
#   deploy/deploy.sh uat        registry/tl-portal@sha256:…
#   deploy/deploy.sh production registry/tl-portal@sha256:…   only the image approved in UAT
#   deploy/deploy.sh approve                                  records what UAT runs now as approved
#   deploy/deploy.sh rollback   uat|production                the image before this one
# Settings: /etc/tlportal/uat.env and /etc/tlportal/production.env (see deploy/env.example).
set -euo pipefail
cd "$(dirname "$0")/.."

SETTINGS="${TL_SETTINGS:-/etc/tlportal}"
STATE="${TL_STATE:-/var/lib/tlportal}"
fail() { echo "✖ $*" >&2; exit 1; }

action="${1:-}"
case "$action" in
  approve)
    [[ -s "$STATE/uat.current" ]] || fail "Nothing is deployed in UAT"
    cp "$STATE/uat.current" "$STATE/approved"
    echo "✓ Approved for production: $(cat "$STATE/approved")"
    exit ;;
  rollback)
    PORTAL_ENV="${2:-}"
    [[ -s "$STATE/$PORTAL_ENV.previous" ]] || fail "There is no earlier image for ${PORTAL_ENV:-this environment}"
    image="$(cat "$STATE/$PORTAL_ENV.previous")" ;;
  uat | production)
    PORTAL_ENV="$action"
    image="${2:-}"
    # A digest, not a tag: a tag can be moved to other code after it was tested
    [[ "$image" == *@sha256:* ]] || fail "Give the image with its digest (…@sha256:…)"
    if [[ "$PORTAL_ENV" == production && "$image" != "$(cat "$STATE/approved" 2>/dev/null)" ]]; then
      fail "This image was not approved in UAT. Deploy it to UAT, test it, then run: deploy/deploy.sh approve"
    fi ;;
  *) fail "Use: deploy.sh uat|production <image@digest> | approve | rollback uat|production" ;;
esac

ENV_FILE="$SETTINGS/$PORTAL_ENV.env"
[[ -r "$ENV_FILE" ]] || fail "$ENV_FILE was not found"
# The two must not share a database, a database user or a password
other="$SETTINGS/$([[ $PORTAL_ENV == uat ]] && echo production || echo uat).env"
if [[ -r "$other" ]]; then
  for key in DB_NAME DB_USER DB_PASSWORD; do
    mine="$(grep -m1 "^$key=" "$ENV_FILE" || true)"
    [[ -z "$mine" || "$mine" != "$(grep -m1 "^$key=" "$other" || true)" ]] || fail "$key is the same in UAT and production"
  done
fi

[[ "$PORTAL_ENV" == production ]] && PORTAL_PORT="${PORTAL_PORT:-3000}" || PORTAL_PORT="${PORTAL_PORT:-3001}"
export PORTAL_ENV ENV_FILE PORTAL_PORT
current="$(cat "$STATE/$PORTAL_ENV.current" 2>/dev/null || true)"

start() {
  PORTAL_IMAGE="$1" docker compose up -d --no-build --remove-orphans
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 5 "http://127.0.0.1:$PORTAL_PORT/api/v1/health" 2>/dev/null | grep -q "\"environment\":\"$PORTAL_ENV\""; then return 0; fi
    sleep 2
  done
  return 1
}

export PORTAL_IMAGE="$image"
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image"
mkdir -p "$STATE"
# The first time there is nothing to back up
if [[ -n "$current" ]]; then PORTAL_IMAGE="$current" docker compose run --rm portal node scripts/db/backup.mjs; fi
docker compose run --rm portal node scripts/db/migrate.mjs

if start "$image"; then
  if [[ -n "$current" && "$current" != "$image" ]]; then echo "$current" > "$STATE/$PORTAL_ENV.previous"; fi
  echo "$image" > "$STATE/$PORTAL_ENV.current"
  echo "$(date -u +%FT%TZ) $PORTAL_ENV $image" >> "$STATE/history.log"
  echo "✓ $PORTAL_ENV runs $image"
else
  PORTAL_IMAGE="$image" docker compose logs --tail 50 portal >&2 || true
  [[ -n "$current" ]] || fail "It did not come up, and there is no earlier image to go back to"
  start "$current" || fail "It did not come up, and neither did the earlier image. Act now."
  fail "It did not come up. $PORTAL_ENV is back on $current"
fi
