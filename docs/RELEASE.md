# Releasing and updating

## Update the app on a Mac

```bash
git pull && scripts/install-app.sh
```

This builds the app from the current commit, checks its signature and sandbox, quits the running
copy, and installs to `/Applications`. The app is signed for this Mac only, so each Mac builds its
own. An Apple Development certificate is used when there is one, so that updates keep the sign-in without a
question; it is not required.

The app checks for newer builds every 12 hours, and on **Daybreak > Kiểm tra bản mới...**. The window
shows what changed and the command above. It reads
`releases.json` from the main branch on GitHub, so a release counts once it is pushed.

## Cut a release

```bash
scripts/release.sh --dry-run    # the version and notes; changes nothing
scripts/release.sh
```

Notes come from commit subjects since the last release: `feat` is new, `fix` is fixed, `ui` and
`perf` are improved. Other types stay out. The script pauses to let the notes be reworded, runs
every check, and asks before it commits, and again before it pushes.

|                           | Example    | Meaning                        |
| ------------------------- | ---------- | ------------------------------ |
| Version                   | `27.01.02` | second release of January 2027 |
| Tag and build code        | `27010201` | odd: a Release build           |
| Installed 3 commits later | `27010207` | 2 more per commit              |
| Debug, from Xcode         | `27010202` | even                           |

The app compares build codes, never versions.
