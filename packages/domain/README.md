# domain

The rules of the paper, as pure functions over plain data.

**Owns**: articles and stories, Vietnamese calendar days, hidden topics and keywords, duplicate
detection, title clean-up, scoring by rules, the edition and its page layout, reading marks, links that teach taste, edits to the
sources, the digest text, how long data is kept, token counting, default settings.

**Must not**: import anything, read the clock, or touch the network. Time comes in as an argument.

**Tests**: next to each file. `testing/builders.ts` makes valid test data.
