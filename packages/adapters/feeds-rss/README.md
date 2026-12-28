# feeds-rss

Reads RSS 2.0 and Atom feeds.

**Owns**: downloading (https only, 20 s, one retry, 5 MB limit), parsing, turning HTML into plain
text, finding the picture, warning when a feed is too short to hold all of yesterday.

**Must not**: choose or rank news. A section that fails is reported in `problems`, never thrown.

**Tests**: the shapes each paper really sends.
