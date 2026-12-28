# Setup

Values go into `.env.local` for this Mac (`cp .env.example .env.local`) and into the repository's
Settings > Secrets and variables > Actions, under the same names. Never paste one anywhere else.

## 1. Google Drive

1. In [Google Cloud](https://console.cloud.google.com), create a project and enable the Drive API.
2. OAuth consent screen: External, scope `drive.file` only. Then **publish the app**: in "Testing"
   the sign-in expires after 7 days.
3. Create an OAuth client of type Desktop. Put its two values in `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`.
4. Run `npm run google:login` and sign in. It saves `GOOGLE_REFRESH_TOKEN` to `.env.local`.

With `drive.file`, Daybreak sees only the files it made.

## 2. Zalo

1. Create a bot of its own and put its token in `ZALO_BOT_TOKEN`.
2. Write anything to the bot in Zalo, then run `npm run zalo:chat-id`. It saves `ZALO_CHAT_ID`.

## 3. Claude

1. In Claude, Settings > Usage: turn off usage credits, so nothing is ever billed.
2. Sign in with the personal Pro account, not a work one (`claude auth status` shows the plan).
3. Run `claude setup-token` and put the result in `CLAUDE_CODE_OAUTH_TOKEN`. It lasts a year.

Only the probe uses it so far.

## 4. Check each service

```bash
npm run probe -- feeds drive
npm run probe -- zalo            # sends one real message
```

Then run the **Probe** workflow in GitHub Actions for each service. What works on this Mac may not
work from GitHub: a paper can block foreign addresses.

## 5. Go

Run the **Morning** workflow once by hand. After that it runs by itself at 6:03 and 7:03.
