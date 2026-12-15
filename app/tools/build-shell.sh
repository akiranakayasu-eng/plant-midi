#!/bin/sh
# Build nodebase's shell with this app embedded (the app is data: NODEBASE_APP). Output: node_modules/nodebase/apps/shell/dist/renderer
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD
cd node_modules/nodebase/apps/shell || exit 1
NODEBASE_APP="$ROOT/apps/plantmidi-app/config.ts" npx vite build || exit 1
echo "built: $PWD/dist/renderer"
