# Setup

Values go into `.env.local` for this Mac (`cp .env.example .env.local`) and into the repository's
Settings > Secrets and variables > Actions, as **secrets** (not variables), under the same names. The
repository is public: never paste a value into a file, an issue, or a workflow.

## 1. Google Drive

1. In [Google Cloud](https://console.cloud.google.com), create a project and enable the Drive API.
2. OAuth consent screen: External, scope `drive.file` only, your own address under Test users.
3. Create an OAuth client of type Desktop. Put its two values in `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`.
4. Run `npm run google:login` and sign in. It saves `GOOGLE_REFRESH_TOKEN` to `.env.local`.

With `drive.file`, Daybreak sees only the files it made.

In "Testing" the sign-in expires after 7 days. To publish the app:

1. GitHub: Settings > Pages > Source: **GitHub Actions**, then run the **Pages** workflow.
2. Google, Branding: home page `https://lklong1551019.github.io/Daybreak/`, privacy policy
   `https://lklong1551019.github.io/Daybreak/privacy.html`, authorized domain
   `lklong1551019.github.io`. No logo: it would need a review.
3. Google, Audience: **Publish app**, until the status reads "In production".
4. Run `npm run google:login` again and replace the `GOOGLE_REFRESH_TOKEN` secret: the earlier
   sign-in keeps its 7-day limit.

## 2. Zalo

1. Create a bot of its own and put its token in `ZALO_BOT_TOKEN`.
2. Run `npm run zalo:chat-id` and write anything to the bot while it waits. It saves `ZALO_CHAT_ID`.

## 3. Claude

Claude picks and sums up the news on your own Pro plan, through a token that lasts **one year**.

1. In Claude, Settings > Usage: turn off usage credits, so nothing is ever billed.
2. In Claude, Settings > Privacy: turn off using your chats to improve the models.
3. Run `claude setup-token` and, in the browser, choose the personal Pro account, not a work one.
4. Paste the result straight into the GitHub secret `CLAUDE_CODE_OAUTH_TOKEN`. This Mac does not need a
   copy.
5. Put a reminder in your calendar for eleven months from now.

GitHub encrypts the secret, never shows it again, and hides it in logs. Only a step that names it gets
it, and pull requests from forks never do.

**Renewing.** Repeat steps 3 and 4, with the pencil next to the secret, then run the **Probe** workflow
with `claude`. An expired token does not stop the paper: the digest still comes, but with the papers' own
descriptions, English ones included, and the Morning log says `language model: Claude Code failed`.

**If it may have leaked**, delete the secret and revoke the token in the Claude account.

## 4. Check each service

```bash
npm run probe -- feeds drive
npm run probe -- zalo            # sends one real message
```

Then run the **Probe** workflow in GitHub Actions for each service. What works on this Mac may not
work from GitHub: a paper can block foreign addresses.

## 5. Web app

1. In the same Google Cloud project, create an OAuth client of type **Web application**. It has to be the
   same project: Drive shows an app only the files its own project made.
2. Authorized JavaScript origins: `https://lklong1551019.github.io` and `http://localhost:5173`. No
   redirect address.
3. Copy the client id (not the secret; the page never needs it) into the repository's Settings > Secrets
   and variables > Actions > **Variables**, as `GOOGLE_WEB_CLIENT_ID`. A client id is public.
4. Run the **Pages** workflow, then open `https://lklong1551019.github.io/Daybreak/app/` and sign in with
   the Google account that holds the "Daybreak" folder.
5. Add the variable `WEB_URL` with that address, so the digest ends with a link to the whole edition.

## 6. macOS app

1. In the same Google Cloud project, create an OAuth client of type **iOS**, with bundle id
   `com.lklong1997.Daybreak`. This type has no secret. App Store id and team id stay empty.
2. `cp apps/mac/Config/Secrets.example.xcconfig apps/mac/Config/Secrets.xcconfig`, and put the client id
   in `GOOGLE_CLIENT_ID`. Git ignores the copy.
3. Run `scripts/install-app.sh`, then sign in with the Google account that holds the "Daybreak" folder,
   and leave the Drive box ticked.

The sign-in stays in the login keychain. The script signs with this Mac's "Apple Development" certificate
when there is one (Xcode > Settings > Accounts > Manage Certificates), so macOS knows an update as the same
app. If it asks for the "login" keychain password, that is the password of this Mac's user: choose
**Always Allow**. Without a certificate, or with a new one, it asks again after an update.

## 7. The timer

GitHub's own schedule cannot be relied on: on 2026-12-29 it never ran. Google starts the job instead, even
with every computer off.

1. On GitHub, open Settings > Developer settings > Personal access tokens > Fine-grained tokens, and
   generate one: only the `Daybreak` repository, the permission **Actions: Read and write**, nothing else,
   and the longest expiration offered. It can start and stop runs, but not read secrets or change code.
2. On https://script.google.com, make a new project and paste [google-timer.js](../scripts/google-timer.js)
   over what is there.
3. Under Project Settings > Script properties, add `GITHUB_TOKEN` with the token. Never put it in the code.
4. In the editor choose the function `install` and press **Run**. Google warns that it has not verified the
   app, since you just wrote it: Advanced > Go to the project.

`install` also starts the job at once: look for a new **Morning** run under Actions. After that it starts at
about 6, 7 and 8 am in Vietnam, and the later runs do nothing once the digest is out. GitHub's schedule stays
as one more fallback. When a start fails, such as with an expired token, Google sends an email: make a new
token and change `GITHUB_TOKEN`.
