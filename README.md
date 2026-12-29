<img src="docs/icon.png" width="96" alt="">

# Daybreak

A personal morning newspaper. At 6 am it gathers yesterday's news, keeps what matches one
reader's taste, saves the edition to Google Drive, and sends the top five over Zalo.

- **Sources**: VnExpress, Thanh Niên, Android Developers Blog, Google Blog, 9to5Google, Android
  Authority, Hacker News. Every item links to the original.
- **Seven days only**: older editions are permanently deleted from Drive.
- **Claude as the editor**: it picks the stories and sums them up in Vietnamese, on the reader's own Pro
  plan, within 100,000 tokens a day. Without it, the paper still comes out.
- **No server**: GitHub Actions runs the job, and a small Google script starts it each morning.
- **Private data stays private**: news and taste live in Drive, tokens in GitHub secrets.

| Part                                                  | State |
| ----------------------------------------------------- | ----- |
| Morning job (gather, rank, sum up, save, send, purge) | built |
| Ranking and summaries by Claude, with a daily limit   | built |
| Web app: read, read later, taste, sources, tokens     | built |
| Teaching taste with a link, confirmed by the reader   | built |
| macOS app: the same, readable offline, with updates   | built |

## Try it

Node 24 or newer. The dry run needs no account: it reads the real feeds and prints the digest.

```bash
npm ci
npm run morning:dry-run
```

The web app has a demo with an invented paper: `npm run web`, then open
`http://localhost:5173/Daybreak/app/?demo`.

To run it for real, follow [docs/SETUP.md](docs/SETUP.md).

## Tokens that expire

| GitHub secret             | Lasts                             | To renew                                        |
| ------------------------- | --------------------------------- | ----------------------------------------------- |
| `CLAUDE_CODE_OAUTH_TOKEN` | 1 year                            | `claude setup-token`, then replace the secret   |
| `GOOGLE_REFRESH_TOKEN`    | Until revoked, or 6 months unused | `npm run google:login`, then replace the secret |

When the Claude token expires the digest still comes, without Vietnamese summaries. Steps are in
[docs/SETUP.md](docs/SETUP.md#3-claude).

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data in Drive, and the morning run
- [docs/SETUP.md](docs/SETUP.md): Google, Zalo, Claude, and GitHub setup
- [docs/RELEASE.md](docs/RELEASE.md): installing, updating, and releasing the macOS app
- [docs/PLAN.md](docs/PLAN.md): decisions and phases (Vietnamese)
- [AGENTS.md](AGENTS.md): working notes for changing this repository
