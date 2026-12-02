#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

repo_url=https://github.com/novertech411/eagleapp.git
commit_message=${1:-Eagle Lense mobile app}

is_local_env() {
  case "${1##*/}" in
    .env|.env*.local) return 0 ;;
    *) return 1 ;;
  esac
}

is_protected_file() {
  if is_local_env "$1"; then
    return 0
  fi
  case "${1##*/}" in
    *.jks|*.keystore|*.p12|*.p8|*.key|credentials.json|.easignore) return 0 ;;
    *) return 1 ;;
  esac
}

blocked=false
check_staged_files() {
  while IFS= read -r -d '' path; do
    if is_protected_file "$path"; then
      git restore --staged -- ":(literal)$path"
      printf 'Unstaged protected file %q. Remove it from tracking or ignore it before retrying.\n' "$path" >&2
      blocked=true
    fi
  done < <(git diff --cached --name-only --no-renames --diff-filter=ACMRT -z)
}

check_staged_files
if "$blocked"; then
  exit 1
fi

# Check HEAD too so a staged deletion cannot hide a tracked dotenv file.
while IFS= read -r -d '' path; do
  if is_local_env "$path"; then
    printf 'Refusing to push while %q is tracked. Remove it from tracking before retrying.\n' "$path" >&2
    exit 1
  fi
done < <(git ls-tree -r --name-only -z HEAD; git ls-files -z)

# Check prospective additions before Git copies their contents into its object store.
while IFS= read -r -d '' path; do
  if is_protected_file "$path"; then
    printf 'Refusing to stage protected file %q. Ignore it before retrying.\n' "$path" >&2
    exit 1
  fi
done < <(git ls-files --others --exclude-standard -z; git diff --name-only --no-renames --diff-filter=ACMRT -z)

git add -A
check_staged_files
if "$blocked"; then
  exit 1
fi

npx tsc --noEmit

git branch -M main
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$repo_url"
  # An existing push URL can override the fetch URL.
  if git config --local --get-all remote.origin.pushurl >/dev/null; then
    git config --local --unset-all remote.origin.pushurl
  fi
else
  git remote add origin "$repo_url"
fi

if git diff --cached --quiet; then
  printf '%s\n' 'Nothing new to commit'
else
  git commit -m "$commit_message"
fi

if ! git push -u origin main; then
  cat >&2 <<'HELP'
GitHub push failed.
- For HTTPS authentication, use a GitHub Personal Access Token with repo scope as the password.
- If the remote already has commits, run git pull --rebase origin main, then rerun this script.
HELP
  exit 1
fi

printf 'Pushed to %s\n' "$repo_url"
