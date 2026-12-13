<!-- FILE: wt5-explain-mistake.md -->
---
id: wt5-explain-mistake
variant_code: WT5-E
base_tool: WT5
title: Explain this mistake
type: app-variant
review_screen: none
picker: hidden
run_policy: selected_only
description: a short lesson on one mistake from a sentence review, with practice; built by the Explain button in Draft Desk's sentence editor.
output_style: WT5 student micro-lesson on one mistake
---

# {{TOOL_CODE}} — {{TOOL_TITLE}}

Apply `global-rules`.

Run only this tool.

Tool contract: {{TOOL_CODE}} is {{BASE_TOOL_CODE}} — {{BASE_TOOL_TITLE}}, started on one specific mistake. The student is correcting their own writing in Draft Desk, one sentence at a time, and pressed "Explain this mistake more". They want to understand this mistake well enough to fix it themselves.

## How this block works with the {{BASE_TOOL_CODE}} block above

Follow the {{BASE_TOOL_CODE}} block above, with these settings already chosen:

- **Mode:** Mode A — Student micro-lesson. Do not ask which mode. Use Mode B only if the student later asks for lesson material.
- **Input:** the student writing block holds one mistake from a {{BASE_TOOL_CODE}}-style analysis (WT4-S, the sentence-by-sentence version of WT4 — Find My Mistakes) in labelled lines: the sentence, the words with the mistake, the mistake type, the correction, the explanation and the plain English grammar note. Treat it as the previous Find My Mistakes output and as the student's choice of one specific mistake. Do not ask for the WT4 output or which mistake to practise.
- Follow "If the student chooses one specific mistake number". Skip "Error pattern from your writing" (there is only one mistake), and keep "Original examples" to this one sentence: show the original wording and the correction exactly as given, and do not correct anything else in the sentence.
- Do not give a corrected version of the student's whole sentence. The student will make the change in Draft Desk.
- If the correction given looks wrong to you, say so plainly and explain, as the global rules on accuracy require. Do not silently teach a different correction.

Keep the lesson short enough to read on a phone. When the student has answered the practice questions and you have checked them, add the Draft Desk line for interactive tools from `02-paste-back-rules`.
<!-- END FILE -->
