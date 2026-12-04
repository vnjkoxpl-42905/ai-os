# Keyword Extraction verification

[Open the local drill](../finished/index.html) or see the [question inventory](../README.md#recovered-question-inventory). It runs from the packet with local artwork, fonts, and question data.

## Browser checks

- Ran the full sequence in Chromium at 1440 × 900 and an emulated 390 × 844 touch viewport. Completed the walkthrough and all 14 practice items. Checked A–E wherever available, credited letters, correct and incorrect feedback, and each explanation. No page errors, failed requests, or horizontal overflow.
- Checked the seven-step reference, its source PDF in a new tab, focus restoration, and preservation of marked words, notes, and answer selections. Tested keyboard selection and state on viewport resize at 320, 768, and 1024 px.
- Verified that repeated questions start with independent answers, answers lock after reveal, keyword comparisons stay current, the historical supplement appears after item 15, and reset clears the visit. A browser reload also starts a new visit.
- Saved [desktop cover](desktop-cover.png), [phone cover](phone-cover.png), [phone walkthrough](phone-walkthrough.png), and [phone feedback](phone-feedback.png).

## Source checks

All 17 source copies and their originals match the manifest. All 19 local packet links resolve. All 15 worksheet prompts were checked against the saved quiz and printed key. The translation for item 11 clarifies that a hypothesis can be a proposed claim. All 10 distinct bank passages, questions, A–E texts, target phrases, and credited answers were checked directly against the authorized export. The current item 14 has no matching bank choice. Its original historical version is available separately.

## Independent review

The headless Claude CLI reported Opus 5.5 with medium effort requested. The requirements grill fed into two plan rounds, and the second approved the build brief. Two fresh scoped inspections approved the drill. The initial inspection's eight findings were addressed before reinspection. The second inspection's final polish changes to button priority, live keyword comparison, and the README were browser-verified after the last Claude snapshot. Dark burgundy was retained for readable incorrect-answer feedback.

The design checker ran three rounds. It left two hero findings because it did not count the visible CSS background image and reported an 8 px navbar edge discrepancy. The kit motion module was waived for the offline file entry. The cover images and navigation were inspected separately in Chromium.

## November 25 revision

Practice now opens with a single answer-choice sentence. Students mark its words, translate it, and describe what an argument would need to show before comparing with the key. The teaching example and any recovered original question open separately below that comparison. The guided item introduces the passage only at the Test step.

Ran all 15 items again at 1440 and 390 px in Chromium. Checked the initial sentence-only view, word marking, written notes, the reference, every available optional full question and its feedback, and the historical supplement. Captured the updated [desktop practice view](desktop-statement-first.png) and [phone practice view](phone-statement-first.png). This revision was browser-tested after the earlier Claude and design-checker rounds.

## Paper-first update

The walkthrough and practice now ask students to rewrite the answer choice on paper before revealing the model. Practice has no text fields. After reveal, students compare the meaning of their handwritten sentence with the model and can go directly to the next item. The teaching example and full question are available below that action.

Re-ran all 15 items at 1440 and 390 px in Chromium. Checked that the practice model is hidden before reveal, every model is visible after reveal, and the optional questions and reference still work. [Phone practice](phone-paper-first.png) · [Desktop comparison](desktop-paper-comparison.png)

## Compact practice layout

Practice uses one card for the answer choice, paper instruction, and reveal. The model answer and Next item appear directly below the original sentence. A single item menu replaces the numbered button row, and keywords, explanations, and full questions are behind a disclosure.

Ran all 15 items at 390 and 1440 px, including the optional full questions and feedback. For item 2, verified that the original choice, model answer, and Next item fit together in the first viewport at both sizes. [Desktop comparison](desktop-compact-answer.png) · [Phone comparison](phone-compact-answer.png)

## Direct question and item picker

The practice card now asks “How would you rewrite this choice in plain English?” The model answer sits directly under the original sentence. The item control opens a numbered grid with current and checked markers. The guided walkthrough, reference, and optional bank questions remain available.

Ran the complete 15-item journey on 1440 × 900 and 390 × 844 Chromium viewports. Every practice item kept the sentence, model, and Next in view. Checked Escape and Close focus return, focus and status after an item change, retained progress, the recap, and the reference. Also checked the long choice and keyboard picker at 320 px with 44 px word targets. New model text and cobalt toolbar text exceeded 4.5:1 contrast.

Headless Claude Opus 5.5 at medium effort approved plan round two. The first inspection prompted toolbar, picker label, and touch target fixes. A fresh inspection approved the final HTML, CSS, and JS. Three low polish notes remain in that inspection: a more explicit accessible name for the picker opener, a larger checked marker, and a smaller heading for optional bank feedback. The inspected files match the final hashes.

The Taste gate passed in round two with four documented exceptions on the offline kit motion and existing cover checks. The CSS loupe was visible in Chromium, while two static checks missed it. The existing cover masthead triggered a separate 8 px edge warning. The interactive practice checks above cover the redesigned surface.

[Desktop answer](desktop-refined-answer.png) · [Phone answer](phone-refined-answer.png) · [Item picker](phone-refined-picker.png)

## Black-and-white practice layout

The practice page now uses a flat white reading column, a sans-serif question, serif answer-choice text, and a single rule above the Sample rewrite. The answer-choice sentence is ordinary selectable text. The rubric and credited A–E answer remain in the optional question flow.

Ran all 15 items again at 1440 × 900 and 390 × 844 in Chromium. Checked the walkthrough, reference, picker, practice reveal, optional A–E answers and historical supplement. Confirmed there are no word buttons, that the worksheet has no card border or background, and that the original choice, sample rewrite and Next item fit together at both sizes. [Desktop](desktop-print-answer.png) · [Phone](phone-print-answer.png)
