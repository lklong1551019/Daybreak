#!/usr/bin/env bash
# Every module (a directory with src/ or Sources/) carries a README.md.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
fail=0
while IFS= read -r src; do
  module=$(dirname "$src")
  [ -f "$module/README.md" ] || { echo "ERROR: $module has no README.md" >&2; fail=1; }
done < <(find packages apps -type d \( -name src -o -name Sources \) -not -path '*/node_modules/*' -not -path '*/.build/*' \
  -not -path 'apps/mac/App/*')
exit $fail
