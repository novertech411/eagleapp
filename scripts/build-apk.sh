#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

if [[ $# != 1 || ${1:-} != https://?* ]]; then
  printf 'Usage: %s https://app.example.com/login\n' "$0" >&2
  exit 1
fi
api_url=${1%/}

for key in EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_KEY; do
  if ! grep -q "^${key}=" .env.local 2>/dev/null; then
    printf 'Add %s to .env.local before building.\n' "$key" >&2
    exit 1
  fi
done

if ! curl -fsS --max-time 15 --output /dev/null -- "$api_url"; then
  printf 'Warning: the public web app did not respond successfully.\n' >&2
  read -r -p 'Continue anyway? [y/N] ' answer || exit 1
  case "$answer" in
    y|Y|yes|YES|Yes) ;;
    *) exit 1 ;;
  esac
fi

node -e '
  const fs = require("node:fs")
  const config = JSON.parse(fs.readFileSync("eas.json", "utf8"))
  config.build.preview.env.EXPO_PUBLIC_API_URL = process.argv[1]
  fs.writeFileSync("eas.json", JSON.stringify(config, null, 2) + "\n")
' "$api_url"

# The Supabase URL and anon key ship in the APK, and RLS protects database rows.
# Keep only public client settings in .env.local. The preview profile env supplies
# the public API URL, which takes precedence over the laptop URL in .env.local.
{
  sed '/^\.env\*\.local$/d' .gitignore
  printf '\n%s\n' '.claude/' '.env' '**/.env*.local' '*.keystore' 'credentials.json' '!/.env.local'
} > .easignore

npx --yes eas-cli@latest whoami || npx --yes eas-cli@latest login
if ! node -e 'process.exit(require("./app.json").expo.extra?.eas?.projectId ? 0 : 1)'; then
  npx --yes eas-cli@latest init
fi

printf '%s\n' 'On the first build, answer Yes when EAS asks to generate a keystore.' \
  'The build usually takes about 10–20 minutes.'
npx --yes eas-cli@latest build --platform android --profile preview

printf '%s\n' 'Send the build page link to the tester. On Android it shows an Install button, and on a laptop it shows a QR code.' \
  'The tester may need to allow "Install unknown apps" on their Android device.'
