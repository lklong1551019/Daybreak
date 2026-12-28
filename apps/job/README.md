# job

The morning job and its helper commands. The only place that knows every adapter.

| Command                                    | Does                                                     |
| ------------------------------------------ | -------------------------------------------------------- |
| `npm run morning`                          | Gathers, saves to Drive, sends to Zalo, deletes old days |
| `npm run morning:dry-run`                  | Gathers and prints; needs no account                     |
| `npm run morning:dry-run -- --claude`      | The same with Claude, signed in on this Mac              |
| `npm run probe -- feeds claude drive zalo` | Checks outside services; `zalo` sends one message        |
| `npm run google:login`                     | Signs in and saves the refresh token to `.env.local`     |
| `npm run zalo:chat-id`                     | Saves the chat id to `.env.local`                        |

**Must not**: hold rules. A decision about news belongs in `domain`.

**Tests**: configuration, and the sign-in hand-back against a real local server.
