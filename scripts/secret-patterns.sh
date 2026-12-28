# Shapes of real secret values. Sourced by verify.sh and the pre-commit hook.
secret_patterns='(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{24,}|GOCSPX-[A-Za-z0-9_-]{20,}|1//[A-Za-z0-9_-]{40,}|AIza[0-9A-Za-z_-]{35}|[0-9]{12,}:[A-Za-z0-9_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)'
