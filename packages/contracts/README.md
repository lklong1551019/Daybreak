# contracts

The JSON files in Google Drive, checked on the way in.

**Owns**: the format and `version` of `edition`, `sources`, `taste`, `reading`, `inbox`, `suggestions`, `usage`, and
`job-state`. `fixtures/` holds one example of each, read by the TypeScript and the Swift tests, plus the default
sources and taste.

**Must not**: do any I/O. An error names the bad field, never its value.

**Tests**: round trips, and refusal of newer versions and unsafe links. The default fixtures equal the job's own.
