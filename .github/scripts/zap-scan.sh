#!/usr/bin/env bash
# Scans the running game with OWASP ZAP, following the plan in .zap/baseline.yaml.
# Usage: zap-scan.sh <address of the game, without a slash at the end>
set -euo pipefail

# ZAP 2.17. To update, take the new digest of ghcr.io/zaproxy/zaproxy:stable.
image=ghcr.io/zaproxy/zaproxy@sha256:fe2488fefce791fb4cb8588a19b0a3b055f50c66fb6fb729e0f91e3a2c9d88d8

report="$(mktemp -d)"
# ZAP runs as its own user in the container.
chmod 777 "$report"

status=0
docker run --rm --network host --env "SITE=$1" \
  --volume "$PWD/.zap:/plan:ro" --volume "$report:/zap/wrk" \
  "$image" zap.sh -cmd -silent -autorun /plan/baseline.yaml || status=$?

# On GitHub, the report also goes on the run's summary page.
if [ -f "$report/report.md" ]; then
  tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}" <"$report/report.md"
fi
exit "$status"
