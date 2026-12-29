# scripts

What is run by hand or by git, and the timer that runs on Google.

| Script                  | Does                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `verify.sh`             | Every check a change must pass, side by side; before each commit |
| `git-hooks/install.sh`  | Turns on the git hooks, once per clone                           |
| `check-readmes.sh`      | Fails when a module has no `README.md`                           |
| `secret-patterns.sh`    | What a secret looks like, for `verify.sh` and the hooks          |
| `install-app.sh`        | Builds, signs and installs the Mac app                           |
| `release.sh`            | Makes a release: version, notes, tag                             |
| `changelog.ts`          | Turns commit subjects into release notes                         |
| `render-app-icon.swift` | Draws the app icon                                               |
| `google-timer.js`       | Starts the morning job; runs in Google Apps Script, not here     |

**Must not**: print a secret, or change anything outside the repository without saying so.

**Tests**: `changelog.test.ts`, and `google-timer.test.ts` against stand-ins for Google's services.

## The timer on Google

Google Apps Script runs small JavaScript files on Google's computers, in the reader's account and for free.
Here it does one thing: at about 6, 7 and 8 am in Vietnam it asks GitHub to run `morning.yml`. The news, the
reader's taste and the other tokens never pass through it.

| Function       | When                    | Does                                                     |
| -------------- | ----------------------- | -------------------------------------------------------- |
| `install`      | Once, by hand           | Starts the job as a test, then replaces the three timers |
| `startMorning` | By the timers, each day | Asks GitHub to start the job; throws when it refuses     |

- **Install it**: [docs/SETUP.md](../docs/SETUP.md), step 7.
- **Check it**: on https://script.google.com, open the project. **Triggers** shows the three timers,
  **Executions** each time one ran. On GitHub the runs are under Actions > Morning.
- **Time**: Google promises the minute only within 15 either way, so 6:05 means 5:50 to 6:20.
- **When it fails**: Google emails a summary of failures. An answer of 401 means that the token has expired
  or is wrong; 403 or 404, that it may not run Actions in this repository.
- **Change it**: edit it here, run the tests, paste it over the old code and run `install` again. Google does
  not read this repository.
- **Stop it**: delete the timers under **Triggers**, then the token on GitHub.
- **Limits**: 20 timers and 90 minutes a day on a personal account. This uses three timers and a few seconds.
- **Token**: `GITHUB_TOKEN` in Script properties, never in the code. It can start, stop and delete runs of this
  repository, but not read its secrets or change its code. Anyone who may edit the project can read it, so
  do not share the project.
