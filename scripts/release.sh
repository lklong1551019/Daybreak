#!/usr/bin/env bash
# Cuts a release from main: version, notes from commit subjects, commit, tag. Asks before each
# of commit and push. See docs/RELEASE.md.
#
#   scripts/release.sh --dry-run    print the version and notes, change nothing
#   scripts/release.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

config=apps/mac/Config/Base.xcconfig
files=("$config" releases.json)
fail() { echo "FAIL  $*" >&2; exit 1; }
undo() { git checkout -q -- "${files[@]}"; }
confirm() { local answer=""; read -r -p "$1 [y/N] " answer || true; [[ $answer == [yY] ]]; }

dry_run=0
case ${1:-} in
  "") ;;
  --dry-run) dry_run=1 ;;
  *) fail "unknown option: $1" ;;
esac
[ -z "$(git status --porcelain)" ] || fail "uncommitted changes; commit or stash them first"
[ $dry_run -eq 1 ] || [ "$(git branch --show-current)" = main ] || fail "releases come from main"

# Tags are build codes, YYMMNN01: NN counts the releases of the month.
last=$(git tag --list '[0-9][0-9][0-9][0-9][0-9][0-9]01' | sort -n | tail -1)
month=$(date +%y%m)
number=1
[ "${last:0:4}" != "$month" ] || number=$((10#${last:4:2} + 1))
[ $number -le 99 ] || fail "99 releases this month already"
code=$month$(printf '%02d' $number)01
version=${code:0:2}.${code:2:2}.${code:4:2}

git log --no-merges --format=%s "${last:+$last..}HEAD" | node scripts/changelog.ts "$code" "$(date +%F)"
echo "Daybreak $version ($code)"
echo
node scripts/changelog.ts --notes "$code"
echo
if [ $dry_run -eq 1 ]; then
  undo
  exit 0
fi

read -r -p "Reword the notes in releases.json if needed, then press Return. " _ || true
sed -i '' -E \
  -e "s/^(MARKETING_VERSION =).*/\1 $version/" \
  -e "s/^(CURRENT_PROJECT_VERSION =).*/\1 $code/" \
  -e "s/^(CURRENT_PROJECT_VERSION\[config=Debug\] =).*/\1 $((code + 1))/" "$config"
scripts/verify.sh || { undo; fail "verify; nothing changed"; }

confirm "Commit and tag $code?" || { undo; echo "stopped; nothing changed"; exit 1; }
git add -- "${files[@]}"
git commit -q -m "chore: release $version"
node scripts/changelog.ts --notes "$code" | git tag -a "$code" -F -

if confirm "Push main and $code?"; then
  git push --follow-tags origin main
else
  echo "Not pushed. Later: git push --follow-tags origin main"
fi
echo "Next: scripts/install-app.sh"
