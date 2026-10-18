#!/bin/sh
# Runs what TrueNAS would run: the app rendered by TrueNAS' renderer (scripts/truenas.sh) from
# basic-values.yaml — as TrueNAS' apps user, 568 — with `docker compose`. It must turn healthy,
# serve the config.json of the answers, and stop cleanly. Needs the image: make image.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
work=$root/.cache/truenas-run
port=${CHECK_PORT:-39313}
project=freeports-frontend-truenas-check
mkdir -p "$work"

sed -e "s|port_number: 8080|port_number: $port|" \
    "$root/deploy/truenas/freeports-frontend/templates/test_values/basic-values.yaml" > "$work/values.yaml"
"$root/scripts/truenas.sh" "$work/values.yaml" >/dev/null
mv "$root/dist/freeports-frontend-truenas.yaml" "$work/compose.yaml"

compose() { docker compose -p "$project" -f "$work/compose.yaml" "$@"; }
trap 'compose down >/dev/null 2>&1 || true' EXIT
compose up -d --quiet-pull 2>/dev/null
container=$(compose ps -q)
fail() { echo "check-truenas-run: $*" >&2; compose logs >&2; exit 1; }

status=starting
for _ in $(seq 1 30); do
    status=$(docker inspect -f '{{.State.Health.Status}}' "$container")
    [ "$status" = starting ] || break
    sleep 1
done
[ "$status" = healthy ] || fail "the app is $status"

curl -sf "http://127.0.0.1:$port/config.json" | python3 -c '
import json, sys
c = json.load(sys.stdin)
assert c == {"api_url": "http://nas.local:30530", "nodes": [{"name": "This NAS", "url": "http://nas.local:30530"}]}, c
' || fail "config.json is not the answers'"
curl -sf -o /dev/null "http://127.0.0.1:$port/saver/banks/X" || fail "a deep link is not served"

compose stop >/dev/null 2>&1
code=$(docker inspect -f '{{.State.ExitCode}}' "$container")
[ "$code" = 0 ] || fail "nginx exited with $code on stop"
echo "check-truenas-run: the app TrueNAS renders turns healthy, serves its answers and stops cleanly"
