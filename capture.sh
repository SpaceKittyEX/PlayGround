#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
RUNTIME_DIR="${RUNTIME_DIR:-${OMGHITHUB_RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}}"
if [[ -z "$RUNTIME_DIR" || ! -f "$RUNTIME_DIR/scripts/default-capture.mjs" ]]; then
  echo 'RUNTIME_DIR/scripts/default-capture.mjs is required for browser capture.' >&2
  exit 1
fi

# The runtime capture harness launches and closes its own browser, waits for the
# page/fonts to render, and writes final-desktop.png and final-mobile.png.
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
