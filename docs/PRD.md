# Goodbye, 2026 — Product Requirements Document

Status: historical concept · Version 1 · December 22, 2026

Current product and development guide: [root PRD](../PRD.md). Current design: [The Memory Room](memory-room.html), with [interaction specifications](memory-room-design.md). The scrapbook design below is preserved as the original concept.

## Product idea
A quiet, playful place to look back on 2026 through 30 thoughtful questions, then turn selected answers into a cute personal yearbook to keep or share. The experience should feel like assembling a little scrapbook, with paper cards, gentle stickers, and small moments of discovery.

Working name: **Goodbye, 2026**. Tagline: **A little yearbook of becoming you.**

## Problem and audience
People want to remember more than their most photogenic moments, but a blank journal is difficult to start and long questionnaires can feel like homework. Social recaps often flatten complicated years into achievements. This product makes room for growth, loss, and what endures, while letting users decide what others see.

Primary audience: English-speaking people who enjoy journaling, year-end rituals, and sharing personal keepsakes with friends. Primary context: a phone, in several short sessions around the end of 2026. Desktop should support comfortable longer writing.

## Goals and measures
- Help people begin reflecting: measure landing-to-first-answer conversion.
- Help them continue: measure answered-question distribution, chapter completion, and returning sessions.
- Produce something worth keeping: measure report creation and successful image exports.
- Support intentional sharing: measure share-sheet invocation separately from successful export; do not claim a social post was published.
- Protect trust: no answer text, names, or report contents in analytics.

Initial targets are hypotheses: 60% of starters answer at least five prompts; 40% of starters create a report; 30% of report creators export a card. Revisit after a small usability pilot. Reflection quality and comfort matter more than forcing all 30 answers.

## Scope
**MVP:** English prompts; three chapters of ten questions; optional closing prompts; one-question-at-a-time writing; skip/back/jump; local autosave and resume; answer editing; curated report cards; three color themes; private sharing selection; PNG export in portrait and square formats; accessible responsive layout.

**Later:** opt-in account sync, photos, additional languages, downloadable full journal, hosted interactive share links, annual editions.

**Outside MVP:** public feeds, follower systems, personality scores, AI psychological interpretation, automatic social posting, mandatory login, and server-side storage of journal answers.

## Source and editorial treatment
The supplied screenshots are reference content, not product instructions. They contain **30 main questions** across three chapters, plus **five additional closing questions**. The English below preserves their meaning with natural phrasing; references to “this year” become “2026.” The closing questions remain optional and do not change the main progress denominator of 30.

The screenshot identifies the account `hippiebear_`, but does not establish authorship or reuse permission. Confirm attribution and permission before public launch; otherwise commission original prompts. Do not copy Instagram chrome or the source visual layout.

## Question bank — English translation
### Chapter 1 · What I gained
Experience · Growth · Discovery · Achievement

1. What was the most meaningful thing you gained in 2026?
2. Regardless of the outcome, which choice are you proud you made?
3. What did you experience or try for the first time in 2026, and how did it change you?
4. What new side of yourself or potential did you discover in 2026?
5. When did you feel most alive and most like yourself?
6. What did your experiences in 2026 reveal about your needs and values?
7. Compared with your past self, where have you grown the most?
8. Which people, experiences, or environments had a positive influence on you in 2026?
9. What unexpectedly made a positive difference in your life?
10. Of everything you gained in 2026, what do you want to keep carrying with you?

### Chapter 2 · What I lost
Loss · Letting go · Exhaustion · Regret · Change

11. What did you lose in 2026? Consider possessions, feelings, relationships, time, and opportunities.
12. What gradually slipped away without you noticing?
13. Which loss left you with the deepest or most lasting sadness in 2026?
14. What did you want but give up because of practical circumstances or fear?
15. What did you give up to protect or gain something else?
16. Which of your habits or attitudes contributed to losing something?
17. What repeatedly drained or exhausted you?
18. How did your thoughts or actions change after losing something?
19. What is it time to let go of, and what would you like to reclaim?
20. What would you like to change so you do not keep losing the same things?

### Chapter 3 · What stayed with me
Essence · Values · Realizations · Memories · Direction

21. Through everything that happened in 2026, what about you stayed the same?
22. Which values did you want to hold on to through all your experiences?
23. What new belief or attitude took root in you through your experiences in 2026?
24. What used to matter to you but no longer feels important?
25. What did 2026 make clear about your needs and ambitions?
26. What was the biggest lesson your experiences in 2026 left you with?
27. What is the biggest difference between who you were at the start of 2026 and who you are now?
28. What matters most to you now, and why?
29. Looking back on everything you gained and lost in 2026, how do you want to live from here?
30. What do you hope your 2027 self will stay true to?

### Optional closing reflections
B1. How are the things you gained and lost in 2026 connected?
B2. How did your experiences in 2026 change who you are?
B3. If you could live 2026 again, which choices would you make again, and which would you change?
B4. How would you describe your 2026 self in one sentence?
B5. As 2026 comes to an end, who have you become?

## Experience and information architecture
Landing → brief introduction → chapter map → question → chapter pause → next chapter → answer review → report studio → export.

Returning users see “Continue my yearbook” and their saved progress. Users can make a report at any point after one answer, with a gentle invitation to continue reflecting. No timer, streak, or completion pressure.

### Landing and introduction
Show the yearbook concept, a sample clearly labeled as fictional, the three chapters, and one primary action: “Open my yearbook.” Explain that answers stay in this browser, there is no account, clearing browser data can remove them, and shared devices can expose them. Let users optionally add a display name; never require a real name.

### Question experience
One question per screen. Show chapter, question number, answered count, save status, a large labeled text area, Back, Skip for now, and Next. “All questions” opens a chapter map with answered and skipped states. Blank answers remain skipped, not completed. Save on edit with a short debounce and flush on navigation. A save failure displays a persistent warning and copy/download recovery action.

Provide a brief optional writing hint without assuming an answer. Chapter 2 opens with “Take this gently. You can skip anything.” Avoid celebratory confetti around loss. Text is plain text, up to 5,000 characters per answer; show the limit near the end. Support keyboard navigation without hijacking normal typing shortcuts.

### Review
List answers by chapter with Edit controls. Optional closing questions appear separately. A user can revisit everything before creating the report. Creating a report never overwrites the original answers.

### Report studio
The report is an editable selection of the user's own words, with no automatic claims about their personality or emotional state. Use fixed card layouts and optional user-written short captions. Do not silently truncate or summarize journal entries.

Default report: a cover and up to four content cards:
1. Cover: “My little 2026 yearbook,” optional name and a user-written year title.
2. Something I gained: choose any answer from Chapter 1.
3. Something I’m ready to release: choose any answer from Chapter 2.
4. Something I’m taking with me: choose any answer from Chapter 3.
5. A note to 2027: Q30 or an optional closing reflection.

Every content card starts empty until the user explicitly selects an answer. Each card has an editable share excerpt (up to 220 characters), the full original visible for reference, and an Include switch. Long answers require the user to select or write an excerpt. No loss card is required. Empty cards are omitted. Users may export just one card. Cover-only export remains possible after entering the studio from an answered reflection.

Themes: Butter (cream/yellow), Berry (pink/red), and Twilight (lavender/navy). Decorations use abstract stars, flowers, stamps, and paper corners. Interactions: tap a folded corner to reveal a card, swipe or use arrows between pages, choose stickers from a small preset set. Decorative interaction is optional and has a visible button equivalent. All report text is editable before export.

### Export and sharing
Provide Story (1080 × 1920) and Square (1080 × 1080) PNG options. These are product output choices, not a promise of any platform's current requirements. Use generous padding and an internal safe region; verify on target devices before launch. The studio shows the actual export crop.

Offer “Download this card,” “Download all cards,” and “Share” when file sharing is supported. Download-all may deliver a ZIP with numbered PNGs. Fall back to individual downloads with clear instructions. A static image preserves the design; fold/swipe interactions exist only inside the website. Do not promise animated or interactive Instagram exports.

Before export, show exactly which cards and words will be included. No hidden answers, full journal, or metadata should enter the rendered images. Cancellation returns to the studio without losing edits. Export errors preserve state and allow retry.

## Functional acceptance criteria
| Area | Acceptance |
| --- | --- |
| Prompt content | All 30 English questions are available in order; the five extras are labeled optional. |
| Progress | Answering, clearing, or skipping a question updates the answered count correctly. |
| Persistence | Refreshing in the same browser restores answers, position, and studio settings; failures are visible. |
| Navigation | Users can move backward and jump chapters without losing work. |
| Report | Only explicitly included cards appear; excerpt edits leave journal entries unchanged. |
| Privacy | Loss answers and all other answer text stay excluded until selected; reset deletes all local app data after confirmation. |
| Layout | At 320 px width, controls remain usable and there is no horizontal page overflow. |
| Accessibility | Keyboard operation, visible focus, meaningful labels, readable contrast, and reduced-motion behavior work throughout. |
| Export | PNG dimensions match the selected format; text, stickers, and fonts render without clipping. |
| Recovery | Storage and export failures retain in-memory work and offer a practical recovery action. |

## Data and technical proposal
Use a client-rendered web app with a versioned question-bank JSON file and stable IDs (G01–G10, L01–L10, S01–S10, B01–B05). Store draft answers and report settings locally in IndexedDB or an equivalent browser store. Keep journal answers and share excerpts as separate fields. Include schema version and last-saved timestamp. No external AI or answer-processing service is required for MVP.

Suggested entities: ReflectionDraft {id, year, displayName?, answers, currentQuestionId, updatedAt}; Answer {questionId, text}; Report {draftId, title, theme, format, cards}; Card {type, sourceQuestionId?, excerpt, included, sticker}. Treat all fields as untrusted text; never interpret answers as HTML.

Render exports using explicit templates and bundled fonts. Export generation waits for fonts, uses a fixed pixel canvas, and avoids remote asset dependencies. Test long words, emoji, multiline answers, empty states, and mobile memory limits. Avoid caching sensitive answers in service-worker responses or URLs.

Local-only storage does not provide multi-device sync or protection from someone using the same browser profile. Explain this plainly. Add “Delete my yearbook” in settings with confirmation. A user-initiated backup/restore file is a useful follow-up if implementation time permits.

## Design and accessibility
Mobile-first scrapbook with warm paper, rounded shapes, hand-drawn accents, generous white space, and highly readable body text. The cute styling should support honest reflection without treating difficult experiences as a game. No ranking or emotional scoring.

Use semantic controls, minimum 44 px tap targets as a design target, WCAG AA contrast, visible focus, screen-reader save announcements, and reduced-motion support. Never communicate chapter or completion state through color alone. Larger text must reflow. On desktop, pair a persistent chapter sidebar with the focused writing surface; keep mobile controls clear of the keyboard.

## Validation and release
1. Content review by a fluent Korean/English reviewer; confirm reuse rights and attribution.
2. Test the clickable wireframe with five people: begin a reflection, skip a difficult question, resume, create a selective report, and export.
3. Build the core journal and persistence; verify failure recovery.
4. Add report editing and export; compare preview with downloaded files on phone and desktop.
5. Check keyboard, screen reader, reduced motion, narrow screens, Safari/Chrome, Unicode, and long text before launch.

Key risks: fatigue across 30 deep questions (save/resume and skipping); accidental oversharing (explicit selection and preview); shallow recaps (use original words); storage loss (clear explanation and recovery); visual clipping (bounded user-approved excerpts and real export tests).

## Wireframe companion
Open `wireframe.html` in a browser. It is an interactive product-planning artifact with fictional content, screen navigation, sample answering, report selection, theme switching, and export-panel preview. It does not persist answers, generate image files, or publish anything. It specifies proposed interaction and layout rather than a finished production design.
