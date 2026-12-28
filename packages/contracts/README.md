# contracts

The JSON files in Google Drive, checked on the way in.

**Owns**: the format and `version` of `edition`, `sources`, `taste`, `reading`, `inbox`, `suggestions`, `usage`, and
`job-state`. `fixtures/`
holds examples that every app must read the same way.

**Must not**: do any I/O. An error names the bad field, never its value.

**Tests**: round trips, and refusal of newer versions and unsafe links.
