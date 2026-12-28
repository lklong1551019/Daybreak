# store-drive

Keeps small JSON files in one Google Drive folder.

**Owns**: the job's sign-in token, finding files by tag, retries, permanent deletion. `jobFiles` are written
by the job, `readerFiles` by the apps.

**Must not**: query without its `space` tag, which keeps test data and real data apart.

**Tests**: against `testing/fakeDrive.ts`, a small stand-in for the REST API.
