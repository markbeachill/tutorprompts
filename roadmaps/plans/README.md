# Plans

This folder contains planning specifications for possible future toolkit changes. Files here are not live prompt-library behaviour until they are explicitly implemented in `src/`, rebuilt and tested.

Current plans:

- `in-tool-help-system-spec.md` — specification for a possible future in-tool help system and optional `EAL on` mode.
- `draft-desk-ideas.md` — ideas for developing Draft Desk (writing-process history, desktop signing and updates, testing, more tools).
- `draft-desk-prompt-formats.md` — review of what the Draft Desk app prompts send and ask for, whether those formats fit an app, and ranked recommendations (discussion only).
- `draft-desk-tool-formats.md` — each tool in Draft Desk by usefulness, with the reply format (JSON Lines or none) and paragraph or sentence numbering that would help, and the risks for the AI (discussion only).
- `draft-desk-and-chat-libraries.md` — Draft Desk compared with using a library in a chat, from a student's point of view: what each can do, how they could work together, estimated API costs, and Word, Google Docs, LibreOffice and Office Online options (discussion only).
- `draft-desk-app-only-rules.md` — inventory of Draft Desk app-only prompt text that changes tutor behaviour, for Mark to keep, cut or move into the libraries.
- `audiences-and-specialist-libraries.md` — which tools each level (GCSE to Writer) should see as an editable grid, how far the tutor may model wording for work and writer users, and whether Reflective Writer and other specialist libraries should share this repository's engine and Draft Desk (discussion only).
- `draft-desk-word-and-storage-plan.md` — staged plan (17 December 2026): Word open, edit, view and save, a shared formatting library, folder and IndexedDB storage, images, a lossless Word save and a Word editor trial, then the audiences items (grid, alternative wordings, Reflective Writer, connector, re-scan), with the decisions Mark needs to make (plan only). The Word track is on the back burner (Mark, 17 December 2026).
- `draft-desk-storage-from-chordmusic-plan.md` — staged plan (17 December 2026) for reusing ChordMusic's storage in Draft Desk: safe saves, IndexedDB with a one-time move, zip backups and a shareable draft file, a folder per draft on the desktop, sync with keep-both, ordered by value for effort (plan only).
- `draft-desk-review-flow.md` — how asking the tutor, feedback and the Review tab work in Draft Desk 0.18.0, what goes wrong with several sentence reviews or a draft changed since the feedback (tested in the app), and options ordered by value for effort, with questions for Mark (discussion only).
