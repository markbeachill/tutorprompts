# Draft Desk AI connection review

**Review brief for a future AI assistant.** Compare the checked-out implementation against current official provider documentation. Report what still works, what changed, what is uncertain and the smallest safe follow-up. Start read-only. A review alone does not authorise sending student writing, spending credits, signing in, changing account settings, changing prompts or publishing a build.

Baseline recorded 14 December 2026 for Draft Desk 0.7.0. This describes the code, without certifying live accounts, pricing or future access. Record a new review date and commit each time. Review after connection failures, deprecations, authentication changes or before a major desktop release.

## Where to look

- `docs/draft-desk/js/ai.js` defines chat links, provider and model lists, request bodies, response parsing, error messages, PKCE helpers and allowed hosts. Trace `buildRequest`, `modelListRequest`, `readModelList`, `readResponse` and `streamResponse`.
- `docs/draft-desk/js/connect.js` handles Settings, model choice, sign-in redirects, secrets, connection testing and `ask`. Browser requests use fetch. Desktop requests use `desktop/preload.js` and `desktop/ai-bridge.js`. Check `desktop/main.js` for browser permissions and external navigation.
- `docs/draft-desk/js/app.js` owns the sent snapshot, progress, retry, saved feedback and follow-ups. `review.js` handles direct WT4-S sections and validation. Direct requests always use the generated direct prompt (`templates.direct`), never a prompt edited in the browser. Read [the library map](library-map.md) before changing a response format.

## Connection inventory

| Route | Where and how | Request and result in this version | Review against |
|---|---|---|---|
| Copy, download or Copy and open | Web and desktop, default. Student chooses ChatGPT, Claude, Gemini, Copilot, Le Chat or a custom URL. | App prepares text and can open a link. The student submits it and pastes a reply or summary back. No API credential. | `CHAT_APPS`, `chatLink`, current official chat entry pages, paste markers and clipboard permissions. |
| ChatGPT plan sign-in | Desktop. System browser, OAuth authorisation code, PKCE S256 and loopback. App checks for plan scope. | Bearer token to `api.openai.com/v1/responses`. `store: false`, `stream: true`. Server-sent events (SSE). | [Open-source sign-in](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) and [Responses](https://developers.openai.com/api/reference/resources/responses/methods/create). Recheck supported plans, consent, quotas, scopes, dynamic registration and token refresh. |
| OpenAI API key | Web and desktop. Separate API billing and bearer key. | Same Responses endpoint with `input` and `max_output_tokens`. Reads the returned JSON text or message content. | [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create). Check model support, output caps, storage defaults and incomplete status independently of sign-in. |
| Anthropic API key | Web and desktop. `x-api-key`, `anthropic-version` and browser access header. | `api.anthropic.com/v1/messages`. Text content blocks and `stop_reason`. | [Messages](https://platform.claude.com/docs/en/api/messages/create). Check the exact version header, browser opt-in, model lifecycle, refusals and token limits. |
| Google Gemini API key | Web and desktop. `x-goog-api-key`. | `generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`. Maps assistant turns to `model`. Reads candidate parts and finish reason. | [Generate content](https://ai.google.dev/api/generate-content). Check API version, model discovery, safety blocks and empty candidates. |
| OpenRouter sign-in | Web redirect or desktop loopback. PKCE code exchange at `openrouter.ai/api/v1/auth/keys` yields an app key. | Same completion route as OpenRouter API key. Provider and model selection can affect cost and data handling. | [OpenRouter OAuth](https://openrouter.ai/docs/guides/overview/auth/oauth). Check redirect and state requirements, key limits, expiry and revocation. |
| OpenRouter API key | Web and desktop. User supplies a bearer key. | `openrouter.ai/api/v1/chat/completions` with messages, referer and title. Reads choices and finish reason. | [OpenRouter documentation](https://openrouter.ai/docs). Check routing, provider retention, pricing, model IDs and errors inside successful HTTP responses. |
| Ollama | Web and desktop. No key. Default `http://localhost:11434`. | `/api/tags` lists models. `/api/chat` uses `stream: false`. | [Ollama chat](https://docs.ollama.com/api/chat). Verify the actual host and model before calling it local. Check allowed origins, browser private-network restrictions and model availability. |

Model discovery is separate from generation. OpenAI, Anthropic and OpenRouter use their respective `/v1/models` or `/api/v1/models` routes, Google uses `/v1beta/models` and Ollama uses `/api/tags`. Check provider-specific filters and fallback model IDs. A successful listing cannot prove a request will succeed.

## Sign-in, data and recovery

1. Inspect the ChatGPT constants in `desktop/ai-bridge.js`. The code requests `chatgpt.tokens.use.direct` alongside identity, offline and resource scopes. It uses `auth.openai.com`, a callback on `127.0.0.1` starting at port 1455 with `/auth/callback`, state and a PKCE verifier. Inspect the returned client ID, token expiry handling, serialised refresh, rotation and sign-out revocation path using synthetic fixtures only. Never paste a token or callback URL into a report.
2. OpenRouter web sign-in keeps the pending verifier and state in session storage and removes the code from the URL. Check how a missing versus mismatched state is handled. Desktop uses a temporary local listener. Verify current provider rules before changing either flow.
3. Browser keys are in `draftDesk.keys.v1` in local storage. Desktop secrets are in `ai-secrets.json` under Electron userData. The app uses Electron safeStorage when available and can fall back to plaintext. Check the Settings warning. Never open the real secrets file for a routine review. The desktop host allowlist and browser CORS rules are distinct.
4. A direct request sends the filled template, selected writing and relevant settings. Check assignment briefs, previous drafts, context sentences and follow-up history when assessing data exposure. A direct ChatGPT request creates no ordinary chat in the sidebar through this code. Draft Desk keeps its own history. Check provider retention policies separately. Local backups and AI-use records may include private text.
5. ChatGPT deltas give live activity. `response.completed` confirms completion. Failed, incomplete or disconnected streams require checking saved results. Other routes may only show waiting until a complete response arrives. Refresh reads local counters. Cancel aborts the local request and cannot guarantee remote cancellation or a refund. Monitored reviews have no fixed five-minute cutoff. Sign-in and unmonitored desktop fetches still have timeouts.
6. Settings exposes local diagnostics. Desktop files are `logs/draft-desk.log` and `.log.1` under userData. Web uses `dd-local-diagnostics`. Check timing, HTTP status where available, outcome, section and counts. Never add raw messages, student text, authorisation headers, API keys or sign-in URLs. Keep ordinary user history separate from diagnostics.

## Repeatable review

- Record date, branch, commit, Draft Desk version, toolkit version, platform and affected route. Read the source before consulting current provider docs, release notes, deprecations and status pages. Cite official URLs and dates. Identify assumptions and unavailable evidence.
- Compare authentication, account eligibility, billing, rate limits, model IDs, API versions, streaming event names, tool/output support, context budgets, endpoint hosts, CORS, data use and retention. Distinguish a provider change from a network problem or local parser bug.
- Run `node src/draft-desk/test-core.mjs` and `node src/draft-desk/test-release.mjs`. Test with mocks for 401, 403, 429, server errors, empty results, split UTF-8, lost connections, cancellation, restart and resume. Check that duplicate, missing or truncated records cannot become a clean sentence. Inspect synthetic logs for leaks.
- For an explicitly authorised live check, use Settings > Test connection with harmless sample text. Record provider, model, status and timing only. An actual long review is a separate test and may consume allowance. Never use stored student drafts as fixtures.
- Return one row per route with the fields below. Separate a suggested fix from an implemented fix. Do not alter shared library code in a connection review.

| Date and commit | Route and platform | Code location | Official source and date | Observed difference | Impact | Tests and gaps | Recommended action |
|---|---|---|---|---|---|---|---|
| YYYY-MM-DD and SHA | Provider and mode | File and function | URL | Unchanged, changed or unknown | Who is affected | Mock, live or untested | Keep, investigate or patch |
