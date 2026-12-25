#!/usr/bin/env bash
# Runs freeInvitationAndroid.e2e.ts on an unchanged AI Connect at 841f7a6. Both tests are expected to fail.
# Needs git and Node 26 or later. Everything stays in one temporary folder, except Playwright's browser download.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [ "$major" -lt 26 ]; then
  echo "This needs Node 26 or later. Get it at https://nodejs.org, then run this again."
  exit 1
fi

work="$(mktemp -d)"
git clone --quiet https://github.com/tensorpass/aiconnect "$work/aiconnect"
cd "$work/aiconnect"
git checkout --quiet 841f7a6
cp "$here/freeInvitationAndroid.e2e.ts" apps/demo/e2e/
npm ci
npm run build
cd apps/demo
if [ -n "${CHROME_PATH:-}" ]; then
  cat > playwright.local.config.ts <<'TS'
import base from './playwright.config.ts';
export default { ...base, use: { ...base.use, launchOptions: { executablePath: process.env.CHROME_PATH } } };
TS
  npx playwright test freeInvitationAndroid --config playwright.local.config.ts || true
else
  npx playwright install chromium
  npx playwright test freeInvitationAndroid || true
fi
echo
echo "Done. \"2 failed\" above means the bug was reproduced. The files are in $work"
