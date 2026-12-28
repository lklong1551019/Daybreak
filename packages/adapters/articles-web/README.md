# articles-web

Reads the text of an article from its web page, for the summaries.

**Owns**: the download, its limits (15 seconds, 2 MB, HTML only), finding the paragraphs.

**Must not**: throw, or keep the text. A page it cannot read gives empty text, and the summary then
rests on the feed's description.

**Tests**: against small recorded pages.
