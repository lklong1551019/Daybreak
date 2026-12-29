# AGENTS.md

Working notes for anyone, human or agent, changing this repository. Only what cannot be read off
the code. For how the pieces fit together, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
`CLAUDE.md` is a symlink to this file; edit this file only.

## Read first

If `HANDOFF.md` exists at the repository root, read it before anything else. It carries in-flight
state from a previous session and is not tracked in git.

## What this is

A personal newspaper for one reader. A TypeScript job on GitHub Actions gathers yesterday's news
at 6 am (Vietnam time, with fallbacks), saves an edition to Google Drive, and sends a digest over
Zalo. A web app and a macOS app read the same files. Plan and decisions:
[docs/PLAN.md](docs/PLAN.md).

## Invariants

**Dependencies point inward.** `domain` imports nothing. `application` imports `domain` and
reaches the world through `ports.ts`. An adapter never imports another adapter. Only `apps/*`
sees everything. `eslint.config.js` enforces this.

**No news older than seven days stays in Drive.** Deletion is permanent, so `expiredDays` refuses
an abnormal number of days and a file with an unreadable day is left alone. Never loosen either.

**Test data never meets real data.** Every Drive query names its `space`. Probes use `probe`, the
job uses `main`.

**The digest goes out once a day.** State is saved after sending: a crash repeats a digest, never
loses one. A later run only cleans up when an earlier one succeeded.

**Every item links to its original source.** A link is never cut; an item is never split.

**Claude runs on the reader's Pro plan.** `ANTHROPIC_API_KEY` is removed from its environment, since
it would bill an API account. Every request goes through `MeteredModel`, which holds the daily limit.
The digest must work without Claude.

**Apps change files, never replace them.** Web and Mac can edit the same file: read it, apply one
change, write it back. A change runs more than once, so it must give the same result each time.

**News is untrusted text.** Only http and https links are kept, tags are stripped, and Claude gets
no tools.

**The repository and its Actions logs are public.** Never commit or log news, taste, a source
the reader added, personal details, or company names. Personal data lives in Drive, tokens in Actions secrets.

**The Drive files are a contract.** `packages/contracts` defines them for every app. A change an
older build would misread needs a new `version`.

## Layout

| Path                   | Role                                                    |
| ---------------------- | ------------------------------------------------------- |
| `packages/domain`      | Rules: days, filter, dedupe, rank, digest, retention    |
| `packages/application` | Use cases and ports                                     |
| `packages/contracts`   | Drive file formats, with fixtures shared by every app   |
| `packages/adapters/*`  | One module per outside service                          |
| `apps/job`             | Morning job, probes, sign-in helpers                    |
| `apps/web`             | The paper in the browser, on GitHub Pages under `/app/` |
| `apps/mac`             | The paper on the Mac, readable offline; update window   |
| `.github/workflows`    | CI, morning schedule, probes, Pages                     |
| `site/`                | Home page and privacy policy, on GitHub Pages           |
| `scripts/`             | Checks, git hooks, release, install, timer on Google    |
| `releases.json`        | Release notes the macOS app reads from GitHub           |

Every module has a `README.md` (Owns, Must not, Tests). The pre-commit hook rejects one without.

## Build and test

```bash
npm ci
scripts/git-hooks/install.sh   # once per clone
scripts/verify.sh              # typecheck, lint, format, tests, CVEs, secrets; before every commit
npm run web                    # the web app; add ?demo to the address for an invented paper
npm run morning:dry-run        # real feeds, prints the digest, saves and sends nothing
npm run morning:dry-run -- --claude   # the same with Claude: about 40,000 tokens of this Mac's account
```

## After each feature

1. Clean up and refactor what changed.
2. Check for CVEs (`npm audit`, part of `verify.sh`) and for performance problems.
3. Update the docs it touches: the module `README.md`, `docs/`, this file.
4. Run `scripts/verify.sh`.
5. Commit and push.

## Code

- Names are clean and concise, and still easy to read. No abbreviations to decode.
- Doc comments are short, one line when possible, and only where the name is not enough. Comments
  say why, not what.
- Node runs the TypeScript directly: no enums, no parameter properties, `.ts` in imports.
- Use cases and rules never call `new Date()` or `fetch`; they get a clock or a port.
- A rule both TypeScript and Swift need is tested on both sides against `packages/contracts/fixtures`.
- Swift: one package in `apps/mac/Packages`, Swift Testing, build settings only in `Base.xcconfig`.
- Tests use fakes and recorded shapes: no network, no accounts, no tokens.
- UI text is Vietnamese. Technical terms with no good Vietnamese word stay in English (input,
  output, token).
- Docs, code, and commits are in English, with plain ASCII punctuation: a hyphen, never an em dash.
- No new `.md` at the root beyond this file and `README.md`.

## Commits

- Plain `git commit`. No commit skill.
- Subject `type: summary`, lowercase, no trailing period, at most 72 characters. Types: `feat`,
  `fix`, `ui`, `perf`, `refactor`, `test`, `build`, `ci`, `chore`, `docs`, `revert`.
- `feat`, `fix`, `ui`, and `perf` subjects become release notes: write them for the reader.
- No AI attribution and no generated trailer. No `--no-verify`.
- Stage explicit paths; never `git add -A` or `git add .`.

## Secrets - never read, print, or commit

- `.env.local` and any `.env*` except `.env.example`, `client_secret*.json`, `Secrets.xcconfig`.
- An example value is the literal `temp`.
- The Zalo token is part of its request address: an error never carries the address.

## Gotchas

1. **Thanh Niên writes two-digit years and HTML entities inside CDATA.** `parseFeed` tests hold
   the real shapes; add one when a paper changes.
2. **VnExpress "tin mới nhất" is empty and Thanh Niên's home feed spans five hours.** Use section
   feeds, which reach back past yesterday.
3. **Google sign-ins expire after 7 days while the OAuth app is in "Testing".** Publish it, as
   in [docs/SETUP.md](docs/SETUP.md), then sign in again.
4. **CI does not build the Mac app.** `scripts/verify.sh` builds it here.
5. **GitHub's schedule cannot be relied on:** on 2026-12-29 it never ran. `scripts/google-timer.js`, pasted
   into Google Apps Script, starts the job. After a change to it, paste it again and run `install`.
6. **Claude Code is pinned in two workflows,** `morning.yml` and `probe.yml`: change both. Its `--bare`
   mode ignores the Pro token, and it refuses a JSON Schema that has `$schema`.
7. **The Claude token lasts one year.** When it expires the paper still comes out, ranked by rules.
8. **The Mac app has no provisioning profile,** so the data protection keychain refuses it. The sign-in is
   in the login keychain, and `install-app.sh` signs each build with the same certificate, or macOS would ask
   for the keychain password after each update. Only the build that made a keychain item may delete it.
9. **Never size SwiftUI content by its own measured width.** It draws itself forever and hangs the app.
   Measure the scroll view, or write a `Layout`, as `EditionScreen` does.
