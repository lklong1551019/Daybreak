# Drive

The paper as it is in the reader's Google Drive, and the copy on this Mac.

**Owns**: the Google sign-in (`GoogleAuth`, PKCE, no secret), its token in the login keychain, the files
and tags in the "Daybreak" folder (`DriveLibrary`), their JSON (`FileFormat`), and the offline copy
(`FileSnapshotStore`, in the app's sandbox).

**Must not**: write a file the job writes. Write over a file it cannot read. Pass on a cause that could
quote a file or a token.

**Tests**: against `FakeGoogle`, a small stand-in for sign-in and Drive, and the shared examples in
`packages/contracts/fixtures`.
