#!/usr/bin/env bash
set -euo pipefail

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# Use the normal generation command with the same inputs and installed tools.
# Start with empty output directories so obsolete or missing files show up.
tar --exclude='spec/generated' -cf - spec package.json openapi-ts.config.ts | tar -xf - -C "$scratch"
ln -s "$PWD/node_modules" "$scratch/node_modules"
(cd "$scratch" && npm run generate)

diff -qr "$scratch/spec/generated" spec/generated
diff -qr "$scratch/web/src/sdk" web/src/sdk
