# Interaction and learning-product references for the chapter-book workbook

Captured 2026-11-25 with the Firecrawl CLI (about 20 searches, 24 scrapes) by a research subagent; saved here by the parent session. Durations and curves are recommendations, not measurements. Screenshots are in this folder.

## Strongest references

| # | Reference | Screenshot | Move worth borrowing |
|---|---|---|---|
| 1 | Quantum Country review card, quantum.country/qcvc | `06b-quantum-review-prompt-1.png` | A card set in the reading column with hairline edges of a small deck beneath it; one binary self-grade after the reveal, no score. The revealed state was not captured. |
| 2 | Tufte CSS sidenotes | `04b-tufte-sidenotes.png` | A superscript numeral in the line, the note level with it in the margin; on phones the note tucks under a toggle. |
| 3 | Gwern.net, "Sidenotes in Web Design" | `05-gwern-sidenote.png` | Grey hierarchical numerals in a contents list; a metadata line. |
| 4 | Rough Notation, roughnotation.com | `03b-roughnotation-styles.png` | A hand-drawn circle or bracket around a single word. Drop its default red, orange and green. |
| 5 | CSS highlighter pen, codepen reedxiao | `14-highlighter-pen.png` | A soft marker stroke in pure CSS that wraps across lines. |
| 6 | StPageFlip | `01-stpageflip.png` | Gutter shading and lighting on the moving leaf. Its 1000 ms default turn is too slow for 15 reveals. |
| 7 | DeSandro card flip | `02-desandro-cardflip.png` | The standard scene → card → face structure for a 3D flip. |
| 8 | Roko Buljan 3D FlipBook | `15-3d-flipbook-pen.png` | Page-edge thickness as a progress meter. |
| 9 | Stripe Press | `11-…`, `21-…` | Mono bracket labels, hairline rows. |
| 10 | Nutrient text comparison | `12-nutrient-compare.png` | Old over new as paired rows with linked highlighting. |
| 11 | Mochi, mochi.cards | `09-mochi.png` | A study tool run on charcoal and hairlines alone. |
| 12 | Brilliant (counter-example) | `07-…`, `08-…`, `18-…` | One problem per page is good; the points, badges and mascot are what to avoid. |

Weaker: Orbit (orange ground), Dribbble flashcard shots (saturated gradients), turn.js (dated wood skeuomorphism), Readwise Reader (blank capture). Not captured: Apple Books, Kindle, Duolingo, RemNote, Khan Academy, Brilliant's in-lesson UI (native or behind login).

## Recommendations, and what the build did with them

| Recommendation | Decision in `../../chapter-book/` |
|---|---|
| Keywords drawn with a marker swipe, staggered ~120 ms, after the page lands; drawn instantly with reduced motion | **Adopted.** |
| Numbered markers in the original, matching numbered breakdown rows; hovering a row lights its phrase | **Adopted.** |
| One hand-drawn circle around the logic word | Not adopted: needs a library and would repeat the numbered marks. |
| A 3D card flip for the reveal and a spine turn for Next | Not adopted: the existing paper-turn already passed motion checks at both widths; the turn was retimed and restyled instead. |
| Answer sections fade in after the turn, 50 ms apart | **Adopted**, as a single short settle. |
| Contents page with leaders and page numbers | **Adopted.** |
| Running head and folio | **Adopted.** |
| Ribbon bookmark | **Adopted** on the cover. |
| Page-edge stack as a progress meter | Deferred: subtle at real size, costs layout on phones. |
| A visible line of keyboard hints at the page foot | **Rejected.** `design/principles.md` (2026-11-22, Joshua) bans shortcut footer lines. |
| Self-grade buttons (Missed it / Partly / Got it) and tickable checklist | Deferred for Joshua's decision: it changes behaviour and adds student copy. |
| "Show answer without writing" when the box is empty | Not adopted: the two-step reveal is an approved behaviour. |

## Not verified

Quantum Country's revealed state and StPageFlip's mid-turn frame were not captured. The Rough Notation option names and the Safari `preserve-3d` flattening note are from memory.
