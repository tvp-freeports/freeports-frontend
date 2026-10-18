#!/bin/sh
# Starts the image read-only with FREEPORTS_API_URL / FREEPORTS_API_NODES, waits for its
# HEALTHCHECK, checks that config.json says what the environment said, that a deep link is served
# the app and an asset is cached, then stops it and requires a clean exit. Also checks that a
# malformed FREEPORTS_API_NODES refuses to start. Usage: check-image.sh IMAGE
set -eu
image=${1:?usage: check-image.sh IMAGE}
engine=${CONTAINER:-docker}
name=freeports-frontend-check-$$
port=${CHECK_PORT:-39310}

cleanup() { "$engine" rm -f "$name" "$name-bad" >/dev/null 2>&1 || true; }
trap cleanup EXIT
fail() { echo "check-image: $*" >&2; "$engine" logs "$name" >&2 || true; exit 1; }

"$engine" run -d --name "$name" -p "127.0.0.1:$port:8080" --read-only --tmpfs /tmp \
    -e FREEPORTS_API_URL='https://data.example.org/' \
    -e FREEPORTS_API_NODES='[{"name": "Example \"node\"", "url": "https://data.example.org"}]' \
    "$image" >/dev/null

status=starting
for _ in $(seq 1 30); do
    status=$("$engine" inspect -f '{{.State.Health.Status}}' "$name")
    [ "$status" = starting ] || break
    sleep 1
done
[ "$status" = healthy ] || fail "the container is $status"

base=http://127.0.0.1:$port
config=$(curl -sf "$base/config.json") || fail "no config.json"
printf '%s' "$config" | python3 -c '
import json, sys
c = json.load(sys.stdin)
assert c["api_url"] == "https://data.example.org/", c
assert c["nodes"] == [{"name": "Example \"node\"", "url": "https://data.example.org"}], c
' || fail "config.json does not say what the environment said: $config"

page=$(curl -sf "$base/investor/funds/12?lists=A") || fail "a deep link is not served"
case $page in *'<div'*|*'<script'*) ;; *) fail "a deep link is not the app" ;; esac
asset=$(printf '%s' "$page" | grep -o '/assets/[^"]*\.js' | head -1)
curl -sfI "$base$asset" | grep -qi 'cache-control: public, max-age=31536000, immutable' \
    || fail "$asset is not served as immutable"
curl -sfI "$base/config.json" | grep -qi 'cache-control: no-cache' || fail "config.json may be cached"

"$engine" stop -t 30 "$name" >/dev/null
code=$("$engine" inspect -f '{{.State.ExitCode}}' "$name")
[ "$code" = 0 ] || fail "nginx exited with $code on stop"

# A malformed list of nodes is refused at start, with a message, not served half-configured.
"$engine" run --name "$name-bad" -e FREEPORTS_API_NODES='{"name": "x"}' "$image" >/dev/null 2>&1 && \
    fail "a malformed FREEPORTS_API_NODES was accepted"
"$engine" logs "$name-bad" 2>&1 | grep -q 'must be a JSON array' || fail "no message for a malformed FREEPORTS_API_NODES"
echo "check-image: $image healthy, serves the app and the configuration it was given, stops cleanly"
