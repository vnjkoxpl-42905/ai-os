---
type: reference
subject: Decisions log
updated: 2026-07-20
aliases: []
---

# Decisions log

Append-only record of locked decisions — so nothing gets re-explained or re-litigated. Newest first. Format per entry: **Date · Decision · Reasoning · Context.** ("Save decisions, not conversations — every architectural call stored here is a paragraph you never have to type again.")

---

## 2026-07-20 — The second brain is a tiered distillation layer, not a RAG index
- **Decision:** Full context is delivered by four tiers, not by embeddings or semantic search. Tier 1 is the lean always-loaded context (`CLAUDE.md`, `context/`, native memory), hand-curated. Tier 2 is synthesized and regenerable. Tier 3 is one dense prose distillate per session or artifact, roughly 7:1 compression, preserving voice and verbatim quotes. Tier 4 is immutable raw source, read only when Tier 3 is insufficient. No vector store will be built.
- **Reasoning:** The corpus is lopsided, not large: 86% of 2.1M words are student transcripts, already partitioned per student by folder. Finding them was never the problem; reading 1.8M words is. Embeddings return chunks of transcript, which is the bulky raw material that is already too costly to use. A 500-word brief solves it outright, across ten student folders rather than ten thousand. `CLAUDE.md` already carried this instinct ("there is no semantic search and none is needed at this size") and it was correct.
- **Context:** Grilled 2026-07-20, 13 questions, full record in `brainstorms/2026-07-20-second-brain-architecture.md`. Two live retrieval tests decided it: querying "comparative passages" against the batch-1 graph returned zero correct hits while plain `grep` on raw source returned five, and a representative graph note pulled in full had one edge and no content beyond a link home. Tier 3 already exists as `graph-imports/distillates/` (125 files, 269,935 words) and had never been wired into anything.

## 2026-07-20 — Tier 2 is `_playbook.md` per topic, joining planned teaching to delivered teaching
- **Decision:** The synthesis layer is aggregated on two axes: by LSAT concept and by curriculum arc (the order concepts are actually introduced, derived from what happened rather than what was planned). Not by teaching move, which is not separable from the concept it teaches. It lives at `corpus/Curriculum/<Topic>/_playbook.md`, one generated file per existing topic folder. `Notes/` is ingested source and stays untouched.
- **Reasoning:** The concept axis already exists as folder structure (118 curriculum pages across Main Conclusion, Flaw, Necessary Assumption, Conditional Logic and the rest), so this enriches the tree already in use rather than growing a parallel truth. Curriculum arc is the half that would be missed: a lesson plan is sequencing and prerequisites, not only content. Keeping synthesis in a separate file from `Notes/` preserves the line between what Joshua authored and what was inferred, which for a system meant to speak in his voice is the worst possible contamination to allow.
- **Context:** The join is the point. What he planned to teach is in `corpus/Curriculum/`; what he actually taught is in the distillates; nothing connected them. The gap between the two is also the critique signal, the computable form of "where did I miss something". De-personalizing by concept also resolves student staleness: a former student's session still teaches how Joshua teaches, and that does not expire.

## 2026-07-20 — One unified graph, built after ingest, not four batches merged
- **Decision:** The target is a single graph over the whole brain at document altitude, where every node carries real prose and is worth landing on standalone. The four existing vaults (`vault`, `vault-b2`, `vault-b3`, `claude-code-docs`, 5,406 notes) are staged batches that will not be merged into it. They stay on disk and stay visible in Obsidian, per Joshua's explicit call that he wants to see everything. Connection finding is a core organ, serving the third job of the brain (critique), alongside retrieval and synthesis.
- **Reasoning:** Merging inherits the defect. The batches are stub quality, so assembling them yields one large stub graph, which is both unbrowsable for Joshua and token hostile for the model (pay to read a pointer, pay again for the real file). Sequencing matters more: a graph cannot create knowledge the vault does not hold, and the business half is barely written down (roughly 3,800 words against 2.1M of LSAT material). Building now yields a map with teaching richly connected to itself and the cross-domain edges most wanted having no endpoints. Joshua's objection that business and teaching are intertwined is the strongest argument for ingest-first: the connective tissue is the homework, correspondence and follow-ups, none of which is ingested.
- **Context:** Corrected mid-interview by Joshua. The four vaults were never four intended products; they were batches deliberately held unmerged while he decided whether merging would flood the working vault. That caution was correct and the blocking question was the right one. Also established: `brainstorms/2026-07-19-takeout-deep-ingest-emulation.md` locked ten decisions that were never executed (no `students/former-students/`, no domain wiki pages), and three graph batches were built the following day instead. The inbox is tractable at 3,318 messages; most Takeout bulk is Drive.

## 2026-07-20 — The booking pass is the only record of owed sessions
- **Decision:** A booking pass is the sole record that sessions are owed to a student. **No pass means nothing is owed, by definition.** There is no reconciliation between Stripe package purchases and passes granted, and none will be built for now. A student with no pass is the normal case, not a gap: they schedule individual sessions through their Stripe-linked Cal.com link. Only a student owed sessions holds a pass. Revoked passes are dead links and are excluded everywhere; exhausted passes are live but owe nothing.
- **Reasoning:** Matches the business as it actually runs — everything is paid upfront and `context/work.md` states plainly that no package-balance model exists. Building a Stripe reconciliation layer would invent a second source of truth for entitlement and a purchase-to-student matching rule that does not exist. **The accepted cost is a real silent failure: if someone pays for a package and the pass is never granted, nothing in the brain catches it** — the student has to say so. That trade was made knowingly, on the grounds that Joshua grants the pass at purchase time and the failure has not been observed.
- **Context:** Grilled 2026-07-20. Corrects a modeling error shipped hours earlier, where the roster listed students without passes under "No booking pass — grant booking access before drafting anything," framing the normal case as a defect. Companion decisions the same day: contact truth is Gmail behaviour, never a pass's stored email (Ethan's pass carried an address with one message against it while he corresponded from another with 201); status stays authored but contradictions are surfaced (Yahunatan sat as `prospect` holding 9 owed sessions); one lifecycle path — prospect, active, lapsed — with no "not a student" category, since Yahunatan was a consultation on 07-07 and a paying student by 07-15; a taught session is what earns a `students/` folder; and arrangement is authored while the remaining count is regenerated from the backend, never typed by hand (the hand-written mirrors had drifted within a day). Vocabulary in `CONTEXT.md`.

## 2026-07-17 — Adopt Nate's Four Cs / Three Ms layer (audit + level-up + connections + operator brain)
- **Decision:** Graft the useful parts of the canonical AIS-OS starter kit (github.com/nateherkai/AIS-OS, MIT) onto the existing OS: the `/audit` skill (Four-Cs structural score /100), the `/level-up` skill (weekly 3Ms interview → ship one automation), `connections.md` (7-domain registry of live systems), and `references/3ms-framework.md` (the operator brain). Both skills adapted to this layout (credit the Level-2 wiki, students, corpus, native memory, gws connections) and saved-to-both (DB + activated, Claude + Codex).
- **Reasoning:** The OS had the bones (Context + wiki) but no recurring compounding engine. `/audit` answers "where do we stand" systematically; `/level-up` is the disciplined Phase-4 build engine (EAD, autonomy-spectrum, Bike-Method guardrails baked in). Skipped `/onboard` (past it) and `EXPANSIONS.md`/intake (already have `aios/aios-intake.md` + router guardrails).
- **Context:** Full read-through of the public AIS-OS repo 2026-07-17. Intern-Rule note: the kit warns against giving the AI passwords/bank info — Joshua deliberately overrode this (`.env` holds them), so security rests entirely on `.claude/settings.json` deny-lists.

## 2026-07-17 — Slim `system/` to load-bearing plumbing only
- **Decision:** Delete the 15 one-shot migration/rename scripts and their 7 orphaned tests from `system/scripts/`. Keep only the auto-run chain (bootstrap, scan-secrets + pre-commit hook, backup job) plus the manual validators (check-skills, gen-skill-index, cold-start, skill-smoke, run-tests).
- **Reasoning:** The scripts were brain→ai-os rename archaeology, unreferenced by any live path; `system/` should hold only how the OS keeps itself alive.
- **Context:** Verified none referenced by hooks/plists/settings/bootstrap before deleting. Follows the reform's "hand-edit, no generators" direction.

## 2026-07-17 — Memory consolidates to native automemory
- **Decision:** Use Claude Code's native automemory (`~/.claude/projects/-Users-joshuaf-ai-os/memory/` + `MEMORY.md` index) as the one memory system. Migrate the 28 memories from the custom `~/ai-os/memory/` store into it; retire the custom memory scripts and `.claude/rules/memory-os.md`. Codex reads the same files by path.
- **Reasoning:** Two parallel memory systems = duplicated truth. Native automemory is zero-maintenance and is exactly the sources' model ("CLAUDE.md is the rules, memory is learned facts").
- **Context:** Audited 2026-07-17: native store active and correctly formatted; custom store declared it "deprecated" — backwards. Reform plan Phase 2.6.

## 2026-07-17 — `system/` simplifies to a hand-edited router
- **Decision:** Retire the schema generator (`core.md` → CLAUDE.md/AGENTS.md hourly regeneration) and the churn launchd jobs (ingest 5-min, reindex 30-min, memory-distill, session-guard). Keep the secret-scan pre-commit hook and a working nightly backup. `CLAUDE.md` becomes hand-owned; on major edits, mirror to `AGENTS.md` by hand.
- **Reasoning:** The generator structurally blocks "just tell Claude to edit the file," which Joshua explicitly wants. The sources' dual-runtime sync method is one sentence by hand, not a generator. Most jobs churned on an empty inbox; the backup job was already broken (pointed at a nonexistent script).
- **Context:** Adversarial two-agent review (KEEP vs KILL) 2026-07-17 + the two Codex sources. Reform plan Phase 2.

## 2026-07-17 — Level 1 foundation built by MOVE, not duplication
- **Decision:** Create `context/` (about-me · work · priorities) and this `decisions/log.md` as the Level 1 layer. Content MOVES in; old locations become pointers. Stay at Level 2 overall — no vector search, no standing knowledge graph, no always-on sync (`graphify` remains on-demand).
- **Reasoning:** One authoritative home per fact (duplication is a token-wasting error). Levels are per-folder; upgrade only on felt pain — and the sources' author himself operates at Level 2.
- **Context:** The 5-Levels source + the 27-min EA source; reform plan Phase 1.

## 2026-07-17 — Secrets = `.env` + `.gitignore`, nothing else
- **Decision:** One `.env` at the root is the single store for API keys, passwords, and bank/account info. `.gitignore` keeps it out of Git. No `private/` tier, no macOS Keychain, no encrypted vault (the `records.sparsebundle` design is dead, not deferred). Government IDs stay outside the OS entirely. Never paste a credential into chat — add it to `.env` in the editor.
- **Reasoning:** Matches the sources' actual model (keys in `.env`, ignored by git — that's the whole thing). The Tier A/B apparatus was invented locally, protected against threats Joshua doesn't prioritize, and complicated everything.
- **Context:** Joshua's explicit call, overriding the earlier out-of-scope rule. `private/` + `system/migration/` (402MB) deleted the same day.

## 2026-07-17 — Dual runtime: Claude Code + Codex, hand-synced
- **Decision:** Both runtimes work this workspace. All knowledge (`context/`, `wiki/`, `students/`, `corpus/`, `projects/`, `decisions/`) is shared tool-agnostic markdown. Config is per-tool (`CLAUDE.md`+`.claude/` vs `AGENTS.md`+`.codex/`+`.agents/`). Sync on major router edits is by hand ("also make that change to AGENTS.md"). Never both agents editing the same file at once; hand off via session-handoff.
- **Reasoning:** Tool-agnosticism ("you owe these companies zero loyalty") + adversarial cross-checking between models. The sources sync by hand; no machinery needed.
- **Context:** The two Codex sources in SETUp; reform plan Phase 3.

## 2026-07-20 — `pickup` is explicit-only
- **Decision:** Run the `pickup` skill only when Joshua explicitly asks for it. Never trigger it automatically at the start of a session. `wrapup` remains the normal end-of-session persistence step.
- **Reasoning:** Automatic pickup adds irrelevant orientation work when the request is already specific and self-contained.
- **Context:** Joshua explicitly corrected the session-start behavior after an inbox and 7Sage review request.

## 2026-07-20 | Consultation follow-ups use scheduled send with an intervention window
- **Decision:** For a prospect who completed a consultation and has not paid, schedule the follow-up for 3:00 PM Toronto time on the next calendar day, including Saturdays, Sundays, and statutory holidays. It sends automatically unless Joshua stops or changes it before the scheduled time. This is a bounded exception to the general rule that AI-generated outbound messages remain drafts.
- **Reasoning:** Joshua wants the follow-up to happen reliably without requiring an approval click, while retaining time to review, edit, or cancel it.
- **Required guardrail:** Validate the recipient, prospect state, prices, and price-to-link mapping before scheduling and again before sending. Fail closed on placeholders, malformed links, editor links, login-token URLs, self-addressed tests, and contradictory tier mappings. This is required by failures found in Joshua's actual sent-mail archive.
- **Context:** Resolved during a `grill-with-docs` review of the imported Email HQ consultation workflow.

## 2026-07-20 | Variant C is the standard consultation follow-up template
- **Decision:** When a completed consultation produced no special arrangement, use Variant C from `email system/Post-Consultation Follow-Up Template.md` as the canonical base. It presents the three standard tutoring offers. Bounded fields may supply one or two personalized lines, the 7Sage request when applicable, current prices, and verified action links.
- **Reasoning:** Variant C is the stored template that matches the required three-tier offer, and Joshua's sent-mail archive supports its broader warm-recap and clear-actions structure.
- **Context:** A special arrangement still overrides the standard price or link for the affected offer.

## 2026-07-20 | Consultation intake belongs in LSAT U
- **Decision:** Remove the application-form step from consultation follow-ups. Do not send Google Forms or `gformsapp.com` application links. Intake will happen inside LSAT U during onboarding.
- **Reasoning:** One platform should own onboarding data. Keeping the old form step would duplicate intake and preserve links that have already failed in real correspondence.
- **Context:** This changes Variant C's action sequence but preserves its warm recap and three-tier offer structure.

## 2026-07-20 | Confirmed payment triggers onboarding
- **Decision:** A prospect does not need to reply after purchasing. Confirmed payment triggers LSAT U onboarding automatically. Any consultation follow-up still waiting to send is cancelled if payment arrives first.
- **Reasoning:** Stripe and Stripe-linked Cal.com are the operational authorities for standard payments, so asking the prospect to report a payment the system can observe adds friction and creates duplicate state.
- **Context:** A special arrangement uses the payment authority stated for that arrangement.

## 2026-07-20 | LSAT U account creation may precede payment
- **Decision:** Consultation follow-ups include `https://lsatprep.study` near the end of the next steps. A prospect may create an account before payment, and the conditional 7Sage Analytics request appears beside that step. Confirmed payment is still required before Joshua grants student permissions or onboarding begins.
- **Reasoning:** Account creation is safe before payment because Joshua controls LSAT U permissions on his side. Separating account creation from onboarding removes the earlier false equivalence between signing up and receiving student access.
- **Context:** This corrects the earlier statement that LSAT U should appear only after payment; onboarding remains post-payment, but account creation does not.

## 2026-07-20 | Special arrangements replace the standard offer
- **Decision:** If the consultation established a verified person-specific arrangement, the follow-up presents only that arrangement. It does not show the standard three-tier menu beside it.
- **Reasoning:** Mixing bespoke and standard terms can contradict what was agreed and confuse the prospect about which offer applies.
- **Context:** The standard $45/$40/$35 three-tier offer is used only when no special arrangement exists.

## 2026-07-20 | Standard offer is the default unless Joshua explicitly overrides it
- **Decision:** Use the standard three-tier offer unless Joshua explicitly states a special arrangement. An explicit statement captured in the consultation notes or email thread counts; circumstances and historical links do not.
- **Reasoning:** Different arrangements exist, but the automation must not invent discounts or bespoke terms from indirect clues.
- **Context:** Ambiguous evidence resolves to the standard offer, not to an inferred exception.

## 2026-07-20 | Consultation follow-ups do not claim a multi-day delay
- **Decision:** Remove the breathing-room line from the standard consultation follow-up. Do not say Joshua waited a couple of days or gave the prospect time to think.
- **Reasoning:** The workflow sends at 3:00 PM Toronto time on the next calendar day, including weekends and holidays. A claimed multi-day delay would often be false, and the sent-mail archive shows that the line was not consistently part of Joshua's actual voice.
- **Context:** Resolved during the `grill-with-docs` review of the imported consultation templates and sent-mail evidence.

## 2026-07-20 | Standard consultation emails show hourly rates only
- **Decision:** Present the standard offers as $45/hour for a single session, $40/hour for the five-hour package, and $35/hour for the ten-hour package. Do not show package totals in the email.
- **Reasoning:** Joshua wants the prospect-facing comparison centered on the hourly rate. The automation must still verify the total charged by each link before it schedules or sends the message.
- **Context:** This is a presentation rule, not a change to the underlying $200 and $350 package totals.

## 2026-07-20 | Consultation offer links use action-specific labels
- **Decision:** Label the single-session action `Schedule here`. Label the five-hour and ten-hour package actions `Purchase here`.
- **Reasoning:** Scheduling and purchasing are different actions. The labels should tell the prospect what each link does before they click it.
- **Context:** This applies to the standard Variant C option list.

## 2026-07-16 — carried forward from `aios/DECISIONS-POST-REVIEW.md` (pre-reform)
- **D2 — Student data:** one tracked folder per student under `students/<name>/` holding everything (transcripts, correspondence, homework, notes, profile). Git history retains student data permanently — accepted; the scrub-before-any-remote checklist (`wiki/HANDLING.md`) is the compensating control.
- **D3 — Consultation email sends:** fixed pre-approved templates may auto-send via deterministic scheduler; anything AI-generated stays a Gmail draft for approval.
- **D4 — Operational state:** live systems are authority, the brain mirrors. Cal.com + Google Calendar = sessions; LSAT U Supabase = homework/dossier/publish; Stripe = payments; Gmail = correspondence. Backend wins on disagreement. The brain is primary for transcripts, teaching notes, judgments, prep briefs, curriculum, decisions.
- **Architecture:** one vault = the `~/ai-os` root; three knowledge systems (`wiki/`, `corpus/`, `students/`); LSAT U code knowledge stays in the lsatu repo.

## 2026-09-17: General Conditionals paired answers
Joshua approved four answer options, each containing a diagram and its proposed contrapositive. Distractors must separately test translation and contraposition, including a wrong translation with a valid contrapositive of that wrong translation. Use refined slash negation and percentage-only in-session progress. Preserve existing attempts and scores. Applies throughout General Conditionals, including compound and multi-rule items.


## 2026-09-23: Accommodations email is a pre-approved send template
The "Request for Accommodations" email (Joshua's 2026-09-19 Celia wording, plus a line saying to register for a test date first and the note that removing the experimental section is written under "Other") is pre-approved. When Joshua asks for the `accommodations-email` skill for a named student, that counts as the go-ahead: it sends right away with the LSAC Qualified Professional Form attached and logs to wiki/send-ledger.md. The wording stays fixed. Only the name and the accommodations list change per student.

## [2026-09-23] decision | LSAT U operations run through system/scripts/lsatu only
All platform ops (assign, message, read messages, student data) go through the lsatu script; no Lovable, no credits. Hosted MCP connector left as-is, unused.

## 2026-09-27: Stripe payments inform, the teacher grants
Joshua chose all three entitlement rules for the Stripe ledger. (1) A payment recognized as a session package never grants booking passes on its own. It appears on the teacher Home with a one-click "Grant N passes" confirmation, so the 2026-07-20 rule stands: passes are the record of sessions owed. (2) A payer who cannot be matched to a student confidently goes into a review queue on the teacher Home with a link-to-student picker. Nothing is granted until Joshua links it. (3) Only booking Checkout and session/package products turn on platform access automatically. All other charges are logged and nothing more. This narrows the current webhook, which tries to grant access for any paid Checkout.

## 2026-09-27: LSAT U navigation consolidation

Joshua accepted three directions before the LSAT Lab and 7Sage UI audit. Student **My Work** combines Assigned work and Notes & recaps as internal tabs for To do, Completed, and Notes & recaps. **Review** groups Wrong answers and Flagged; **Progress** groups Analytics and History. The teacher gets a shorter, separate workspace rail with a View student experience shortcut. Teacher Bootcamps and Activities remain separate tabs inside Library. Preserve the different records and direct links while merging destinations. The running comparison and data prerequisites are in `research/2026-09-27-lsat-platform-ui-audit.md`. No video production is planned for this phase.

## 2026-09-28: Practice Exams stays complete inside Practice

Joshua accepted one **Practice** destination in the shorter student rail, with **Drills** and **Practice Exams** as distinct areas inside it. Practice Exams keeps the previously approved landing page with full PrepTest and timed-section start actions, **Unfinished exams and sections**, **All Exams** with PrepTest detail pages, and **Attempts** with in-progress and completed exam and section sittings. Saved sets stay with Drills. Timed work retains an explicit start step. This placement does not change the 2026-09-26 decisions about account-backed exam progress, pause behavior, second-device takeover, access changes, or the unresolved attribution of older browser-only runs. The revised sample design is `brainstorms/2026-09-28-lsatu-student-experience-design.md`; no application implementation was authorized by this placement decision.

## 2026-09-28: Impeccable reviews the completed LSAT U redesign before release

Joshua wants an Impeccable pass at the end of the student and teacher experience work to find improvements. Run its critique and technical audit on the functional application, resolve material findings through polish or targeted passes, and verify the affected screens again before the core rollout. Use LSAT U's product, design, and Classroom surface rules as context. Keep data correctness and task walks as separate release checks. This decision adds a quality gate to the adoption game plan; it does not authorize application implementation or a Lovable credit spend.

## 2026-09-28: Locked tabs remain visible in the student redesign

Joshua chose to show all tabs, including unavailable ones. An unavailable tab shows a lock and cannot open its page; a direct link remains subject to the same permission gate. This resolves [grouped student page access](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/156). Joshua also confirmed that Mark reviewed clears the review task while preserving the separate flag and answer history. He initially chose a read-only View student experience, but later corrected that choice: teacher/admin access must remain fully interactive. The [teacher scope ticket](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/162) records the revised rule.

## 2026-09-28: Student route and saved rail migration

The [canonical path decision](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/157) keeps seven stable student destinations with URL-backed local tabs. Old links forward to the equivalent place and preserve the selected question, filter, and return destination. Saved rail choices move once to a versioned seven-item preference without overwriting the old record. Full-screen question, test, and Activity runners keep their existing routes. The exact cross-source Review detail path remains for the Review ticket. A code/design mismatch in Admissions access is tracked separately in [Admissions access](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/164).

## 2026-09-28: My Work keeps each assignment and requires a real finish

Joshua chose a complete assignment history, including repeated guided drills. Practice work moves to Completed only when its source saves a finish or submission; merely opening it is not In progress. The student's own notes join Joshua's notes and session recaps in Notes & recaps, with author and type labels. The full [My Work record and status contract](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/158) also keeps unfinished overdue work in To do and requires student/teacher parity from the same scoped ledger.

## 2026-09-28: Review keeps source, reason, and history

Joshua directed the Wayfinder work to move ahead with the recommended Review rules. Missed, flagged, skipped after a session, and explicitly Joshua-selected items can create To review tasks. A missed answer needs a short written explanation before Mark reviewed. Mark reviewed closes that task but retains its independent flag and answer history; a new miss creates a new task. A typed source reference prevents LR, RC, Activity, and bootcamp items from being collapsed into an LR qid. The full [Review lifecycle decision](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/159) preserves first and blind answers and requires truthful coverage labels while source adapters are added.

## 2026-09-28: Pause timed exams when account saving fails

Joshua confirmed that a new timed exam should keep a temporary device backup, pause the exam and clock, and show the problem if account saving fails. Progress resumes when saving works. This clarifies the [Practice Exams discovery](../brainstorms/2026-09-26-practice-exams-discovery.md). Older browser-only progress without a student ID still cannot be attached safely to an account; Joshua made no decision about its optional display or recovery after asking for a simpler explanation.

## 2026-09-28: Admissions is admin-only while unfinished

Joshua directed an immediate lock on the unfinished Admissions page. Students should see its navigation item as locked and be denied the direct route. Joshua and admins retain access. This reverses the earlier recommendation to leave the current signed-in access unchanged. The [Admissions access ticket](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/164) tracks implementation and live verification.

## 2026-09-28: Do not wait for a current-student prototype test

Joshua chose not to make a current-student walkthrough of the clickable prototype a prerequisite to the build spec. The [Wayfinder test ticket](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/163) was closed as outside the map's required path. Internal task walks and app verification remain in the plan.

## 2026-09-28: Progress uses first graded answers and discloses its evidence

Joshua accepted the recommended [Progress calculation contract](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/161). Diagnostic accuracy uses the first saved, graded answer to each distinct LR or RC question for the student. Repeat attempts remain in History and practice volume; Inspect visits, blind-review answers, and ungraded work do not enter diagnostic accuracy. LR and RC are labeled separately. Every percentage names its included sources and modes and shows the correct count and eligible-question denominator; missing coverage is disclosed instead of appearing as zero. The approved 7/14/21/30/All timeframe governs statistics and History. Assignment attribution requires an explicit stored link, and Joshua's view uses the same calculation under authorized student scope. The existing student Analytics, legacy Analytics, History, and teacher Insights count retries differently, so this is a rebuild rule, not a claim about current live behavior.

## 2026-09-28: Teacher view retains full admin access, with teacher answers separate

Joshua corrected the earlier read-only preview proposal. When he opens a selected student's experience, he and other admins retain full teacher/admin access to act on that student's work. The screen must identify Teacher mode and the selected student, and teacher/admin changes must be attributed to the acting account. Joshua specifically chose that answers he gives to questions while viewing a student must stay separate from the student's score and History. They must not create student attempts or alter student completion, accuracy, or Review. The [teacher scope decision](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/162) is the implementation contract; no student-auth impersonation is needed.

## 2026-09-28: Wayfinder handoff and legacy exam boundary

The [Wayfinder map](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/155) is complete. The [implementation spec](https://github.com/vnjkoxpl-42905/lsatu-684d89db/issues/165) and fifteen blocker-aware build tickets cover student flows first, the existing teacher desk, viable question tools and weekly settings, and final Impeccable review. For ownerless older browser-only exam runs, Joshua did not choose a display or recovery design after repeated clarification attempts. The first release will preserve those local copies untouched, keep them out of account Attempts, and defer optional recovery. This is a safe scope boundary, not an attributed preference about a future recovery design. The latest `main` contains account-backed full PrepTest sync; timed LR/RC failed-save pause and live backend verification remain implementation work.

## 2026-09-29 Git remote enabled
- Decision: the "no Git remote, ever" rule is removed. origin on GitHub is the setup. Reason: lets Claude Code cloud sessions and other machines work on the repo. Never-track list still holds (.env, projects/lsatu/, logs, locks, gitlinks). wiki/HANDLING.md scrub checklist is now advisory.

## 2026-09-30: Apply the LLM Wiki pattern to the existing second brain

Joshua directed implementation of the supplied LLM Wiki idea file in the current vault and use of its schema for future knowledge work. Preserve raw evidence, compile and maintain linked knowledge, retrieve through indexes, save durable findings, and record changes in append-only logs. Keep one public `ingest` workflow; retain `second-brain-ingest` as a compatibility alias. Query and lint remain distinct; setup applies only to a new vault. Preserve student/corpus homes and live-system authority. The detailed contract is [the operating schema](../system/schema/llm-wiki.md), grounded in [the supplied source](../wiki/sources/llm-wiki-pattern.md).

## 2026-09-30: Keep application repositories outside the Obsidian vault

Joshua authorized moving the entire application tree to sibling C:/Users/Joshu/dev/ai-os-projects after the vault stalled loading. The ai-os directory remains the knowledge vault and raw/inbox remains web-clip intake. Do not link heavy application/dependency trees back into the vault. Preserve application repos and working copies as separate operational roots.


## 2026-09-30: Shared lecture library for live teaching

Joshua specified a standalone teaching library, separate from student records. Route through corpus/lectures by Logical Reasoning or Reading Comprehension, topic, Core or Advanced, then the individual lecture. Core is the easier level. Topic names may represent question types, question families, or reasoning skills; use tags and cross-links for overlapping concepts while keeping one canonical package. Every folder level has an MD index. Each lecture and level index identifies exact PrepTest section/question numbers in original presentation order. Prepare a pre-lecture teaching brief before the teleprompter so Joshua can retrieve a lecture by topic, level, or covered concept and use it during live video calls. The Must Be True lecture dated2026-08-27, video33013, is LR/Core.

## 2026-09-30: Deploy the LSAT U audit backend while preserving current work

Joshua explicitly authorized the Lovable Cloud backend/database deployment and continued implementation of the audit plan. Preserve current assignments, answers, results, and history; use additive installation and verify original row values before and after deployment. Free Lovable database and publication controls are authorized. Any action that may spend Lovable credits still requires immediate, specific confirmation. No account data cleanup or deletion is authorized by this deployment approval.


## 2026-09-30: Recap references guide quality, not topic scope

Joshua clarified that the Some, Most, and All note is a teaching/design quality benchmark, not permission to add quantity content to conditional reasoning. Future recap runs must use the accumulated [recap calibration](../skills/codex/post-session-recap/references/recap-calibration.md), stay within the selected concept and authorized enrichment, and record new feedback for skill refinement. Applied in both runtime skills and current V10.

## 2026-10-01: Conditional bootcamp foundations before harder passes

For the conditional curriculum, Joshua approved the recommended foundation-first progression and explicitly requested execution. Learn each conditional skill with guided work and Beginner practice, then revisit conditional skills through Medium and Advanced passes. The following quantity phase is separately assignable and does not replace or interrupt conditional foundations. Whole course, area, specific skill and general practice remain selectable; timing is optional at Medium and Advanced. Existing covered Activities stay intact. This curriculum decision is separate from the narrower recap topic rule above. Exact mastery and speed thresholds were not approved and are not invented. [Implementation checkpoint](../brainstorms/2026-09-30-conditional-curriculum/bootcamp-inspection.md).

## 2026-10-01: Teacher-assigned conditional stages replace whole-course difficulty passes

Joshua corrected the Conditional Bootcamp progression and approved implementation. The teaching sequence follows conditional skills, with activity Levels 1–3 distributed at appropriate points. Students do not choose their difficulty or run three complete difficulty passes. Joshua assigns the full curriculum, a starting stage, an area or specific activity based on the student's current skills. Existing Activity Center materials and drills inspire the interactions and remain intact. This supersedes the earlier same-day foundation/Medium/Advanced whole-course pass decision.

## 2026-10-01 | Conditional indicators use four teaching stages

Joshua explicitly requested Group 1 sufficient indicators, then Group 2, Group 3 and Group 4, each with its own lesson, guided drill/activity and practice. Foundations prepare the learner; mixed translation and linking follow the groups. Teacher assignment is a separate action and should not dominate student lesson copy. Levels remain teacher-controlled activity demands; no student difficulty picker or whole-course difficulty passes. Reviewed actual assigned notes for Asia and Yahunathan and Charles's later quantity note; preserve contextual meaning rather than copying unsafe word-only shortcuts. See brainstorms/2026-09-30-conditional-curriculum/bootcamp-inspection.md for evidence and remaining quantity coverage.

## 2026-10-01 | Students see assigned notes and practice rather than a curriculum map

Joshua rejected the conditional student catalogue and Teaching Sequence rail. The student entry shows current assigned work. Each lesson should explain a concept, demonstrate it with an interaction, lead into guided work and its attached drill, then continue within the assignment. Find the Guarantee explains what a conditional means before language-group nuance. Intro to LR's installed notes are the presentation model. Chapters and sublessons may organize the teacher curriculum; teacher assignment logistics and difficulty selection are not student-facing. Actual assignment rows determine available units, mode and level. This supersedes the same-day persistent student curriculum rail decision, while retaining the authored topic progression, four distinct group stages, and quantity after conditionals.

## 2026-10-01 | Student tier defaults
- Joshua confirmed five independent controls: Drill, Practice tests, Classroom, Messages, Schedule and booking.
- Tier 1 enables all five. Tier 2 enables Classroom, Messages, Schedule and booking. Tier 3 enables Messages and Schedule and booking only.
- Wrong answers, flagged questions and progress/history follow Drill OR Practice tests automatically. Activities and Bootcamps are assignment-only. Remove TA worksheets and Export controls.
- Tier 2 opens explicitly assigned drills/sections through Classroom without access to general practice banks. Classroom is required for assignment bypass. Existing saved independent access is preserved until a tier is reapplied.
- Evidence: brainstorms/2026-10-01-student-tier-defaults.md; implementation main release 411267d.


## 2026-10-02: Matched Stripe session packages should credit automatically

Joshua authorized implementing and deploying automatic session crediting through Lovable, with minimal credit spend, after Celia's paid five-session package remained awaiting teacher approval. This supersedes the 2026-09-27 manual-confirmation requirement for confidently matched, verified paid package Checkouts. Unknown or unmatched purchases remain in teacher review. Fulfillment must be transactional and duplicate-safe, and already granted or dismissed/manual payments must not grant again. Celia's restored five sessions fulfill her 2026-10-01 payment. Authorization covers the focused backend deployment, not unrelated Lovable development or historical bulk crediting.

## 2026-10-02: The supplied Conditional Reasoning voice sets the LSAT teaching standard

Joshua explicitly selected the attached Conditional Reasoning transcription as the model for tone, point of view, wording, cadence, questions, instructional progression, and depth across LSAT material. Use [the detailed standard](../references/lsat-teaching-voice-standard.md) through [canonical teaching voice](../wiki/teaching-voice.md). Match its patient conversational reasoning with original examples and independent wording. Preserve Joshua's established methods, complete logical meaning, and each lesson's scope. The source's different procedure and indicator families are comparisons, not automatic replacements. This supersedes the teaching-content restriction that wit could appear only at the edges; humor may serve an explanation without costing clarity. Correspondence and marketing retain their separate registers. Project-owned lsat-u-voice takes precedence over the older vendor writer blend. [Evidence and limits](../wiki/sources/conditional-reasoning-voice.md).

## 2026-10-03 | The supplied conditional excerpt sets the content sequence

Joshua explicitly selected every supplied concept in its presented relative order as the conditional bootcamp skeleton, with original examples, independently written prose and optional added depth. This extends the previous voice-only and opening-only use of the source. The sequence covers if/then meaning, sufficient and its family, necessary and its family, conceptual contrapositive and four cases, notation and symbolic contraposition, practical FAQ, indicator targets, Personalized If/Then and integrated practice. Preserve Joshua's five-step method, contextual group definitions, source accuracy boundaries and assignment compatibility. Teacher assignment remains separate from the student lesson surface. Quantities and later advanced topics remain beyond this excerpt. Current ordered integration map: brainstorms/2026-09-30-conditional-curriculum/2026-10-02-opening-lessons-source-map.md. The OneDrive HTML matches the immutable archived source by SHA-256. The plan is saved; current rendered preview is not claimed reordered.

## 2026-10-03 | LR question types use the app's 18 canonical types

After the open taxonomy question, Joshua told Jay 2 to carry on and finish the work. Jay 2 adopted the app's existing `CANONICAL_QTYPES` (18 types, reached through `normalizeQType`) as the standard for both the bank `questionType` and the DB `question_type`. EXCEPT is recorded as the `EXCEPT` feature tag in the bank and as a trailing " EXCEPT" in the DB. It is never a separate type. Where `TYPE_SYNONYMS` already rules, it decides: illustrates/conforms and principle-violated stems are Principle-Conform, "justifies the application of the principle" is Principle-Strengthen, "justify the exception" is Strengthen, and misinterpretation stems are Flaw. A stem decides each question's type, not either source's label. Any later bank type or text change must rotate the frozen timed catalogs. Evidence: [fix list](../corpus/lr-explanations/fixes/index.md), PR vnjkoxpl-42905/lsatu-684d89db#199.

## 2026-10-03 | Conditional opening uses raffle and bicycle

Joshua approved "If you win the raffle, you get a bicycle" as the replacement for the ready-for-pickup/packed-order anchor. Adapt the clipped LSAT Demon teaching pattern using original examples: enough to guarantee an outcome does not mean the only way to get it. Geography requiring local knowledge and the proposed apple/fruit anchor were not accepted. Apply the approved relationship consistently through dependent explanations and practice. [Interview and explicit approval](../brainstorms/2026-10-03-conditional-intuitive-examples.md). This decision does not authorize publication.


## 2026-10-04 | Conditional opening follows the actual Intro to LR course structure

Joshua explicitly requested the live IntroLR Lessons index and course sidebar as the structural model. Use nine focused concept notes and four interleaved practice destinations, with dedicated conditional/sufficient/necessary definitions, grouped indicator families and a must-arrow explanation. This supersedes the 70-micro-page presentation and permits consolidation/reordering while preserving substantive coverage. Match course navigation and meaningful drills, retaining old assignment/history contracts. Local implementation is authorized; publication is separate. [Current specification](../brainstorms/2026-09-30-conditional-curriculum/2026-10-03-astra-opening-spec.md).

## 2026-10-07 | Automatic portable workspace context in private GitHub and Drive

Joshua requested automatic synchronization of AI OS and every project under the sibling ai-os-projects directory, including Claude Code and Codex conversation context, skills and memory. He explicitly authorized credential transfer. Implementation uses separate private snapshot branches and verified Drive archives, with credentials inside an authenticated encrypted package and the unlock key provisioned separately. Existing working branches and production deployment remain separate. Native cloud conversations, installed tools, browser sessions and machine-bound authentication are not filesystem replicas; do not promise identical environments or conflict-free concurrent edits. [Authoritative operating reference](../setup/github-sync/README.md).

## 2026-10-08 | Run the Karpathy video method in Codex

Joshua explicitly selected Codex instead of Claude for the Karpathy brain method. Preserve the original video prompts and saved source evidence, and adapt the runtime-specific agent, teaching skill and execution gate to Codex. Existing X captures remain the accepted acquisition input; no TwitterAPI.io key or recollection is required. This supersedes the requirement to resume the quota-blocked Claude replay. [Authorized prompt variant](../research/karpathy-video-2026-10-08/CODEX-PROMPTS.md). Native hook activation remains subject to Codex's actual hook trust controls and verification.

## 2026-10-12 | Business slate reconfirmed: LSAT U, then pipeline, then automation

In a grill-me session Joshua confirmed: (1) complete LSAT U, a tool for his tutoring now and a paid public product later; (2) rebuild the new-student pipeline (7Sage and referrals now, Reddit faded); (3) the OS handles post-session work, session prep and consultation emails, with post-session work fully running by mid-November to early December 2026 (revised 2026-10-14 from 2026-11-02). Capacity target 34 sessions a week; year goal is a fully automated business where he only teaches, at least eight hours a day, with higher rates eventually. Group sessions are later. Supersedes the unconfirmed 2026-07-17 slate. [Capture](../brainstorms/2026-10-12-business-priorities.md).


## 2026-10-14: one Loophole entry with RC and LR separated

Joshua explicitly requested an intuitive single Loophole folder, a main README and a routing document with RC/LR separation. Canonical navigation is corpus/loophole-online/README.md and ROUTER.md; Reading Comprehension, Logical Reasoning and genuinely shared methods have separate subject homes. Existing source/media locations are preserved and linked rather than moved. This is an organization decision, not approval of instructor prescriptions or new student assignments.

## 2026-10-15 | Reading Center houses separate RRC and Speed Reading activities

Joshua confirmed a two-card Reading Center homepage, separate RRC and Speed Reading collections, and moving the existing RRC activity without changing its sections, recordings or results. Reading Center access exposes both activity cards; RRC sections remain individually assignable. Existing assignment and results links must stay usable, including students with older RRC-only access. [Confirmed scope and route contract](../brainstorms/2026-10-12-reading-center-build-spec.md#2026-10-15-reading-center-becomes-the-activity-hub).
## 2026-10-16 | Reading Center opens on Dashboard with LR Recall and Speed Reading in the railJoshua replaced the two-card homepage decision with Dashboard as the default tab, recent practice and separate activity progress graphs. The existing Read, Recall, Colour drill is labelled **LR Recall** in navigation. Collections, saved work and access boundaries stay separate. Tags remain; an RC Recall activity comes later. Joshua authorized selecting the best of three subtle white-surface previews and integrating it. Selected **Pure White** while preserving the existing RRC accents, artwork, typography and effects. Reader appearance preferences stay independent from white workspace navigation. [Design record](../brainstorms/2026-10-12-reading-center-build-spec.md).

#### 2026-10-16: Joshua designates instructor recordings as 10/10 standards

Joshua explicitly clarified that her recorded responses are the golden standard, 10/10. Treat those instructor performances as the owner-selected positive calibration standard, including her natural paraphrase, emphasis, level of detail and analytical response. Do not impose a stricter invented ideal and then penalize these designated examples for failing it. This supersedes the earlier framing that the recorded performances themselves await Joshua's approval. The extracted transcripts and phase boundaries remain independently fallible: an ASR difference is not a defect in her performance; the original recording takes priority. Authored factual sources still identify what is being discussed, and instructor analogies/jokes are not mandatory wording for students. No claim of direct auditory review, completed provider evaluation or deployed grading change is made by this decision record.

## 2026-10-16 | Spot practice uses plain task labels and truthful completion

Joshua explicitly directed ordinary student task labels such as Sentence and Your answer, with internal metadata, Rung and difficulty labels kept out of student task/feedback UI. Omit below-input shortcut helpers by default while retaining keyboard operation. Ask learners to name each relationship and quote the words that signal it. Show a visible, accessible completion bar based on resolved work, separately from question position and accuracy; entering the last unanswered question is not 100% complete. These are user principles, not release evidence. The [app design standard](../../ai-os-projects/lsatu-relationship-ui/DESIGN.md#spot-practice-must-make-the-task-and-completion-clear-2026-10-16) and [dated correction ledger](../wiki/COPY-CORRECTIONS.md#2026-10-16-spot-practice-must-name-the-task-plainly) own their detail and history.

## 2026-10-16: RC Training contains RC Recall and RC Flow

Joshua approved one RC Training navigation tab containing two workouts: RC Recall for cumulative retelling and RC Flow for paragraph recall with brief silent text confirmation. Do not create separate tabs or add the previously proposed category hierarchy. LR Training remains unchanged. This supersedes the earlier RC workout naming proposals; work remains local.


## 2026-10-16: One paragraph workout in RC Training

Supersedes the earlier two-workout decision from the same date. Joshua requested a single workout, verified against the source on record: Cappuccino paragraph read/translate, hidden silent recall of that paragraph, brief confirmation of text read so far, repeat. Optional whole-passage recap remains. Remove the RC Recall/RC Flow selection for new attempts; retain historical records. Practice is untimed with optional elapsed-time display. Local implementation only.


## 2026-10-17: Publish LSAT U after every merge to main

Joshua decided that whenever an AI agent (Claude, Codex or Gemini) lands an authorized change on LSAT U `main`, the same agent publishes the frontend with the free Lovable `deploy_project` without asking, then proves it live (bundle hash changed, commit-only marker present, `latest_commit_sha` matched before deploying). It does not authorize pushing or merging to `main`, edge functions, or credit spend. The publish of PR 213 and 214 on 2026-10-17 cost no credits, per Joshua. Written into `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`. The LSAT U repo instruction files are not changed (inviolate without his approval).

## [2026-10-18] Conditional course uses Chapter in visible UI

Joshua explicitly chose Chapter instead of Part for visible Conditional course organization. Preserve stable internal keys, assignment/persistence identifiers and existing lesson numbering such as 1.1. Scope: display terminology in this course, not approval of new Chapter 2 content or a global taxonomy migration. This supersedes earlier visible Part wording where it conflicts.

## 2026-10-25 | Approved student work uses one headless MCP batch

Joshua requested effortless, efficient headless assignment. Routine approved drills, activities, bootcamps and notes now use assign_student_work as one mixed package, with mandatory internal preflight and verified generated evidence. Separate preview is optional. Do not recreate per-student transports or repeat successful checks. Preserve actual authorization, app assignWork semantics and notification idempotency. Implementation and measured limits: references/lsatu-work-batch.md.


## 2026-10-25 | Student-facing note names and unfinished bootcamp

Joshua: never show “manual” to students. Use Session recap, Before you start and Reference or the actual topic. Historical design names remain private; layout is retained. Enforce in generated text, titles and accessibility labels.

Conditional Foundations is intended to be the conditional bootcamp but is unfinished. Wait for Joshua’s explicit finished confirmation before assigning it; do not substitute the older conditionals bootcamp. Priority order: Ore, Yahunatan, Charles, then Zeina.

## 2026-10-26 | Practical source adoption under delegated judgment

Joshua asked to implement the useful source insights and choose what actually fits. This authorizes the local selection recorded in [the implementation report](../research/2026-10-26-source-implementation/REPORT.md), not an assertion that he individually chose each technical option. Adopt the bounded compiled-page helper as an optional part of existing catalog retrieval, keep Smart Connections as an optional Obsidian aid, and retain existing model assignments and humanizer rather than import duplicate tools. No semantic-search quality comparison or complete embedding state is implied. Utility/orchestrator distinctions, finite reference critique and teacher-only RC tools are adopted locally; no new student targets, course release or UI family is approved by this record.

The current explicit root rule, draft by default and send only when Joshua says send, supersedes the conflicting 2026-07-20 consultation auto-send decision. Consultation-followup skill copies already enforce draft-only operation and fail-closed link checks. Source/update automation does not authorize a send. Stripe amount/identity verification remains open in AQ-009.

Keep the no-delete rule, file-batch approval, UI-plan approval, Lovable credit confirmation and existing application release boundaries. Source-side no-adoption decisions are reversible and are recorded with reasons; no tool was installed merely because a source promoted it.

## 2026-10-27 | Preserve material depth and route design through the shared hub

Joshua selected the supplied live LSAT U dashboard image over the cooler flat prototype. The current LSAT U baseline is warm off-white/beige paper, soft charcoal, restrained elevation and compact composition. Preserve the material relationships rather than defaulting to cool gray, flat white, navy or gold. Reusable principles apply across projects; the palette does not become mandatory everywhere. [Design principles and evidence](../design/principles.md#material-depth-and-a-richer-layered-feel) own the detailed reasoning. Both root runtime instructions route every design build/review through [design/README.md](../design/README.md). No application changes or release are authorized by this documentation decision.

## [2026-11-18] decision | .env stays in the Drive backup
Joshua chose to keep `.env` in the Drive mirror (backup.ps1 unchanged). The 2026-10-07 encrypted-package rule applies to the GitHub cloud sync only.

## 2026-11-18 Teacher Home visual direction approved
- **Decision:** Build the LSAT U teacher Home from `design/prototypes/teacher-home/home-v2/index.html` (eclipse orrery hero with sessions as planets, strip A, near-white paper, one-ink status).
- **Why:** Joshua approved it after a claudex-loop review (Codex plan approval, two inspections).

## 2026-11-18 LSAT U sections post-section rebuild: four decisions
- **Decision:** (1) Protected path rollout staged after the build: one or two students for about a week, then everyone, then retire the legacy standalone runner. (2) No second teacher email after blind review for now. (3) Teacher release action for never-reviewed assigned sections, as a follow-up after this build. (4) Close the pre-blind-review journal and drill-history exposure in its own reviewed plan after this ships.
- **Why:** Joshua accepted the recommendations after the plan was approved in claudex-loop round 8. Recorded in `lsatu/plans/sections-post-section-rebuild.md`.

## 2026-12-05 | Keyword Extraction workbook goes drills-first

- **Decision:** The Keyword Extraction workbook moves from the page-turning chapter book to a drills-first layout. It has three places: a drills home (each drill's status and one Continue button), one screen per drill (the answer choice, three fields, and "Check my answer" opening the key in place, then Next drill), and the Keyword Manual one tap away (a side column on a laptop, a sheet from the bottom on a phone). The look, Joshua's Manual wording and the answer key stay as they are.
- **Why:** Joshua found the book hard to get around. Navigation ran through page numbers, a phone took about 50 page turns, and a return visit jumped silently to the last page read. He compared the two side by side and chose drills-first. Prototype: `handoffs/2026-11-24-keyword-extraction/drills-first/`.
