<img src="docs/icon.png" width="96" alt="">

# Daybreak

A personal morning newspaper. At 6 am it gathers yesterday's news, keeps what matches one
reader's taste, saves the edition to Google Drive, and sends the top five over Zalo.

- **Sources**: VnExpress, Thanh Niên, Android Developers Blog, Google Blog, 9to5Google, Android
  Authority, Hacker News. Every item links to the original.
- **Seven days only**: older editions are permanently deleted from Drive.
- **No server**: GitHub Actions runs the job, with a second try at 7 am.
- **Private data stays private**: news and taste live in Drive, tokens in GitHub secrets.

| Part                                                   | State   |
| ------------------------------------------------------ | ------- |
| Morning job (gather, rank by rules, save, send, purge) | built   |
| Ranking and summaries by Claude                        | planned |
| macOS app: icon and update window                      | shell   |
| Web app, reading the paper on the Mac                  | planned |

## Try it

Node 24 or newer. The dry run needs no account: it reads the real feeds and prints the digest.

```bash
npm ci
npm run morning:dry-run
```

To run it for real, follow [docs/SETUP.md](docs/SETUP.md).

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data in Drive, and the morning run
- [docs/SETUP.md](docs/SETUP.md): Google, Zalo, Claude, and GitHub setup
- [docs/RELEASE.md](docs/RELEASE.md): installing, updating, and releasing the macOS app
- [docs/PLAN.md](docs/PLAN.md): decisions and phases (Vietnamese)
- [AGENTS.md](AGENTS.md): working notes for changing this repository
