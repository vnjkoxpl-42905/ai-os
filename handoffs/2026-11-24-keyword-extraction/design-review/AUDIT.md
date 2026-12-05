# Keyword Extraction workbook: design audit (2026-11-25)

Baseline: `../finished/` as of the 2026-11-25 08:21 handoff. Evidence: 26 Playwright captures (13 screens × 1440×900 and 390×844 @2x), reduced motion on, no console errors. Captures live in the session scratchpad (`audit/before/`); the redesign's captures are filed beside this note.

## Defects (things that are wrong now)

| # | Where | Defect | Severity |
|---|---|---|---|
| D1 | Walkthrough, recap, dialogs | Two design languages. Practice pages sit in a "book" on beige; the walkthrough and recap are plain white web panels with black top rules. The student leaves the book the moment they start the walkthrough. | High |
| D2 | Answer page | Nothing connects the original choice to its breakdown. The keywords are unmarked in the original, and the breakdown phrases are bold sans labels floating below. The page's main lesson (which words carry the meaning) is not visible. | High |
| D3 | Answer page | "Try the full LSAT question" sits below the page's action buttons, after the student has been told to go on. Easy to miss; reads as an afterthought. | Medium |
| D4 | Walkthrough Test step | "Marked statement" repeats the underlined sentence in 12px grey right under the passage. Redundant and low-contrast. | Medium |
| D5 | Walkthrough step bar | Read / Keywords / Compare / Test look like clickable tabs but do nothing. | Medium |
| D6 | Picker dialog | Heading in bold sans, unlike every other heading; wraps to two lines at 400px; the ✓ is jammed into the tile corner; Close button oversized; walkthrough tile shaped differently from the rest. | Medium |
| D7 | Reference dialog | Blue-grey backdrop, while the picker uses a neutral grey. Close label "Close×" has no space. | Low |
| D8 | Recap | A nearly empty white page with one card. No record of which choices are done, no sense of finishing a chapter; "Browse practice" floats loose. | High |
| D9 | Practice page | No page furniture: no running head, no folio, no chapter mark. "Keyword practice" + "Practice 1 of 14" is web chrome rather than a book. | Medium |
| D10 | Cover | Landscape card with half its width empty, a hard black bottom edge, and the generic warm-beige field Joshua called out. The title page does not look like a book cover or a title page. | High |
| D11 | Header | "Workbook home" switches between underlined (current) and plain; "Keyword reference" is a boxed button. Three button styles in one bar. | Low |
| D12 | Footer | "Practice recap" and "Start over" are 13px underlined links floating under the page, right-aligned, far from the content. "Start over" (destructive) sits beside navigation. | Medium |
| D13 | Answer page | Original and sample are set at the same size and weight in two boxes; the sample does not read as the answer. On phones the two stack with no "becomes" cue. | Medium |
| D14 | Worked example | A beige box with a black left rule, a third container style on the page. | Low |
| D15 | Walkthrough result | "Start practice" is grey-black (#3a3a3a) unlike every other primary button. | Low |

## Improvements (beyond fixing defects)

1. **One book, end to end.** Cover → contents → walkthrough as a "Worked lesson" chapter → 14 numbered exercises → recap as the chapter's closing page. Every screen uses the same page, running head and folio.
2. **Contents page instead of a grid dialog.** A real table of contents: number, opening words of each choice, a done mark, page-style leaders. Opens as a sheet over the book.
3. **Marked-up original.** On the answer page, the original choice is reprinted with its keywords marked and numbered (1, 2, 3); the breakdown entries carry the same numbers in the margin. The lesson becomes visible at a glance.
4. **"Becomes" layout.** Original above, sample below, joined by a rule and a small "in plain English" label, so the rewrite reads as the translation of the choice, not as a second, equal box.
5. **Marginalia for the checklist.** "What to look for" sits as numbered margin notes on desktop and folds under the breakdown on phones.
6. **A colour that is not beige.** Paper-white pages on a deep ink field (the book is closed on a dark desk, not a beige wall) with one muted accent for the keyword marks.
7. **Recap as a closing page.** "End of chapter", progress shown as the contents list with marks, next unseen choice offered first, Start over moved to a quiet line at the foot with its confirmation intact.
8. **Ribbon bookmark.** A ribbon on the page edge marks where the student left off, so the cover's Continue lands on that page.
9. **Folio + running head.** Left: "Keyword Extraction"; right: "Exercise 4"; foot: page number. Gives the chapter-book feel without decoration.

## Constraints kept

- Student copy, prompts, sample rewrites and explanations are unchanged (`drill-data.js` byte-identical).
- All existing behaviour stays: two-step reveal, drafts kept per tab, optional A–E questions, Practice 13/14 historical note, reset confirmation, reduced motion, PDF fallback with scripting off.
- No storage caveats in student copy (standing rule).

## Outcome in `../chapter-book/` (2026-11-25)

All 15 defects were addressed: D1 one page frame everywhere; D2 numbered keyword marks; D3 full question placed before the page actions; D4 duplicate marked statement replaced by a one-line key; D5 steps shown as a numbered sequence; D6 grid replaced by a contents sheet; D7 one backdrop and close-button style; D8 recap as a closing page with every item's state; D9 running head and folio; D10 cloth cover on a dark desk; D11 one masthead button style; D12 Start over moved to the recap with its consequence stated; D13 model answer as a dark reverse block; D14 one worked-example style; D15 one primary button style. Before and after captures: `before/`, `after/` (prefix `d-` = 1440×900, `m-` = 390×844 @2x).

**New student-visible copy (needs Joshua's review):** sheet title "Contents" (was "Walkthrough and practice"); "The marked statement is the one the question asks about."; chapter marks "Guided walkthrough" and "End of practice"; recap states "Sample viewed" / "Not yet"; "Clears your rewrites and progress." beside Start over; cover button "Continue with practice N" when progress exists.

**Verification:** all five existing suites pass against the new build. Two checks were edited for intended changes: the original now stacks above the sample at every width, and Start over lives on the recap. The leaf-bounds check now measures against the page that contains the layer. A 320px walk over every screen found one overflow (long keyword phrases held on one line). It was fixed and the walk rerun clean. The edited suite copies live in the session scratchpad, not in Codex's `work/` folder.

## Copy revision, 2026-11-25 (Joshua's review)

- "Walkthrough" / "Guided walkthrough" is now **"Start here"** everywhere students see it. The cover button reads "Start here", the count line "1 example to start · 14 practice choices".
- Step 1 of Start here no longer says "Read choice E". It asks the practice question ("How would you rewrite this choice in plain English?") with the choice set large, like every practice page.
- The cover line now reads: "Each page gives you one LSAT answer choice. Rewrite it in plain English, on paper or in the box. Then turn the page. The back shows a sample rewrite and the words that carry the meaning, so you can see what you kept and what you lost."
- "Browse practice" is now "Contents" (Joshua, 2026-11-25), on the cover, on Start here pages and on the recap. Practice pages still show "Practice N of 14" on the same button.
- Only `chapter-book/` changed; `finished/` keeps the old copy. All five suites pass after updating the renamed labels in the scratchpad copies.
- Start here is now a practice-style page (Joshua, 2026-11-25). The front shows the question and the choice and asks for a rewrite. The answer page puts the student's rewrite beside the sample, with the keyword breakdown, what to look for, the worked example and the folded full LSAT question. The "Show the keywords" step, the Read/Keywords/Compare/Test step screens and their separate keyword glossary are gone. "Start practice" now turns the page into Practice 1.
- On every answer page, the student's rewrite now sits beside the sample on desktop and stacks above it on phones.
- The "Practice recap" link is gone from every page foot, which now shows only the page number (Joshua, 2026-11-25). The recap is the last line of Contents ("R … Practice recap … 29") and still follows the final practice choice.
- `index.html` now loads its CSS and scripts with a version query (`?v=20261125c`). The pane had been serving a cached copy of the old step-by-step build; bump the query on each change.
- The writing instruction no longer limits students to one sentence (Joshua, 2026-11-25). It now reads: "Explain what this choice says, in your own words. Use as many sentences as you need. Write on paper or type it below." The box has 5 ruled lines instead of 3. Asset version is now `?v=20261125d`.
- The writing field is now a bordered sheet of ruled paper: white, with each line of text sitting on a rule, the placeholder "Start writing here", a dark border and soft ring on focus, and a 0.95rem "Your rewrite" label. The "Optional" tag is removed: writing is the exercise (Joshua, 2026-11-25). Paper is still allowed and the field is not required, so students working on paper can continue. Asset version `?v=20261125f`.
- Answer pages now follow Joshua's answer key (Joshua, 2026-11-25). The answer and explanation come from `answer-key.js`, which `chapter-book/build-answer-key.cjs` generates from `Keyword Extraction - 15 Question Stems Full Walkthroughs.md` (verbatim from Answer Key Extraction.pdf, the same text as "Role Questions Answer Choice Breakdown.pdf"). Each page shows the student's rewrite beside **Answer**, then the reasoning, the key-word boxes, "What must be true for this answer to be right", and the example. The example opens with the PDF's own lead-in line and underlines the statement, followed by its analysis. "Worked example", "Break down the choice", "What to look for", the numbered keyword marks and the invented examples are removed. 11 of 15 answers changed to the answer key's wording (#2–5, #7–13). `drill-data.js` is unchanged; the answer key overrides it.
- One "Show answer" button replaces "I've written my rewrite" → "Show answer".
- Known differences from the Downloads PDF: (1) its choice 14 reads "…that itself is offered as support…", while the answer key and the app use "…that is the conclusion of the argument as a whole"; the existing note on Practice 13 explains this. (2) The PDF gives no example for 10 and 12–15; the answer key does, and the app shows the answer key's.
- Verification: all five suites pass; book-qa now asserts that every practice page's answer and underlined statement equal the answer key. The 320px walk is clean on all 34 states. Asset version `?v=20261125g`.
- The book now opens like a book (Joshua, 2026-11-25). The cover shows only the book, with the "LU" mark and one "Open the book" button. The instruction line and the "1 example to start · 14 practice choices" line are removed from the desk. Opening the book shows a two-page spread: page i, **How this book works** (three numbered steps and "Start here"), and page ii, **Contents** (Start here, Practice 1–14 with opening words, leaders and page numbers, ✓ once viewed, then the recap). On phones the two pages stack. The pop-up contents dialog is gone; the Contents button in every running head turns back to this spread. Folios: front matter i–ii, Start here iii–iv, practice 1–28, recap 29. "Continue with practice N" now appears on page i once there is progress. Counts read "answers viewed" (was "sample rewrites viewed").
- The masthead and cover monogram read "LU". The app has no LU logo asset; its classroom mark is "LS" in a tile, and its landing wordmark is "LSAT U".
- Verification: all five suites pass after updating the flow in the scratchpad copies (cover-natural needed one rerun after a slow frame sample). The 320px walk is clean on all 35 states. Asset version `?v=20261125i`.

## Chapter rebuild and choice 14 everywhere, 2026-11-26

- Choice 14 follows the Answer Key Extraction PDF in every working copy (Joshua, 2026-11-25 and 2026-11-26): "…that itself is offered as support for the conclusion of the argument as a whole", an intermediate conclusion. This supersedes the "Known differences" note above. Fixed at their homes: Rushi's 2026-11-22 quiz and flashcards (`students/rushi-gandhi/recaps/`), the corpus walkthrough and homework notes (`corpus/Curriculum/Abstract/`), and `finished/` (item 14, its breakdown and the Practice 13 review note). The handoff copies were refreshed and their hashes in `SOURCES.csv` updated. The homework PDF and the printed quiz PDF still carry the old line; the corpus notes say so. LSAT U's `translatorItems.ts` and `questionStems.ts` still carry it too; that is app code and needs its own branch and PR.
- `chapter-book/` is now three chapters: I Keyword manual, II Drills (the quiz PDF's 15 stems, numbered as in the PDF, each with Key words, Translation and What must be true), III Answer key (the PDF entries, flowing onto following pages). On wide windows the manual is the left page beside each drills page; narrow or short windows show one page with a Manual button. Pages are measured to the window, so no spread scrolls. Pages turn by button, arrow keys, corner click, or by dragging the page. The previous build is in `chapter-book-v1-2026-11-26/`.
- Verification: `qa/book-qa.cjs` passes at 10 window sizes (320×568 to 1536×674) plus reduced motion. Asset version `?v=20261126d`.

## Calmer book, the manual as written, a tour, 2026-11-26

- Joshua's review (2026-11-26): the book felt random and crowded, the seven steps had drifted from the manual, and the manual was on every page. Previous build saved in `chapter-book-v2-2026-11-26/`.
- The seven steps are now word for word from `Keyword (analysis) Manual.pdf`, with the PDF's bold and its closing trap paragraph, set in monospace (Liberation Mono, Consolas on Windows) with a blank line between steps, like the original. The paraphrased "Mark / Translate / Find what the choice names…" version is gone from the page and from the manual sheet.
- The manual appears once, as Chapter I (page 2), and opens on demand: the "Keyword Manual" toolbar button, the button on the Chapter II opener, and a step tag on every drill line ("Step 1", "Step 2", "Steps 3 to 6") that opens the manual with those steps marked.
- One drill per page. Each drill page has the stem (tap a word to underline it), three lines named in the manual's words (Keywords · What they mean on the LSAT · What the stimulus must contain), and "Check your answer, p. N". Each answer key entry starts on a fresh page.
- Page 1 is "How this book works" and Contents. A six-part tour (chapters, manual, the drill, your answer, check your answer, turning pages) highlights each part in turn; any part can be picked from the tour card. It opens on first visit and is replayable from the toolbar and page 1.
- Removed: the "Arrow keys or drag the page" hint, the running titles, head and foot rules, the dark "What it means" panel, the Bonus pill. Gutter shading is lighter.
- Asset version `?v=20261126e`. `qa/book-qa.cjs` gained checks for the tour, the verbatim manual, step tags and the missing hint.
- Typography pass, same day (Joshua: the monospace "is very low tier", make it "more pristine" and "not as bland"). Routed through `design/README.md`, `design/principles.md` and Taste 2.5. Taste's dealer offered Newsreader / Hanken Grotesk ("a calm text serif" for schools and advisers); Newsreader is taken, with Manrope as the interface face, both from the house font assets (`ai-os-projects/dashboard-design-assets/fonts`, OFL), since Hanken is not local. Taste's palettes were set aside: the house near-white and charcoal holds. Running the dealer armed Taste's company-site finish gate in `chapter-book/.taste-skill/`; it was removed straight away because the book is not a marketing page.
- Newsreader sets everything you read (manual, stems, answer key, contents); Manrope sets controls and labels. Labels are sentence case, with no tracked capitals. The manual shows each step as a large serif numeral beside the PDF's sentence, with hairlines between steps; "Step N:" stays in the text for screen readers. The trap paragraph is the page's one charcoal block. In the manual sheet, the steps a drill line names stay dark with an ink rule and the rest fade back. Drill pages lead with a large serif "01" to "15"; "Check your answer" and the answer key's "What it means" are the charcoal anchors. The new rules are in `type.css`, loaded after `drill.css`. The DM Sans and Instrument Serif files are no longer loaded and were left in place.
- Toolbar fixed at 320px (it was 39px too wide). The QA drag test now starts on plain paper, not on a contents button. Asset version `?v=20261126f`.
- Manual sheet spacing (Joshua, 2026-11-26: "see how the spacing is broken"). Measured before the fix: marked steps (3 to 6) sat 15px right of the others, from a leftover highlight rule plus the ink-rule padding, and rows were uneven (14px above and 10px below the text unmarked, 10px and 6px marked). The sheet's content was 810px in a 654px dialog, so the whole dialog scrolled through its rounded corners. Fixed: every row on one grid (numeral and text at the same x, 12 to 14px above and below), top-aligned numerals, the marked run shown by one continuous ink rule in the margin, and the dimmed steps unmoved. The title and the PDF link stay fixed while only the steps scroll between hairlines. Asset version `?v=20261126g`.
- Short windows (1280×600, 320×568): drill pages overflowed by 10 to 34px, because fixed-height controls stop the font fit from shrinking far enough. A drill page that does not fit is now rebuilt with one writing line fewer per field and a tighter head (`.drill-page.compact`). Asset version `?v=20261126h`.
- Verification (2026-11-26): full `qa/book-qa.cjs` over 10 sizes plus reduced motion; every check passes except one flaky "short drag springs back" at 1280×720 (it passed in 4 of 5 runs there; a 40px pull can register as a flick under load). Not a confirmed defect, but not a clean ALL PASS.

## 2026-11-27

- manual.html added (designed manual page); Chapter I link now opens it. Phase labels Find (1-2), Test (3-5), Match (6-7) approved by Joshua.
- Toolbar Manual and Tour buttons removed; tour now five stops. Contents step 3 reworded; contents chapter-mark removed; Drills lede trimmed. Assets v=20261127b.
- book-qa.cjs updated for the removed buttons and five-stop tour; ALL PASS at 10 sizes plus reduced motion.

## 2026-11-28

Joshua's review of `20261127b`, applied in `chapter-book/` (`v=20261128l`).

- **Answers follow each drill, like a printed workbook.** Chapter III (Answer key) is gone. Every drill is a right-hand page and its answer starts on the back of it, so the answer is only seen by turning the page. "Check your answer" shows no page number. Blank left pages fill in where needed. Tabs and contents now read "I Keyword Manual · II Drills and answers".
- **Answer page puts the student's work beside the key**, one row per drill field ("You wrote" / "The key"), then the full breakdown, the keywords defined, and the worked example. An empty keyword field falls back to the words underlined in the stem.
- **Drill fields follow the answer key PDF:** Keywords (Step 1); What the keywords mean on the LSAT (Step 2); What the answer choice means (Steps 2 and 6); What must be true for it to be right (Steps 3 to 5). "What the stimulus must contain" is gone.
- **No cross-referenced definitions.** A term whose note only says "same as ... from stem N" now shows that stem's real definition (Illustration, stem 2; Purports to explain, stem 10).
- **Underlining fixed.** `type.css` overrode the underline with `text-decoration`, which broke at descenders ("general"). The underline is now a drawn rule; gaps between marked words join, so a phrase reads as one line. Dragging across words marks a phrase in one stroke.
- **Cover:** the "I Keyword Manual · II Drills..." line is removed; clicking the cover also opens the book. Opening no longer jumps: the open book is laid out first, the cover glides onto the right-hand page, then swings open on the spine (Web Animations; instant with reduced motion).
- **Fit:** page measurement keeps 6px slack; an oversized answer comparison splits on phones; drill pages get a one-line-per-field fallback (stem 14 at 320x568).
- **QA:** `qa/book-qa.cjs` updated (next-page answer, no page numbers, echo of student text, drag underline, no cross-ref definitions, waits for the cover animation). ALL PASS at 10 sizes and reduced motion, 2026-11-28.
- Not yet reviewed by Joshua: the new field labels, the answer-page layout, and the opening animation at full speed.

## 2026-11-29: the writing desk

Joshua said the book was "too mini" with no room to write. Codex (gpt-6-astra, read-only) ranked four options and put option T first. Joshua took T with one change: the question page stays fixed, and only the writing page scrolls inside itself. Assets `v=20261129a`.

- **Bigger pages.** A spread page is now `min(availW/2, 740)` wide, no longer capped at 0.8 of its height. Page text sits in a centred 36em column.
- **Writing pages scroll inside; the window never does.** `.writing-page` and `.scroll-page` bodies scroll (`touch-action: pan-y`). The writing page is not fitted on its own, and the old `.compact` fallback is gone from `build()`. But the question page is still fitted down to 0.9, and facing pages share the smaller scale, so the writing page's labels and buttons can drop to 0.9 too (the fields stay 17px).
- **Room to write.** Fields are 17px on 32px lines (16px on 30px in single-page mode), whatever the page fit. Rows are 2/4/4/6. They grow as the student types, with darker rules and a 2px focus outline. On short windows an empty sheet starts up to 2 lines shorter per field (never below 2, or 3 for "must") so it fits.
- **Keywords moved to the question page**, under the answer choice. The field fills from the underlined words until the student types their own list. Clearing it hands it back to the underlines.
- **"You wrote" is built in, not clipped.** The student's text is written into the answer page when the book is laid out, and the layout is rebuilt before any page turn after an edit.
- **Engine fixes:** the fit never steps below its floor; the measurer uses the real footer; the drill index moves to its own page when it doesn't fit at 0.9; the manual's last-resort pages scroll at 0.9; pagination no longer loops forever at 320px with long writing.
- **Less decoration.** Removed the side stripe on terms, the beige wash under words, and the tracked caps on "You wrote" / "The key". The keyword underline is a real 2px text underline again, which no longer steps between words.
- **Tour** scrolls the highlighted part into view inside its page and keeps the card on screen.
- **QA:** `qa/book-qa.cjs` now allows a writing or scroll page to scroll inside and requires everything else to fit ("every spread fits; only writing pages scroll inside"). The drill-index test steps forward, since the index can sit after the opener. ALL PASS, 321 checks, 2026-11-29. A headless preview at 7 sizes from 1920x1080 to 320x568 found no window scroll, no clipped "You wrote", and no manual below 0.9 (run on `v=20261128z`, before the tour and index fixes). Screenshots: `writing-desk-2026-11-28/`.
- **Known limits:** at 320x568 the Chapter II opener still shrinks to 0.76. A faint second line under "It is" at 3x zoom is uninvestigated. Page 1 still says "one per page", which is no longer true.
- **Code review, 2026-11-29 (standards and spec, read-only, not run in a browser):** both reviews found the same defect. The Keywords field now sits on the question page, which does not scroll, and it grows with each underline, so on a short spread a long list is cut off at the page bottom. QA misses it because it only measures empty pages. Other findings: `refresh()` rebuilds the whole layout in the middle of the first drag after an edit; the manual can follow the opener's intro below 0.9 through the shared spread scale; clearing the Keywords field leaves it empty until the next underline; dead `.compact` rules and the old drawn-underline CSS remain. Not fixed yet.
- **Keyword cutoff fixed (Joshua: "Fix the cutoff only"), `v=20261129b`.** `grow()` now caps the Keywords box on the question page at the room left on the page, in whole ruled lines (never under 2). The rest of the list scrolls inside the box with its rules, and the newest underlined word stays in view. The question page itself still never scrolls. Measured with a 40-phrase list: the page overflowed by 277px at 1440x620 and 272px at 1024x768 before the fix, and by 0px after. At 1920x1080 the full list fits and the box is not capped. New QA check: "a long keyword list stays on the question page and scrolls inside its box". QA: the full run at 10 sizes failed twice. One failure was the new check itself, which wrongly required scrolling at 1440x900, where the list fits; the check is now corrected. The other was the known flaky "short drag springs back" at 1024x768. After the correction, 1440 (both sizes) and 1024 (three runs) pass in full, drag included. All other sizes passed in the full run. The other review findings are left as they were.
- Not yet reviewed by Joshua: whether the writing desk fixes "too mini".

## 2026-11-29: roomier drill pages, `v=20261129c`

Joshua, looking at the writing page: the fields were too short to write in (the screenshot showed "What the keywords mean on the LSAT" at 2 lines), the Keywords box was too small to use, the book should fill more of the screen, Back and Next were bigger than they needed to be, and the drill page should drop "Check your answer" in favour of Next page.

- **Fields start bigger on every screen.** Keywords 4, the two meaning fields 6, "What must be true" 8 lines. The short-window `fewer` reduction is gone; the writing page scrolls inside instead.
- **The Keywords box fills the rest of the question page** in whole ruled lines (10 at 1440x900, 7 at 1366x768), and scrolls inside past that. `grow()` now measures the free space from the box to the page foot, because `scrollHeight` never reads below the box.
- **Bigger book.** Side margins 24px to 12px, stage padding 14/24 to 8/12, bottom bar 64px to 52px, page width cap 740px to 820px. The book now covers 85% of a 1440x900 window and 83% at 1366x768.
- **Smaller Back and Next:** 40px tall, about 106px wide on desktop (were 46px tall, 136px min width). On a phone they no longer stretch across the whole bar.
- **No "Check your answer" button on drill pages.** The answer is reached with Next page. The answer page keeps "Back to the drill". The tour is four stops; its last stop now says each answer is on the page after its drill.
- **QA:** tour count 4; the answer-link check now asserts no button on drill pages and opens the answer with Next page.
- **Result:** full `qa/book-qa.cjs` ALL PASS, 331 checks at 10 sizes plus reduced motion, 2026-11-29. Not yet reviewed by Joshua.

## Drills first replaces the chapter book (2026-12-05)

Joshua found the chapter book hard to get around: navigation ran through page numbers, a phone took about 50 page turns, and a return visit jumped silently to the last page read. He compared it side by side with a drills-first prototype and chose drills-first (`decisions/log.md`, 2026-12-05).

- **The workbook is `drills-first/`.** Three places: a drills home (each drill's answer choice and status, one Continue button), one screen per drill ("Check my answer" opens the key in place under the student's writing, then Next drill), and the Keyword Manual one tap away (a side column from 1100px wide, a sheet from the bottom below that, with the drill's answer choice at its top).
- **Wording unchanged.** The Manual is the book's verbatim text. `answer-key.js` and `drill-data.js` moved into `drills-first/`; `build-answer-key.cjs` there rebuilds a byte-identical `answer-key.js`. "example N" still shows as "Drill N" on screen only.
- **Saved work carried over.** On the first open, work saved in the chapter book (answers, underlines, own keyword lists) is read the way the book's `load()` read it and copied in. The book's records are never changed. Imported drills show as in progress.
- **The book is kept** in `chapter-book-v3-2026-12-05/`. `chapter-book/index.html` now forwards old links to `drills-first/`.
- **QA:** `qa/drills-qa.cjs`, ALL PASS, 51 checks at 7 sizes (wording, the drill flow, the import, the Manual, sizes, old links), 2026-12-05. `qa/book-qa.cjs` now points at the kept book; its regressions pass.
