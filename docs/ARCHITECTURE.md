# Architecture

## Modules

```
apps/job  ->  packages/adapters/*  ->  packages/application  ->  packages/domain
                     |                                               ^
                     +------------>  packages/contracts  ------------+
```

| Module                                                    | One job                                |
| --------------------------------------------------------- | -------------------------------------- |
| [domain](../packages/domain/README.md)                    | The rules, as pure functions           |
| [application](../packages/application/README.md)          | The use cases, and the ports they need |
| [contracts](../packages/contracts/README.md)              | The JSON files in Drive                |
| [feeds-rss](../packages/adapters/feeds-rss/README.md)     | RSS and Atom                           |
| [feeds-hn](../packages/adapters/feeds-hn/README.md)       | Hacker News                            |
| [store-drive](../packages/adapters/store-drive/README.md) | Google Drive                           |
| [notify-zalo](../packages/adapters/notify-zalo/README.md) | Zalo Bot                               |
| [llm-claude](../packages/adapters/llm-claude/README.md)   | Claude Code CLI                        |
| [job](../apps/job/README.md)                              | Wires them together                    |

To add a source type, write an adapter that implements `FeedReader` and list it in
`apps/job/src/ports.ts`. Nothing else changes.

## The morning run

1. `collectNews`: read every enabled section, keep yesterday's articles (Vietnam time), drop
   labels such as "[Video]" from titles, drop hidden topics and keywords, group one story told by
   several papers.
2. `buildEdition`: score by topic weight, likes, and coverage. Keep 12, at most 4 per topic.
3. Save the edition, then `sendDigest`: the top 5, each with its link.
4. Save the job state, then `purgeOldData`.

| What fails                 | What happens                                        |
| -------------------------- | --------------------------------------------------- |
| One feed                   | Logged; the rest goes out                           |
| Every feed, Drive, or Zalo | The run fails, GitHub emails, 7 am tries again      |
| Zalo refuses the wording   | Sent again without summaries, then as a bare notice |

## Files in Drive

One folder, `Daybreak`. Files are found by hidden tags (`appProperties`), never by name.

| File                         | Written by | Kept                                    |
| ---------------------------- | ---------- | --------------------------------------- |
| `edition-<day>.json`         | job        | 7 days, then deleted for good           |
| `job-state.json`             | job        | always, one small file                  |
| `sources.json`, `taste.json` | apps       | always; defaults apply until they exist |

The job and the apps never write the same file, so there is nothing to merge.

## The macOS app

A shell so far: icon, empty main window, update window. See [apps/mac](../apps/mac/README.md) and
[RELEASE.md](RELEASE.md).

## The public site

[site](../site/README.md) holds the home page and the privacy policy that Google asks for. The Pages
workflow publishes it at `https://lklong1551019.github.io/Daybreak/`. The web app will join it under
`/app/`.

## Pictures

An edition holds the address of each picture, not the picture. The apps load it from the paper when
the reader looks, without sending a referrer, and fall back to a text layout. Android Developers
Blog and Hacker News give no picture.
