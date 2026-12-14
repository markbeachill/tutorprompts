# Draft Desk reply test kit

After ChordMusic's sound test kit: real AI replies are registered once, Draft Desk's own readers run over all of them, and each run's results are kept so you can see what a change to a reader, or a new model, does.

It answers the agreed "test WT4-S in real chats" step: which chats and models keep the reply formats (the sentence review, the summary markers, direct JSON Lines), which break them, and whether a change to the reader helps.

No dependencies and no network: the readers are the app's own files (`docs/draft-desk/js/core.js`, `sentences.js`, `review.js`), used exactly as `app.js` uses them.

## Commands (from the repository root)

```sh
node tools/reply-test-kit/run.mjs                    # read every reply, save the run, compare with the last run
node tools/reply-test-kit/run.mjs --only id1,id2     # just these replies
node tools/reply-test-kit/run.mjs --compare          # the last two runs (or give two run files)
node tools/reply-test-kit/run.mjs --check            # CI: every reply reads as its "expect" says; writes nothing
```

Runs are saved in `Reply test kit/runs/` at the repository root (ignored by git). The table shows, for each reply, what Draft Desk read it as (sentence review, feedback or summary), how many sentences with mistakes and how many mistakes it found, sentence notes it could not match, direct records read and broken, and tables. Under it, a line per provider and model: how many of its replies read as expected.

## Registering a real reply

1. Start a **practice draft** in Draft Desk (New draft, Or start from a practice draft). Never register a reply about a student's own work: this repository is public.
2. Ask the tutor with the tool you are testing, in the chat or model you are testing. Copy the reply back the way a student would (the chat's copy button, or selecting the text) and save it to a file. For a direct reply, save the raw text the model returned (Draft Desk's diagnostic log shows it).
3. Register it:

   ```sh
   node tools/reply-test-kit/run.mjs add reply.md --tool WT4-S --provider ChatGPT --model "free plan" --student practice:gcse-uniform --copied "copy button" --note "December 2026"
   ```

   Add `--delivery direct` for a direct reply. The file is copied into `src/draft-desk/replies/`, and an entry goes into `registry.json` with `source: "real"` and an `expect` taken from what Draft Desk reads now.
4. Check `expect`: it must say what Draft Desk **should** read. If Draft Desk misread the reply, correct `expect` and add `"known": "what goes wrong"`. The kit then lists it as a known problem (CI still passes), and tells you when a reader change makes it read as expected, so you can remove `known`.

## The registry

`src/draft-desk/replies/registry.json`, one entry per reply:

| Field | Meaning |
|---|---|
| `id` | Short name, lower case with hyphens |
| `reply` | The reply file, from `src/draft-desk/` |
| `student` | The writing sent: `practice:<id>` (`docs/draft-desk/js/practice.js`) or a file from `src/draft-desk/`; empty if not needed |
| `tool`, `delivery` | The Draft Desk tool code and `chat` (copied back) or `direct` (Draft Desk sent it) |
| `provider`, `model`, `date`, `copied` | Where the reply came from and how it was copied |
| `source` | `real`, or `made-up` for replies written to test the reader |
| `expect` | What Draft Desk should read: any of `kind`, `found`, `sentences`, `mistakes`, `unmatched`, `echoDiffers`, `records`, `broken`, `tables` |
| `known` | Optional: a problem Draft Desk has with this reply now |

The first entries are made-up samples (the contract test's fixtures, a copy-button reply, a reply without markers, a reply that ignored the format, direct JSON Lines with a broken line and a conversation summary), so the kit and its CI check work before any real reply is registered.
