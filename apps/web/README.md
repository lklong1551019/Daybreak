# web

The paper in the browser: today, the last seven days, read later, taste, sources, and tokens. Static files on
GitHub Pages at `/Daybreak/app/`; there is no server.

| Path             | Role                                                             |
| ---------------- | ---------------------------------------------------------------- |
| `src/model`      | What is loaded, unsaved changes, sign-in state, addresses        |
| `src/data`       | Google sign-in and Drive behind `Library`, and the invented demo |
| `src/screens`    | One file per screen                                              |
| `src/components` | Stories, pictures, the undo message, the token chart, wording    |
| `src/theme.css`  | Every color and font, light and dark; the Mac's `Theme` matches  |

**Owns**: showing the edition, and the reader's changes: read, read later, taste, links to learn from, sources. A
change shows at once, is applied to the newest file in Drive, and waits when that fails.

**Must not**: rank, sum up, or reorder news: the job has done that. Keep anything in the browser: the
Google token and the news live in memory. Send a referrer to a paper.

**Tests**: model and screens with an invented paper; `e2e/` runs the built page in Chrome, once against a
stand-in for Google.

```bash
npm run web           # http://localhost:5173/Daybreak/app/?demo needs no account
npm run web:e2e
```

The page loads again when the reader comes back after ten minutes. Left open, it looks every ten minutes from
6 am until today's paper is there.

To sign in locally, put `VITE_GOOGLE_CLIENT_ID=<web client id>` in `apps/web/.env.local`; see
[docs/SETUP.md](../../docs/SETUP.md#5-web-app).

A Google token lasts one hour in a browser and there is no way to renew it without a click. Google
refuses to sign in inside another app's built-in browser, so open the digest's link in a real one.
