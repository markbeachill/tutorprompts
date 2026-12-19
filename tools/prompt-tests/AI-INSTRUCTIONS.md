# AI instructions: setting up and running the prompt test kit

For an AI assistant (Claude Code or similar) helping Mark set up the prompt test kit on his Windows computer, run it, and read the results. Read `AI-EXPLAINER.md` first for what the kit is.

Work from the repository root (on Mark's computer: `C:\Users\markb\Desktop\cowork\tutorprompts\tutorprompts`). Every command below is run from there.

## Never

- Never ask Mark to paste an API key into the chat, and never type, print, log or commit one. Mark sets it himself (step 3).
- Never commit anything from `Prompt test results/` or `tools/prompt-tests/prompt-tests.ini`. Both are in `.gitignore`; leave them there.
- Never change a prompt (anything in `src/prompt-library/` or `docs/prompt-libraries/`) because of a test result. Report what failed to Mark and let him decide. Library text changes need his sign-off.
- Never raise the budget in the settings file without Mark asking.

## 1. Check the computer

- Node 22 or later: `node --version`. If it is missing, ask Mark to install the LTS version from nodejs.org.
- The repository is up to date: `git pull`.
- The kit agrees with the built prompts: `node tools/prompt-tests/run.mjs --check`. It must end `Prompt test kit: OK.` If it lists problems, stop and report them; they usually mean the libraries need rebuilding (`python scripts/run_generator_checks.py --build-first`) or a source copy of a practice draft is out of date.
- The offline test: `node tools/prompt-tests/test.mjs` (no network, no key, no cost).

## 2. Make the settings file

Copy the example and edit the copy:

```bat
copy tools\prompt-tests\prompt-tests.example.ini tools\prompt-tests\prompt-tests.ini
```

Go through it with Mark:

- `[models]`: the **base** model (every run), the **compare** models (only used with `--compare`) and the **judge** (a different model from the base). Model ids go stale: check the provider's current list (for OpenRouter, openrouter.ai/models) and use ids exactly as written there, as `provider:model`. Providers: `openrouter`, `openai`, `anthropic`, `google`, `ollama`.
- `[prices]`: price per million tokens (input, output) for each model, from the provider's pricing page. The budget relies on them. A model with no price is estimated at `default`.
- `[budget]`: `per_run` and `per_month`. The runner stops before passing either.
- `[library]`: `mini` (cheaper) or `master` for the library cards.
- `[run]`: `cards = all`, or a list (`DD3, LV, audit`).
- `[schedule]`: `weekly SUN 09:00` or `daily 09:00`.

## 3. The API key (Mark does this himself)

With one OpenRouter key, all the example models work. Ask Mark to open a new Command Prompt and type, with his own key:

```bat
setx OPENROUTER_API_KEY "his-key-here"
```

then close that window. New windows and scheduled tasks see it. (Other providers: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, or a `file:` path in `[keys]` to a text file outside the repository.)

Check it is set without showing it: `node -e "console.log(process.env.OPENROUTER_API_KEY ? 'key is set' : 'key is missing')"`.

## 4. A small trial run

1. See what would run and what it would cost, without sending anything:

   ```bat
   node tools\prompt-tests\run.mjs --dry-run
   ```

2. Run one cheap card:

   ```bat
   node tools\prompt-tests\run.mjs --cards DD4 --limit 1
   ```

3. Open the run page it prints (`Prompt test results\runs\<date>\index.html`) and check with Mark that the reply and the judge's marking make sense.
4. Then a level comparison, which Mark reads side by side: `node tools\prompt-tests\run.mjs --cards LV1 --limit 1`.

## 5. Schedule it

Print the command for the `[schedule]` setting:

```bat
node tools\prompt-tests\run.mjs --schedule
```

Show it to Mark, and run it only when he agrees. It creates a Windows task, "TutorPrompts prompt tests", that pulls the repository and runs the kit within the budget, writing to `Prompt test results\scheduled.log`. Run the trial (step 4) first, so the results folder exists. To check: `schtasks /Query /TN "TutorPrompts prompt tests"`. To remove: `schtasks /Delete /TN "TutorPrompts prompt tests" /F`.

## 6. Reading results and reporting

- `Prompt test results\coverage.html`: every card, its worst result, how many of its cases have run, when, and "changed since" where the prompt, source or card changed after the last run.
- `Prompt test results\runs\<date>\index.html`: that run's cases. Each case page has the checks, the judge's reasons and quotes, and the conversation.
- `compare.html` (after `--compare`): the same case on each model, side by side.
- `spending.csv`: every call and its cost.

Results: **pass**; **minor** (only unstarred checks failed); **fail** (a ★ check failed); **unsure** (the judge could not decide); **broken** (the call failed: usually the key, a model id or the network).

When reporting to Mark:

1. Start with ★ failures that look real: quote the tutor's words and the check.
2. Then check the judge. A judge can be wrong. Read the transcript before calling a failure real, and say when you think the judge misread it.
3. Group repeats (the same failure on several tools usually points to shared text such as the global rules or the app header).
4. Say which model, which delivery (chat or direct) and which library release (on the run page).
5. Suggest what to look at, but do not edit prompts.

## Order of runs

Each run spends its budget in this order: cases whose prompt, source or card changed since their last run; then last run's fail, minor, unsure and broken cases; then cases never run; then the oldest. Ties go Draft Desk cards first, then level cards, then library cards. A full pass of every card costs roughly 45 USD on a mid-priced model at the example prices, so at a few dollars a run the kit covers everything over several weeks, and always re-runs what changed first.
