#!/bin/sh
# Writes config.json (docs/configuration.md) from the environment, then runs nginx. The image is
# never rebuilt to point at another backend:
#   FREEPORTS_API_URL     the default backend
#   FREEPORTS_API_NODES   the backends offered in the selector, a JSON array of {name, url}
# Neither set: the config.json of the build is served as it is.
set -eu
out=/tmp/portlight/config.json
mkdir -p /tmp/portlight

api=${FREEPORTS_API_URL:-}
nodes=${FREEPORTS_API_NODES:-}

if [ -z "$api" ] && [ -z "$nodes" ]; then
    cp "/usr/share/nginx/html@BASE_PATH@config.json" "$out"
else
    case $(printf '%s' "${nodes:-[]}" | tr -d ' \t\n') in
        \[*\]) ;;
        *) echo "portlight: FREEPORTS_API_NODES must be a JSON array of {\"name\", \"url\"}, got: $nodes" >&2; exit 2 ;;
    esac
    escaped=$(printf '%s' "$api" | sed 's/\\/\\\\/g; s/"/\\"/g')
    {
        printf '{'
        [ -n "$api" ] && printf '"api_url": "%s", ' "$escaped"
        printf '"nodes": %s}\n' "${nodes:-[]}"
    } > "$out"
fi
echo "portlight: config.json $(cat "$out")"
exec nginx -g 'daemon off;'
