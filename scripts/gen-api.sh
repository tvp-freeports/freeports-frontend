#!/bin/sh
# Regenerates app/api/schema.d.ts from a backend node's contract.
#   usage: npm run gen:api [-- <backend URL or path to an openapi.json>]
set -eu
source="${1:-http://localhost:3000}"
case "$source" in
  http://*|https://*) source="${source%/}/openapi.json" ;;
esac
exec npx openapi-typescript "$source" -o app/api/schema.d.ts
