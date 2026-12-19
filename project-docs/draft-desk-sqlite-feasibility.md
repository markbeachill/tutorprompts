# Should Draft Desk move to SQLite?

19 December 2026 | Windows feasibility study | Draft Desk 0.23.0 code at b0f0f4b

**Decision. Keep IndexedDB for the current app. Fix save preparation and backup limits first.** SQLite passed enough tests to justify a desktop pilot when cross-draft searches, audits or test reporting need it. The web version is technically viable in Chrome, with a single database owner. A simultaneous change to both products would introduce avoidable migration and browser risks.

The [reproducible experiment](../tools/sqlite-study/README.md) is separate from the published app. It used synthetic material and disposable database files. No production profile, real draft, API account or real user backup was opened.

## The most useful result

The current store already writes only changed IndexedDB records. The expensive part happens earlier. After the typing delay, store.js turns **every** draft and its history into JSON and compares all of those strings to find the changes. It also loads the whole collection at startup. Switching SQL engines while keeping that design would leave the expensive work in place.

Chrome, 1,000 drafts, median of 11 edits through transaction completion in the first trial:

| Save path | Elapsed |
|---|---:|
| Draft Desk store as written | 200.6 ms |
| IndexedDB, write only the known changed draft | 1.1 ms |
| SQLite WASM, update the draft body in a worker | 9.1 ms |

The final confirmation run measured 183 ms, 1.0 ms and 7.4 ms respectively at 1,000 drafts.

These timings answer different questions. The IndexedDB shortcut verifies the final text after reopening, but omits metadata updates, protection against data loss, retries and other-window notification. The SQL test stores the body separately, uses full synchronous commits and excludes UI messaging. No timing includes the 600 ms typing delay or editor rendering. The result identifies a bottleneck, not a guaranteed speedup.

A separate Node simulation measured the CPU work of preparing changes. For 1,000 drafts, the full pass took about 173 ms and serialising one changed draft took 0.15 ms. At 10,000 it was about 2.1 seconds and 0.26 ms respectively. This is a preparation test only. It does not prove the current UI or browser database can comfortably load 10,000 drafts.

## What was tested

The fixtures contain 1,000 words, three saved versions, a request and ten exchanges per draft. They include directly received, imported and manually recorded discussions, unfinished messages, Unicode and a mix of tools. The small migration fixture also contains settings, a trashed draft and the selected draft. Larger collections were generated incrementally. This differs from the earlier 2,000-word sizing estimate.

| Question | Evidence and limits |
|---|---|
| Can the desktop package run SQLite? | Yes. Electron 39.8.10 in Node mode exposed Node 22.22.1 and SQLite 3.51.2. This runtime warns that node:sqlite is experimental. A packaged installer and renderer-to-main communication were outside this trial. |
| Can the web app use static hosting? | Chrome 159 ran SQLite WASM 3.55.0 in a module worker with OPFS, without cross-origin isolation. The live app returned HTTP 200 with no isolation headers. The repository workflow publishes docs. The lab reproduced the project subpath on loopback and served .mjs and .wasm with the expected MIME types. No lab files were deployed. Actual Pages delivery of those two file types remains to be checked before a release. |
| Can a second tab open the database? | The second Chrome tab was denied access to the OPFS pool while the first held it. A rapid page reload after terminating the large database worker also encountered a lock. The harness now explicitly releases handles for planned shutdown and retries lock errors for up to five seconds when reopening. Use a single writer with a clear switch-to-open-tab or retry screen. Never silently initialise a second empty store. |
| Can existing data move? | The current ZIP writer and readers handled a 30-draft backup and legacy JSON. A further run wrote the recovered state to the real IndexedDB store, reopened it and migrated that state in a worker. Exact object comparisons passed after SQL reassembly, including the conversation links and unsent replies. Duplicate draft IDs rolled back the entire migration. This was a synthetic state test, not an upgrade of an installed profile. Separate safety copies are outside the current backup format. |
| Are the files compatible? | Both directions passed for closed database snapshots. Chrome exported a database that native SQLite read and restored through Draft Desk ZIP. The browser read a native database and returned identical data. This is file exchange, not synchronisation between live databases. |
| What happens during a write failure? | Stopping the browser worker mid-transaction and reloading recovered the committed data. Exiting the native child during uncommitted updates and deletions also recovered it. Integrity and foreign-key checks passed. These checks do not simulate power loss, disk exhaustion, quota eviction or corruption of the only copy. |
| Can we back up a large database? | A native VACUUM INTO snapshot of the 10,000-draft database took about 4.5 seconds in one run. It reopened independently, passed integrity checking and matched both table counts. The small migration test compared all fields. The large snapshot test compared counts and integrity only. |

## Scale and speed

Representative first trial. Times are milliseconds, medians of 11 operations, excluding application startup. List reads the latest 50 IDs and titles. Count uses an index to find AT10 requests. Edit commits a new body on one draft. These are warm operations measured inside the runtime. Trials were on a shared Windows machine, so small differences should not be used to rank engines.

| Engine | Drafts | Database MiB | List | Count | Edit |
|---|---:|---:|---:|---:|---:|
| Chrome, SQLite WASM | 1,000 | 58.49 | 1.20 | 0.50 | 9.10 |
| Chrome, SQLite WASM | 10,000 | 584.45 | 1.00 | 0.90 | 9.60 |
| Electron, native SQLite | 1,000 | 58.49 | 0.26 | 0.27 | 10.29 |
| Electron, native SQLite | 10,000 | 584.45 | 0.22 | 0.65 | 9.24 |

Growing the collection from 1,000 to 10,000 in batches of 100 took 91 seconds in Chrome and 7.2 seconds natively, including fixture generation. Native code reused prepared statements. Browser code used the high-level execution API. A migration needs progress reporting and a safe restart path. The 584 MiB figure is logical database pages, excluding temporary files, snapshots and browser overhead.

### Final confirmation run

After implementing explicit handle release and bounded retry, Chrome reloaded the 10,000-draft database in a fresh worker and confirmed all 10,000 rows. The earlier abrupt-interruption test still passed at 30 drafts. The large reload used planned release. It does not prove that every abrupt browser shutdown will release the lock immediately.

| Engine | Drafts | List (ms) | Count (ms) | Edit (ms) |
|---|---:|---:|---:|---:|
| Chrome | 1,000 | 0.90 | 0.50 | 7.40 |
| Chrome | 10,000 | 0.90 | 0.80 | 7.10 |
| Electron | 1,000 | 0.22 | 0.25 | 5.78 |
| Electron | 10,000 | 0.20 | 0.42 | 9.09 |

Adding 9,000 drafts took 72.6 seconds in the browser and 6.3 seconds on desktop. The native snapshot took 4.05 seconds. Reopening the database and fetching 50 titles at 10,000 drafts took about 11 ms in the already initialised Chrome worker and 1.1 ms natively. The renderer and full startup path still need separate measurement.

The prototype keeps searchable tool and step fields alongside JSON for the less predictable details. It preserves existing data without committing Draft Desk to today's exact object shape. Full-text search, per-message queries, model comparisons and test verdicts would require additional indexes or tables.

## Backup risk independent of SQLite

The ZIP reader and desktop automatic writer have a 500 MiB ceiling. The manual ZIP writer has no matching size check. It stores uncompressed JSON alongside readable drafts, versions and AI-use records. A 300-draft sample was 39,808,834 bytes (38 MiB). At that ratio 10,000 drafts would be about 1.24 GiB. That is an extrapolation. The study did not create or restore such a ZIP. There is also a 16-bit ZIP entry count and no ZIP64 writer. A sufficiently large number of versions can exceed that count even with small texts.

Do not assume the 584 MiB SQL database could go through today's ZIP restore path. The snapshot used native SQLite directly. Fourteen daily snapshots plus the latest could consume about 8.6 GiB at this size. Storage planning must include retention and free space during writes.

## Recommended order

1. **Make backups reliably restorable.** Check size and entry counts before replacing a good backup. Add a tested large-backup path with bounded memory and verify restoration. Keep existing ZIP and JSON readers. Warn while there is still space to export.
2. **Optimise the existing store.** Track changed draft IDs, metadata and trash explicitly. Preserve the current protection against accidentally empty saves, missed writes on close, failure retries, migration and multiple windows. Retest with actual editing, backups and profile reopen. Load titles first and fetch histories on demand if startup becomes slow.
3. **Pilot SQLite on desktop when reporting needs it.** Keep SQL outside the UI thread. Migrate into a separate, versioned database, check every record, test a restore, then switch. Keep the old store intact until rollback has been tested. Use a snapshot for transfer, never an open database in a synchronised folder.
4. **Gate a web release on browser tests.** Confirm the real static assets on staging, a second-tab handover, reload and update behaviour, quota errors and a portable export. Edge failed to launch in this environment on two attempts before the test page loaded. Firefox and Safari were not tested. Keep the existing storage path available until those checks pass.

## Reference points

- [SQLite WASM persistent storage and OPFS concurrency](https://sqlite.org/wasm/doc/trunk/persistence.md)
- [Repository Pages deployment](../.github/workflows/deploy-github-pages.yml)
- [Current store](../docs/draft-desk/js/store.js), [ZIP writer and reader](../docs/draft-desk/js/zip.js), [desktop backup rotation](../desktop/main.js)
