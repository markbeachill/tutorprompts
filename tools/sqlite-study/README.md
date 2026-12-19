# Draft Desk SQLite feasibility lab

This is an isolated experiment outside the deployed site. It does not open an installed Draft Desk profile, use a real backup or contact an AI. Use generated fixtures only. The SQL schema is experimental and has no upgrade path.

## Run on Windows

Use a checkout with the desktop dependencies installed from its lockfile, Node 22.22 or newer and Chrome. The measurements used Node 26.3 for the driver. From the repository root in PowerShell, install the two test packages in a separate temporary folder.

```powershell
$lab = Join-Path ([IO.Path]::GetTempPath()) ("draft-desk-lab-" + [guid]::NewGuid())
npm.cmd install --prefix $lab --ignore-scripts --no-audit --no-fund '@sqlite.org/sqlite-wasm@3.55.0-build1' 'playwright@1.56.1'
$env:NODE_PATH = Join-Path $lab 'node_modules'
node tools/sqlite-study/run.mjs
node --max-old-space-size=4096 tools/sqlite-study/baseline.mjs
```

Allow several minutes and several GB of free temporary space. The test starts a temporary loopback static server and a fresh Playwright profile. The only POST transfers the lab database back to the local test process for comparison. The runner uses Electron in Node mode, never the production UI. The crash test deliberately exits a child process with status 77. The parent checks this and reopens the database. The runner removes its generated databases on exit. Set DD_CHANNEL to another installed Chromium channel to repeat the browser trial.

## What the measurements mean

- model.mjs generates 1,000-word synthetic drafts, three full versions, one tutor request and ten exchanges per draft. It alternates tools, cycles through direct, imported and manually recorded conversations, and includes unfinished replies. The 30-draft migration test also includes settings, UI selection and a trashed draft.
- native.mjs exercises actual ZIP and JSON readers, rejection of duplicate IDs in one transaction, cross-runtime compatibility, an interrupted write, integrity checks and a separate database snapshot. The SQL tables hold draft bodies, metadata and ordered steps. Nested turn data stays JSON. The index supports counting requests by tool. It does not yet support full-text search or grading.
- worker.mjs uses the official SQLite WASM build with an OPFS synchronous access handle pool. The host uses ordinary static responses under a project subpath, no isolation headers, JavaScript module MIME types and application/wasm. These files are never shipped in docs.
- run.mjs checks the current store, SQL import/export and a second tab, interrupts a worker in an open transaction, reloads and exercises both sizes. The initial 30 records are already present. Growth times include generating fixtures and inserts in batches of 100. SQL list, count and update times are medians of 11 local calls in milliseconds. Reopen times exclude the full integrity check, runtime startup and UI rendering. Browser SQL runs inside a worker and excludes messaging. Native code reuses prepared statements.
- The browser IndexedDB comparison uses 1,000 drafts. It times the existing save path through transaction completion versus a minimal one-record write to the same store. The latter is a lower bound and skips production safeguards. baseline.mjs measures CPU time only for preparing those changes in Node at both sizes, with five repetitions. It also measures a 300-draft ZIP. It deliberately avoids allocating a 10,000-draft ZIP.

See [findings and decision](../../project-docs/draft-desk-sqlite-feasibility.md).
