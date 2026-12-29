# Architecture

## Modules

```
apps/job, apps/web  ->  packages/adapters/*  ->  packages/application  ->  packages/domain
                               |                                               ^
                               +------------>  packages/contracts  ------------+
```

| Module                                                      | One job                                |
| ----------------------------------------------------------- | -------------------------------------- |
| [domain](../packages/domain/README.md)                      | The rules, as pure functions           |
| [application](../packages/application/README.md)            | The use cases, and the ports they need |
| [contracts](../packages/contracts/README.md)                | The JSON files in Drive                |
| [feeds-rss](../packages/adapters/feeds-rss/README.md)       | RSS and Atom                           |
| [feeds-hn](../packages/adapters/feeds-hn/README.md)         | Hacker News                            |
| [articles-web](../packages/adapters/articles-web/README.md) | The text of an article                 |
| [store-drive](../packages/adapters/store-drive/README.md)   | Google Drive                           |
| [notify-zalo](../packages/adapters/notify-zalo/README.md)   | Zalo Bot                               |
| [llm-claude](../packages/adapters/llm-claude/README.md)     | Claude Code CLI                        |
| [job](../apps/job/README.md)                                | Wires them together for the morning    |
| [web](../apps/web/README.md)                                | Shows the paper in the browser         |
| [mac](../apps/mac/README.md)                                | Shows the paper on the Mac, in Swift   |

To add a source type, write an adapter that implements `FeedReader` and list it in
`apps/job/src/ports.ts`. Nothing else changes.

## The morning run

`scripts/google-timer.js`, in the reader's Google account, asks GitHub to start the **Morning** workflow at
about 6, 7 and 8 am. GitHub's own schedule tries too, at 6:33 to 10:33, but cannot be relied on. The job
does not care who started it: the state in Drive says what is already done.

1. `collectNews`: read every enabled section, keep yesterday's articles (Vietnam time), drop
   labels such as "[Video]" from titles, drop hidden topics and keywords, group one story told by
   several papers.
2. `buildEdition`: `rankNews` has Claude score up to 150 titles in one request. Keep 12, at most 4 per
   topic, and read their pages. `summarizeNews` sums them up in Vietnamese, 6 to a request. A story with no
   picture in its feed gets the one its page names for sharing.
3. Save the edition, then `sendDigest`: the top 5, at most 2 per paper, each with its link.
4. Save the job state.
5. `learnTaste`: read up to 8 links waiting in the inbox and guess what they say about the reader.
   This runs at the later hours too, and a failure waits for the next run.
6. `purgeOldData`.

| What fails                       | What happens                                                     |
| -------------------------------- | ---------------------------------------------------------------- |
| The timer on Google              | Google emails; the later hours and GitHub's schedule try again   |
| One feed                         | Logged; the rest goes out                                        |
| Every feed, Drive, or Zalo       | The run fails, GitHub emails, the next hour tries again          |
| Zalo refuses the wording         | Sent again without summaries, then as a bare notice              |
| Claude, in any way               | Ranked by rules, with the papers' own descriptions               |
| Zalo, after the edition is saved | The next hour sends the saved edition; Claude is not asked again |

## Claude

`MeteredModel` stands between the use cases and the model. Before each request it checks the daily limit
of 100,000 tokens, counting what the request is likely to need. After it, it saves the usage and checks
the answer's shape. A normal morning takes 3 requests and about 40,000 tokens, and one more request when links wait.

Claude never supplies a link: a summary holding one is dropped. It also says when a page told nothing, such
as a login or a page that needs JavaScript: that story gets no summary and goes last.

## Files in Drive

One folder, `Daybreak`. Files are found by hidden tags (`appProperties`), never by name.

| File                         | Written by | Kept                                    |
| ---------------------------- | ---------- | --------------------------------------- |
| `edition-<day>.json`         | job        | 7 days, then deleted for good           |
| `job-state.json`             | job        | always; also how each source did        |
| `usage.json`                 | job        | 90 days of token counts                 |
| `sources.json`, `taste.json` | apps       | always; defaults apply until they exist |
| `reading.json`               | apps       | read and read later, 7 days             |
| `inbox.json`                 | apps       | links to learn from, until answered     |
| `suggestions.json`           | job        | what each link seems to say             |

The job and the apps never write the same file. Two apps can, so an app never writes back a copy it has
held: it reads the file, applies one change such as "mark this read", and writes the result.

## Teaching taste

The reader pastes a link, or presses "Bớt tin kiểu này" on a story, and the app adds it to the inbox.
The next run writes a suggestion for it: a few short interests. Nothing changes until the reader
confirms. Then the app adds the interests to `likes` or `dislikes` in `taste.json` and removes the link
from the inbox, which lets the job drop the suggestion. Liked and disliked words are hints for ranking;
only hidden topics and keywords remove news.

## The macOS app

Swift modules with the same direction of dependencies: `App -> Reader, Drive, Updates -> Domain`. The few
rules both sides need are written twice, in TypeScript and in Swift, and both are tested against
`packages/contracts/fixtures`.

What the reader does is kept as a list of changes, on top of the last copy of the paper. Both are in one
file in the app's sandbox, so the app opens at once, reads offline, and saves the changes when Drive is
reachable again. News older than seven days is dropped from that copy too, and signing out deletes it.

The Google clients of the job, the web app, and this app are three clients of one Google Cloud project:
Drive shows an app only the files its own project made.

See [apps/mac](../apps/mac/README.md) and [RELEASE.md](RELEASE.md).

## The public site

[site](../site/README.md) holds the home page and the privacy policy that Google asks for. The Pages
workflow publishes it at `https://lklong1551019.github.io/Daybreak/`, with the web app under `/app/`.

## Pictures

An edition holds the address of each picture, not the picture. The apps load it from the paper when
the reader looks, without sending a referrer, and fall back to a text layout. Android Developers
Blog and Hacker News give no picture.
