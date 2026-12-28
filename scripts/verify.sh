#!/usr/bin/env bash
# Every check a change must pass before commit. Independent checks run side by side.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
. scripts/secret-patterns.sh
logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT

names=()
pids=()
step() {
  local name=$1
  shift
  "$@" >"$logs/$name" 2>&1 &
  names+=("$name")
  pids+=($!)
}

step typecheck npm run -s typecheck
step lint npm run -s lint
step format npm run -s format:check
step test npm run -s test:coverage
step web-e2e npm run -s web:e2e
step cve npm audit --audit-level=high
step readmes scripts/check-readmes.sh
if command -v xcodebuild >/dev/null; then
  step swift-test swift test --package-path apps/mac/Packages
  step swift-format xcrun swift-format lint --strict --recursive \
    apps/mac/App apps/mac/Packages/Package.swift apps/mac/Packages/Domain apps/mac/Packages/Updates scripts
  step mac-build xcodebuild -project apps/mac/Daybreak.xcodeproj -scheme Daybreak \
    -configuration Debug -derivedDataPath .build/xcode build
else
  echo "skip  Swift checks (no Xcode)"
fi

fail=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then
    echo "pass  ${names[$i]}"
  else
    echo "FAIL  ${names[$i]}"
    tail -30 "$logs/${names[$i]}"
    fail=1
  fi
done

# File names only, never the matched text.
hits=$(git ls-files --cached --others --exclude-standard -z | xargs -0 grep -lE "$secret_patterns" 2>/dev/null)
if [ -n "$hits" ]; then
  echo "FAIL  secrets"
  printf '      %s\n' $hits
  fail=1
else
  echo "pass  secrets"
fi
exit $fail
