#!/usr/bin/env bash
# Points git at the hooks in this repository. Run once per clone.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git config core.hooksPath scripts/git-hooks
echo "Installed: core.hooksPath -> scripts/git-hooks"
