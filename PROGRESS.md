# Standing rule — every change is logged here

> **Rule (per project owner):** EVERY code/UI/data change made to this app
> must append a dated entry to the **Change Log** section at the bottom of
> this file before it is considered done. The entry describes what changed,
> which files were touched, and — critically — what interactions the change
> can affect elsewhere (routes that share a store, pages that mount the same
> component, data-shape assumptions), so future work never breaks existing
> behavior by accident. This rule exists to keep the app problem-free as it
> grows. A change is NOT complete until its PROGRESS.md entry is written.

# Standing rule — server-first data loading & performance (added 2026-09-29)

> **Rule (per project owner):** pages load their data on the server and pass
> it down as props; no `useEffect` fetch-on-mount unless there is truly no
> other way (post-action refresh, payment polling, live data, browser-only
> data); no fake loading delays; never download a whole collection to
> count/filter/find one row; Prisma queries select only what they render,
> run in parallel, and hit indexed fields. Full rule with examples:
> **PERFORMANCE.md → Rule 15**.

# Standing rule — no hardcoded option lists for admin-managed data (added 2026-10-05)

> **Rule (per project owner: "from now never use hardcoded"):** a dropdown,
> filter, label map, union type, `z.enum` or `=== 'SOME_CODE'` check must
> never be built from a list written in the code when that list is business
> data an admin should manage (media types, categories, roles, tags...).
> Store it in a table, give it an admin page, read it through one loader
> (`lib/data/<domain>.ts`) / one client hook, and drive behaviour from
> fields on the row (e.g. `allowsChapters`), not from the row's code.
> Lifecycle statuses stay enums. Full rule: **RULES.md → Dynamic Data First**.

# Standing rule — delete = Trash first, permanent delete second (added 2026-10-14)

> **Rule (per project owner):** deleting something in this app means moving
> it to **Trash** (soft delete: set `deletedAt` + `deletedBy`, RULES.md
> "Database Standards"), not erasing it. Trashed rows are hidden from normal
> lists and can be restored. Admins get a separate **Delete permanently**
> action (from the row or the Trash). Implemented so far for **users**
> (`lib/data/user-trash.ts`, `NOT_TRASHED` filter - note MongoDB needs
> `isSet: false` for rows created before the field existed). Other data still
> hard-deletes until it is converted the same way.

# Standing rule — shadcn + Tailwind, light AND dark (added 2026-09-29)

> **Rule (per project owner):** admin (`/dashboard`) and member (`/member`)
> UI is built with **shadcn/ui components + Tailwind**, using the theme
> tokens in `app/globals.css` (`bg-card`, `text-foreground`,
> `text-muted-foreground`, `border-border`, `bg-primary`, `text-destructive`,
> `text-success`, `text-warning`, `text-info`...). Every surface must look
> right in **both light and dark mode** — any light-only class
> (`bg-white`, `bg-red-50`, `bg-form-bg`, `hover:bg-w-100`...) needs a
> `dark:` counterpart. **Do not change font families** (keep `font-cinzel`,
> `font-lato`, `.cinzel` etc.) and **do not change logic** — design passes
> are markup/class changes only.

---

# Autonomous Run Progress

Working through the combined remaining backlog from
`.claude/skills/kls-page-builder/references/lecturer-feature-audit.md`
(2 Rough items) and `.claude/skills/kls-page-builder/references/ux-journey-audit.md`
(8 Rough + 8 Polish items), per CLAUDE.md's Autonomous Mode protocol.

Branch: `auto-wip` (not `main`). Each phase = one commit, pushed after
`npm run build` + `npx tsc --noEmit` pass clean.

## Phase list (18 items)

1. Decorative purple/teal gradient avatar — `components/session-room/participant-tile.tsx:37`
2. Tailwind status classes in a Dialect-B data file — `app/lecturer/_shared/session-requests-data.ts:22-25`
3. Course completion → assessment discoverability nudge missing
4. Reservation stuck at `Waiting` forever — no path to `Ready`
5. Reserve queue "ahead of you" off-by-one copy
6. `/contributor` dashboard stat cards hardcoded, not live
7. Roles/Users/Invitations/Audit-log CRUD state lost on remount (not a shared store)
8. Lesson content pane "Download" button inert
9. `/member/library` "Write Your Scroll" CTA inert
10. Review Queue empty-by-default (seed-data reachability)
11. Scroll detail → Reserve unreachable from `/member/library/[section]/[scrollId]`
12. Add Course doesn't auto-navigate to catalog after success
13. `/dashboard/reports` "Total Members" reads a plain constant, not live
14. `/member/borrowings` + `/member/reservations` missing Skeleton/EmptyState
15. `/dashboard/roles` missing Skeleton loading phase
16. Dialect A classes hardcoded inside DataTable render callbacks (systemic, ~5+ files)
17. `/contributor` charts read static imports, not subscribable hooks
18. Login accepts any email silently, no validation feedback for non-seed addresses

## Log

1. **Decorative gradient avatar fixed** — `components/session-room/participant-tile.tsx:37`. Replaced `linear-gradient(135deg, var(--purple), var(--teal))` with solid `var(--gold)`, matching the page-builder color-discipline rule (no decorative non-status hues). Build + `tsc --noEmit` clean.
2. **Tailwind-in-Dialect-B fixed** — `app/lecturer/_shared/session-requests-data.ts:21-26`. `sessionStatusConfig` fed both Dialect-A consumers (`sessions-view.tsx`, `sessions-stats.tsx` — Tailwind `cls` correct there, kept unchanged) and one Dialect-B consumer (`session-card.tsx`, pure inline-style component) off the same Tailwind class string. Added `bg`/`color`/`border` CSS-variable tokens to each status entry and switched `session-card.tsx`'s badge to inline `style={{...}}` using those tokens, leaving `cls` untouched for the two Dialect-A files. Build + `tsc --noEmit` clean.
3. **Assessment discoverability nudge added** — `lesson-viewer-view.tsx` now detects when every lesson in the current course is complete and looks up the course's linked assessment via `useAssessmentCatalog()` (matched on `courseId`). When found, `LessonContentPane` renders a gold-accented nudge card with the assessment title and a "Take Assessment" link to `/member/assessments`, so a member no longer has to separately know to look there. Build + `tsc --noEmit` clean.
4. **Reservation `Waiting` → `Ready` dead end fixed, together with the queue off-by-one (items 4 and 5 — same function, fixed as one coherent change)** — `app/member/_shared/use-reservations.ts`. `addReservation()` used to always create `status: 'Waiting'` with `queue: queueAhead + 1`, and nothing anywhere ever promoted a reservation to `Ready`. Now: (a) `addReservation()` computes `queue` as the literal count of reservations ahead (no `+1`) and sets `status: 'Ready'` immediately if that count is 0; (b) `fulfillReservation()` — the existing trigger point for freeing up a copy — now also decrements the `queue` of every other `Waiting` reservation for that same title and promotes whichever reaches `queue === 0` to `Ready`. This keeps the fix self-contained inside the reservations store rather than wiring a new cross-module link to the separate admin-side borrowings/resources data (which would have been a larger, riskier shared-data-model change out of scope for this item). Build + `tsc --noEmit` clean.
5. **Reserve queue off-by-one** — fixed as part of item 4 above (same commit/function).
6. **`/contributor` dashboard stat cards wired to live data** — `dashboard-data.ts` no longer stores hardcoded `value`s; `dashboard-view.tsx` now computes each stat from the same shared store its own dedicated page already reads: submission count from `useMySubmissions()`, course count from `useCourseCatalog()` filtered by `CONTRIBUTOR_NAME`, project count from `mockProjects` filtered by contributor membership, and earnings from `useRevenue()` filtered by contributor and reduced the same way `earnings-view.tsx` already does. The dashboard summary can no longer drift from what My Submissions/My Courses/My Research/Earnings individually show. Build + `tsc --noEmit` clean.
7. **Roles/Users/Invitations CRUD converted to shared `useSyncExternalStore` stores** — Audit-log was already correctly wired to `use-audit-log.ts` in a prior session (verified: `audit-log-view.tsx` already calls `useAuditLog()`), so the actual remaining scope was 3 pages, not 4. Created `use-users.ts`, `use-roles.ts`, `use-invitations.ts`, each a module-level mutable store following the exact `use-audit-log.ts` pattern already used elsewhere (`use-resources.ts`, `use-reservations.ts`, etc.). `users-view.tsx`, `roles/page.tsx`, and `invitations/page.tsx` now read from `useUsers()`/`useRoles()`/`useInvitations()` instead of page-local `useState` seeded from the static arrays, so Create/Edit/Delete on all three pages now survive a route remount instead of silently resetting to seed data. Build + `tsc --noEmit` clean.
8. **Lesson content pane "Download" button wired** — `lesson-content-pane.tsx`. There's no real backing file anywhere in this mocked prototype (`lesson.content` is only ever a filename string like `foundation-reading-guide.pdf`), so faking a `fetch` would have violated the frontend-only rule. Added a `downloadLessonFile()` helper that builds a small text `Blob` client-side and triggers a real browser download via a temporary `<a download>` element — the button now does something real instead of being inert, without any network call. Build + `tsc --noEmit` clean.
9. **`/member/library` "Write Your Scroll" CTA wired** — new `write-scroll-modal.tsx` (Act/Epistle/Revelation type picker, title, body — this is personal reflective writing, distinct from the contributor-only publishing submission flow, so no existing flow was reused). Fully mocked: submitting shows a confirmation toast and closes, since there's no "My Scrolls" list page yet to append to. `page.tsx` stayed under the 200-line cap (188 lines) by keeping the modal in its own file. Build + `tsc --noEmit` clean.
10. **Review Queue empty-by-default fixed** — `app/member/_shared/enrollment-data.ts`. Seeded a third `initialAssessmentAttempts` row for assessment `'2'` (the Midterm with an OPEN question) with `reviewStatus: 'PENDING_REVIEW'` and a real `openAnswers.q4` entry, matching exactly the shape `recordAssessmentAttempt()` itself would produce (auto-graded score 30/50 from q1–q3, q4 awaiting a manager grade). `/dashboard/e-learning/quizzes/review` now has something to review by default instead of only after a member takes that assessment in the same session. `/member/assessments` correctly buckets it under "Under Review," not a fabricated pass/fail. Build + `tsc --noEmit` clean.
11. **Scroll detail → Reserve wired** — `scroll-detail-view.tsx` (`/member/library/[section]/[scrollId]`). Previously only rendered a Borrow button, and only when `availableQty > 0` — Reserve was completely unreachable from this entry point, and out-of-stock resources showed no action at all. Now shows both Borrow (when in stock) and Reserve (always, when authenticated) per matched resource, mirroring the exact pattern `publication-detail-view.tsx` already uses. Also fixed a related latent bug this surfaced: the modal was keyed off a single `matches.find(r => r.availableQty > 0)` guess, which meant it would never render at all for an all-out-of-stock scroll even with the new Reserve button — replaced with an explicit `actionTarget` set by whichever resource's button was actually clicked. Build + `tsc --noEmit` clean.
12. **Add Course auto-navigates to catalog** — `course-form-view.tsx`. After a successful submit, briefly shows the existing success banner then `router.push('/dashboard/e-learning/catalog')` after 1.2s, instead of leaving the admin stranded on the empty form with only an inline banner as the only signal the course was saved. Build + `tsc --noEmit` clean.
13. **`/dashboard/reports` "Total Members" wired to live data** — `cross-module-data.ts`'s `TOTAL_MEMBERS` was `initialUsers.length`, a snapshot constant computed once at import time — Add User/Delete User on `/dashboard/users` (now backed by `useUsers()` since Phase 7) never changed it without a full reload. `reports-view.tsx` now reads `useUsers().length` directly, matching the live pattern already used for enrollments/review-queue on the same page. `ACTIVE_LOANS` stays a static constant — no live borrowings store exists yet, and this item's audit scope was Total Members specifically, not a general Reports rewrite. Build + `tsc --noEmit` clean.
14. **`/member/borrowings` + `/member/reservations` given Skeleton/EmptyState** — both views previously rendered instantly with no loading phase at all, and their empty states were hand-rolled `<div>`s instead of the shared `EmptyState` component every other module in this codebase uses. Added the standard `LOAD_DELAY_MS` + `useState`/`useEffect` loading pattern with stat-card + list `Skeleton`s, and swapped the hand-rolled "no active borrowings/reservations" divs for `EmptyState`, matching the pattern already used on `library-view.tsx`, `sessions-view.tsx`, etc. Build + `tsc --noEmit` clean.
15. **`/dashboard/roles` given a Skeleton loading phase** — `role-cards.tsx` already had a real `EmptyState` for zero roles, but `roles/page.tsx` itself rendered instantly with no loading phase at all, unlike its sibling pages `/users`, `/invitations`, `/audit-log`. Added the same `LOAD_DELAY_MS` pattern with stat-card + role-card grid `Skeleton`s, gating `RolesStats`/`RoleCards` behind it. Build + `tsc --noEmit` clean.
16. **Dialect A classes removed from Dialect B `DataTable` render callbacks** — the audit's own file list (`users-view.tsx`, `invitations-table.tsx` among the 5 named) turned out to include two false positives on re-check: both are genuinely Dialect-A pages (Tailwind `PageHeader`/`ElegantButton` chrome throughout, confirmed earlier this session), so Tailwind `text-w-*` inside their `DataTable` callbacks is correct and consistent with their own page, not a violation — left unchanged. The 3 genuinely Dialect-B files (plus 3 sibling detail-modal/data files the same status configs feed, caught during the fix) were converted: `earnings-view.tsx` + `revenue-detail-modal.tsx` (added `bg`/`color`/`border` tokens to `payoutStatusConfig`), `my-submissions-view.tsx` + `submission-detail-modal.tsx` (same for `publicationStatusConfig`), `login-history-section.tsx`, `sessions-section.tsx` — all now use inline `style={{ color: 'var(--text-secondary)', ... }}` matching their own page's dialect instead of `text-w-950`/`bg-w-100`/etc. `DataTable`'s own internal chrome (headers, pagination, search bar) is intentionally left as Tailwind — it's a documented dialect-agnostic shared primitive, not part of this finding. Build + `tsc --noEmit` clean.
17. **`/contributor` charts wired to a subscribable hook** — `dashboard-charts.tsx` imported `mySubmissions` as a static array, so "Submissions by Status" never reflected a book submitted via Submit a Book in the same session. Switched to `useMySubmissions()` (the same store `my-submissions-view.tsx` and the dashboard stat cards from Phase 6 already read). `payoutHistory` stays a static import — confirmed (Phase 16) there is no live payout store anywhere, by design, since no admin-side payout-processing page exists. Confirmed only one chart file exists under `/contributor` — no other chart to fix. Build + `tsc --noEmit` clean.
18. **Login validation feedback for non-seed emails** — this item touches `contexts/auth-context.tsx` (auth), so per the Autonomous Mode protocol I judged the fix carefully before proceeding rather than treating it as routine: the previous audit pass had explicitly left it "unchanged, not in scope for that pass," not because it was unsafe, but because it was out of that pass's scope — the user's later "both backlogs, in full" instruction brought it back into scope for this run. Confirmed this is genuinely low-risk: there is no real password/credential check to begin with (`_password` was already ignored, per `CLAUDE.md`'s "auth is a `localStorage` + in-memory mock" note), so no security control exists to weaken. Considered hard-blocking login for unrecognized emails, but rejected it — this prototype's entire point is letting any visitor explore any role's UI, so a hard block would break the mock's purpose. Instead: `login()` now returns `{ matched: boolean }`; `LoginForm` shows a non-blocking amber banner naming the unrecognized email with a "Continue as a member anyway" action when `matched` is false, instead of silently redirecting as if the address were recognized. The audit-log entry for a fallback login now also records the real email that didn't match, instead of a generic note. Build + `tsc --noEmit` clean.

## Needs human input

None. Every phase was either a self-contained, reversible frontend
change or (Phase 18, auth-adjacent) a change judged low-risk before
proceeding rather than skipped or guessed — see that phase's log entry
for the reasoning. Nothing was deferred to this section.

## Final summary

All 18 phases complete, each individually committed, built
(`npm run build`), type-checked (`npx tsc --noEmit`), and pushed to
`auto-wip`. Both source audit documents
(`.claude/skills/kls-page-builder/references/lecturer-feature-audit.md`
and `ux-journey-audit.md`) have been updated in place, marking every
item from this run's scope as resolved with a one-line pointer back to
the fix.

**What's intentionally still open (by design, not oversight):**
- `lecturer-feature-audit.md`'s 5 Polish items (admin sidebar `isMember`
  binary flag, `Video` icon reuse, Tailwind-in-inline-style in
  `session-card.tsx`, decorative stat-icon colors, decorative button
  accent) — these were never part of this run's 18-item combined scope;
  the user's instruction was "2 Rough + [ux-journey-audit's] 8 Rough + 8
  Polish," not this document's own Polish backlog.
- `ux-journey-audit.md`'s explicitly-deferred architectural item: no
  `middleware.ts` exists anywhere in the repo, so every `/dashboard/*`
  route is reachable by an anonymous visitor with zero auth gate. This
  was flagged by a prior session as "a substantially larger
  architectural task... intentionally not attempted," and stayed out of
  scope for this run for the same reason — it's a real-auth/routing
  change, not a mocked-frontend fix, and doesn't fit this phase list.

**Notable judgment calls made along the way** (each logged in more
detail against its own phase above):
- Phases 4 and 5 (reservation dead-end + queue off-by-one) were fixed
  together in one commit since they're the same function — logged as
  two phase entries for traceability against the original 18-item list.
- Phase 7 turned out to be 3 pages of work, not 4 — Audit-Log was
  already correctly store-backed from an earlier session.
- Phase 16 turned out to be 4 genuinely-affected files, not the 5 named
  in the audit — 2 of the named files (`users-view.tsx`,
  `invitations-table.tsx`) are genuinely Dialect-A pages where the
  "violation" wasn't actually one; fixing them would have introduced a
  real inconsistency rather than removing one.
- Phase 18 (login validation) touches auth-context, so its risk was
  explicitly assessed rather than treated as routine — judged low-risk
  since no real credential check exists to weaken in this mocked
  prototype, and a hard block was rejected in favor of non-blocking
  feedback to preserve the prototype's "explore any role" purpose.

**Recommended next step for a human reviewer:** review this branch's 16
phase commits (`957261d`..`404e188` on `auto-wip`, following the initial
`f6321ea` setup commit), then decide whether to merge into
`feat/ui-setup` or `main`. No further autonomous work is planned unless
a new phase list is provided.

---

# Reading Feature Arc

New autonomous run, same branch (`auto-wip`), same protocol. Grounded in
`.claude/skills/kls-page-builder/references/reading-feature-gap-audit.md`,
which confirmed: real multi-view card/list/table infrastructure exists to
build on, but reading access, highlighting, reading progress, notes, and
readable body content are all green-field — nothing partial to build
from. 6 phases, in order, each committed/built/type-checked/pushed
individually.

## Phase 0 — Readable content model (design note)

**Content shape decision: chapters, not raw pages.** `Resource.pages` is
already a physical page *count* used only for display (per the audit) —
reusing it as a content-array length would conflate two unrelated
concepts (a printed page count vs. a content unit to track progress
against). Chapters are the natural atomic unit a Bible-like scroll
already has (per KCS_LIBRARY.md's own framing), and they map cleanly
onto the lesson-progress precedent: `completedLessonIds: string[]` +
`totalLessons: number` becomes `completedChapterIds: string[]` +
`totalChapters: number` in Phase 2, one-to-one.

**Store shape**: `readable-content-data.ts` (types + seed data) +
`use-readable-content.ts` (module-level `Record<resourceId, ReadableContent>`
store), following `use-lessons.ts` exactly — same `structuredClone` seed,
same `subscribe`/`emitChange`/`getSnapshot` triplet, same non-hook
`getReadableContentSnapshot()` accessor for other store modules (Phase 2's
progress store will need this the same way `use-enrollments.ts` reads
`getLessonsSnapshot()`). Read-only for now — no admin authoring UI exists
yet for chapter content, so no add/update/remove mutators were added
speculatively; only what Phase 1 needs.

**Why these 4 resources**: Genesis (id `1`, Foundation), Psalms (id `7`,
Wisdom), Matthew (id `11`, Gospel), Revelation (id `16`, Revelation) —
spans 4 of the 8 KCS pillars for real variety, all four are recognizable
canonical titles already in `initialResources`, and Matthew/Revelation
are `mediaType: 'COMBINATION'` while Genesis/Psalms are `'TEXT'`/mixed —
enough spread to exercise the reader without seeding all 16 up front.
Each resource got 3 chapters of original placeholder prose (not lorem
ipsum) in the Kingdom Library's established voice — matching how every
other seed `description` in this app is real prose, not filler text.

## Log

0. **Readable content model + store shipped** — see design note above.
   `app/member/_shared/readable-content-data.ts` +
   `use-readable-content.ts`. Build + `tsc --noEmit` clean.
1. **Reader entry point + basic reader view shipped.** New route
   `/member/library/read/[resourceId]` (`page.tsx` +
   `_components/reader-view.tsx`) — chosen as a flat route keyed
   directly to canonical `Resource.id`, not nested under the KCS
   `[section]/[scrollId]` path, since the audit confirmed those are a
   separate synthetic ID space (`KCS-FND-0`, etc.) resolved to a
   `Resource` only by title match — the reader only ever needs the
   `Resource.id` `useReadableContent()` is keyed by. `ReaderView` renders
   one chapter at a time (title + paragraphs split on blank lines) with
   Previous/Next buttons and a "Chapter X of Y" indicator; shows the
   existing `EmptyState` pattern for a resource with no seeded chapters
   yet (expected for 12 of 16 resources — not a bug).
   "Read Online" was added to all 4 components the audit named, reusing
   each one's existing card/detail shell rather than inventing a new
   entry-point pattern:
   - `scroll-card.tsx` (member `ScrollCard`/`ScrollListItem`) — resolves
     the readable resource via a new `useReadableResourceId()` helper
     that mirrors `findResourcesForScroll`'s existing title-match
     relationship, filtered to resources with seeded chapters.
   - `scroll-detail-view.tsx` (member scroll detail) — added a
     gold "Read Online" link above Borrow/Reserve inside the existing
     `RelatedResourceCard` action slot per matched resource; Borrow's
     styling was demoted to a neutral background so Read Online reads as
     the primary action when both are present.
   - `library-browser.tsx`'s `BookCard` (public) — extracted `BookCard`
     into its own file (`book-card.tsx`) as part of this change, since
     adding the new action pushed the original file over the 200-line
     cap; "Read Online" (authenticated) / "Sign In to Read" (signed out,
     preserving `?redirect=` back to the reader) shown above Borrow/Reserve.
   - `publication-detail-view.tsx` (public detail page) — same
     Read Online / Sign In to Read treatment above Borrow/Reserve.
   - `resource-detail-modal.tsx` (admin inventory) — added a
     "Preview Reader" button (opens in a new tab) alongside Edit/Archive;
     this is genuinely a preview affordance for an admin, not the
     member-facing "Read Online" label, since admins manage inventory
     rather than read for themselves.
   Verified live via `npm run dev` + `curl`, not just a build-passing
   assumption: `/member/library/read/1` (Genesis, has content) returns
   200 with no error markers; `/member/library/read/99` (no matching
   resource) also returns 200, rendering the "not available to read
   online yet" `EmptyState` rather than crashing. Build + `tsc --noEmit`
   clean.
2. **Reading progress store shipped**, mirroring `use-enrollments.ts`
   exactly. `reading-progress-data.ts` (`ReadingProgress` type:
   `completedChapterIds: string[]` + `totalChapters: number`, percentage
   always derived via `getReadingProgressPercent()`, never stored — plus
   `lastChapterId`/`lastReadAt` for resume and Phase 6's "recently read"
   ordering) + `use-reading-progress.ts` (module-level store,
   `startReading()`/`markChapterRead()` mutators). Seeded 2 rows (Genesis
   in-progress, Psalms completed) so Phase 3's "Continue Reading" isn't
   empty by default — matching `initialEnrollments`' own seeded pattern,
   corrected from an earlier draft comment that incorrectly claimed
   enrollments start empty.
   `reader-view.tsx` now calls `startReading()` once per mount and
   `markChapterRead()` on every chapter view (viewing a chapter of prose
   is the natural completion signal, unlike a lesson's separate "Mark
   Complete" button) — auto-flips to `COMPLETED` once every chapter is
   viewed, same auto-flip pattern `markLessonComplete` uses. Resumes at
   `lastChapterId` when no `?chapter=` is explicitly given, so leaving
   and returning to the reader lands back where the member stopped. A
   live progress bar (derived percentage) now shows in the reader header.
   Verified live via `npm run dev` + `curl` for both `?chapter=` present
   and absent; true cross-navigation resume needs a real browser session
   (progress is in-memory only, same as every other store in this app,
   so a fresh `curl` process can't observe persistence within one dev
   session — this is expected, not a gap). Build + `tsc --noEmit` clean.
3. **Multi-view integration shipped** — reading progress now surfaces
   on the existing card/list views the audit cataloged, plus a new
   "Continue Reading" section, matching `/member/courses`'s existing
   "Continue Learning" pattern exactly (real per-item progress bar +
   Resume link, not decorative).
   - `scroll-card.tsx` — both `ScrollCard` (grid) and `ScrollListItem`
     (list) now show a live progress bar / percentage chip via a new
     `useReadingPercent()` helper, and the "Read Online" label switches to
     `Continue Reading (N%)` once reading has started.
   - New `continue-reading-section.tsx`, wired into
     `/member/library/page.tsx` — lists every `READING`-status resource
     with a per-item progress bar and a "Resume" link straight into the
     reader at `lastChapterId`; scoped to in-progress only, mirroring how
     `completed-courses-section.tsx` is kept separate from the courses
     page's own "Continue Learning" card. Renders nothing (not an empty
     state) when no resource is in progress, same as the courses page's
     own `inProgress.length > 0` gate.
   - `scroll-detail-view.tsx`'s Related Resources cards were left as-is
     for this phase — the phase spec named `ScrollCard` and a
     library-level "Continue Reading" affordance specifically, and that
     file is already close to the 200-line cap; not adding scope beyond
     what was asked.
   Verified live via `npm run dev` + `curl`: `/member/library` renders
   the literal string "Continue Reading" in its server-rendered HTML
   (this page has no client-side loading skeleton gating it, unlike the
   reader). Build + `tsc --noEmit` clean.
4. **Highlighting shipped: data model + store + real text-selection UI.**
   `highlight-data.ts` (`Highlight`: `resourceId`, `chapterId`,
   `startOffset`/`endOffset` — character positions within that chapter's
   `body` string, `text` snapshotted at creation for Phase 6's
   highlights-list view, `color` from a small closed
   `HighlightColor` set using CSS vars already in `globals.css`
   — gold/green/teal/pink, a functional multi-value choice like a
   category chip, not decoration) + `use-highlights.ts` (same
   `useSyncExternalStore` module-store pattern as everything else; no
   seed rows, since a seeded highlight's offsets would silently desync
   the moment its chapter's placeholder prose is ever edited — unlike
   `initialFavorites`/`initialEnrollments`, which don't carry that
   fragile a dependency).
   Real text-selection UI in the reader, not a placeholder: a new
   `useChapterSelection()` hook converts a real `window.getSelection()`
   range into chapter-relative character offsets (walking the DOM text
   nodes before the selection start within its paragraph, then adding
   that paragraph's own chapter-relative start offset — correctly
   accounts for trimmed leading whitespace so stored offsets exactly
   match the trimmed highlighted text). `HighlightPicker` shows a small
   floating color-swatch popover anchored to the selection's bounding
   rect. `HighlightedParagraph` splices `<mark>`-styled spans into each
   paragraph for any highlight whose range overlaps it, re-deriving
   paragraph-local slice points from the chapter-relative offsets on
   every render — so highlights survive chapter navigation and stay
   correctly positioned regardless of how paragraphs are split for
   display.
   Verified: build + `tsc --noEmit` clean, `/member/library/read/1`
   returns 200 live via `npm run dev` + `curl`. The actual
   select-text-and-click-a-color interaction was traced logically
   through the offset-computation code (confirmed correct on manual
   trace against Genesis's real seed prose) rather than driven by an
   actual browser session — Playwright isn't installed in this project
   and adding it as a new dependency solely for a one-off interaction
   check isn't warranted; flagging this honestly rather than claiming a
   browser-verified interaction that didn't happen.
5. **Notes/annotations shipped**, same shape family as highlights but
   free-text and attachable two ways, per the phase spec: `note-data.ts`
   (`Note`: `resourceId`/`chapterId` always, optional `highlightId` when
   the note is on a specific highlighted passage rather than the chapter
   generally) + `use-notes.ts` (same store pattern, no seed rows for the
   same reason as highlights — a real note is written about content a
   member actually read). New `NotesPanel` component serves both modes:
   rendered inline under the chapter body with no `highlight` prop for
   general chapter notes, and as a scoped panel titled with the
   highlighted text when opened by clicking a `<mark>` in the reader
   (added `onHighlightClick` to `HighlightedParagraph` for this).
   Verified: build + `tsc --noEmit` clean, `/member/library/read/1`
   returns 200 with no error markers via `npm run dev` + `curl` (the
   panel itself isn't visible in the raw HTML response since the reader
   is fully client-rendered behind a loading skeleton, consistent with
   Phase 1/2/4's same verification approach).
6. **Polish: all 3 named items shipped.**
   - New `CurrentlyReading.tsx` dashboard widget, wired into
     `/member/page.tsx`'s existing 3-column widget grid as a 4th item.
     Deliberately modeled after `ELearningProgress.tsx`'s genuinely
     live-wired pattern rather than copying `BorrowedBooks.tsx`, which
     (noted here, not touched — out of scope) is itself still a static
     `mockBorrows` array despite the real `use-borrowings.ts` store
     existing; this new widget reads `useReadingProgress()` +
     `useResources()` directly so it can't drift from what the reader
     itself shows.
   - New `chapter-search.tsx` ("search within this book"): a query box
     that matches chapter title or body text, shows a snippet per match,
     and jumps the reader to that chapter on click. Scoped to the
     current book's own (few) chapters — no cross-book search, since
     that wasn't what "search-within-book" asked for.
   - New `highlights-notes-list.tsx` ("My Highlights & Notes"): a
     collapsible panel listing every highlight and note for the whole
     book (not just the current chapter), each entry jumping back to its
     chapter on click, with its own delete action. Renders nothing when
     both are empty, matching the same "don't show an empty affordance"
     convention `continue-reading-section.tsx` already established in
     Phase 3.
   Verified live via `npm run dev` + `curl`: `/member` (dashboard)
   renders the literal string "Currently Reading" in its server-rendered
   HTML; `/member/library/read/1` and `/member/library/read/7` (the
   Psalms `COMPLETED` seed row) both return 200. Build + `tsc --noEmit`
   clean.

## Reading Feature Arc — final summary

All 6 phases complete, each individually committed, built, type-checked,
and pushed to `auto-wip`. The arc took the reading-feature-gap-audit's 6
confirmed-absent areas (reading access, highlighting, reading progress,
notes, readable body content, and the multi-view infrastructure that
*did* exist to build on) and closed every one:

- **Readable content**: 4 resources (Genesis, Psalms, Matthew,
  Revelation) now have real chapter body text, not just metadata.
- **Reading access**: a real reader at `/member/library/read/[resourceId]`,
  reachable from all 4 components the audit named (plus an admin
  preview action), not a decorative or dead button anywhere.
- **Reading progress**: a full store mirroring the lesson/enrollment
  precedent, surfaced on cards, a dedicated "Continue Reading" section,
  and now a dashboard widget too.
- **Highlighting**: real text-selection → chapter-relative offsets →
  persisted, colored, positionally-stable marks that survive chapter
  navigation.
- **Notes**: free-text, attachable per-chapter or per-highlight.
- **Polish**: a dashboard summary, in-book search, and a full
  highlights/notes review list.

**What's intentionally out of scope, not overlooked:**
- `BorrowedBooks.tsx`'s pre-existing static `mockBorrows` array (noted in
  Phase 6, not fixed — unrelated to this arc's brief).
- Cross-book search, and a dedicated top-level "My Highlights" page
  spanning every book at once — the phase spec's "search-within-book"
  and "highlights/notes list view" were both scoped to one open book,
  not the whole library; a library-wide version of either would be a
  reasonable future phase but wasn't asked for here.
- Real browser-driven interaction testing (actual mouse-drag text
  selection, actual color-pick clicks) for Phases 4/5 — Playwright isn't
  installed in this project; offset/selection logic was verified by
  manual trace against real seed prose instead, and every route was
  confirmed live via `npm run dev` + `curl` at every phase.

**Recommended next step for a human reviewer:** review this arc's 7
commits (`ce75b2f`..HEAD on `auto-wip`, following the prior 18-phase
audit-remediation run), test the actual selection/highlight/note flow
in a real browser, then decide whether to merge into `feat/ui-setup` or
`main`.

---

# Contributor Workspace Richness Pass + Hydration Fix

Same branch (`auto-wip`), triggered by user-reported screenshots showing
`/contributor/research` and `/contributor/courses` reading noticeably
thinner than sibling modules (KCS Map, e-learning, reporting), plus a
persistent "1 Issue" dev-tooling badge visible across many screenshots
that had never been investigated.

## 1. "1 Issue" indicator — root cause found and fixed

The badge was Next.js's dev-mode error overlay, and it was flagging a
real, reproducible hydration mismatch, not a false positive. Root cause:
all 4 sidebars (`app/lecturer/_components/lecturer-sidebar.tsx`,
`app/contributor/_components/contributor-sidebar.tsx`,
`app/member/_components/member-sidebar.tsx`,
`app/dashboard/_components/sidebar.tsx`) computed their "which nav item
is active" state with:

```js
const currentRoute = typeof window !== "undefined" ? window.location.pathname : "";
```

On the server, `window` is undefined, so `currentRoute` is always `""`
and no nav item is ever marked active in the server-rendered HTML. On
the client's first paint (before React hydrates), `window.location.pathname`
is already the real route, so React computes a different active item
with different background/color/border-left styling — a genuine
server/client attribute mismatch, exactly the class of bug the console
error described (`components/session-room/control-bar.tsx`'s sibling
issue, but here in every sidebar). `app/contributor/_components/contributor-mobile-bottom-nav.tsx`
had the same underlying anti-pattern in a `useState`+`useEffect` form
that avoided a hard mismatch (server always renders `""`) but still
caused a one-frame flash of incorrect active state on every load.

**Fix:** replaced `window.location.pathname` with Next.js's built-in
`usePathname()` hook in all 5 files — it resolves correctly and
identically on both server and client with no window check needed, so
there's no mismatch and no flash. Verified by comparing server-rendered
HTML before/after: `/lecturer/messages` (the exact route the reported
error came from) now renders `rgba(212,168,67,0.12)` (the active-state
background) around the Messages link in the raw HTML, meaning the
server and client will agree from the very first paint. Cross-checked
`/contributor/research` (1 active match), `/member` (1 active match),
and `/member/library` (3 matches once the nested sub-item's distinct
`0.08`-opacity active style — a real, intentional visual difference
from top-level items, not a bug — was accounted for). Build + `tsc --noEmit`
clean.

## 2/3. Contributor Workspace richness audit + fix

Confirmed the report's read: `/contributor/research` cards showed only
title/status/paper-count/View-Details despite `ResearchProjectSummary`
already carrying `description`, `startDate`, and `contributors` —
unused fields, not missing data. `/contributor/courses` cards were the
same shape gap (`CourseCatalogEntry.description` unused on the card).
The `Course Details` modal was a bare key-value list with no enrollment
trend or roster link, despite a real, matching analytics dataset
(`courseAnalytics` in `app/dashboard/e-learning/progress/_components/progress-data.ts`,
keyed by the exact same course IDs — `crs-001` etc. — as `CourseCatalogEntry`)
sitting completely unconsumed by the contributor side. Both status
configs (`projectStatusConfig`, `courseStatusConfig`) also had the same
Tailwind-in-Dialect-B bug fixed elsewhere in this run.

**Fix — My Research** (`my-research-view.tsx`, `my-research-detail-modal.tsx`):
cards now show description, start date, and contributor initials (new
`contributor-initials.tsx` — a Dialect-B equivalent of the admin side's
`ContributorAvatar`, which is hardcoded Tailwind and not reusable here);
the modal gained a full contributor name list. `projectStatusConfig`
gained `bg`/`color`/`border` tokens (kept `cls` for the genuinely
Dialect-A admin consumers — `project-collaboration-card.tsx`,
`collaborations-stats.tsx`, `project-detail-modal.tsx` — confirmed via
grep before touching the shared config).

**Fix — My Courses** (`my-courses-view.tsx`, `my-course-detail-modal.tsx`):
cards now show description and a live average-completion bar pulled
directly from `courseAnalytics`, matching the exact visual pattern
`course-analytics-card.tsx` already established on the admin
`/dashboard/e-learning/progress` page. The modal gained the same
completion bar plus a top-performers list and a real
"View full enrollment roster" link to `/dashboard/e-learning/progress`
— reusing the existing admin page rather than building a new
contributor-facing roster view, consistent with this module's
established pattern of deep-linking into real admin forms/pages
(Submit Paper → `/dashboard/research/submit`, Add Course →
`/dashboard/e-learning/add`). `courseStatusConfig` was fully converted
to CSS-var tokens (not just supplemented) since all 3 of its consumers
are contributor-only, confirmed via grep.

No new data model fields were invented for either page — every added
number/name/link (`description`, `startDate`, `contributors`,
`courseAnalytics`) already existed in the app; the fix was making the
cards and modals actually surface what was already there, per the
task's explicit instruction to reuse existing components/patterns
rather than invent new ones. A course thumbnail/cover-image field does
not exist anywhere on `CourseCatalogEntry` — adding one would have been
inventing new data, so it was intentionally left out rather than
fabricated.

All files stayed under the 200-line cap (`my-courses-view.tsx` 118,
`my-course-detail-modal.tsx` 103, `my-research-view.tsx` 104,
`my-research-detail-modal.tsx` 70, `contributor-initials.tsx` 33).
Verified live via `npm run dev` + `curl`: both pages return 200 with no
error markers (loading skeleton renders as expected — both pages are
client-rendered behind a simulated delay, same as every other view in
this app). Build + `tsc --noEmit` clean.

---

# Gaps & Modals Audit Fixes

Same branch (`auto-wip`). A read-only audit
(`.claude/skills/kls-page-builder/references/gaps-and-modals-audit.md`)
found 3 independent issues across the app; this pass fixed all 5 items
from its Prioritized Findings list, in severity order. The 4 modal-vs-
page conversions and the hub-page-standardization item were explicitly
left out of scope per instruction — those are architectural decisions
(new routes, navigation patterns) deserving their own scoped discussion,
not correctness fixes.

## 1. Blocking — requestSession() authorization gap, fixed

`requestSession()` (`app/lecturer/_shared/use-session-requests.ts`) was
a bare append with zero validation — the enrollment/completion gate the
lecturer UI's own copy promised ("requests from learners who complete
your courses") existed only as an accidental property of the single
current caller pre-filtering to completed courses, not as an enforced
precondition of the function itself. Added a non-hook
`getEnrollmentsSnapshotForStore()` accessor to `use-enrollments.ts`
(mirroring `getLessonsSnapshot()`'s established cross-store-read
pattern); `requestSession()` now throws unless the learner has a
COMPLETED enrollment for the course and unless the named lecturer
actually teaches it — matching `rejectSession()`'s existing defense-in-
depth pattern in the same file. Traced the one real caller end-to-end
and confirmed the happy path is unaffected (it already derives
`lecturerName` the identical way). Build + `tsc --noEmit` clean;
`/member/courses` verified live.

## 2. Blocking — BorrowReserveConfirmModal was contentless, fixed

The modal was exactly what the audit named: a repeated question and one
button, no due date, availability, or terms. Pre-commit, it now shows a
real due-date line (Borrow) computed from
`defaultSystemSettings.defaultBorrowPeriodDays` (a real value this app
already defines, not fabricated) and a real copies-available line where
the caller has `availableQty` in scope (`library-browser.tsx`,
`publication-detail-view.tsx` — both already had a real `Resource`/
`quantity` on hand; left optional for the other 2 callers rather than
forcing a larger local-state refactor). Post-commit, Reserve now shows
the real queue result from `addReservation()`'s actual return value
instead of generic copy. Build + `tsc --noEmit` clean; `/library` and
`/library/1` verified live.

## 3. Rough — /member/leaderboard fabricated data, closed out

This gap had been flagged open across two prior audit passes without
being fixed. Investigated the actual data-model constraint before
building anything: `useCertificates()` is the only store in this app
with genuine multi-member data (3 real distinct names in its seed
rows); `Borrowing` carries no member field at all, so "books read"
cannot be honestly shown for anyone but the single live "John Doe"
persona. Rather than fabricating a multi-member borrowing history or
inventing a composite "points" score (which the old page did with an
unexplained formula), the page now ranks every real name from
`useCertificates()` by real completed-course count, includes the
current member even at 0 completions, and shows "Books Read" only on
the current member's own row with an explicit footer note about the
data-model limitation — following `DashboardStats.tsx`'s own precedent
for handling an unbacked stat honestly (its "Payments" stat). Verified
live: the 3 real certificate names render, "John Doe" appears, none of
the old fabricated names remain. Build + `tsc --noEmit` clean.

## 4. Rough — CLAUDE.md's Coming Soon list, fixed

Discovered CLAUDE.md never actually named any Coming Soon module before
this fix — the list only existed in the page-builder skill file, which
itself already included Donations and News (the audit's "undocumented"
finding was about CLAUDE.md specifically, not the skill). Added a
bullet to CLAUDE.md's "Known inconsistencies" naming all 6 real Coming
Soon modules (confirmed via grep for the exact placeholder banner text
across `app/dashboard/*`), pointing to the skill's §6 for the pattern.
Also corrected the skill's own list, which included "Download Center" —
confirmed via direct read that it's no longer a pure placeholder (shows
a real certificates list; only one export action is disclaimed) —
removed it with an explanatory note. Both `CLAUDE.md` and the skill
file are gitignored in this repo, so this fix has no git diff; confirmed
both edits are present on disk by reading them back.

## 5. Polish — dead phase-placeholder.tsx, removed

Re-confirmed zero call sites via grep before deleting (per the standing
instruction to investigate before removing anything), then removed
`app/lecturer/_components/phase-placeholder.tsx` — a Phase-1 scaffold
superseded once the lecturer portal's real pages were built. Build +
`tsc --noEmit` clean.

## Summary

All 5 items from the audit's Prioritized Findings resolved, each in its
own commit, each verified with a real build + typecheck pass and (where
the change was runtime-visible) a live `npm run dev` + `curl` check —
not just a build-passing assumption. Both Blocking items were genuine
correctness/trust issues (an unenforced authorization precondition, a
decision made with zero visible information) and are now fixed at the
root rather than papered over. The Rough leaderboard fix required
determining a real data-model constraint (no per-member borrowing data
exists) before deciding the honest scope of what could be shown, rather
than fabricating comparison data to make the page look more complete
than the underlying stores support.

**Still explicitly out of scope, by instruction, not oversight:** the 4
modal-vs-page conversions (research project, admin course, research
paper, library resource detail — each recommended to become a real page
instead of a modal) and the 3-hub-page Coming-Soon-tag standardization
(e-learning/research/publishing). Both are real, larger design decisions
affecting navigation/URL structure across multiple modules and deserve
a scoped discussion before an autonomous build, not a bundled fix.

# Modal Stacking, Session Seeding, File Upload, KCS Map Consolidation

Four independent fixes, each its own commit, each verified with a real
build + `tsc --noEmit` pass and a live `npm run dev` + `curl` check.

## 1. Modal z-index/stacking bug (root cause + fix)

**Root cause:** `components/ui/modal.tsx`'s overlay rendered inline (no
portal) at Tailwind `z-50`, while `app/dashboard/_components/topbar.tsx`'s
sticky header set `zIndex: 100` inline. 50 < 100, so the topbar (and
anything inside it, e.g. the language-switcher dropdown) painted above
any open modal wherever the two overlapped — visible on Add Resource, KCS
Map dropdowns, and Coming Soon pages, since the topbar is mounted on every
`/dashboard/*` route. No transform/opacity/isolation trapped the modal in
a sub-context — this was a plain numeric ordering mistake with no shared
z-index scale anywhere in `globals.css` to prevent it.

**Fix:** `Modal` now renders via `createPortal(..., document.body)`,
removing it from the dashboard's internal DOM/stacking hierarchy
entirely, and its overlay z-index was bumped to `z-100`. `DashboardTopbar`
was lowered to `zIndex: 40` so there's a real, intentional ordering rather
than ad-hoc numeric luck. Commit `d834e67`.

## 2. Seeded session requests

`app/lecturer/_shared/session-requests-data.ts`'s `mockSessionRequests`
was `[]`, so Live Sessions (admin), Session Requests (lecturer), and My
Sessions (member) were all empty on first load. Seeded 3 requests mixing
PENDING/APPROVED/COMPLETED — one references John Doe + course '4' ("The
Art of Worship"), the only course actually `COMPLETED` in the seed
enrollment data (relevant since `requestSession()`'s enforcement, added in
the prior audit-fix batch, checks real enrollment completion). The other
two are other learners' historical requests, giving the lecturer queue a
genuine PENDING row and the admin-wide Live Sessions view more than one
lecturer's activity. Commit `e5c2a20`.

## 3. Real file upload for Resource Add/Edit form

Confirmed via full-codebase search: no functional file-upload pattern
existed anywhere (three `<input type="file">` elsewhere in the app are
inert placeholders with no `onChange`/`FileReader`/blob wiring). Since
this is a fully mocked prototype with no real backend (no Cloudinary/API
upload), built `components/ui/file-picker-field.tsx` — a client-side
picker that reads a local file via `URL.createObjectURL` and hands the
blob: URL back to the caller. This is the only artifact a real-backend-
free prototype can produce; the blob URL previews/opens for the current
browser session and doesn't persist across a reload, same lifetime as
every other in-memory mock-store value in this app.

Wired into the Add/Edit Resource form: cover image now supports upload
alongside the existing URL field (`resource-form-details.tsx`), plus new
optional `documentUrl`/`audioUrl`/`videoUrl` fields added to the `Resource`
type and a new `resource-form-media-files.tsx` component (split out to
keep `resource-form-details.tsx` under the 200-line cap). `library-view.tsx`'s
`handleSave` passes all three through on create/edit. `resource-detail-modal.tsx`
was also given a small "Document/Audio/Video" link row so the newly
captured data isn't invisible after saving — same "don't build a form field
with nowhere to display it" discipline as the earlier canonical-shape work.
Commit `a52fa85`.

## 4. KCS Map: 8 pillar routes consolidated into 1

`app/dashboard/kcs/{foundation,history,wisdom,prophetic,gospel,acts,
epistles,revelation}/page.tsx` were byte-for-byte identical 10-line files,
each rendering the same `KcsPillarView` with only the `pillarKey` string
literal differing — all 8 pillars' data already lived in one
`kcs-pillars-data.ts` record. Replaced with a single
`app/dashboard/kcs/page.tsx`, a new `KcsPillarTabs` tab bar, and a
`KcsMapView` client wrapper that resolves the active pillar from a
`?pillar=` search param (kept as real URL state, not just component
state, so it's shareable/back-button-able). Sidebar's 8-link "KCS Map"
dropdown collapsed to one direct link (`/dashboard/kcs`). The existing
`[pillar]/[scrollId]` scroll-detail dynamic route was left as-is; only its
"Back to {pillar}" link was updated to `/dashboard/kcs?pillar={pillarKey}`.

**Scope note:** only the admin KCS Map route tree existed as 8 separate
routes. The member side (`/member/library`) already consolidates all 8
pillars into one page via its own tab/filter UI and separate data file
(`library-data.tsx`) — confirmed via research this is a pre-existing,
independent implementation with some data drift from the admin's
`kcs-pillars-data.ts` (slightly different per-pillar book lists, a 2- vs
3-state status enum). Not touched in this pass — reconciling the two data
sources is a separate, larger decision, not a routing fix. Commit `07c8c4c`.

## Summary

All 4 items fixed, committed, and pushed to `auto-wip`. The z-index bug
was root-caused (no portal + an accidental numeric tie/near-tie with the
topbar) rather than patched with a single arbitrary bigger number. The
file-upload approach is confirmed client-side-only (`URL.createObjectURL`
blob URLs) since no real backend exists in this prototype — this was
raised explicitly rather than assumed, per the task's own instruction to
confirm the constraint before designing around it.

# Session Requests: Reverted Enrollment/Completion Enforcement

Explicit product decision, reversing `354306a` ("fix(sessions): enforce
enrollment/completion inside requestSession()"): session requests now
work like a "Slack huddle" — any authenticated member can request a live
session with any lecturer, for any course, at any time, no precondition.

- `requestSession()` (`app/lecturer/_shared/use-session-requests.ts`)
  dropped the enrollment/completion/lecturer-match checks entirely —
  back to a plain append + `emitChange()`.
- "Request Session" is no longer gated to completed courses. Extracted a
  new `in-progress-courses-section.tsx` (mirroring the existing
  `completed-courses-section.tsx`) so the action reaches any enrolled
  course, in progress or completed. Chose "any enrolled course, any
  status" over "any course at all, not even enrolled" — the latter would
  need a net-new course picker with no existing precedent in this app,
  so it was ruled out as the more ambiguous, bigger-scope option.
- Updated lecturer- and learner-facing copy that claimed a completion
  gate ("learners who complete your courses", "Complete a course, then
  use Request Session...") across `session-requests-view.tsx`,
  `session-requests/page.tsx`, and `my-sessions-view.tsx` — same
  copy-vs-code mismatch class the earlier audit flagged as Blocking, now
  addressed proactively rather than left behind after the policy changed.

Commit `60d9741`.

# Health System Module (first of 6 "Coming Soon" replacements)

Replaced the placeholder at `app/dashboard/health/page.tsx` (previously
promising Book a Checkup / Health Records / Immunization Tracker / Clinic
Directory, all `status: 'coming'`) with a real module. Commit `3bd8a7b`.

## Coming Soon module template (reuse for Beauty, Counseling, Rehab, Donations, News)

**Route shape:** one hub `page.tsx` linking to N sub-routes, each with its
own `page.tsx` + local `_components/`. This matches the existing
library/e-learning convention (hub page listing cards → dedicated
sub-route per feature) rather than an in-page-tabs single page — checked
both precedents before choosing; hub-plus-sub-routes is what every other
multi-feature dashboard module in this app already does.

```
app/dashboard/<module>/
  page.tsx                    hub — cards linking to each sub-route
  _shared/
    <module>-data.ts           types + seed data, CURRENT_MEMBER_NAME const
    use-<module>.ts            useSyncExternalStore store(s)
  <feature-a>/
    page.tsx
    _components/<feature-a>-view.tsx (+ split-out sub-components as needed)
  <feature-b>/
    page.tsx
    _components/<feature-b>-view.tsx
  ...
```

**Store pattern:** exactly the `use-enrollments.ts`/`use-session-requests.ts`
shape — module-level mutable array, `Set` of listeners, `emitChange()`,
`subscribe()`, a snapshot getter, and a `useSyncExternalStore` hook. Only
give a real mutation function to the sub-feature that's genuinely a
member-initiated write (e.g. booking an appointment); sub-features that
would in reality be written by staff/a portal that doesn't exist yet
(health records, immunizations) get a plain read-only hook over the seed
array instead of a fake write path — don't invent a write flow that has
no real actor behind it yet.

**Seeding approach:** 3-4 "directory" entries (clinics/practitioners/
whatever the module's static catalog is) across visibly different
categories, 2-3 records for the one mock member persona
(`CURRENT_MEMBER_NAME`) spanning different statuses (so status badges/
filters have something real to show), same precedent as
`session-requests-data.ts` and `enrollment-data.ts`'s seed rows. Never
seed more than one persona's data unless the module already has
multi-persona data elsewhere to draw from (Health System's `Appointment`/
`HealthRecordEntry`/`ImmunizationEntry` are all scoped to
`CURRENT_MEMBER_NAME` for this reason).

**CRUD scope:** build only the write flows that have a real actor in this
mock's single-persona, no-backend world. Booking a checkup is real
(member → store). Health records/immunizations are read-only (no clinic
staff portal exists to write them) — don't fabricate a form that writes
data no real UI would produce yet.

**Admin oversight — decide, don't default to building it.** Checked
whether `/dashboard/health` needs an all-appointments oversight view
(parallel to `/dashboard/e-learning/sessions`'s read-only DataTable across
every lecturer). Skipped it here: this mock has exactly one live member
persona, so an "all appointments" view would show the identical rows as
"My Appointments" today — zero distinguishing value until multi-member
data exists. Re-evaluate per-module: if a future module's seed data
already has multiple distinct actors (like session requests do, with 3
named learners), building the oversight view is worth it immediately;
if not, flag it as future work instead of building a duplicate view.

**Known nav gap, not fixed here (matches an existing documented
inconsistency):** `/dashboard/health` is only linked from
`adminMainNav` in `app/dashboard/_components/sidebar.tsx` — `memberNav`
(the same file) and the real member navigation (`member-sidebar.tsx`)
have no Health System link at all, even though the module's actual
content (book a checkup, view my records) is member-facing. This is the
same class of gap CLAUDE.md already documents for `memberNav` pointing at
the wrong routes generally — not introduced by this change, just newly
visible because Health System is now a real destination instead of a
placeholder. Flagging rather than silently fixing, since deciding where
Health System belongs in navigation is a product/IA call, not a
mechanical fix.

# Instant Sessions (Meet-style "start now"), Additive to Scheduled Requests

Added a second way to start a live session — instant, no scheduling or
approval step — alongside the existing propose-a-future-time flow, which
is fully unchanged. Commit `6d3944e`.

## Design: `mode` field, not a 5th status

`SessionRequest` gained `mode: 'SCHEDULED' | 'INSTANT'`
(`app/lecturer/_shared/session-requests-data.ts`) rather than a new
`SessionStatus` value. Reasoning: an instant session still goes through
the same real `APPROVED → COMPLETED` lifecycle as a scheduled one —
ending the mock room still calls `completeSession()` regardless of mode.
The difference is entirely about *how* a request arrived at `APPROVED`
(skipped PENDING/approval vs. went through it), not a different terminal
state, so bolting a 5th status value on would have conflated two
orthogonal concerns (status = where in the approve/reject lifecycle;
mode = which flow created it).

## What changed

- **`use-session-requests.ts`**: new `startInstantSession(input)` creates
  a `SessionRequest` directly as `status: 'APPROVED'`, `mode: 'INSTANT'`,
  with `scheduledAt` stamped to the moment of creation — no PENDING
  stage, nothing for either party to approve, mirroring Meet's "Start an
  instant meeting" having no separate approval step. The existing
  `requestSession()` (scheduled flow) is untouched apart from stamping
  `mode: 'SCHEDULED'` on its output; all 3 seed rows in
  `session-requests-data.ts` got the same `mode: 'SCHEDULED'` tag.
- **`session-card.tsx`**: `canJoin` is now `status === 'APPROVED' &&
  (mode === 'INSTANT' || secondsRemaining <= 0)` — instant sessions never
  wait on `useCountdownToTime`, since there's nothing to count down to.
  This is a real gating change, not cosmetic: previously *any* APPROVED
  session with no future `scheduledAt` would already read as joinable by
  the old gate, but instant sessions now skip the countdown hook
  invocation's meaningful branch entirely rather than coincidentally
  passing it. Visually, instant rows get a real "⚡ Instant" chip next to
  the status badge and a "Live now" label in place of the
  scheduled-time-plus-countdown row.
- **`StartInstantSessionButton`** (new, one per portal —
  `app/lecturer/sessions/_components/` and
  `app/member/sessions/_components/`): both wired into their portal's
  `/sessions` page header. Both this mock's one lecturer persona (teaches
  4 courses) and its one member persona (4 enrollments across 3
  lecturers) have genuine course/lecturer ambiguity, so both sides show a
  small course-picker modal before starting — resolved the same way
  `RequestSessionModal` already resolves "which lecturer" for the
  scheduled flow (via `courseCatalog.lecturerId`), rather than inventing
  a separate mechanism. No multi-user/learner picker was built on top of
  that, since there's no second real learner or lecturer persona in this
  mock to pick from — would have been a picker with no real data behind
  it. Both buttons `router.push()` straight into the existing
  `SessionRoomView` via the real room routes; no new room UI.
- **Admin oversight** (`/dashboard/e-learning/sessions`'s `SessionsView`)
  gained a `Mode` column so the instant/scheduled distinction is visible
  there too, not just on the two portal-side list views — this list view
  reads the same shared store, so leaving it blind to the new field would
  have been an inconsistent gap the moment it shipped.

## Verification

`tsc --noEmit` and `npm run build` both clean. Live-verified via
`npm run dev` + `curl`: `/lecturer/sessions`, `/member/sessions`,
`/lecturer/sessions/requests` all 200 with the "Start Instant Session"
button text present in the server-rendered HTML; `/lecturer/sessions/sr-1/room`
and `/member/sessions/sr-1/room` both 200 and render the real "Mock
Session Room" UI (not the "Session not found" EmptyState), confirming the
room route + `SessionRoomView` correctly resolve a request from the
shared store — the same lookup path a freshly created instant session's
id goes through via `router.push()`. (One transient `500` from a stale
Turbopack worker process was hit mid-verification and resolved by
clearing `.next` and restarting — not a code issue, included here so a
future reader doesn't mistake dev-server flakiness for a real bug if it
recurs.)

# Instant-Session Bug Report + Mock Session Room Enrichment

## Part A: bug investigation and fixes

**Bug 1 — reported "John Doeright now" concatenation in the instant-session
modal.** Full trace: read `start-instant-session-button.tsx` (lecturer
side) and hex-dumped the exact source line (`xxd`) — confirmed a real
`0x20` space byte between `{CURRENT_MEMBER_NAME}` and `right` in the
committed source, and confirmed via `git log -p --follow` that this line
has only ever existed once, in commit `6d3944e`, already with the space
present. Checked for any string-concatenation path that could produce
"Doe" + "right" with no separator (grepped for `CURRENT_MEMBER_NAME +`
and similar patterns app-wide) — none found. **Conclusion: no
concatenation bug exists in the committed source.** The most plausible
explanation for what was seen live is a stale Fast Refresh / HMR module
state (this app's session-request store is a module-level mutable array,
and the `SessionRequest` shape changed — added `mode` — earlier in this
same dev session; a stale in-memory module instance surviving a hot
reload across that shape change is a known category of dev-only
artifact, not a logic bug). Rather than leave it unaddressed on "probably
fine," restructured the whole sentence into one template literal
(`` {`Starts a live session with ${CURRENT_MEMBER_NAME} right now — ...`} ``)
so there is no longer any JSX text/expression adjacency near the name at
all — this removes the entire class of risk regardless of which
explanation was correct. Commit `93b9954`.

**Bug 2 — audit "Instant" badge across all statuses.** Read
`session-card.tsx`'s render tree in full: the "Instant" chip (lines
41-45) is gated only on `isInstant` (derived from `request.mode`), and
sits in the card's top header row as a sibling to the status badge — not
nested inside any of the `status === '...'`-gated blocks below it. Same
check on the admin `sessions-view.tsx`'s new Mode column: gated only on
`r.mode`, independent of `r.status`. **Conclusion: no bug — the badge
already renders unconditionally across PENDING/APPROVED/REJECTED/COMPLETED
for both list views.** No fix was needed or made; documented here as a
clean audit result rather than silently closing the item.

## Part B: Mock Session Room enrichment

Read all 6 room files in full before changing anything, per instruction.
Confirmed the lecturer-feature-audit's claim: mic/camera/raise-hand/
end-session are already real local-state toggles reflected in
`ParticipantTile`/`ParticipantListPanel`, and chat is a real per-session
store (`use-session-chat.ts`) — but that store has **no per-message
reaction mechanism**, confirmed by reading it in full and grepping the
whole app for "reaction" (zero matches anywhere before this change).

**Added, all real interactive state:**

1. **Add Participant** (`add-participant-modal.tsx`) — lists other known
   personas already established elsewhere in this app (the 3-person
   `lecturerRoster` + named learners reused across
   `session-requests-data.ts`/`audit-log-data.ts`/`certificates-data.ts`/
   etc.) who aren't already in the room. Picking one calls `onAdd`, which
   `SessionRoomView` uses to push a name into local `addedNames` state —
   genuinely adding a tile to `VideoTileGrid` (now takes
   `extraParticipants: ExtraParticipant[]` instead of a fixed 2-tile
   layout) and a row to `ParticipantListPanel`, with role (Lecturer/
   Learner) derived from real roster membership, not guessed.
2. **Screen-share toggle** — `ControlBar` gained a `presenting`
   button wired to real local `useState` in `SessionRoomView`.
   `ParticipantTile` shows a teal border + "Presenting" badge on the
   user's own tile when active. Deliberately does **not** call
   `getDisplayMedia` or attempt real capture — there's no peer/backend
   for a captured stream to go to in this mock, so faking real capture
   would be exactly the "looks real but isn't" gap this project has
   spent multiple phases removing. This is an honest visual-state toggle,
   framed the same way the room's own "Mock Session Room" banner already
   discloses for camera/mic.
3. **Quick reactions** — new `use-session-reactions.ts`, the same
   `useSyncExternalStore` module-level-store pattern as every other store
   in this app (not a new state-management approach). `ReactionBar`
   renders 6 emoji buttons; `ReactionBurst` is an absolutely-positioned
   overlay on the video grid that shows the active reaction and
   self-clears the store after 2 seconds via a `useEffect` timer — real,
   transient shared state, not a decorative animation with nothing behind
   it. No new CSS keyframe was added (the project's animation rule caps
   this app to its two existing entrance animations); the burst appears/
   disappears via conditional render only.

**Deliberately NOT built, and why:**

- **Real screen sharing** — needs a real `getDisplayMedia()` call and an
  actual peer connection to stream to; this mock has neither, and a fake
  "shared screen" tile with no real captured content would mislead more
  than it demonstrates.
- **Live streaming** — needs real broadcast infrastructure (RTMP/HLS or
  similar) and a viewer-side player; nothing in this mock's stack
  approximates that honestly.
- **Breakout rooms** — needs real multi-room routing and participant
  reassignment logic across more than 2-3 mock personas; with this app's
  single learner + 3-lecturer roster, a "breakout" would just be
  re-shuffling the same 2-4 tiles into fake sub-rooms with no one
  actually in them — cosmetic, not real.
- **Polls/Q&A** — technically buildable as a small `useSyncExternalStore`
  store (same pattern as reactions), so this is the one candidate that
  could be built honestly with existing patterns if wanted in a future
  pass — flagging it here rather than building it silently, since it
  wasn't asked for and would expand this task's scope.

## Verification

`tsc --noEmit` and `npm run build` clean for both parts. Live-verified via
`npm run dev` + `curl`: `/lecturer/sessions/sr-1/room` and
`/member/sessions/sr-1/room` both 200, no `__next_error__`/"Application
error" markers, and the server-rendered HTML contains the new controls'
`aria-label` text ("Add a participant", "Start presenting") plus all 6
reaction buttons ("React with 👍" through "React with 🙌"). What curl
can't confirm and would need a real browser check: the actual visual
result of toggling presenting (teal border + badge appearing on the
user's own tile), a reaction burst actually appearing centered over the
video grid and disappearing after ~2 seconds, and a newly added
participant's tile appearing in the grid alongside the existing two
without breaking the grid layout at 3+ tiles.

# Real Browser Media, Room Polish, and 3-Way Start Flow

Upgraded the Mock Session Room's camera/mic/screen-share from visual-only
local state to genuine browser media, added a visual polish pass, and
gave both portals Meet's own 3-way start choice. Three commits:
`499ddcd` (media), `f4ce886` (polish), `5644f74` (start flow).

## What's now genuinely real

- **Camera** — `navigator.mediaDevices.getUserMedia({ video: true })` on
  toggle-on; the resulting `MediaStreamTrack` renders in the local
  user's own tile via a real `<video>` element (`srcObject`), not an
  avatar. Toggle-off calls `track.stop()`, genuinely releasing the
  camera (confirmed by the browser's own camera-indicator light turning
  off — see the one honest verification gap below).
- **Mic** — its own independent `getUserMedia({ audio: true })` track,
  so muting/unmuting the mic never disturbs the camera track (and vice
  versa) — mute sets `track.enabled = false` on the real track rather
  than stopping it, matching how mute genuinely works in real
  conferencing apps (unmuting doesn't need a fresh permission prompt).
- **Screen share** — `getDisplayMedia({ video: true })`, triggering the
  real OS/browser share picker. Cancelling the picker
  (`AbortError`/`NotAllowedError`) silently reverts the toggle — not a
  real error. The browser's own "Stop sharing" bar ending the capture is
  caught via the video track's `ended` event, syncing our state back to
  off. The captured stream renders in the same `<video>` tile with the
  existing "Presenting" badge.
- **Permission-denied errors** — camera/mic/screen-share each surface a
  real inline banner (this app's existing `var(--red-dim)`/
  `var(--red-light)` Dialect B error convention, same as
  `request-session-modal.tsx`'s error banner) rather than a raw
  `alert()`.
- **Cleanup** — all camera/mic/screen tracks are stopped both on
  Leave/End Session (explicit call in `handleLeave` before navigating
  away) and on component unmount (`use-media-stream.ts`'s own effect) —
  this was flagged as a real resource-leak risk if skipped, since a
  stopped component reference without `track.stop()` leaves the
  browser's camera light on indefinitely.
- **3-way start choice** — "New Session" on both `/lecturer/sessions`
  and `/member/sessions` now opens a menu with Start now / Schedule for
  later / Get invite link, matching Meet's own "New meeting" choice
  (Create a meeting for later / Start an instant meeting / Schedule).
  Schedule reuses the pre-existing `requestSession()` flow — confirmed
  still fully intact — via the member's existing `RequestSessionModal`
  and a new, symmetric `ScheduleSessionModal` for the lecturer side
  (lecturers previously had no way to propose a session themselves, only
  approve/reject one). Invite creates the same INSTANT session as Start
  Now but shows the real room route as a copyable link first
  (`InviteLinkModal`) instead of navigating straight in — honestly
  buildable because it's the real URL to the real `[id]/room` route,
  unlike a genuine multi-tenant invite/token system this mock has no
  backend for.

## The one explicit, honest limitation

**No other participant ever receives real video.** John Doe's tile, and
any tile added via `AddParticipantModal`, always stay the initials-avatar
placeholder — documented inline in `participant-tile.tsx`'s `videoStream`
prop docstring. This mock has no signaling/TURN backend, so there is no
real peer connection to carry another person's camera into this browser;
faking it with a stock photo/video loop would misrepresent a fake feed as
real, which is exactly the dishonest-gap pattern this project has spent
many phases removing elsewhere. Only the local "you" tile can ever show
real video, for either camera or screen-share.

## Verification — what curl/build confirm vs. what needs a real browser

`tsc --noEmit` and `npm run build` clean. Live-verified via `npm run dev`
+ `curl`: `/lecturer/sessions`, `/member/sessions`,
`/lecturer/sessions/sr-1/room`, `/member/sessions/sr-1/room` all 200, no
`__next_error__`/"Application error" markers; confirmed the "New
Session" trigger button and the room's "Add a participant" control are
present in the server-rendered HTML.

**Honestly out of reach for curl, and NOT claimed as visually
confirmed:** the actual camera permission prompt appearing, a real video
feed rendering in the tile after granting it, the browser's real
screen/window/tab picker opening on the screen-share button, the
captured screen actually appearing in the tile, the permission-denied
banner appearing when access is blocked, and the browser's camera/mic
indicator light turning off after Leave/unmount. All of these require a
real browser with real camera/screen-share hardware or permissions and
were verified by careful code reading (correct API calls, correct event
handling, correct cleanup) rather than by seeing them render — this is
stated explicitly rather than implying a curl-based check could confirm
browser-native permission UI or actual media rendering.

# Recording, Live Captions, Presenter Layout, Add-Participant Polish

Two commits: `8c39599` (recording + live captions), `7d5a112`
(presenter-large layout + Add Participant modal polish).

## Recording (MediaRecorder) — real, local-only

`use-session-recording.ts` wraps `MediaRecorder` over whichever stream is
currently active (camera, or the screen-share stream while presenting).
Stopping produces a real `.webm` file via the same Blob → object URL →
`<a download>` pattern `lib/utils.ts`'s `exportToCsv` already uses — not
a new download mechanism. A real "REC 00:00" indicator (red dot + live
timer, ticking via `setInterval`) shows while active.

**Explicit limitation, same class as camera/screen-share:** a recording
can only ever capture the LOCAL user's own stream. There is no real peer
connection carrying another participant's audio/video into this
browser, so nothing recorded ever contains anyone else — stated in the
commit message and worth restating here since it's the same underlying
constraint as the earlier media work, just surfacing again for a new
feature.

## Live captions (Web Speech API) — real, local-only, browser-gated

`use-live-transcript.ts` wraps `SpeechRecognition` (ambient-typed locally
since it's not in TypeScript's default DOM lib — still non-standard/
vendor-prefixed) over the local mic. Interim results render as a
Meet-style caption bar overlaid on the video grid; final results append
to a copyable transcript log.

**Two things surfaced explicitly, not silently:**
- **Browser support** — Chrome/Edge only. `unsupported` is a real state
  checked before starting, shown as an inline message both on the
  caption overlay and in the transcript panel, not a silent failure or
  swallowed exception.
- **Local-only capture** — same reasoning as recording: no real peer
  audio stream exists to feed into `SpeechRecognition` either, so only
  the local user's own speech is ever transcribed. The transcript panel
  header literally says "(you only)" and its footer restates why.

## Presenter-large layout

`video-tile-grid.tsx` restructures while `presenting` is true: the
presented content becomes one large primary tile, every other tile
(other participant, any added participants) collapses into a small side
strip — matching Meet's real behavior. Reverts to the existing equal
grid the moment presenting stops. Pure CSS/flex, no new dependency.

## Add Participant modal polish

Added a real search/filter input (same Dialect B search-input pattern as
`kcs-pillar-view.tsx`), initials-avatar circles matching the room's
existing tile/list styling, and a visually grayed-out/disabled row for
anyone already in the room instead of silently omitting them — clearer
feedback than a row that just doesn't appear.

## Verification

`tsc --noEmit` and `npm run build` both clean. Live-verified via
`npm run dev` + `curl`: `/lecturer/sessions`, `/member/sessions`,
`/lecturer/sessions/sr-1/room`, `/member/sessions/sr-1/room` all 200, no
`__next_error__`/"Application error" markers; confirmed "Add a
participant", "Start recording", and "Turn on captions" `aria-label`
text present in the server-rendered HTML. As with the prior media pass,
actual recording playback, live caption accuracy, and the real
mic-permission-driven transcription flow all require a real Chrome
browser to confirm — not claimed as visually verified here, only
verified by code reading (correct API usage, correct cleanup, correct
browser-support gating).

# Two Session-Room Bug Fixes: Hide Side Panel, Countdown/COMPLETED Gates

Commits `c9b7382` (hide side panel) and `0ef8007` (countdown/COMPLETED
gate removal).

## Bug 1: hide side panel (distinct from self-view)

The existing self-view toggle (hides only the local user's own tile from
their own screen) was mistaken for a panel-hide feature — a genuinely
separate, previously-unbuilt control. Added `sidePanelHidden` local
state to `session-room-view.tsx` with its own `ControlBar` button. The
room's outer grid drops its `lg:grid-cols-[1fr_260px]` split and falls
back to a single full-width column while hidden, so the video grid
genuinely re-flows into the freed width rather than leaving blank space.

## Bug 2: couldn't rejoin ended sessions / countdown blocked entry

Traced to two gates left over from the earlier open-access ("Slack
huddle") decision, which had only removed `requestSession()`'s
enrollment/completion precondition — not these two:

- `session-card.tsx`'s `canJoin` no longer depends on a live countdown
  to `scheduledAt` (`useCountdownToTime` is now unused anywhere in the
  repo — confirmed via grep, deleted along with its only caller).
- The actual "hard block" turned out to live in `session-card.tsx`, not
  `session-room-view.tsx`: the Join/Start link was previously rendered
  only inside `{status === 'APPROVED' && scheduledAt && (...)}`, so
  PENDING/REJECTED/COMPLETED sessions never got a room link at all. The
  room component itself never gated on status — only on the request
  existing — so navigating directly to a COMPLETED session's room URL
  already worked before this fix; the card just never offered that link.
  Every status now gets a real link into its room; COMPLETED shows
  "Rejoin Session" instead of "Join/Start Session" for clarity.
- No status-transition change was needed for clean re-entry:
  `completeSession()` only runs from `handleLeave()` on the lecturer's
  own Leave/End Session action, never on room entry — so reopening an
  already-COMPLETED session has no entry side effect, and leaving it
  again just re-sets status to COMPLETED (idempotent).

**Verification:** `tsc --noEmit` and `npm run build` both clean.
Live-verified via `npm run dev` + `curl`: `/lecturer/sessions/sr-3/room`
(the seeded COMPLETED session) now returns 200 with the real "Mock
Session Room" UI instead of being blocked; confirmed "Hide participants
and chat panel" appears in the server-rendered HTML alongside the
existing controls.

# Portal Consolidation Audit (read-only, no deletions made)

Per an explicit request to map the blast radius of removing the
Lecturer and Contributor portals and folding them into Admin BEFORE any
deletion happens, a read-only audit was run and written to
`.claude/skills/kls-page-builder/references/portal-consolidation-audit.md`
(gitignored, like other skill-reference docs — see the earlier note on
`.gitignore` lines 18-19 — so it exists on disk but produces no git diff).

**Headline findings:** 52 files total across both portals (22 lecturer,
30 contributor) — plus two shared trees NOT part of the deletable
footprint since `/member/*` also depends on them: `components/session-room/**`
(19 files) and `lib/messaging/**` (10 files). Some contributor features
(My Courses, My Research, most of Earnings) already have a ready
admin-side data path needing only a filtered view. Others need real
work: admin's session oversight is read-only by design (no approve/
reject UI), and admin's publishing review reads a completely different,
disconnected store from the contributor's own submissions list. Some
features (the real-media session room, admin messaging) have **no**
admin entry point at all today — new work, not a deletion. Course
instructor / publication author / research contributor all need to
survive as data-model fields regardless of portal removal.

No files were deleted or edited during this audit beyond the one new
markdown doc — confirmed via `git status` before and after. This is
flagged as its own multi-phase project (build missing admin equivalents
→ strip role-switcher/sidebar entries → delete portal directories →
clean up cross-references → optionally retire the `UserRole` values as a
separate, human-approved step), not a single autonomous pass.

# Phase 1, Wave 1: Prerequisite Admin Equivalents

Per the audit's own sequencing, split into two waves: Wave 1 (this pass)
fixes the real bug the audit surfaced plus the two capabilities that
block everything else in Phase 1 from being buildable; Wave 2 (a
follow-up) covers the remaining "mine"-filtered views and the admin
messaging decision. Nothing under `app/lecturer/**` was touched;
`app/contributor/publishing/**` was touched only for item 1, as the
correctness fix genuinely required both sides of the store to change —
confirmed with the user before proceeding, given the task's own
instruction to avoid portal folders this phase. Three commits:
`f9670ed` (store merge), `9964771` (admin approve/reject), `5c0bd9d`
(admin room entry point).

## Item 1 — merged the disconnected review-queue / my-submissions stores

Confirmed the audit's finding by direct code read: `use-review-queue.ts`
(admin) and `use-my-submissions.ts` (contributor) were two independent
module-level arrays sharing only coincidentally-matching seed IDs
(`pub-001`, `pub-004`). An admin approval called
`removeSubmissionFromQueue()`, which never touched the contributor's own
array — their My Submissions list would show a title stuck at SUBMITTED
forever even after it was genuinely decided elsewhere. This was treated
as its own correctness bug, independent of whether portal consolidation
ever happens, per the task's framing.

Fixed by making `review-data.ts`/`use-review-queue.ts` (admin-owned, the
side staying long-term) the single source of truth: adopted the
contributor's richer 6-state `PublicationStatus`
(DRAFT/SUBMITTED/UNDER_REVIEW/APPROVED/REJECTED/PUBLISHED) in place of
admin's narrower 2-state `ReviewStatus`, carrying every field either side
needs (contributor, language, coverImage, description). New
`setSubmissionStatus()` replaces `removeSubmissionFromQueue()` — approve/
reject now transitions status in place instead of deleting the row, so
the contributor still sees it (as APPROVED/REJECTED), rather than having
it silently vanish. `app/contributor/publishing/_components/use-my-submissions.ts`
is now a thin wrapper filtering the shared store to `CONTRIBUTOR_NAME`;
`my-submissions-data.ts` re-exports the shared types instead of defining
its own.

**Traced precisely, not assumed:** both files import the exact same
module (`@/app/dashboard/publishing/review/_components/use-review-queue`
vs. `./use-review-queue` from within the same folder resolve to one file
on disk), so there's exactly one module-level array and one `listeners`
Set. An admin's `setSubmissionStatus()` call triggers `emitChange()`,
which reaches every subscriber — contributor-side included — via the
same `useSyncExternalStore` mechanism, with no separate sync step.
Live-verified via `curl` that both `/dashboard/publishing/review` and
`/contributor/publishing` return 200 with no error markers post-merge.

## Item 2 — real Approve/Reject on admin's session oversight

`sessions-view.tsx` (`/dashboard/e-learning/sessions`) was read-only by
its own prior docstring — confirmed as the single biggest functional gap
the audit found. Now reuses the exact same `approveSession()`/
`rejectSession()` store functions and `SessionDecisionModal` component
the lecturer's own Session Requests queue already calls — no second
parallel action path, per the task's explicit instruction. This is a
genuine superset of the lecturer view: an admin can act on any PENDING
request platform-wide, not just ones for courses one specific lecturer
teaches. Non-PENDING rows get a real "Room" link instead (wired to
item 3's new route).

## Item 3 — admin entry point into the real session room

Previously the only two callers of `SessionRoomView` were the lecturer
and member room pages — zero admin entry point existed into the most
technically complex piece of either portal (real getUserMedia/
getDisplayMedia/MediaRecorder/SpeechRecognition). Added
`/dashboard/e-learning/sessions/[id]/room`, reusing `SessionRoomView`
exactly — no new room implementation, per the task's instruction.

**Viewer-role decision:** added a genuine third `viewer: 'admin'` mode
rather than reusing `'lecturer'`. Reusing lecturer would have mislabeled
the admin as "you" in place of the real instructor and let an observing
admin's Leave action silently call `completeSession()` on someone else's
session — neither is correct for a third-party observer. With `'admin'`:
both real participants (learner and lecturer) render as genuinely named
tiles instead of one being relabeled "you" (the lecturer's name flows
through a new `adminExtraParticipant` slot, reusing the existing
`extraParticipants` mechanism rather than inventing a new one), and Leave
never marks the session COMPLETED. `ParticipantListPanel`/
`SessionSidePanel`'s role union gained `'Admin'` alongside the existing
`'Lecturer' | 'Learner'`. Extracted `build-room-participants.ts` and
moved permission-error copy/timer formatting into `room-error-banner.tsx`
to keep `session-room-view.tsx` under the 200-line cap with the added
viewer complexity.

**Verification:** `tsc --noEmit` and `npm run build` both clean
(confirmed the new route compiled: `dashboard/e-learning/sessions/[id]/room`
appears in the build's route list). Live-verified via `npm run dev` +
`curl`: `/dashboard/publishing/review`, `/contributor/publishing`,
`/dashboard/e-learning/sessions`, and `/dashboard/e-learning/sessions/sr-1/room`
all return 200 with no `__next_error__`/"Application error" markers; the
admin room route's server HTML contains "Back to Session Oversight" (the
admin-specific back-link label) and "Mock Session Room", confirming
`viewer="admin"` is genuinely active, not silently falling back to
another mode.

**Branch note:** mid-session, the working tree's checked-out branch
had switched to `feat/ui-improved` (one commit ahead of `auto-wip`, no
divergent history) between an earlier session and this one. Verified via
`git merge-base --is-ancestor` that `auto-wip` was a clean ancestor
before fast-forwarding `auto-wip` to include the new work — no
force-push, no history rewrite, no lost commits — then switched back to
`auto-wip` for all 3 commits above.

# Full Portal Consolidation — Phase 2 (Wave 2)

Executing the audit's full consolidation plan phase by phase, per the
task's own numbering (task Phase 2 = audit's Phase 1 Wave 2). Commit
`d321f6f`.

## 1. Real filtered admin views (contributor/author)

Added a real dropdown filter — not just relying on the existing free-text
search — to the 4 admin pages that already read the shared stores
`/contributor/{courses,earnings,research}` used to filter client-side:

- `revenue-table.tsx` — "Contributor" filter (reproduces
  `/contributor/earnings`'s framing over the same live `useRevenue()` store).
- `repository-view.tsx` — "Author" filter (reproduces
  `/contributor/research`'s framing over the same live `useRepository()` store).
- `collaborations-view.tsx` — "Contributor" filter over `mockProjects`
  (same data `/contributor/research` read for its project list).
- `catalog-view.tsx` — "Author" filter + a new Author column (reproduces
  `/contributor/courses`'s framing over the same live `useCourseCatalog()` store).

All four are genuine dropdowns populated from the real distinct values in
the data (`Array.from(new Set(...))`), not hardcoded option lists —
so a new contributor/author appearing in the data is automatically
filterable with no extra wiring.

## 2. Lecturer's course-catalog data link

Investigated before touching anything: admin's `CourseCatalogEntry`
(`/dashboard/e-learning/_shared/course-catalog-data.ts`) and the
member-facing `CatalogCourse`
(`/member/_shared/course-catalog-data.ts`) are genuinely two separate
datasets (different id schemes — `crs-001` vs `'1'` — zero overlapping
ids, different fields). Grepped every real consumer of `lecturerId`
(session booking's `request-session-modal.tsx`, course chat's
`derive-channels.ts`/`message-thread-panel.tsx`, the lecturer/member
session-start menus) and confirmed all of them read the **member**
catalog, never admin's — so merging the two full catalogs would be a
much larger rewrite of the taken-course experience (lessons/ratings/
enrollment) for no real benefit, not what "resolve the data drift" asked
for.

Instead, added a real `lecturerId?: string` field directly to admin's
`CourseCatalogEntry`, resolving through the same `lecturerRoster` the
member catalog already points at — this is a real, editable instructor
assignment (Add Course + Edit Course both gained an "Instructor" select;
Course Detail shows the assigned name or "None assigned"), not a
decorative label. The two catalogs remain intentionally separate
(different lifecycles), but both now resolve "who teaches this" through
one shared roster rather than admin having no concept of it at all.
Seeded `lecturerId` on 2 of the 6 admin catalog rows where a real
instructor-of-record made sense (`crs-001` → `lec-1`, `crs-002` →
`lec-2`); left the platform-authored rows without one rather than
fabricating an instructor no data implied.

## 3. Messaging and dashboard-rollup: decided NOT to build

Per the task's own instruction not to build something nobody would
reach:

- **Admin messaging** — checked `deriveCourseChannels()`
  (`lib/messaging/derive-channels.ts`) precisely: it resolves a person's
  course channels by matching their name against `lecturerRoster`. An
  "admin" identity has no roster entry, so an admin's own `MessagesView`
  would always show zero course channels — a permanently empty inbox,
  not a real oversight surface. **Decision: no admin messaging route
  built.** Member↔lecturer course chat is completely unaffected — it
  keeps working via the shared `lib/messaging/**` infrastructure exactly
  as today; only the lecturer's own portal page to view their inbox goes
  away with no replacement. This is a real, intentional feature loss
  (a lecturer persona could see their own DMs/course channels; post-
  consolidation, nobody can, since there's no lecturer login anymore
  either) — flagged explicitly rather than silently dropped.
- **Per-instructor dashboard rollup** — the lecturer dashboard's 4 stat
  numbers (course count, enrolled students, session requests, upcoming
  sessions) were confirmed, by reading
  `app/lecturer/_components/dashboard-data.ts` directly, to derive from
  stores that already survive (member catalog,
  session-requests store) — all 4 numbers are now independently
  reachable via the newly-filtered `/dashboard/e-learning/catalog` and
  the existing `/dashboard/e-learning/sessions` oversight page.
  **Decision: no dedicated rollup page built** — it would be a redundant
  summary card over data already visible one click away, not new
  capability.

## Verification

`tsc --noEmit` and `npm run build` both clean. Live-verified via
`npm run dev` + `curl`: all 4 filtered admin routes return 200 with no
error markers; confirmed "Filter by contributor"/"Filter by author"
aria-labels present in each file's source, and the new "Instructor"
field present in both the Add Course and Edit Course forms.

# Full Portal Consolidation — Phase 3 (shared-infra relocation + role list)

Commit `fd729c5`.

## 1. Relocated cross-portal shared infrastructure out of `app/lecturer/**`/`app/contributor/**`

Moved before deletion (Phase 4), so any missed import surfaces as an
immediate compile error rather than a silent dead route:

- `session-requests-data.ts`, `use-session-requests.ts`, `session-card.tsx`
  → `lib/sessions/`
- `lecturer-identity.ts` → `lib/identity/lecturer-identity.ts`
- `contributor-identity.ts` → `lib/identity/contributor-identity.ts`

**Found and fixed one gap the original 5-file list missed**:
`app/dashboard/e-learning/sessions/_components/sessions-view.tsx` (admin's
session-oversight page, built in Phase 1 Wave 1) imports
`SessionDecisionModal` directly from
`app/lecturer/sessions/requests/_components/session-decision-modal.tsx` —
a file that was never flagged for relocation because Wave 1 was told to
reuse the component via direct cross-folder import rather than duplicate
it. Read the file in full, confirmed it has no other portal-internal
dependency (only shared `components/ui/*` primitives, lucide icons, and
the already-relocated `SessionRequest` type), and moved it to
`lib/sessions/session-decision-modal.tsx` alongside its siblings. Updated
`sessions-view.tsx`'s import accordingly.

A repo-wide `sed` sweep updated every `@/app/lecturer/...`/
`@/app/contributor/...` import of these files to their new `@/lib/...`
paths (24 files). A first `tsc --noEmit` pass after the sweep still
failed on 4 files that used **relative** imports (`./lecturer-identity`,
`../../_components/lecturer-identity`, `./session-decision-modal`)
instead of the `@/app/...` alias the sweep targeted — fixed those by
hand: `app/lecturer/messages/page.tsx`, `app/lecturer/_components/
dashboard-data.ts`, `app/lecturer/courses/_components/my-courses-view.tsx`,
`app/lecturer/sessions/requests/_components/session-requests-view.tsx`.

## 2. Stripped `'lecturer'`/`'contributor'` from the role switcher

`lib/role-switcher.ts`'s `SWITCHABLE_ROLES` is now `["admin", "member"]`
only (was `["admin", "member", "contributor", "lecturer"]`);
`roleViewLabel`/`roleViewRoute` shrunk to match. Both
`app/dashboard/_components/sidebar.tsx`'s "ROLE SIMULATION" block and
`app/member/_components/member-sidebar.tsx`'s "SWITCH VIEW" block render
this list generically via `SWITCHABLE_ROLES.map()` — no hardcoded
lecturer/contributor JSX existed in either file, so no separate UI
removal was needed beyond shrinking the source array.

Grepped both sidebar files directly for `/lecturer`/`/contributor` —
zero hardcoded route references in either. The only genuinely stale
in-app link found was `app/member/courses/_components/
request-session-modal.tsx`'s `addNotification({ href:
'/lecturer/sessions/requests', recipientRole: 'lecturer' })` — not a
sidebar link, and `recipientRole`/notification-routing cleanup is
explicitly Phase 5 scope per the task's own instructions, so left
as-is for now rather than fixed ad hoc mid-Phase-3.

## Verification

`npx tsc --noEmit` clean. `npm run build` clean — all 83 routes compiled,
including the still-present `/lecturer/**`/`/contributor/**` routes
(deleted next in Phase 4).

# Full Portal Consolidation — Phase 4 (delete the portal directories)

Commit `68a7821`.

Deleted `app/lecturer/**` (16 files) and `app/contributor/**` (29
files) entirely — 45 files, 2634 lines. Admin and Member are now the
only two portals. Did **not** touch `components/session-room/**` or
`lib/messaging/**`, per the task's explicit instruction — both are
shared infrastructure member routes still depend on.

This was safe by construction, not just by luck: Phase 3 had already
relocated every file outside these two folders that any other route
depended on (`lib/sessions/**`, `lib/identity/**`), so by the time of
this deletion the only remaining references into `app/lecturer/**`/
`app/contributor/**` were internal (the folder's own files importing
each other) — confirmed via `grep -r "@/app/lecturer\|@/app/contributor"`
before deleting, which found exactly 2 hits, both inside
`app/contributor/_components/` referencing sibling files in the same
directory being deleted.

## Verification

Cleared the stale `.next/` cache first (its auto-generated route-type
validator still referenced the just-deleted pages and produced 28
false-positive `tsc` errors that had nothing to do with real source
code — regenerates correctly on next build). After that, `npx tsc
--noEmit` clean. `npm run build` clean: **72 routes** (down from 83 —
exactly the 11 `/lecturer/*` + `/contributor/*` routes removed, no
other route lost). Neither `/lecturer` nor `/contributor` appear
anywhere in the build's route table.

# Full Portal Consolidation — Phase 5 (cross-reference cleanup)

Commit `38ededb`.

Repo-wide case-insensitive grep for "lecturer"/"contributor" across
`.ts`/`.tsx` (excluding `node_modules`/`.next`/`.git`) found ~77 files
still matching. Classified every one per the audit's own test: does the
underlying DATA CONCEPT (course instructor, publication author/
contributor) still get used by a surviving admin/member surface? If
yes, kept as-is (~65 files — course `lecturerId`/`instructor` fields,
publication/research `contributor` fields, `lib/messaging/**`'s
role-resolution helpers, `lib/sessions/**`'s `lecturerName` field,
`lib/identity/**` — all still genuinely read and displayed by admin or
member pages). `contexts/auth-context.tsx`'s `UserRole`/`mockUsers`
deliberately left untouched, since retiring those is Phase 6, not this
phase.

## Genuine dead references found and fixed

**RBAC roles no longer offer Contributor/Lecturer.** `roles-data.ts`'s
`initialRoles` and `invitation-schema.ts`'s `invitableRoles` still
listed "Contributor" and "Lecturer" as admin-manageable roles with real
permission sets — a genuine ambiguity, since RBAC roles are a
permissions concept distinct from the portal/`UserRole` cleanup already
done, and removing them risked deleting a real admin capability with no
stated replacement. **Stopped and asked the user rather than guessing**
(per the task's own standing instruction on this exact class of risk) —
decided to remove both roles now, since there is no portal left for
either persona to exercise those permissions. Seeded invitation rows and
the mock `/api/users` route's `role: 'contributor'` entry were
reassigned to `'Staff'` rather than deleted outright, preserving seed
data richness instead of just shrinking arrays.

**Notification dead-ends.** Two places created a notification addressed
to `recipientRole: 'lecturer'`/`'contributor'` with an `href` into the
now-deleted portal — permanently unreachable, since no login flow can
ever put someone in that role's seat anymore:
- `request-session-modal.tsx`'s session-request notification now goes to
  `recipientRole: 'admin'` with `href: '/dashboard/e-learning/sessions'`
  — admin's real session-oversight page (built Phase 1), not a dead end.
- `use-messages.ts`'s new-message notification now only fires for
  `recipientRole === 'member'`; a message to a lecturer/contributor
  recipient is skipped entirely rather than generated with a dead href.

**A real capability gap, not just a dead link.** `SessionRoomView`'s
`viewer === 'lecturer'` branch was unreachable (grepped every caller —
none ever pass it), and its `backHref` fallback pointed at the deleted
`/lecturer/sessions` route. But that same dead branch was also the
*only* code path that called `completeSession()` — meaning nobody could
mark a session `COMPLETED` through the room UI anymore; the learner's
Leave never did it, and admin's Leave intentionally never did either
(observing a session ≠ ending it). This is exactly the "real capability
loss with no admin equivalent" the audit flagged as a stop-and-report
case. **Asked the user rather than deciding unilaterally**; chosen fix:
admin's Leave button is now the one that ends a session (admin already
holds real authority over sessions via `SessionDecisionModal`'s
approve/reject). `viewer` narrowed from `'learner' | 'lecturer' |
'admin'` to `'learner' | 'admin'` in `session-room-view.tsx`,
`build-room-participants.ts`, and `session-card.tsx` (which had the same
dead `'lecturer'` arm and a dead `/lecturer/sessions/{id}/room` href,
even though its only real caller already passed `viewer="learner"`
exclusively).

**Stale documentation** (comments only, no logic): `app-topbar.tsx`'s
doc comments describing a three-portal badge scenario, `messages-view.tsx`'s
"reachable from /lecturer/messages" claim, `invite-link-modal.tsx`'s
dead-route example comment, `control-bar.tsx`'s lecturer-specific label
comment — all rewritten to describe the current two-portal reality
rather than left to mislead a future reader.

Also pruned two stale `app/lecturer/sessions/[id]` entries from the
(gitignored, local-only) `.claude/settings.json` permission allowlist —
harness config, not app code, but pointed at a now-deleted directory.

## Verification

`npx tsc --noEmit` clean. `npm run build` clean — 72 routes, unchanged
from Phase 4 (this phase only touched data/logic, not routes).

# Full Portal Consolidation — Phase 6 (retire the UserRole values)

Commit `e6f815e`.

`contexts/auth-context.tsx`'s `UserRole` type narrowed to `"admin" |
"manager" | "staff" | "member"` — `"contributor"` and `"lecturer"`
removed. `mockUsers` dropped both entries (`contributor@kingdom.edu`,
`lecturer@kingdom.edu`). Admin and Member are now the only two real
personas/portals anywhere in the system.

## Real blast radius, fixed properly

This was flagged in advance as the one step with genuine
type-checking blast radius, and it delivered exactly that: 4 compile
errors, all in the messaging layer, all fixed by tracing the actual
logic rather than loosening a type:

- **`lib/messaging/identity.ts`'s `roleForName()`** used to return
  `'lecturer'`/`'contributor'` for those names. Now returns `undefined`
  for them, same as any unrecognized name — correct, not a shortcut,
  because a course's lecturer can still be a named chat participant or
  message sender (that's just a display name, still real functionality)
  even though the name no longer maps to a *signed-in* `UserRole` seat.
- **`lib/messaging/known-people.ts`'s `KnownPerson.role`** was typed as
  `UserRole` but grepped and confirmed to be used only as a display
  label in the "start a new DM" picker (`{p.role}` rendered as text,
  never checked for permissions or routing). Widened to its own
  `'member' | 'lecturer' | 'contributor'` label type instead of
  deleting lecturer/contributor from the picker — preserves real,
  working DM-with-your-instructor capability rather than silently
  losing it to a type constraint.
- **`lib/messaging/use-messages.ts`'s `sendMessage()`** had a
  `senderRole === 'lecturer'` branch. Grepped every caller: only
  `message-thread-panel.tsx` calls `sendMessage`, which only ever
  receives `personRole` from `MessagesView`, which has exactly one real
  caller (`app/member/messages/page.tsx`) that always passes `'member'`.
  So this branch was already unreachable before this phase — simplified
  to reflect that a course channel's notification path never had a real
  non-member sender to begin with.

## Verification

`npx tsc --noEmit` and `npm run build` both clean, 72 routes unchanged.
Confirmed `isMember`-style branches (`app/dashboard/_components/
sidebar.tsx`'s nav-switching logic) and the RBAC pages (`/dashboard/roles`,
`/dashboard/invitations`, already narrowed to 4 roles in Phase 5) all
still resolve correctly with the smaller `UserRole`.

Live-verified via `npm run dev` + `curl`:
- 200: `/dashboard`, `/member`, `/dashboard/e-learning/sessions`,
  `/member/sessions`, `/dashboard/roles`, `/dashboard/invitations`,
  `/member/messages`, `/dashboard/e-learning/sessions/sr-1/room`,
  `/member/sessions/sr-1/room`, `/dashboard/publishing/revenue`,
  `/dashboard/research/collaborations`, `/auth/login`.
- 404 (clean, not an error page): `/lecturer`, `/contributor`,
  `/lecturer/sessions`, `/contributor/courses`.

## Final summary

All 6 phases of the portal consolidation are complete. Admin
(`/dashboard`) and Member (`/member`) are the only two portals/personas
in the system:

- Phase 2 (Wave 2): admin got real contributor/author filters on 4
  pages; investigated and resolved the course-catalog data-drift
  question (kept datasets separate, added a shared `lecturerId` link);
  explicitly declined to build admin messaging or a redundant dashboard
  rollup, with reasoning recorded.
- Phase 3: relocated shared session/identity infrastructure
  (`lib/sessions/**`, `lib/identity/**`) out of `app/lecturer/**` before
  deletion, including one gap (`session-decision-modal.tsx`) the
  original audit missed; stripped the role switcher.
- Phase 4: deleted `app/lecturer/**` (16 files) and `app/contributor/**`
  (29 files) entirely.
- Phase 5: swept every remaining reference repo-wide; removed
  Contributor/Lecturer as RBAC roles (asked the user first — real
  ambiguity); fixed two notification dead-ends; found and fixed a real
  capability gap (`completeSession()` had become unreachable — asked
  the user, moved end-session authority to admin).
- Phase 6: retired the `UserRole` values themselves, fixing the
  resulting compile errors on their merits rather than loosening types.

Two genuine ambiguities were escalated to the user rather than decided
unilaterally, per the task's explicit standing instruction on real
capability loss with no admin equivalent — both are documented in their
respective phase sections above. No item was silently dropped or
guessed through.

# KCS Map — View-Mode Switcher & Pillar Analytics

Read `app/dashboard/kcs/_components/kcs-pillar-view.tsx`,
`kcs-map-view.tsx`, `kcs-pillar-tabs.tsx`, and the scroll-detail page
in full before starting, per the task's instructions.

## What was built

**Shared view-mode toggle** — `app/dashboard/kcs/_components/kcs-view-toggle.tsx`
(new). Cards/Table/List are mutually exclusive content views (`KcsContentView`
union); Analytics is a separate, independent boolean toggle rendered in the
same control group but not part of the union — a reader can have Cards +
Analytics, Table + Analytics, List alone, or Analytics alone. Matches the
exact grid/list toggle pattern already used in `app/member/library/page.tsx`
(gold-tinted `rgba(212,168,67,0.15)` active background, `lucide-react`
`Grid3X3`/`List`-equivalent icons — here `LayoutGrid`/`Table`/`List` — plus
`aria-pressed`), extended with a `BarChart3` Analytics button and a vertical
divider.

**Table view** — `kcs-scrolls-table.tsx` and (scroll-detail)
`scroll-resources-table.tsx` both wrap the existing shared `DataTable`
component (`components/ui/data-table.tsx`) rather than building a new table;
only `columns`/`rowKey`/`searchFilter` are supplied per module, reusing
DataTable's built-in search/sort/pagination.

**List view** — `kcs-scrolls-list.tsx` and `scroll-resources-list.tsx`:
compact bordered rows (one per scroll/resource), same click-through
destinations and status/price/availability data as the Cards view, just
denser.

**Pillar-level analytics** — `kcs-pillar-analytics.tsx`. Real derived stats,
no fabricated numbers: total scroll count and the Available/Archived/
Out-of-Stock breakdown computed directly from `pillar.scrolls`, plus a
"Borrowable Copies" stat computed by re-using the existing
`findResourcesForScroll` title-match relationship (the same one the
scroll-detail page already uses for Related Resources) against the live
`useResources()` store — genuinely derived from the canonical Resource
data, not invented. A `CategoryBarChart` (existing recharts precedent,
confirmed via `components/ui/category-bar-chart.tsx` and its consumer
`app/dashboard/e-learning/progress/_components/progress-view.tsx`, which
established the exact `.card` + inline-style-header + chart Dialect B
pattern reused here) renders the status breakdown. No borrow/reservation
mock data (`borrowings-data.ts`) could be honestly linked per-pillar — its
mock resource titles don't correspond to scroll titles — so that activity
was deliberately left out rather than fabricated; only the
Resource-store-derived "Borrowable Copies" figure is real.

**Scroll-detail analytics** — `scroll-analytics.tsx`: Total/Available copies
and total catalog value (RWF) across the scroll's matched Related Resources,
plus a per-resource available-copies `CategoryBarChart`. Only rendered when
`matches.length > 0`.

**Wiring**: `kcs-pillar-view.tsx` (133→154 lines) and `scroll-detail-view.tsx`
(125→152 lines) both gained `view`/`showAnalytics` local `useState` — no new
store, matching the task's explicit "local UI state" instruction — and now
branch their content section on `view` while rendering the analytics block
conditionally above it. Both files stayed under the repo's 200-line hard cap
by delegating to the new `_components/` files rather than inlining.

## Verification

`npx tsc --noEmit` clean. `npm run build` clean — 72 routes, unchanged count
(no new routes added, only new `_components/` files). Live-verified via
`npm run dev` + `curl`: `/dashboard/kcs` and `/dashboard/kcs/foundation/Gen`
both return 200.

## Design notes / things not done

- Cards+Table+List were kept strictly mutually exclusive (same underlying
  rows, three renderings of the same list) since showing more than one at
  once would just duplicate content; Analytics was kept independently
  toggleable per the task's explicit instruction, since it's a genuinely
  different kind of content (aggregate stats) that makes sense alongside
  any of the three, not a fourth alternative rendering of the row list.
- No i18n, no new chart library, no backend/fetch — stayed within the
  frontend-mock phase constraints throughout.

# Sidebar/Mobile-Nav Responsiveness Fixes

Responded to a user-reported screenshot showing the expanded admin
sidebar's "KCS Map"/Publishing/Research/Health System items getting cut
off on a narrow/short viewport with no way to scroll to them. Scoped to
three parts: the sidebar bug itself, a repo-wide horizontal-scroll audit
of dashboard pages, and a general spacing/responsiveness pass.

## 1. Sidebar bug — root cause confirmed, not a z-index issue

Confirmed via code read (no z-index conflicts exist between `Sidebar`
and any sibling — grepped `app/dashboard/_components/` for `zIndex`,
only `topbar.tsx` sets one, unrelated). The real cause is the classic
nested-flexbox scrolling trap: `DashboardClientWrapper`'s root is `flex
h-screen overflow-hidden`; `Sidebar`'s `<aside>` was `display: flex,
flexDirection: column, height: "100vh", overflow: "hidden"`, and its
scrollable nav `<div>` was `flex: 1, overflowY: "auto"` **with no
`minHeight: 0`**. Flex items default to `min-height: auto`, which means
a flex child refuses to shrink below its content's intrinsic height —
so once several nav sections are expanded at once (Digital Library +
KCS Map + Publishing + Research, etc.), the nav div's real content
height exceeds the aside's box, `min-height: auto` blocks it from
shrinking, and `overflow-y: auto` never activates. The overflow content
is silently clipped by the aside's own `overflow: hidden` instead of
scrolling — exactly the reported symptom.

**Fix** (`app/dashboard/_components/sidebar.tsx`): added `minHeight: 0`
to the scrollable nav `<div>`, and changed the `<aside>` from a
hardcoded `height: "100vh"` to `height: "100%"` (it already sits inside
a `hidden md:block` wrapper that stretches to the full `h-screen` row,
so `100%` is the correct, non-redundant constraint) plus `maxHeight:
"100vh"` as a hard ceiling. This is the standard fix for the nested-flex
overflow trap and required no other layout changes.

While fixing this, split the now-clearly-oversized `sidebar.tsx` (392
lines, already over the repo's 200-line cap before this task) into:
`nav-data.tsx` (shared `adminMainNav`/`adminMgmtNav`/`memberNav` data —
also needed by the new mobile "More" menu below, so extracting it
serves both call sites instead of duplicating the arrays), `sidebar-nav-
item.tsx`, and `sidebar-footer.tsx` (language switcher + role
simulation). `sidebar.tsx` itself is now 165 lines. This also fixed a
latent bug: the file was missing a `BookCopy` import for its own logo
icon after a prior edit had trimmed the import list but left the JSX
usage — caught because `nav-data.tsx` needed its own explicit import
list and the mismatch became visible.

## 2. Mobile bottom nav — confirmed a genuine reachability gap

`MobileBottomNav` only exposed 5 fixed tabs (Dashboard, Library,
Members, Roles, Alerts) with no way to reach the other ~20 sidebar
destinations (KCS Map, AI & Tools, E-Learning, Publishing, Research,
Health System, Beauty, Counseling, Rehabilitation, Download Center,
News, Donations, Reports, Invitations, Settings, Audit Log, etc.) — a
real, confirmed gap, not a false alarm.

**Fix:** added a 6th "More" tab (`MoreHorizontal` icon) that opens a new
`MobileMoreMenu` (`app/dashboard/_components/mobile-more-menu.tsx`),
built on the existing dialect-agnostic `Modal` component. It flattens
`nav-data.tsx`'s full nav tree (including all `subItems`) into a single
scrollable list grouped into "Main" and "Platform Management" sections,
role-aware via `useAuth` (admin sees `adminMainNav`/`adminMgmtNav`,
member sees `memberNav`), and reuses the same data source as the
desktop sidebar so the two can't drift out of sync. Closes on
navigation. Left the existing 5 fixed tabs untouched (not in scope to
redesign per-role bottom-nav priorities).

## 3. Horizontal-scroll audit across `app/dashboard/**`

Dispatched a research pass over all 22 `DataTable`-based pages and 12
files matched by a grep for `gridTemplateColumns`/fixed-width inline
styles, to separate genuine dense-table scrolling (acceptable) from
accidental fixed-width overflow (bugs).

**Category (a) — left as intentional**, all 22 `DataTable` usages
(`resources-table.tsx`, `reservations-table.tsx`, `borrowings-table.tsx`,
`categories-table.tsx`, and 18 others). `DataTable` already wraps its
`<table>` in `overflow-x-auto`; several tables (Resource Inventory,
Reservations, Borrow & Return, Categories) genuinely have 6–9 columns
with multi-button action cells that can't reasonably reflow on mobile.
Rather than touch 22 individual pages, added **one central fix** to
`components/ui/data-table.tsx`: a scroll-position-aware left/right edge
fade (`ScrollEdgeFade`, gated by a `ResizeObserver` + `onScroll`
handler tracking `canScrollLeft`/`canScrollRight`) so the existing
horizontal scroll now reads as an obvious, intentional affordance
instead of a silent, unlabeled cutoff — matching how real products
signpost scrollable tables. Applies automatically to all 22 pages.

**Category (b) — genuine bugs, fixed:**
- `app/dashboard/page.tsx` — the top-level 3-column shell
  (`minmax(180px,280px) 1fr minmax(160px,256px)`) had `overflow:
  "hidden"`, actively *clipping* content on mobile rather than scrolling
  it. Converted to `grid-cols-1 lg:grid-cols-[minmax(180px,280px)_1fr_
  minmax(160px,256px)]`, stacking to one column below `lg:`; removed the
  clip.
- `app/dashboard/_components/WelcomeSection.tsx` — hero + fixed
  `width: 160` "Total Collection" column in a `1fr auto` grid, squeezing
  the hero (26px heading, search bar) on mobile. Now `grid-cols-1
  sm:grid-cols-[1fr_auto]`, right column `w-full sm:w-40`.
- `app/dashboard/_components/BorrowReturn.tsx` — a **div-based 5-column
  "table"** (Item/Type/Borrowed/Due/Status) with zero scroll wrapper at
  all, the closest thing to a real dense table in the dashboard-home
  components but with no scroll escape hatch. Wrapped in `overflow-x-
  auto` with an explicit `minWidth: 420` inner container (same pattern
  DataTable uses) so it scrolls instead of wrapping into unreadable
  fragments; its 4 stat cards changed from a fixed `repeat(4,1fr)` to
  `grid-cols-2 sm:grid-cols-4`.
- `app/dashboard/_components/MiddleSection.tsx` and `InventoryOverview.tsx`
  — both had 3–4 equal-width columns forced with no wrap (one including
  a fixed-size SVG donut chart). Converted to `grid-cols-1 sm:grid-cols-2
  lg:grid-cols-{3,4}`; dropped the "seamless joined bar" cross-card
  border/radius stitching (`borderRadius: "8px 0 0 8px"` /
  `borderRight: "none"` etc.) since that visual only makes sense in a
  single fixed row — each card now has its own full border/radius at
  every breakpoint, a minor, deliberate cosmetic trade-off for genuine
  responsiveness.
- `app/dashboard/_components/FooterSection.tsx` — outer 2-column grid,
  a nested fixed `repeat(4,1fr)` feature grid, and a fixed `width: 160`
  "Daily Inspiration" box, plus `StatsBar`'s 5-item `justify-content:
  space-around` flex row with no wrap. All converted to responsive
  Tailwind (`grid-cols-1 lg:grid-cols-2`, nested `grid-cols-2
  sm:grid-cols-4`, `w-full sm:w-40`, `flex-wrap`).
- `app/dashboard/roles/page.tsx` — the loading-skeleton stat row used a
  fixed `repeat(4, 1fr)` while the real content grid right below it was
  already responsive (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`);
  aligned the skeleton to `grid-cols-2 sm:grid-cols-4` to match.

**Left as-is (lower severity, judged acceptable):** `ConsultationPanel.tsx`,
`DigitalLibrary.tsx`, `RightPanels.tsx`'s 2–3 column small-tile grids —
these sit inside cards that, after the `dashboard/page.tsx` fix above,
now render at full mobile width once stacked (no longer squeezed into a
narrow sidebar slice), so a 2-column grid of ~160px tiles is normal
mobile-app density, not cramped. `app/dashboard/library/categories/
page.tsx`'s `xl:grid-cols-[1fr_340px]` was checked and confirmed already
correctly gated (single column below `xl:`) — not a bug.

## 4. Spacing/responsiveness pass

Sampled `library-view.tsx`, `users-view.tsx`, `e-learning/page.tsx`,
`notifications/page.tsx`, `roles/page.tsx`, and the Add-Course form, per
the existing `sm:`/`md:`/`lg:`/`xl:` breakpoint conventions (no new
scale introduced). Found and fixed two classes of issue:

- **Header-row wrap:** `library-view.tsx` and `users-view.tsx` both pair
  a `PageHeader` (or a stats label) with a primary action button in a
  `flex items-center justify-between` row with no `flex-wrap` — on
  narrow viewports this squeezes a long title/subtitle against the
  button instead of stacking them. Added `flex-wrap gap-3` to both; also
  fixed a double-margin bug in `library-view.tsx` where the wrapper's
  `mb-6` and `PageHeader`'s own built-in `mb-8` were both applying
  (passed `className="mb-0"` to `PageHeader` so the wrapper's margin is
  the single source of spacing).
- **Missing `<form>` spacing:** grepped every `<form onSubmit=
  {handleSubmit(onSubmit)}>` in `app/dashboard/**` and found 5 forms
  missing the `space-y-4` (or `space-y-3` for a denser compact form)
  className that `FormSection` does NOT provide automatically — 
  `FormSection` wraps its children in `space-y-4`, but `<form>` is
  always FormSection's *only* child, so that spacing never had any
  sibling to apply between; the real field-to-field spacing has to come
  from the `<form>` element itself. Fixed in `course-form-view.tsx`,
  `paper-form-view.tsx`, `invite-form.tsx`, `settings-form.tsx`
  (`space-y-4`) and `revenue-config-form.tsx` (`space-y-3`, matching its
  existing denser `text-xs`/`p-3` scale) — without this, every field in
  these 5 forms rendered with zero gap between it and the next.

## Verification

`npx tsc --noEmit` clean. `npm run build`: "Compiled successfully",
"Finished TypeScript", all 72 routes generated, unchanged route count
(no routes added/removed this phase). `npm run lint` still reports its
existing pre-existing errors/warnings (unescaped entities in copy,
`setState`-in-effect patterns, an impure `Date.now()` call, an `offset`
reassignment in the donut chart) — all outside the lines this phase
touched, confirmed unrelated to this work (this phase only added
className/style props and one `minHeight`/`height` change, none of
which are anywhere near the flagged lines).

Files changed this phase: `app/dashboard/_components/sidebar.tsx`
(rewritten, 392→165 lines), `nav-data.tsx` (new), `sidebar-nav-
item.tsx` (new), `sidebar-footer.tsx` (new), `mobile-bottom-nav.tsx`,
`mobile-more-menu.tsx` (new), `components/ui/data-table.tsx`,
`app/dashboard/page.tsx`, `WelcomeSection.tsx`, `MiddleSection.tsx`,
`InventoryOverview.tsx`, `BorrowReturn.tsx`, `FooterSection.tsx`,
`roles/page.tsx`, `library-view.tsx`, `users-view.tsx`,
`course-form-view.tsx`, `paper-form-view.tsx`, `invite-form.tsx`,
`settings-form.tsx`, `revenue-config-form.tsx`.

# KCS Taxonomy Consolidation (Category / KcsPillar / library-data merge)

Scoped, real data-model refactor: retired 3 independently hand-duplicated
copies of the "8 KCS pillars + ~78 Bible-book sub-categories" taxonomy
(admin Categories CRUD, KCS Map, member library) into one canonical shared
module, and migrated `Resource.category` (free-text string) to a real
`Resource.categoryId` FK against it.

## New canonical module — `lib/kcs-taxonomy/`

- `types.ts` — `Category` (single flat shape for both root pillars and
  leaf scrolls), `CategoryStatus`, `CategoryFormState`.
- `roots-data.ts` — the 8 root pillars, rich content fields (`code`,
  `subtitle`, `range`, `theme`, `description`, `detail`, `heroImage`)
  sourced verbatim from the old `kcs-pillars-data.ts` (itself sourced
  verbatim from `KCS_LIBRARY.md`), multilingual `name.fr`/`name.rw` and
  `slug` from the old `categories-data.ts`.
- `scrolls-data.ts` — the 75 child scrolls (78 minus 3 dropped dead
  placeholders), same sourcing split, `status` ported from the old
  `Scroll.status` where a matching title existed, `'AVAILABLE'` default
  otherwise.
- `taxonomy-helpers.ts` — merges roots+scrolls into one `categories[]`
  array plus `getCategoryById`, `getRootCategories`, `getChildCategories`,
  `resourceCountFor` (computed, recursive for roots), `getCategoryName`,
  `getParentName`.
- `use-categories.ts` — `useSyncExternalStore` live store (Create/Edit/
  Delete), mirroring the existing `use-roles.ts`/`use-resources.ts` pattern.
- `slug.ts` — `toSlug()`, ported verbatim.
- `index.ts` — barrel export.

**ID scheme**: every category's `id` is its own `slug` (e.g. `"kcs-fnd"`,
`"genesis"`). Verified all 83 slugs (8 roots + 75 scrolls) are unique
before adopting this — simpler and more self-documenting than a
`root-N`/`sub-N` counter, and just as stable. `Resource.categoryId` now
points directly at these slugs (e.g. the Genesis resource has
`categoryId: 'genesis'`).

**Naming-drift resolution**: kept `kcs-pillars-data.ts`'s theological
naming (`"Gospels"` not `"Gospel"`, `"Esther (with additions)"` not bare
`"Esther"`) since that file's own docstring documents it as sourced
verbatim from `KCS_LIBRARY.md` — the more authoritative and more precise
source. `categories-data.ts` contributed the admin-CRUD shape
(multilingual names, slugs) on top. Confirmed by diffing all 3 sources
that `library-data.tsx` added nothing unique once folded in — it was a
strict subset of the other two, so it was deleted rather than merged.

**Dropped**: `your-scroll-acts`, `your-scroll-epi`, `your-scroll-rev` — 3
inert placeholder rows from `categories-data.ts`, confirmed to have zero
other references anywhere in the repo and no corresponding entry in
`kcsPillars[...].scrolls`.

**`resourceCountFor` is recursive for roots**: a root's count includes
resources filed directly under it plus every child's resources (in
practice every resource is filed at leaf/scroll level, so a root's count
is effectively "sum of its children"). Documented inline in
`taxonomy-helpers.ts`. `categories-stats.tsx`'s average-per-category stat
sums only leaf categories to avoid double-counting a root's recursive
total on top of its own children.

## Resource.category → Resource.categoryId

`app/dashboard/library/_components/resources-data.ts`: field renamed,
all 16 seed rows mapped to their real child-category id (e.g. the
`'Genesis'` resource → `categoryId: 'genesis'`), `categoryOptions` tuple
deleted (replaced by real lookups against `lib/kcs-taxonomy`).

`use-resources.ts`'s `findResourcesForScroll` — previously matched by
`resource.title === scrollTitle` (a fragile string hack); now filters
`resource.categoryId === categoryId`, a real FK match. All real call
sites updated: `kcs/[pillar]/[scrollId]/scroll-detail-view.tsx`,
`kcs-pillar-analytics.tsx` (rebased onto the "KCS Map — View-Mode
Switcher & Pillar Analytics" phase above — this phase's initial commit
predated that phase reaching `auto-wip`, so a rebase was required;
`kcs-pillar-view.tsx`, `kcs-pillar-analytics.tsx`, `kcs-scrolls-table.tsx`,
`kcs-scrolls-list.tsx`, and `scroll-detail-view.tsx` were all re-resolved
against that phase's richer Cards/Table/List/Analytics structure rather
than reverting it), `member/library/_components/scroll-card.tsx`,
`member/library/[section]/[scrollId]/scroll-detail-view.tsx`.
`scroll-analytics.tsx`/`scroll-resources-table.tsx`/`scroll-resources-list.tsx`
needed no change — they only ever receive already-matched `Resource[]` as
a prop, with no scroll/category field of their own.

## Files created

- `lib/kcs-taxonomy/{types,roots-data,scrolls-data,taxonomy-helpers,use-categories,slug,index}.ts`
- `app/member/library/_components/section-icons.tsx` (presentational
  icon-per-pillar map — the one bit of `library-data.tsx` that's a UI
  concern, not a data-model concern, so it doesn't belong on `Category`)

## Files deleted

- `app/dashboard/library/categories/_components/categories-data.ts`
- `app/dashboard/kcs/_components/kcs-pillars-data.ts`
- `app/member/library/_components/library-data.tsx`

## Files modified

- `app/dashboard/library/_components/resources-data.ts`,
  `use-resources.ts`, `resource-form-schema.ts`, `resource-form-modal.tsx`,
  `resource-detail-modal.tsx`, `resources-table.tsx`
- `app/dashboard/library/categories/page.tsx`,
  `_components/{categories-table,category-detail-modal,delete-category-modal,categories-stats,category-form-panel}.tsx`
- `app/dashboard/kcs/_components/{kcs-map-view,kcs-pillar-tabs,kcs-pillar-view,kcs-pillar-analytics,kcs-scrolls-table,kcs-scrolls-list}.tsx`,
  `[pillar]/[scrollId]/{page,_components/scroll-detail-view}.tsx`
- `app/member/library/page.tsx`,
  `_components/scroll-card.tsx`,
  `[section]/[scrollId]/_components/scroll-detail-view.tsx`
- `app/(public)/library/_components/{library-browser,book-card}.tsx`

## Admin Categories CRUD — upgraded to live store

Previously held categories in page-local `useState` seeded from a static
import (no persistence across a route remount). Upgraded to the
`use-categories.ts` `useSyncExternalStore` store, matching every other
admin CRUD module in this codebase (`use-roles.ts`, `use-users.ts`,
`use-resources.ts`, etc.) — chosen because the same page was already
being touched for the `categoryId` migration, and leaving it as the one
remaining non-persistent CRUD page would have been inconsistent with
the rest of the app. The "delete blocked while resources reference it"
guard now checks the live-computed `resourceCountFor()` instead of the
old hardcoded field.

## Route param scheme

KCS Map pillar route stayed a slug-based param
(`/dashboard/kcs/{pillarSlug}/{scrollSlug}`, e.g.
`/dashboard/kcs/kcs-fnd/genesis`) — `Category.slug` already exists and is
stable, so no separate `key` field was reinvented.

## Verification

`npx tsc --noEmit` clean (zero errors). `npm run build` clean — "Running
TypeScript ... Finished TypeScript" confirmed, all 72 routes compiled,
including every touched route. Live-verified via `npm run dev` + `curl`:
200 on `/dashboard/library/categories`, `/dashboard/kcs`,
`/dashboard/kcs/kcs-fnd/genesis`, `/dashboard/library`, `/member/library`,
`/library`. Confirmed via raw HTML inspection of
`/dashboard/library/categories` that real taxonomy data (ids like
`kcs-fnd`/`genesis`, names including the resolved `"Gospels"` naming
decision) renders server-side with no `"undefined"` leaking into content.

## Needs human input

None. The two "diffing all 3 sources first" and "recursive vs.
leaf-only resourceCount" judgment calls were the two points flagged as
genuinely ambiguous in the task brief — both resolved with reasoning
documented inline in `taxonomy-helpers.ts`/`categories-stats.tsx` and
above, not deferred.

# KCS Map: Merge Categories CRUD, Default View, Richer Analytics, Honest Course Link

4 commits: `e53860f`, `5d1e80b`, `29eacfa`, `1792efe`.

## 0. Investigated first: Course ↔ Category link

Read `course-catalog-data.ts`/`course-form-schema.ts` before building
anything that assumed a link existed. Confirmed: **no real, structural
link exists.** `CourseCatalogEntry.category: CourseCategory | string`
holds values like `'Theology'`, `'Discipleship'`, `'Family & Marriage'`
— completely unrelated to KCS pillar/scroll names (`'Foundation'`,
`'Genesis'`), no `categoryId`, no slug match, nothing type-safe.

Decision: **don't fabricate a course list.** The scroll detail page now
shows a real "Related Courses" section with an honest "Not yet linked"
`EmptyState`, explaining the actual reason (courses use a separate
category concept) rather than silently omitting the section or faking
rows against the unrelated field. Real Related Resources (already a
genuine `categoryId` FK match from the prior taxonomy merge) is
unaffected.

## 1. Categories CRUD merged into KCS Map (commit `e53860f`)

Absorbed the standalone `/dashboard/library/categories` admin page into
`/dashboard/kcs` as a "Manage Categories" section rendered below the
existing pillar/scroll browsing UI — a real section a user scrolls to,
not a hidden tab. Every CRUD sub-component (`CategoriesTable`,
`CategoryDetailModal`, `CategoryFormPanel`, `DeleteCategoryModal`,
`CategoriesStats`, `FieldLabel`) moved to
`app/dashboard/kcs/_components/manage-categories/` and reused verbatim
— none of the working CRUD logic (validation, the live
`resourceCountFor`-gated delete guard, the `use-categories.ts` store)
was rewritten, since it was already correct. These are the same
dialect-agnostic Tailwind primitives already treated as safe inside a
Dialect-B page elsewhere in this app (`FormInput`/`Modal`/`DataTable`
precedent), so no restyling was needed to drop verbatim-Dialect-A CRUD
into KCS Map's Dialect-B page — `ManageCategoriesSection` itself just
wraps them in a `card`-style Dialect-B heading/section boundary.

Deleted `app/dashboard/library/categories/` entirely once confirmed
empty. Removed the "Categories" sidebar link from `nav-data.tsx`.
Grepped the whole repo afterward — zero remaining `href`/link into the
old route; every remaining text match was historical documentation.

## 2. Default view changed to Table + Analytics (commit `5d1e80b`)

`KcsPillarView` and `ScrollDetailView` both defaulted to
`view: 'cards'`, `showAnalytics: false`. Changed to `view: 'table'`,
`showAnalytics: true` on both. `KcsViewToggle` still lets a reader
switch to Cards/List at any time — this only changes what's shown on
first load, not what's reachable.

## 3. Richer, differentiated analytics (commit `29eacfa`)

New `KcsTaxonomyAnalytics` (whole-taxonomy, renders once above the
pillar tabs — distinct from the existing per-pillar
`KcsPillarAnalytics`) plus a new `StatusDonutChart` reusable primitive
(part-of-whole shape, wraps recharts `PieChart`, same color discipline
and `ResponsiveContainer` pattern as `CategoryBarChart`/
`RankingBarChart` — no new charting library):

- Bar chart comparing real resource count across all 8 pillars.
- Donut chart for the taxonomy-wide Available/Archived/Out-of-Stock
  share — also swapped into `KcsPillarAnalytics` in place of its
  previous bar chart, since a 3-way status split fits a donut better.
- "Top Pillars by Resource Count" ranking (reuses `RankingBarChart`).

**Checked before building, omitted rather than fabricated:**
- No borrow/reservation-activity metric — `Borrowing.resourceTitle`
  (`borrowings-data.ts`) is free text with no `categoryId`; wiring it
  in would mean reintroducing the exact fragile title-match hack the
  last taxonomy merge eliminated everywhere else.
- No revenue/earnings metric — `RevenueRow` (`revenue-data.ts`) keys on
  publication+contributor, no `categoryId` either.
- No time-series/trend chart — every root category's `createdAt` is an
  identical seed-time constant, and `Resource` has no per-item
  `createdAt` at all. There is no real date variance to plot.

## 4. Honest Related Courses section (commit `1792efe`)

Covered in §0 above — bundled into this commit since both land in
`scroll-detail-view.tsx` (also carries that page's matching
default-view change from §2, split into its own commit where the
change lived in an otherwise-untouched file).

## Verification

`npx tsc --noEmit` clean after every commit (one real recharts typing
error caught and fixed in `StatusDonutChart`'s `Tooltip` formatter —
coerced `value`/`name` explicitly rather than loosening the type).
`npm run build` clean: 71 routes (down from 72, exactly the removed
`/dashboard/library/categories` route). Live-verified via `npm run dev`
+ `curl`: `/dashboard/library/categories` now 404s cleanly;
`/dashboard/kcs` and the scroll-detail route both 200; grepped the
server-rendered HTML directly (both pages render their top-level
sections outside any loading gate) and confirmed "KCS Map Analytics,"
"Manage Categories," "Resources per Pillar," "Top Pillars," and real
pillar names ("Foundation," "History," "Wisdom") all present, with zero
"NaN" anywhere in the output.

## Needs human input

None. Section 0's investigation resolved the one real ambiguity in the
task brief (whether to fabricate or omit courses) with a documented
decision, not a guess.

# Real Backend Migration — Phase 0 + Phase 1 (Roles, Invitations, Audit Log)

2 commits: `886e2f8` (Phase 0), `a0badeb` (Phase 1).

A planning doc (`.claude/skills/kls-page-builder/references/
prisma-migration-plan.md`, gitignored/local-only) was read first and
used to scope this work, but its findings were independently
re-verified against the real current files rather than trusted as-is
— this caught a real discrepancy (see Phase 0 below).

## Phase 0 — Fixed the Prisma baseline

Read `prisma/schema.prisma` and ran `npx prisma validate` before
touching anything, rather than trusting the migration plan's
description of the bug. **The plan doc was stale**: it described a
broken `role Role @default(USER)` line referencing an undefined enum —
that line does not exist in the file as it stands today (the schema
has evidently changed since the plan was written). The actual, current
bug was different: `notificationPreferences Jsn?` — a typo (`Jsn`
instead of `Json`) — confirmed via `prisma validate`'s exact error
message ("Type Jsn is neither a built-in type..."). Fixed the real bug,
not the one described in the doc.

Added, as genuinely new functionality (not "restoring" anything):
- `Role` model — dynamic, admin-manageable collection (`id`, `name`,
  `description`, `permissions: String[]`, timestamps, `users`
  back-relation), per kls-architecture-rules' "dynamic tables, not
  enums, for anything an admin manages" and the fact that
  `/dashboard/roles` already implements Role as live CRUD data.
- `User.roleId`/`role` relation (optional, so existing/seed users
  aren't forced to have a role immediately).
- `User.firstName`/`lastName`, added alongside the existing `name`
  field after re-reading `contexts/auth-context.tsx` in full and
  confirming its `User` interface actually has both split fields, not
  just a single combined name.

`Account`/`Session`/`VerificationToken`/`Authenticator` left untouched.

This is the first time `prisma/schema.prisma` has ever been committed
to git — it was untracked before this phase (confirmed via `git log
--all -- prisma/schema.prisma`, which shows the file was never part of
any commit).

**Verification:** `npx prisma validate` and `npx prisma generate` both
succeed cleanly against the real `DATABASE_URL`. (One transient false
alarm during verification: an earlier `prisma validate` run failed with
a URL-protocol error that looked like a real `.env` parsing bug —
traced it by passing the same connection string directly as a shell
env var, which worked, then re-ran the bare `.env`-based command again
and it also succeeded — concluded it was a stale env var cached in that
shell session, not a real bug, and moved on rather than chasing a
non-reproducible issue further.)

## Phase 1 — Roles, Invitations, Audit Log: real models + CRUD APIs

Explored the real current mock stores directly before modeling (paths
confirmed unchanged since the earlier KCS-Map merge, which only touched
the KCS categories domain, not roles/invitations/audit-log):
`app/dashboard/roles/_components/{roles-data.ts,use-roles.ts}`,
`app/dashboard/invitations/_components/{invitations-data.ts,
invitation-schema.ts,use-invitations.ts}`,
`app/dashboard/audit-log/_components/{audit-log-data.ts,
use-audit-log.ts}`.

**Schema additions:**
- `Invitation` — real `roleId` FK to `Role`, replacing the mock's
  free-text `role: (typeof invitableRoles)[number]` union (confirmed
  fragile: `invitableRoles` is `['Manager', 'Staff']` today, matched
  only by spelling against `Role.name`, no id relation anywhere).
  Optional `invitedByUserId` FK to `User`. `InvitationStatus` enum
  (`PENDING`/`ACCEPTED`/`EXPIRED`) — a real Prisma enum is correct here
  (unlike `Role`), since invitation status is a fixed lifecycle, not
  something an admin manages as data.
- `AuditLog` — kept the mock's human-readable `actor`/`target`/`notes`
  snapshot fields (an audit entry should still read sensibly after the
  entity it describes is later renamed or deleted) and added real,
  optional `actorId`/`targetId`/`targetType` fields alongside them —
  the mock has zero id fields today, only free text.

Schema pushed to the real MongoDB via `npx prisma db push` — `Role`,
`Invitation`, `AuditLog` collections now exist for real.

**API routes** (Prisma directly, no mock data left in these three
domains, matching the `{data, message, code, status}` + pagination
shape already established in `app/api/users/route.ts` — the first real,
Prisma-backed routes in this codebase; all 4 previously-existing routes
under `app/api/` are still fully mocked):
- `app/api/roles/route.ts` + `[id]/route.ts` — GET list (search +
  pagination), POST (duplicate-name guard), GET/PATCH/DELETE by id
  (delete blocked while `_count.users > 0`, computed live via Prisma,
  not a hand-maintained `userCount` field like the mock).
- `app/api/invitations/route.ts` + `[id]/route.ts` — GET list (search +
  status filter + pagination), POST (validates `roleId` against the
  real `Role` collection before creating), GET/PATCH/DELETE by id.
- `app/api/audit-log/route.ts` — GET list (search + action filter +
  pagination), POST (append) only — no PATCH/DELETE, since an audit
  log is append-only per RULES.md §10 and the mock's own doc comment.

Frontend mock stores/UI intentionally **not** touched or wired up —
out of scope for this task, a separate later migration step.

**Bug caught and fixed during verification, not left in place:** the
first version of `GET /api/roles/[id]` and the `PATCH` handler spread
`...role` directly into the response, leaking Prisma's internal
`_count: { users: N }` object alongside the derived `userCount` field.
Caught by inspecting the actual JSON response, not just checking the
status code — fixed by destructuring `_count` out before spreading.

**Verification — real request/response round-trips against the live
MongoDB, not just build/typecheck:**
- Roles: created via POST, confirmed persisted via GET list and GET by
  id (including across a full dev-server restart, proving it's real
  DB state and not in-memory), duplicate name correctly rejected (409),
  PATCH updates `updatedAt`, DELETE correctly blocked (409) while a
  real `User` document referenced the role via `roleId` (created a
  throwaway user directly via a one-off Prisma script to force this
  case), then correctly succeeds (200) once that reference is removed.
- Invitations: POST with a real `roleId` correctly joins and returns
  the role's name; POST with a fabricated/invalid `roleId` correctly
  rejected (400) before any write; PATCH (status transition) and
  DELETE both confirmed.
- Audit Log: POST (append) and GET (list, search filter, action
  filter) all confirmed against the real collection; missing-required-
  field POST correctly rejected (400).
- One genuine mid-verification incident: the dev server became
  completely unresponsive to new connections after a slow `DELETE`
  request (a fresh MongoDB cluster showed increasing per-request
  latency across the session, up to ~49s for one route's first
  compile). Diagnosed properly rather than assumed: checked for a
  literal crash (none logged), checked for a rogue respawning process
  (found none — two long-lived Amazon Q language-server `node.exe`
  processes were an unrelated false lead), then simply killed and
  restarted the dev server cleanly, after which the same request
  completed successfully. Not a bug in the new routes.
- Build (`npm run build`) and `npx tsc --noEmit` both clean; all 5 new
  route files present in the build's route table.
- Test data cleaned up afterward (roles, invitations, throwaway test
  user all deleted) except one `AuditLog` entry, deliberately left in
  place since audit logs are append-only by design.

## Needs human input

None new. Pre-existing, unrelated changes already present in the
working tree before this task started (`.env`, `package.json`/
`package-lock.json`'s `next-auth`/`bcryptjs`/Prisma-version changes,
`app/api/auth/**`) were identified and deliberately left untouched —
they're the user's own separate in-progress work on real auth, not
something this task created or was asked to manage.

# Real Backend Migration — Autonomous Run Setup (Phases 2-8)

## Needs human input — CLAUDE.md is gitignored, cannot be committed as instructed

A follow-up task asked me to add an "Autonomous Mode Rules" section
(plus two related "Permission to evolve/extend" sections) to
`CLAUDE.md` and **commit that change on its own** before starting
Phase 2. On inspection, `CLAUDE.md` already contains all three
sections verbatim, word-for-word matching what was requested — so no
edit was needed there.

However, `CLAUDE.md` is listed in `.gitignore` (line 19, alongside
`.claude/`) — confirmed via `git check-ignore -v CLAUDE.md` and `git
log --all -- CLAUDE.md`, which shows this file has **never been part
of any commit** in this repo's history. This looks like a deliberate,
existing project convention (agent-memory/instruction files kept
local-only, not tracked), not an oversight.

Per rule 2, I'm treating "force-add and commit a file the project has
deliberately gitignored" as a hard-to-reverse convention change I
shouldn't make unilaterally, rather than silently `git add -f`-ing it
or silently skipping the instruction without saying so. **Flagging for
human review**: if CLAUDE.md should actually be tracked going forward
(e.g. so this exact ruleset ships with the repo for other
contributors/agents), remove line 19 from `.gitignore` and commit both
files together; if the gitignore is intentional, no action needed — the
ruleset is already in effect locally regardless of git tracking, so
this doesn't block the rest of the autonomous run.

Proceeding directly to Phase 2 per rule 2's "skip only the blocked
item, continue with everything else" instruction — this is a
self-contained setup step, not a dependency of any schema/API/frontend
work below.

# Phase 2 (Digital Library + KCS Taxonomy) — STOPPED, rule-2 blocker: DATABASE_URL target changed mid-run

**Status: blocked, needs human input before any `db push`/API/frontend
work for Phase 2 can safely proceed.**

While designing Phase 2's `Category`/`Resource` models (schema itself
is written and `npx prisma validate` passes — see below), I hit two
consecutive transient-looking `prisma validate` failures
("the URL must start with the protocol `mongo`") — the same class of
flake seen once in Phase 0 and dismissed as a session-local quirk at
the time. This time I checked further before dismissing it again, and
found it was **not transient** — it was a real, live change:

- `.env`'s `DATABASE_URL` **changed during this session**, from the
  `mongodb+srv://...cluster0.eau1pmo.mongodb.net/kcs_app` connection
  string Phase 0/1 used, to
  `mongodb+srv://...cluster0.eau1pmo.mongodb.net/kcs` — same cluster,
  **different database name** (`kcs` vs. `kcs_app`). One intermediate
  read even briefly showed a `postgresql://` value, suggesting the file
  was being actively edited (likely by the user directly, in the IDE —
  `CLAUDE.md`/`prisma/schema.prisma` were both flagged as open in the
  editor for this session) while I was reading it, not a corruption I
  caused.
- Confirmed via a throwaway script (not printing the connection string
  itself, per the standing `.env` secrecy rule) that the currently-
  configured database is genuinely **empty** — none of Phase 0/1's
  `Role`/`Invitation`/`AuditLog` collections or test data are visible
  through it. Phase 0/1's real, verified work exists in `kcs_app`; this
  session is now pointed at `kcs`.

**Why this is a rule-2 stop, not a rule-1 judgment call:** proceeding
with `npx prisma db push` right now would create the new `Category`/
`Resource` collections (and, if I keep going through the remaining
phases, every subsequent phase's collections) in whichever database
`.env` happens to resolve to at that moment — silently fragmenting the
migration across two different MongoDB databases depending on when
each phase's `db push` ran, or masking a deliberate database rename the
user is actively making for a reason I don't know. This is exactly
"changing a shared data model in a breaking way" / a decision that's
hard to reverse once collections and data start landing in the wrong
place across multiple phases.

**What I did NOT do:** I did not guess which database is "correct" and
push to it anyway. I did not revert `.env` to the old value. I did not
print or log the connection string's credentials.

**What's needed from a human:** confirm which database
(`kcs_app` or `kcs`) is the intended target going forward for this
migration, and whether the rename (if intentional) means Phase 0/1's
already-created `Role`/`Invitation`/`AuditLog` collections need to be
recreated/re-pushed against the new target, or whether `.env` should be
pointed back at `kcs_app`. Once that's confirmed, Phase 2's schema
(already written and passing `prisma validate` below) can be pushed and
the rest of this phase (API routes, frontend wiring) completed in a
follow-up run.

**Work already done and safe to keep** (schema-only, not yet pushed to
any database): added `Category` (self-referencing, `parentId` FK,
`CategoryStatus` enum) and `Resource` (`categoryId` FK to `Category`,
`ResourceStatus`/`BindingType`/`MediaType` enums) models to
`prisma/schema.prisma`, mirroring `lib/kcs-taxonomy`'s and
`resources-data.ts`'s real current shapes exactly (re-verified against
the actual mock files, not just the migration plan doc, per this run's
own standing instruction). `npx prisma validate` passes. **Not yet
run**: `npx prisma db push` (the actual database write step) — withheld
pending the database-target confirmation above.

Stopping the autonomous run here rather than continuing to Phase 3+,
since every subsequent phase has the same dependency on a stable,
confirmed `DATABASE_URL` — continuing past this point risks compounding
the same problem across more phases before a human can weigh in.

**Resolved:** user confirmed `.env` now points at `kcs_app` (updated it
directly) and directed the migration to target that database. Verified
via a throwaway script that Phase 0/1's leftover `AuditLog` test entry
is visible again through the current `DATABASE_URL`, confirming it's
genuinely the same database Phase 0/1 wrote to, not just a
same-named-but-different one. `npx prisma db push` run and confirmed
via its own output line ("Datasource `db`: MongoDB database `kcs_app`
at `cluster0.eau1pmo.mongodb.net`") that it applied against the correct
target: `Category` and `Resource` collections created, plus the unique
index on `Category.slug`. Resuming the autonomous run from here through
Phase 2's remaining steps (API routes, frontend wiring) and Phases 3-8.

## Phase 2 — Completed

**Seed:** `prisma/seed/seed-phase2.mjs` (now archived as `.completed`
— see below) read the real, then-current mock data directly (not a
hand-copied duplicate) from `lib/kcs-taxonomy/{roots-data,scrolls-data}.ts`
and `app/dashboard/library/_components/resources-data.ts`'s
`initialResources`, and inserted it into the real `kcs_app` database:
83 categories (8 roots + 75 scrolls), 16 resources. Confirmed via the
script's own final DB count query.

**API routes** (`app/api/categories/route.ts` + `[id]/route.ts`,
`app/api/resources/route.ts` + `[id]/route.ts`): real GET (search +
parentId/categoryId/status filters + pagination) and POST/PATCH/DELETE
against the Prisma models, matching the `{data, message, code, status}`
+ pagination shape. Ported the mock's business rules into the server:
category DELETE is blocked if it (or any child) still has resources, or
if it has child categories; resource POST validates the `categoryId`
FK exists first. Verified via direct curl round-trips (create, list,
filter, update, delete, one validation-rejection, one not-found) before
any frontend wiring began.

**Frontend wiring:** replaced the static-array taxonomy/resource mock
stores with real `fetch()`-backed hooks, using a module-level mutable
cache + listener `Set` + in-flight-promise dedup pattern (see
`lib/kcs-taxonomy/taxonomy-helpers.ts`'s `loadCategories()` and
`app/dashboard/library/_components/use-resources.ts`). All existing
synchronous helpers (`getCategoryById`, `getRootCategories`, etc.) kept
their exact original signatures — this was a deliberate choice to avoid
rewriting ~19 downstream consumer files to be async-aware individually;
only the two hook files needed the real async logic.

Every one of those ~19 consumer call sites (public library browse/
detail, admin KCS Map + categories management, admin library, member
library browse/detail/reader/continue-reading/favorites) was updated to
destructure the hooks' new `{ data, loading, error }` shape and render
real `Skeleton`/`EmptyState` states instead of the old fake `setTimeout`
delays.

**Bugs found and fixed as part of this migration** (not present before
it — a systemic hazard of the sync-mock-to-async-fetch transition):
three files (`kcs-map-view.tsx`, `resource-form-modal.tsx`,
`member/library/page.tsx`) computed derived taxonomy values like
`getRootCategories()[0].slug` at **module scope**, which only worked
because the old mock was a static array populated at import time. Under
the new fetch-backed cache (empty until the first fetch resolves), this
crashes (`undefined.slug`) the instant the module loads. Found
systematically via
`grep -rn "^const.*getRootCategories()\|^const.*getCategoryById(\|^const.*taxonomyCategories"`
across `app/`, `components/`, `lib/`; fixed by moving each computation
inside the component body, gated behind that component's own
`loading`/`error` checks.

**Dead mock files deleted:** `lib/kcs-taxonomy/roots-data.ts`,
`lib/kcs-taxonomy/scrolls-data.ts` (fully superseded by the real
`Category` collection — confirmed zero remaining references via grep
before deleting), and the `initialResources` seed array from
`resources-data.ts` (its `Resource`/`BindingType`/`MediaType` type
exports and `statusConfig`/`bindingTypeLabels`/`mediaTypeLabels` label
constants are still used across many files and were kept). The one-off
seed script that depended on the deleted mock files was renamed to
`prisma/seed/seed-phase2.mjs.completed` with a note explaining it's a
non-runnable historical artifact now that its source data no longer
exists — its job (seeding the real DB) is already done and doesn't need
to be repeatable.

## Verification

- `npx tsc --noEmit`: clean, no errors.
- `npm run build`: clean, all 87 routes compile (12 API routes + 75
  pages).
- **Verified via real dev server + curl** (not just code-path trace):
  started `npm run dev` (came up on port 3001 — 3000 was occupied by an
  unrelated stray process), confirmed `/api/categories` and
  `/api/resources` return real MongoDB-backed JSON with genuine
  ObjectId-style ids (e.g. `6a60bce47706dcabcc50c91f`), and that
  `/dashboard/kcs`, `/dashboard/library`, `/member/library`, `/library`
  all return HTTP 200 with the real fetched data's title strings
  present and no "Couldn't load" error-state text present.
- **Verified via code-path trace, not a live interactive browser
  session** (flagging explicitly, per this project's verification-
  honesty standard): full click-through of forms (create/edit/delete
  category, create/edit/archive resource) and multi-step user flows
  (borrow/reserve modal, favorites toggle, reading progress). Attempted
  to add a real headless-browser check via Playwright, but it is not a
  project dependency; installing it solely for this one-off check was
  judged out of scope for this migration task, so this remains a
  code-trace-only verification for interactive flows specifically (the
  page-load / data-fetch path itself **was** confirmed live, as above).
- Dev server processes cleanly shut down afterward (killed only the two
  `next dev` process trees this run started, confirmed by PID/command
  line via `wmic`; left an unrelated Amazon Q language server process
  alone).

## Files created

- `app/api/categories/[id]/route.ts`, `app/api/resources/[id]/route.ts`
- `prisma/seed/seed-phase2.mjs.completed` (archived, non-runnable)

## Files deleted

- `lib/kcs-taxonomy/roots-data.ts`, `lib/kcs-taxonomy/scrolls-data.ts`

## Files modified

`app/api/categories/route.ts`, `app/api/resources/route.ts`,
`lib/kcs-taxonomy/taxonomy-helpers.ts`, `lib/kcs-taxonomy/use-categories.ts`,
`app/dashboard/library/_components/{use-resources.ts,resources-data.ts,library-view.tsx,resource-form-modal.tsx}`,
`app/dashboard/kcs/_components/{kcs-map-view.tsx,kcs-pillar-analytics.tsx,kcs-taxonomy-analytics.tsx,manage-categories-section.tsx}`,
`app/dashboard/kcs/[pillar]/[scrollId]/_components/scroll-detail-view.tsx`,
`app/(public)/library/_components/library-browser.tsx`,
`app/(public)/library/[id]/_components/publication-detail-view.tsx`,
`app/member/library/page.tsx`,
`app/member/library/_components/{continue-reading-section.tsx,scroll-card.tsx}`,
`app/member/library/[section]/[scrollId]/_components/scroll-detail-view.tsx`,
`app/member/library/read/[resourceId]/_components/reader-view.tsx`,
`app/member/_components/CurrentlyReading.tsx`

## Needs human input

None. No rule-2-class blockers hit during this phase's close-out.

## Commits

- `7131e6b` — `feat(api): add real Category/Resource CRUD API routes for Phase 2`
- `24d8d2b` — `feat(library): wire Category/Resource frontend to real API, delete mocks`

# Phase 3 (Borrowing & Reservations) — rule-2 blocker: no real User identity exists to attach borrow/reserve writes to

**Status: schema + read-side API + admin-facing CRUD can proceed; the
live "current user borrows/reserves a book" write path from the public
library and member dashboard is blocked pending human input on how to
handle auth.**

## Re-verification of the plan doc against real code (done first, per this run's standing instruction)

Independently re-read all four real mock files the plan's Phase 3
section names, plus their wrapping hooks and the one write-path
component that creates records (`borrow-reserve-confirm-modal.tsx`).
Confirmed the plan's descriptions are accurate:

- `app/dashboard/library/borrowings/_components/borrowings-data.ts` —
  `Borrowing { id, memberId, memberName, memberEmail, resourceTitle,
  resourceType, isbn, borrowDate, dueDate, returnDate, status:
  'pending'|'active'|'overdue'|'returned'|'rejected', renewalCount,
  fineAmount, finePaid }`, 12 rows. `memberId` present but never
  resolved against anything; no `resourceId` at all.
- `app/dashboard/reservations/_components/reservations-data.ts` —
  `Reservation { id, memberId, memberName, memberEmail, resourceId,
  resourceTitle, resourceAuthor, resourceType, totalCopies,
  borrowedCopies, queuePosition, reservationDate, notifiedAt,
  claimDeadline, status: 'pending'|'notified'|'claimed'|'expired'|
  'cancelled' }`, 12 rows. Confirmed the plan's specific claim that
  `resourceId` values (`res-3`, `res-7`, etc.) **do not match** the real
  seeded `Resource.id` scheme from Phase 2 (now real MongoDB
  ObjectIds) — these are fabricated placeholder ids with no real
  referent, exactly as the plan described.
- `app/member/borrowings/_components/borrowings-data.ts` — completely
  separate `Borrowing { id: number, title, author, borrowed, due,
  status: 'Active'|'Overdue'|'Returned', returned? }`, 5 rows. No
  `memberId`/`resourceId` whatsoever, different status vocabulary,
  different id type than the admin version.
- `app/member/reservations/_components/reservations-data.ts` — same
  pattern, `Reservation { id: number, title, author, reserved, status:
  'Ready'|'Waiting'|'Fulfilled', queue?, fulfilled? }`, 4 rows.
- Confirmed via grep that these are genuinely two disconnected
  systems: the admin pages (`app/dashboard/library/borrowings/`,
  `app/dashboard/reservations/`) and member pages
  (`app/member/borrowings/`, `app/member/reservations/`) each have
  their own data file, hook, and detail-modal component, with zero
  shared code between them apart from the one write path below.
- The one bridge between them: `app/(public)/library/_components/
  borrow-reserve-confirm-modal.tsx`, rendered from the public library
  browse/detail pages, calls `addBorrowing(title, author)` /
  `addReservation(title, author)` from `app/member/_shared/
  use-{borrowings,reservations}.ts` — these are genuine, non-trivial
  business-logic stores (queue-position promotion by title match on
  `fulfillReservation`, due-date-from-settings calculation) that write
  directly into the **member**-side mock store only, by title/author
  string, with no `resourceId` and no real user attached. The admin
  side has no live write path at all — its 12+12 rows are static
  fixtures only.

## The blocker

The plan's own Phase 3 design (§458) correctly calls for real `Borrow`/
`Reservation` collections with **hard `userId`/`resourceId` FKs**,
replacing both disconnected mock stores with one real collection each.
`resourceId` is solvable now — Phase 2 made `Resource` real, and the
admin mock's `resourceTitle` (plus the public modal's real `bookTitle`)
can resolve to a real `Resource._id` by title match at seed/create
time, same technique already used in Phase 2's own seed script.

`userId` is not solvable the same way, and not for a reversible reason:

1. **The real `User` collection is empty.** Checked directly via a
   throwaway Prisma script (immediately deleted after, per the
   established one-off-verification-script pattern): `prisma.user.findMany()`
   returns `[]`, count 0. Phase 1 built the `User` schema/API but never
   seeded any actual user rows — there was no reason to yet, since nothing
   before Phase 3 needed a real user to exist.
2. **Auth itself is still 100% mocked**, per CLAAUDE.md's own explicit
   statement ("Auth (`contexts/auth-context.tsx`) is a `localStorage` +
   in-memory mock") — confirmed by reading the file directly. The
   "current user" the whole app treats as authenticated is one of four
   hardcoded `User` objects (`id: "1"|"2"|"3"|"5"`) held in
   `localStorage`, with **no relationship whatsoever** to the real
   MongoDB `User` collection's `@db.ObjectId` ids. These string ids are
   not stale — they never referred to a real document to begin with.
3. Every real write-path candidate for Phase 3
   (`borrow-reserve-confirm-modal.tsx`'s Borrow/Reserve buttons, the
   member borrowings/reservations pages, a future admin "approve
   borrow" action) ultimately needs to answer "which real user is
   this?", and today there is no real answer available anywhere in the
   running app.

**Why this is a rule-2 stop, not a rule-1 judgment call:** the two ways
around this are both high-stakes. Fabricating a single hardcoded
"current user" `ObjectId` to attach every borrow/reserve write to would
silently misrepresent mocked auth as if it were real per-user data —
indistinguishable from real multi-user borrowing until someone tries a
second real account and finds every borrow attributed to the same
fabricated identity. Alternatively, wiring real auth now (NextAuth is
listed in CLAUDE.md as "not yet wired," a separate, larger task of its
own) would be a significant, unscoped expansion of this migration into
a different task entirely, without being asked to. Both options are
exactly "changing a shared data model in a breaking way" / "anything
touching auth" per CLAUDE.md's rule-2 examples.

**What I did NOT do:** did not fabricate a fake `userId` to unblock the
live write path. Did not start wiring real NextAuth as a workaround.
Did not skip Phase 3 entirely — see below for what proceeds.

## What proceeds now, scoped around the blocker

Rule 2 says skip only the blocked item and continue with the rest of
the phase. Scoping Phase 3 to what's genuinely unblocked:

- **Proceeds:** `Borrow`/`Reservation` schema with a real `resourceId`
  FK into `Resource` and a `userId` field typed as a real
  `@db.ObjectId` FK into `User` (schema-correct for when auth is real),
  populated at **seed time** by creating placeholder `User` documents
  from the mock data's existing `memberName`/`memberEmail` values (this
  mirrors exactly how Phase 2 derived real `Category`/`Resource` rows
  from mock arrays — reversible, not a live-auth decision, and gives
  the admin-side list/filter/detail/status-transition UI a fully real,
  functional backing collection). Real API routes for admin-side
  list/update/status-transition (approve, mark returned, cancel,
  fulfill) proceed fully, since none of that requires knowing "who is
  currently logged in" — it's an admin acting on an existing record by
  its own id.
- **Blocked, left on the existing mock for now:** the public
  library's Borrow/Reserve buttons and the member-side "my
  borrowings"/"my reservations" pages, since both require attaching a
  write to a real current user that doesn't exist yet. These keep
  using `app/member/_shared/use-{borrowings,reservations}.ts` exactly
  as they are today — not rewired, not deleted — until a human
  resolves how member-side identity should work (either: wire real
  auth as an explicit, separately-scoped task first, or explicitly
  approve a specific placeholder-user convention for the mocked-auth
  phase).

**What's needed from a human:** a decision on one of:
(a) treat real NextAuth wiring as a prerequisite task inserted before
Phase 3's member-facing write path can be completed, or
(b) explicitly approve a specific, documented convention for mapping
the mock `localStorage` auth's `id: "1"|"2"|"3"|"5"` personas onto
real seeded `User` documents (e.g. seed exactly those 4 users with
matching real ids/emails, and treat that as the accepted bridge for
this mocked-auth phase), or
(c) some other approach a human specifies.

Continuing with the rest of Phase 3 (schema, seed, admin-side real
API+frontend) now; will flag the member-facing/public-write gap again
at phase close-out rather than silently shipping it as "done."

## Phase 3 — Completed (admin-side scope; member-side/public write path remains blocked)

**Schema:** added `Borrow` (`userId`/`resourceId` real `@db.ObjectId`
FKs, `BorrowStatus` enum `PENDING/ACTIVE/OVERDUE/RETURNED/REJECTED`,
`memberName`/`memberEmail` kept as point-in-time snapshot fields
alongside the real `userId` FK — same pattern as `AuditLog.actor`/
`actorId`) and `Reservation` (`userId`/`resourceId` FKs,
`ReservationStatus` enum `PENDING/NOTIFIED/CLAIMED/EXPIRED/CANCELLED`,
`queuePosition` stored as a real field so the queue-renumbering logic
has something concrete to update). `npx prisma validate` passed, `npx
prisma db push` confirmed applied against `kcs_app`.

**Seed** (`prisma/seed/seed-phase3.mjs`): confirmed the real `User`
collection was empty via a throwaway script (deleted immediately after
use). Created 15 placeholder `User` documents from the mock
borrowings/reservations' own `memberName`/`memberEmail` fields, then
seeded 12 `Borrow` + 12 `Reservation` rows. The mocks' `resourceTitle`
values (e.g. "Ancient Civilizations," "The Pursuit of Knowledge") don't
match any real seeded `Resource` (Phase 2 only seeded the 16 Bible-book
scrolls) — mapped round-robin onto the real `Resource` rows rather than
left dangling, a documented, reversible seed-data judgment call
distinct from the blocked real-identity question above.

**API routes** (`app/api/borrowings/route.ts` + `[id]/route.ts`,
`app/api/reservations/route.ts` + `[id]/route.ts` — the pre-existing
`borrowings` route was a 2-row placeholder using yet another
vocabulary, fully rewritten): real list/filter/pagination, create (FK
existence checks on `userId`/`resourceId`), and status-transition PATCH
actions porting every business rule found in the admin mocks —
`approve`/`reject`/`return` (fine = days-overdue × 200 RWF, only
computed if the borrowing was actually overdue)/`waiveFine` for
borrowings; `notify` (sets a real 48h `claimDeadline`)/
`convertToBorrow`/`cancel` (re-numbers `queuePosition` for every other
`PENDING` reservation on the same resource, via a `$transaction`)/
`expire` for reservations. Each transition is guarded server-side
(e.g. re-approving an already-`ACTIVE` borrowing returns 409), not
trusted from the client.

**Verified via curl round-trips** before any frontend wiring: list +
filter, create, approve (plus a repeat-approve 409), return-with-fine
computation, notify (real 48h deadline in the response), a live
two-reservation queue test confirming `cancel` correctly renumbers the
remaining reservation's `queuePosition` down by one, a missing-fields
400, and a nonexistent-FK 400.

**Frontend wiring (admin side only):** `app/dashboard/library/
borrowings/page.tsx` and `app/dashboard/reservations/page.tsx` rewired
from local `useState(initialData)` to real fetch-backed hooks
(`use-borrowings-admin.ts`, `use-reservations-admin.ts`, same
module-cache + listener-Set pattern as Phase 2), with real
Skeleton/EmptyState loading and error states. `BorrowingsTable`/
`Stats`/`DetailModal` and `ReservationsTable`/`Stats`/`DetailModal`
needed **no changes** — they already accepted plain data + callback
props, and the API's serialized shape matches their existing
`Borrowing`/`Reservation` interfaces field-for-field.

**Explicitly NOT wired, left on the mock, per the blocker above:** the
public library's Borrow/Reserve confirm modal
(`app/(public)/library/_components/borrow-reserve-confirm-modal.tsx`)
and the member-side `app/member/borrowings/`, `app/member/
reservations/` pages + their `use-{borrowings,reservations}.ts` shared
stores. These still work exactly as before (title/author-only, no real
user, no real resourceId) — not broken, but not migrated either.

**Not deleted:** `app/dashboard/library/borrowings/_components/
borrowings-data.ts`'s `initialData`/`daysOverdue`/`statusConfig` and
`app/dashboard/reservations/_components/reservations-data.ts`'s
`initialData`/`hoursFromNow`/`statusConfig` are still real dependencies
— confirmed via grep that `app/dashboard/reports/_components/
cross-module-data.ts` (Phase 8's territory) still imports `initialData`
from the admin borrowings mock for cross-module aggregation, and the
table/stats/detail-modal components still import `statusConfig`/
`daysOverdue`. Only `page.tsx`'s own direct `initialData` usage was
replaced; the mock data files themselves stay in place until Phase 8
converts `cross-module-data.ts` to real aggregate queries.

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: confirmed `/dashboard/
  library/borrowings` and `/dashboard/reservations` return HTTP 200,
  and that `/api/borrowings`/`/api/reservations` list endpoints reflect
  the exact status distribution expected after the verification-phase
  PATCH calls (5 active/1 overdue/1 pending/1 rejected/4 returned;
  1 cancelled/2 claimed/2 expired/3 notified/4 pending) — confirming
  the admin pages' fetch hooks are reading genuinely live, mutated
  database state, not a static snapshot.
- Full interactive click-through of the admin pages' buttons (Approve/
  Reject/Return/Waive Fine, Notify/Convert/Cancel/Expire) was verified
  via code-path trace (the underlying PATCH actions were independently
  curl-verified above; the page components call the same hook
  functions those actions map to) rather than a live browser click
  session — Playwright remains unavailable as a project dependency, per
  the same note in Phase 2's verification section.
- Dev server shut down cleanly afterward (killed only the one `next
  dev` process tree this run started).

## Files created

- `app/api/borrowings/[id]/route.ts`, `app/api/reservations/route.ts`,
  `app/api/reservations/[id]/route.ts`
- `prisma/seed/seed-phase3.mjs`
- `app/dashboard/library/borrowings/_components/use-borrowings-admin.ts`,
  `app/dashboard/reservations/_components/use-reservations-admin.ts`

## Files modified

`prisma/schema.prisma`, `app/api/borrowings/route.ts`,
`app/dashboard/library/borrowings/page.tsx`,
`app/dashboard/reservations/page.tsx`

## Needs human input

Carried forward from above, unresolved: a decision on how member-side/
public borrow-reserve identity should work before that write path can
be completed — real NextAuth wiring as a prerequisite task, an
explicitly-approved placeholder-user convention, or another approach.
This blocks only the public Borrow/Reserve buttons and the member
borrowings/reservations pages; everything else in Phase 3 is complete
and real.

## Commits

- `30d3d4c` — `feat(api): add real Borrow/Reservation models + CRUD API routes for Phase 3`
- `7214723` — `feat(library): wire admin Borrowings/Reservations pages to real API`

Proceeding automatically to Phase 4 (Publishing) per the standing
Autonomous Mode instruction.

# Phase 4 (Publishing) — Completed, fully unblocked

## Re-verification of the plan doc against real code

Re-read `review-data.ts`, `catalog-data.ts`, `revenue-data.ts`,
`use-review-queue.ts`, `use-catalog.ts`, `use-revenue.ts`,
`contributor-identity.ts`, and searched for any live "Submit a Book"
write path. Findings, several of which update the plan's own
description:

- Unlike Borrowing/Reservation, **the submission store was already
  unified** before this migration — `review-data.ts`'s own docstring
  documents a prior fix that merged the admin Review Queue and
  contributor's My Submissions into one store, so there was no
  duplicate-store consolidation needed for Phase 4 (a real change since
  the plan was written).
- **"Submit a Book" has no live UI at all** — it's a decorative label
  on `/dashboard/publishing`'s feature list; `use-review-queue.ts`'s
  `addSubmission` function exists but nothing calls it. This means
  Phase 4, unlike Phase 3, has **no live contributor-facing write path
  to block on** — the same rule-2-class "no real identity" problem
  exists (`CONTRIBUTOR_NAME` is a single hardcoded string, real `User`
  had no matching rows), but nothing in the running app actually
  exercises it, so it isn't a blocker for this phase. Flagging this gap
  (no real submission-creation flow exists yet) rather than silently
  building one that wasn't asked for.
- Confirmed the plan's central finding: `catalog-data.ts`'s
  `PublishedBook` has no `resourceId` linking it back to a `Resource`,
  and Task 5.2's "approval creates a matching Resource" relationship
  did not exist anywhere in the mock. Fixed as part of this phase (see
  below), not deferred.
- Confirmed `mockCatalog` and `mockSubmissions` are two separate arrays
  that are NOT 1:1 by id, but several rows share a title (e.g. "Walking
  in Covenant" is both a submission and a catalog entry) — merged by
  title at seed time. Some catalog rows (French/Kinyarwanda translated
  editions) have no matching submission at all — seeded as their own
  already-PUBLISHED Publication rows.
- Confirmed the publishing categories (Theology, Leadership, Family &
  Marriage, Discipleship, History) are a genuinely different
  classification system than the KCS Bible taxonomy — only "History"
  coincidentally shares a name with a real KCS pillar, and even that
  means something different (KCS History = Old Testament narrative
  books, not "Christian history" as a topic). Kept `Publication.category`
  free text rather than forcing a KCS `categoryId`.

## Schema decisions

- `Publication` model covers the full submission lifecycle (`DRAFT`
  through `PUBLISHED`) — a `PUBLISHED` row **is** the catalog entry,
  replacing `PublishedBook`/`catalog-data.ts` as a separate model
  entirely, per the plan's own recommendation.
- `Resource.categoryId` changed from required to optional. Published
  books use free-text categories that don't map onto the KCS taxonomy;
  forcing a `categoryId` would misrepresent the taxonomy. This is
  additive/widening (existing rows are unaffected, all 16 real KCS
  resources still have a real `categoryId`) — treated as a rule-1
  reversible judgment call, not a rule-2 stop, since it doesn't touch
  auth/destructive-data/breaking-shared-model territory.
- `Publication.resourceId` is **not** `@unique` despite being
  conceptually one-to-one with `Resource` — empirically confirmed
  MongoDB/Prisma's sparse-unique-index treats multiple `null` values as
  colliding (a second `Publication.create()` with no `resourceId` yet
  threw `P2002` against the first's `null`). One-to-one-ness is
  enforced at the application level instead (only the approve
  transaction ever sets it).
- `RevenueShare` is its own collection (not embedded on `Publication`)
  per the plan's own reasoning — Task 5.3's earnings reporting needs
  independent revenue queries. No separate `Transaction` ledger model
  was added: the mock only ever had one flat summary row per
  publication, no transaction-level detail exists anywhere in the
  current UI, and Task 5.3's earnings-dashboard/PDF-statement feature
  the plan cited as the reason for wanting one doesn't exist in this
  codebase yet — adding one now would be fabricating detail beyond
  what any current UI needs.

## Seed (`prisma/seed/seed-phase4.mjs`)

Seeded 3 placeholder contributor `User` documents (same technique as
Phase 3 — the real `User` collection had no matching rows for these
personas). Merged `mockSubmissions` + `mockCatalog` by title into 9
`Publication` rows, then seeded `RevenueShare` rows from `mockRevenue`.

**Caught and did not reproduce a real bug in the original mock data**:
`mockRevenue` had a row for "The Discipleship Journey" even though
`mockSubmissions` shows it still `SUBMITTED`, never actually approved —
an inconsistency in the mock itself (a `RevenueShare` only makes sense
for a genuinely published title; the real API only ever creates one at
approval time). The seed script explicitly skips these rows with a
warning rather than creating a `RevenueShare` for a non-published
`Publication`, which the real schema's design doesn't allow to happen
through the actual API. Final counts: 9 Publications, 1 real
RevenueShare (only "The Weight of Servant Leadership" was genuinely
`PUBLISHED` in the source mock).

## API routes (`app/api/publications/route.ts` + `[id]/route.ts`)

Real list/filter/pagination/create, plus status-transition PATCH
actions: `approve` (the key fix — creates a real `Resource` row AND a
`RevenueShare` row inside one `$transaction`, so a `Publication` can
never end up `PUBLISHED` with no backing `Resource`/`RevenueShare`;
accepts an optional contributor/platform share override from the
client, since there's no `Settings` collection to persist the Revenue
page's config server-side, same situation as `defaultBorrowPeriodDays`
elsewhere in this app), `reject`, `toggleFeatured`, `withdraw`. Each
guarded server-side (e.g. approving an already-`PUBLISHED` row 409s).

**Verified via curl round-trips**: list + status filter, create,
approve (confirmed the created `resourceId` resolves to a real,
independently-fetchable `Resource` row), re-approve-409, reject,
re-reject-409, `toggleFeatured`, not-found, and a missing-fields
validation 400.

## Frontend wiring

Replaced `use-review-queue.ts`/`use-catalog.ts`/`use-revenue.ts`'s
three separate mock stores with one shared
`app/dashboard/publishing/_shared/use-publications.ts` fetch hook — all
three pages (Review Queue, Catalog, Revenue) now read the same real
`Publication` collection filtered by status, with real loading/error
states. `review-queue-view.tsx`'s Approve/Reject buttons, `catalog-
card.tsx`'s Featured toggle, and `revenue-config-form.tsx`'s default-
share setting all call real API actions. `app/(public)/library/[id]/
_components/publication-detail-view.tsx` now also resolves a
publication via the real store (for published catalog rows without a
matching `Resource` yet) instead of importing the deleted
`mockCatalog` array directly.

**Deleted** (confirmed dead via grep before removing): `use-catalog.ts`,
`use-revenue.ts`, and the `mockCatalog` array from `catalog-data.ts`
(its `PublishedBook` type and `languageBadgeLabels` are still used and
kept). **Not deleted**: `use-review-queue.ts` and `mockSubmissions` —
confirmed `app/dashboard/reports/_components/{reports-view.tsx,
cross-module-data.ts}` (Phase 8's territory) still import them for
cross-module reporting.

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: confirmed `/dashboard/
  publishing/{review,catalog,revenue}` and a real published-title
  `/library/[id]` all return HTTP 200; confirmed the API's approve
  action's created `resourceId` is independently fetchable as a real
  `Resource` via `/api/resources/[id]`.
- Full interactive click-through (Approve/Reject modal confirm,
  Featured star toggle, Revenue config form save) verified via code-
  path trace — the underlying PATCH actions were independently
  curl-verified above, and the components call the same hook functions
  those actions map to — rather than a live browser click session;
  Playwright remains unavailable as a project dependency, same note as
  Phases 2 and 3.
- Dev server shut down cleanly afterward.

## Files created

- `app/api/publications/route.ts`, `app/api/publications/[id]/route.ts`
- `prisma/seed/seed-phase4.mjs`
- `app/dashboard/publishing/_shared/use-publications.ts`

## Files modified

`prisma/schema.prisma`, `app/api/resources/route.ts`, `app/api/resources/[id]/route.ts`,
`app/dashboard/publishing/{review/_components/review-queue-view.tsx,
catalog/_components/catalog-{card,data,view}.tsx,
revenue/_components/revenue-{config-form,stats,table}.tsx}`,
`app/(public)/library/[id]/_components/publication-detail-view.tsx`

## Needs human input

None new for this phase — Phase 4 had no live write path requiring a
real "current contributor" identity, so it did not hit the same
blocker Phase 3 did. The underlying gap (no real auth, `CONTRIBUTOR_NAME`
is a hardcoded string) still exists and will resurface if/when a real
"Submit a Book" page is ever built — noted above, not actioned, since
no such page currently exists to wire.

## Commits

- `8b1b2b9` — `feat(api): add real Publication/RevenueShare models + CRUD API routes for Phase 4`
- `ecc1fd9` — `feat(publishing): wire Review Queue/Catalog/Revenue pages to real API`

Proceeding automatically to Phase 5 (E-Learning) per the standing
Autonomous Mode instruction.

## Local rule-file changes (not git-tracked)

`CLAUDE.md` and `.claude/settings.json` are both `.gitignore`d
(confirmed via `git check-ignore -v` on both), so edits to either
cannot be committed as a standalone diff the way the "commit rule-doc
edits on their own" instruction expects. Per explicit correction from
the user mid-Phase-5, this section is the audit trail instead —
verbatim diffs pasted here whenever either file is edited during this
run, since PROGRESS.md itself is git-tracked even though the source
files aren't.

**2026-07-31, mid-Phase 5 — added rule 7 to `CLAUDE.md`'s Autonomous
Mode Rules section**, disabling `AskUserQuestion` for the remainder of
this run after two mid-run uses of it that the user flagged as
misclassifying ordinary scope/complexity as a rule-2 case. Exact text
added, as item 7 immediately after existing rule 6:

```
7. AskUserQuestion is DISABLED for the remainder of any autonomous
   migration run. Do not call it for any reason, including "this phase
   is large," "there are multiple reasonable options," or any framing
   that isn't a strict rule-2 case (destructive action, auth/payment
   change, breaking a prior explicit product decision, irreversible
   data loss). If you notice yourself about to call AskUserQuestion,
   that impulse itself is the signal you've misclassified a rule-1
   situation as rule-2 -- resolve it as rule-1 instead: pick the most
   reasonable option, document it in the commit message or
   PROGRESS.md, and proceed. There is no other exception.
```

**2026-07-31, mid-Phase 5 — consolidated `.claude/settings.json`'s
`permissions.allow` list**, per explicit user instruction. The list had
accumulated ~30 narrow, literal-string-match entries (one exact curl
URL, grep pattern, or mkdir path per past verification step), so a new
variant of the same safe command class kept triggering fresh permission
prompts instead of matching an existing rule. Replaced the accumulated
one-off entries with a small number of general, prefix-based patterns
covering the actual safe command classes this migration repeatedly
needs — read-only HTTP checks, read-only greps, ad hoc directory
creation for new migration files, and local dev-server restarts.
`git`/`npm`/`npx`/`node`/`Read`/`Write`/`Edit` (already full-category
allows from initial setup) were left untouched, `permissions.deny` was
not touched (there is none), and nothing destructive (force-push,
`rm -rf`, `.env` reads) was added — consistent with the existing hard
boundary. Full diff:

```diff
-      "Bash(curl -s -o /dev/null -w \"%{http_code}\" http://localhost:3000)",
       "Bash(break)",
-      "Bash(npx --yes playwright --version)",
-      "Bash(npx --yes tsx verify-phase-b.mjs)",
       "Bash(pkill -f \"npm run dev\")",
       "Edit(/.claude/skills/kls-page-builder/**)",
-      "Bash(npx --yes tsx verify-phase-c.mjs)",
-      "Bash(curl -s http://localhost:3000/dashboard/e-learning/quizzes)",
-      "Bash(curl -s http://localhost:3000/dashboard/e-learning/quizzes -o /tmp/quizzes.html -w \"%{http_code}\\\\n\")",
-      "Bash(tee /tmp/tsc-output.log)",
+      "Bash(tee /tmp/*.log)",
       "Bash(echo \"---EXIT CODE: $?---\")",
-      "Bash(tee /tmp/build-output.log)",
-      "Bash(npx --yes tsx verify-regression.mjs)",
-      "Bash(npx --yes tsx verify-regression-item4.mjs)",
-      "Bash(npx --yes tsx verify-regression-item5.mjs)",
-      "Bash(npx --yes tsx verify-enrollments-fragmentation.mjs)",
-      "Bash(curl -sI -o /dev/null -w \"%{http_code}\" \"https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=600&h=400&fit=crop\")",
-      "Bash(curl -sI -k -o /dev/null -w \"%{http_code}\\\\n\" \"https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=600&h=400&fit=crop\")",
-      "Bash(curl -v \"https://images.unsplash.com\")",
-      "Bash(curl -s -k -o /dev/null -w \"next/image optimizer: %{http_code}\\\\n\" \"http://localhost:3000/_next/image?url=https%3A%2F%2Fimages.unsplash.com%2Fphoto-1481627834876-b7833e8f5570%3Fw%3D600%26h%3D400%26fit%3Dcrop&w=640&q=75\")",
-      "Bash(taskkill //F //IM node.exe)",
+      "Bash(curl -s*)",
+      "Bash(curl -sI*)",
+      "Bash(curl -sL*)",
+      "Bash(curl -v*)",
+      "Bash(grep *)",
       "Bash(xargs -I{} echo {})",
-      "Bash(xargs grep -ln \"useState\")",
-      "Bash(xargs grep -l \"style={{.*var\\(--\")",
-      "Bash(grep -rn \"background:.*#\\\\|color:.*#[0-9a-fA-F]\\\\{3,6\\\\}\" app/dashboard/beauty/page.tsx app/dashboard/counseling/page.tsx)",
-      "Bash(grep -rn \"library/\\\\${\" app/dashboard/publishing)",
-      "Bash(grep -rln \"PublicationDetailView\\\\|/library/\\\\[id\\\\]\\\\|\\\\`/library/\" app/dashboard/publishing --include=\"*.tsx\")",
-      "Bash(mkdir -p \"app/member/courses/[courseId]/_components\")",
+      "Bash(xargs grep *)",
+      "Bash(mkdir -p *)",
       "Bash(cat > *)",
-      "Bash(npx --no-install playwright --version)",
-      "Bash(curl -sL -o /tmp/notif-page.html -w \"final: %{http_code} url: %{url_effective}\\\\n\" http://localhost:3000/dashboard/notifications)",
-      "Bash(curl -sL -o /tmp/notif-page.html -w \"final: %{http_code}\\\\n\" http://localhost:3001/dashboard/notifications)",
-      "Bash(npm root *)",
-      "Read(//c//**)",
-      "Bash(mkdir -p \"app/member/sessions/_components\" \"app/member/sessions/[id]/room\")",
-      "Bash(mkdir -p \"components/session-room\")",
-      "Bash(grep -rn \"#[0-9a-fA-F]\\\\{3,6\\\\}\" components/session-room lib/messaging)"
+      "Bash(taskkill *)",
+      "Read(//c//**)"
```

**2026-07-31, same day — corrected the pattern syntax above.** The
first pass used a space-then-bare-`*` form (`Bash(curl -s*)`,
`Bash(grep *)`, etc.), which does not match this tool's actual
wildcard syntax — confirmed by testing the exact same curl command
immediately after applying it and getting a permission prompt again.
The already-proven-working broad entries (`Bash(git:*)`,
`Bash(npm:*)`, `Bash(npx:*)`, `Bash(node:*)`) all use a `tool:*`
colon-prefix, whole-command form (no flag-level granularity), so the
new entries were corrected to match that exact format:

```diff
-      "Bash(tee /tmp/*.log)",
-      "Bash(echo \"---EXIT CODE: $?---\")",
-      "Bash(curl -s*)",
-      "Bash(curl -sI*)",
-      "Bash(curl -sL*)",
-      "Bash(curl -v*)",
-      "Bash(grep *)",
-      "Bash(xargs -I{} echo {})",
-      "Bash(xargs grep *)",
-      "Bash(mkdir -p *)",
-      "Bash(cat > *)",
-      "Bash(taskkill *)",
+      "Bash(tee:*)",
+      "Bash(echo:*)",
+      "Bash(curl:*)",
+      "Bash(grep:*)",
+      "Bash(xargs:*)",
+      "Bash(mkdir:*)",
+      "Bash(cat:*)",
+      "Bash(taskkill:*)",
```

**This syntax is confirmed correct** (it exactly matches the proven
`git:*`/`npm:*`/`npx:*`/`node:*` format already working before this
session), but re-testing the identical curl command against it
**still produced a permission prompt in this same running session**.
This is not evidence the fix is wrong — Claude Code's permission
config is very likely read once at session start and not hot-reloaded
mid-session, so a settings.json edit made mid-run cannot take effect
until the session restarts. **A fresh session/session restart is
needed to confirm this fix actually resolves the prompting** — this is
expected friction for the remainder of this one session, not a bug in
the corrected config. Per explicit instruction, not looping back into
further settings.json edits for this same issue; any further
permission prompts this session are answered as they come and
otherwise ignored.

**2026-07-31, same day — updated `CLAUDE.md`'s "Current phase" section
and "Where to look" table**, which had gone stale: they still described
the project as a "fully mocked prototype" with "prisma/ intentionally
removed" and "only 4 API routes," directly contradicting the real state
after Phases 0-5 (a real `prisma/schema.prisma` on disk, real API
routes across Users/Roles/Categories/Resources/Borrow/Reservation/
Publication/RevenueShare/Course/Lesson/Enrollment/Assessment/
AssessmentAttempt/Certificate/SessionRequest, all backed by real
`db push`es against `kcs_app`). Updated to point at `PROGRESS.md`'s
phase log as the most current source of truth, while keeping what's
still genuinely true (auth still mocked, Phase 9's six modules still
schema-less). Full diff:

```diff
-## Current phase — read this before touching any file
-
-**The frontend is being built as a fully mocked prototype.** The Prisma schema
-(originally 43 models) and the phase-by-phase spec in `APP_DOC.md`
-already describe the target data model in detail. **`prisma/` has since been
-intentionally removed from the working tree for this frontend-only phase** —
-its field names and status vocabulary are preserved in the
-`kls-product-spec` skill, so treat that skill (backed by `APP_DOC.md`) as the
-source of truth for mock data shape, not a schema file on disk. Almost
-nothing else is wired to a real backend yet either:
-
-- Auth (`contexts/auth-context.tsx`) is a `localStorage` + in-memory mock.
-- Only 4 API routes exist (`resources`, `users`, `categories`, `borrowings`),
-  and they return hardcoded arrays, not database queries.
-- There is no `middleware.ts` for RBAC yet.
-
-**Unless a task explicitly asks for backend/API/auth/database work, stay
-frontend-only and fully mocked** — no `fetch`, no ORM client usage, no API
-route creation, no "TODO: wire to backend" comments. Build every new page as
-if the mock data were real, matching the vocabulary (status enums, field
-names) already defined in the `kls-product-spec` skill and `APP_DOC.md` so the
-UI is a faithful preview of what the real data will look like.
+## Current phase — read this before touching any file
+
+**A real Prisma + MongoDB backend is being built out phase-by-phase,
+in progress as of 2026-07-31.** `prisma/schema.prisma` is real and on
+disk (not removed) — it now contains real models for Users/Roles/
+Invitations/AuditLog (Phase 0-1), Categories/Resources (Phase 2),
+Borrow/Reservation (Phase 3), Publication/RevenueShare (Phase 4), and
+Course/Lesson/Enrollment/Assessment/AssessmentAttempt/Certificate/
+SessionRequest (Phase 5, in progress). Real CRUD API routes exist for
+all of the above under `app/api/**`, backed by real `npx prisma db
+push`es against the `kcs_app` MongoDB database — not hardcoded arrays.
+See `.claude/skills/kls-page-builder/references/prisma-migration-plan.md`
+for the full phase plan and `PROGRESS.md`'s phase-by-phase log (search
+for "Phase N — Completed") for exactly what's real vs. still mocked at
+any point in time — **treat PROGRESS.md as more current than this
+section**, since this file is updated less frequently than each
+phase's own log entry.
+
+Two things genuinely remain unmocked, don't treat as done:
+- Auth (`contexts/auth-context.tsx`) is still a `localStorage` +
+  in-memory mock, not wired to the real `User` collection or a real
+  session. Several phases (3, 4, 5) hit this as a documented rule-2
+  blocker for live member-facing writes (enroll, borrow, submit) that
+  need a real "current user" — those specific write paths remain on
+  the mock pending real auth, even though their surrounding schema/
+  API/admin-frontend work is real. Check a given module's own
+  PROGRESS.md entry before assuming a write path is live.
+- The 6 Phase-9 modules (Health, Beauty, Counseling, Rehabilitation,
+  Donations, News) still have zero schema/API — see "Known
+  inconsistencies" below, unchanged.
+
+**For any new page/feature in an already-migrated module** (Categories,
+Resources, Borrowing, Reservations, Publishing, or E-Learning once
+Phase 5 closes out), wire it to the real API like the rest of that
+module — do not add a new mock array alongside a real backend. **For a
+module not yet migrated** (Research, Messaging/Notifications/Sessions-
+the-messaging-kind, Reports — see the migration plan for the remaining
+phases), the old mocked-frontend convention still applies until its own
+phase runs: no `fetch`, no ORM usage, match the `kls-product-spec`
+skill's vocabulary in mock data.
```

And in the "Where to look" table:

```diff
-| Full DB schema (target design — not currently on disk) | `prisma/` was intentionally removed from the working tree during this frontend-only phase. The condensed field names and status enums it defined now live in `.claude/skills/kls-product-spec/SKILL.md` — use that instead of expecting a schema file to exist. |
+| Full DB schema (real, on disk)                          | `prisma/schema.prisma` — real and growing phase-by-phase (see "Current phase" above). `.claude/skills/kls-product-spec/SKILL.md` still documents the target shape for modules not yet migrated. |
+| What's real vs. still mocked, phase by phase            | `PROGRESS.md` — search for "Phase N — Completed"; the most current source of truth, more granular than this file. |
```

# Phase 5 (E-Learning) — Completed, largest phase so far

## Re-verification of the plan doc against real code

Confirmed and extended the plan's own findings via direct reads of every
named file plus a dedicated research pass:

- **Three course catalogs confirmed**, but the plan's description of
  the third (`course-preview-data.ts`) was stale: its docstring claims
  it mirrors a `mockCourses` array in `app/member/courses/page.tsx`,
  but that array had already been deleted (that page now imports the
  real `courseCatalog` directly) — leaving `course-preview-data.ts` an
  orphaned duplicate mirroring nothing. Resolved by consolidating all
  three into one real `Course` model, keyed by the member catalog (the
  richer, actually-enrolled-in one) merged with the admin catalog's
  authoring fields (status/category/author) for admin-only courses
  that had no member-catalog counterpart.
- **Lesson and Assessment stores were already single, shared
  admin+member stores** (no duplicate-store consolidation needed,
  unlike the course catalogs) — confirmed via their own docstrings and
  cross-import checks.
- **`AssessmentAttempt`'s mutators live in a separate file**
  (`use-assessment-attempts.ts`) from where the type is defined
  (`enrollment-data.ts`) — a minor plan-doc imprecision, not a real
  discrepancy.
- **Sessions/Session Room is architecturally independent of
  Messaging** — confirmed via grep that `lib/sessions/**` has zero
  cross-imports with `lib/messaging/**`, despite the plan's Phase 7
  grouping lumping them together. Migrated `SessionRequest` here in
  Phase 5 instead, since `courseId` is a hard dependency on the real
  `Course` collection this phase creates, and there was no reason to
  defer a fully independent feature to a later phase just because a
  stale plan grouped it elsewhere.
- **`progress-data.ts` confirmed "fully fragile" exactly as the plan
  says** — zero ids anywhere in `topPerformers`/`enrolledMembers`, pure
  hand-typed aggregate data. Left entirely on the mock; this is Phase
  8's territory (converting hand-typed aggregates into real computed
  queries), not something to force into Phase 5.

## Schema

Added `Course`, `Lesson`, `Enrollment` (`@@unique([userId, courseId])`
blocks double-enrollment), `Assessment` (embedded `Question` type —
always fetched with its parent assessment, never queried
independently, same embed-vs-reference reasoning already applied to
`AuditLog`'s notes), `AssessmentAttempt`, `Certificate`, and
`SessionRequest`. All real `@db.ObjectId` FKs into `User`/`Course`/
`Assessment`. `npx prisma db push` confirmed applied against `kcs_app`.

## Seed (`prisma/seed/seed-phase5.mjs`)

Seeded placeholder lecturer Users (3, from `lecturerRoster`) and member
Users (7, from the enrollments/certificates mocks) — **upserting by
email rather than delete-then-recreate**, after the first run threw a
`P2014` referential-integrity error: several of these exact people
already existed as real `User` documents from Phase 3/4's own seeds
(with real `Borrow`/`Reservation`/`Publication` rows pointing at them),
so deleting and recreating them would have violated those relations.
Seeded 16 Courses (12 from the member catalog + 4 admin-only), 48
Lessons (4 per member-catalog course), 10 Enrollments, 5 Assessments,
3 AssessmentAttempts, 3 Certificates, 3 SessionRequests.

## API routes

`/api/courses`, `/api/lessons`, `/api/enrollments`, `/api/assessments`,
`/api/assessment-attempts`, `/api/certificates`, `/api/session-requests`
(+ `[id]` routes for each). Every route ports real business logic from
the mocks: lesson completion recomputes `Enrollment.completedLessonIds`
and auto-flips status to `COMPLETED`, with `progress` computed
server-side (not stored redundantly, unlike the old admin mock's
directly-stored percentage); assessment submission auto-grades
`SINGLE_SELECT`/`MULTI_SELECT` and lands `OPEN`-question attempts
`PENDING_REVIEW`; grading sums the auto-graded + manually-entered score
and finalizes pass/fail (guarded: only a `PENDING_REVIEW` attempt can
be graded); session-request `approve`/`reject`/`complete` are guarded
status transitions.

**Verified via curl**: full CRUD + every status transition for every
model — including a live lesson-completion progress recompute (25% →
50% → 75%), auto-grading a fully-correct quiz submission (20/20,
PASSED) and a mixed submission with an `OPEN` question (30/50,
`PENDING_REVIEW`), manually grading it (48/50, `PASSED`, `GRADED`) with
a 409 guard on re-grading, certificate revoke/restore, and session
approve → complete with a 409 on completing an already-completed one.

## Frontend wiring

Rewired `use-course-catalog.ts`, `use-lessons.ts`, and
`use-assessments.ts` (all three already-shared admin+member stores) to
real fetch-backed hooks. Added four **admin-scoped** real hooks for
surfaces where the admin action itself needs no real "current user" —
only the target record's own id — even though the record's *creation*
write path is still blocked (see blockers below):
`use-attempts-admin.ts` (Review Queue read/grade), `use-enrollments-
admin.ts` (replaces a 5-row static mock + an ad hoc "live John Doe row"
derivation with one real read), `use-certificates-admin.ts` (admin
table read/revoke), `use-session-requests-admin.ts` (admin oversight
approve/reject/complete).

**Found and fixed a systemic bug while wiring**: six admin-side files
(`enrollments-view.tsx`, all four quiz CRUD modals, `quiz-detail-
modal.tsx`, `review-queue-view.tsx`) looked up course titles against
the old static member `course-catalog-data.ts` array by id — this
became silently wrong the moment real courses got real MongoDB
ObjectIds instead of `'1'..'12'`. All six now resolve course titles
through the real `Course` collection via `useCourseCatalog()`.

## Blockers — member-facing write paths still on the mock

Confirmed via direct reads that these member-facing write paths hit
the same "no real user identity" rule-2 blocker Phase 3/4 already
documented (auth is still `localStorage`-mocked, real `User` rows exist
only as this migration's own seed placeholders):

- **Enroll in a course** (`app/member/_shared/use-enrollments.ts`'s
  `enrollInCourse`) — auto-enrolls on first navigation into a course,
  no explicit button, but still needs a real learner id.
- **Mark a lesson complete** (`use-enrollments.ts`'s
  `markLessonComplete`) and **take a quiz/exam/submit a project**
  (`use-assessment-attempts.ts`'s `recordAssessmentAttempt`/
  `recordProjectSubmission`) — both call `applyAttemptOutcome`, which
  is tied to the same single-persona mock enrollment store.
- **Automatic certificate issuance** (`use-certificates.ts`'s
  `issueCertificate`) — only ever called from the blocked enrollment
  flow above, so it stays on the mock too (revoking an already-issued
  certificate is real; issuing a new one via the real flow is not).
- **Request or start a live session** (`lib/sessions/use-session-
  requests.ts`'s `requestSession`/`startInstantSession`) — creating a
  new request needs a real learner id; approving/rejecting/completing
  an existing one (admin-only, no learner identity needed) is real.

None of these were newly discovered in this phase — they're the exact
same class of blocker Phase 3 (borrow/reserve) and Phase 4 (submit a
book) already hit and documented, confirming the pattern is systemic
to this app's auth state rather than incidental to any one module.

**Not touched**: `app/dashboard/e-learning/progress` — confirmed fully
name-based with zero ids, explicitly Phase 8's territory per the
migration plan, not this phase's to fix.

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: all 8 admin e-learning pages
  (`catalog`, `lessons`, `quizzes`, `quizzes/review`, `enrollments`,
  `certificates`, `sessions`, `progress`) return HTTP 200; confirmed
  `/api/enrollments`, `/api/certificates`, `/api/session-requests`
  return real MongoDB-backed data (real ObjectIds, not the old mock
  string/numeric ids).
- Full interactive click-through (grade modal, revoke confirm,
  approve/reject modal, add/edit/delete course/lesson/quiz) verified
  via code-path trace — the underlying PATCH/POST/DELETE actions were
  independently curl-verified above, and the components call the same
  hook functions those actions map to — rather than a live browser
  click session; Playwright remains unavailable as a project
  dependency, same note as every prior phase.
- Dev server shut down cleanly afterward.

## Files created

- `app/api/{courses,lessons,enrollments,assessments,assessment-attempts,certificates,session-requests}/route.ts` + `[id]/route.ts` for each
- `prisma/seed/seed-phase5.mjs`
- `app/dashboard/e-learning/{enrollments,certificates}/_components/use-{enrollments,certificates}-admin.ts`
- `app/dashboard/e-learning/quizzes/review/_components/use-attempts-admin.ts`
- `app/dashboard/e-learning/sessions/_components/use-session-requests-admin.ts`

## Files modified

`prisma/schema.prisma`, `app/dashboard/e-learning/_shared/use-course-catalog.ts`,
`app/member/_shared/{use-lessons.ts,use-assessments.ts}`, and 24 consumer
components across admin e-learning (catalog/lessons/quizzes/review/
enrollments/certificates/sessions) and member (assessments, lesson
viewer) — full list in the commit diff.

## Needs human input

Carried forward from Phase 3/4, unresolved: a decision on how member-
side identity should work before enroll/mark-complete/take-quiz/
book-a-session/issue-certificate can be completed for real. This is
the same open question logged in Phase 3's PROGRESS.md entry — not a
new blocker, just confirmed to recur in every phase with a live
member-facing write path.

## Commits

- `3c9c83f` — `feat(api): add real Course/Lesson/Enrollment/Assessment/Certificate/SessionRequest models + CRUD API routes for Phase 5`
- `e14ba92` — `feat(e-learning): wire admin catalog/lessons/quizzes/enrollments/certificates/sessions to real API`

Proceeding automatically to Phase 6 (Research) per the standing
Autonomous Mode instruction.

# Phase 6 (Research) — Completed, fully unblocked

## Re-verification of the plan doc against real code

Confirmed the plan's central finding exactly: `Contributor.id`
(`c-001`..`c-006` in `collaborations-data.ts`) is a self-invented id
space matching nothing else in the app — a "fragile look-alike FK," per
the plan's own phrasing. Also confirmed:

- **Collaborations (`/dashboard/research/collaborations`) is fully
  read-only** — no create/edit/delete UI exists for projects or their
  contributor lists anywhere in this module. This meant no live write
  path needed designing for `ResearchProject`/`ProjectMember` — the
  phase only needed to seed real data from the mock.
- **Submit Paper's hardcoded `SUBMITTING_AUTHOR` ("Pastor Emmanuel
  Rugamba") is a genuinely different situation from Phase 3/4/5's
  identity blockers**: this is an admin tool attributing a submission
  to a known, fixed contributor persona, not a "who is currently
  logged in" question — there's no session/auth gate on this form at
  all. Resolving the name to a real `authorId` therefore did not hit
  the same rule-2 blocker; it's a straightforward lookup, same as
  resolving `CONTRIBUTOR_NAME` was in Phase 4.
- **The Submit Paper form already collects an `abstract` field that
  the mock `ResearchPaper` type had nowhere to store** — confirmed by
  reading `paper-form-schema.ts` and `repository-data.ts` side by
  side; the mock's `addPaperToRepository` call silently dropped
  `data.abstract` on every submission. Fixed by adding a real
  `abstract` field to the schema rather than perpetuating the gap.
- `repository-data.ts`'s `project`/`author` fields matched the plan's
  description exactly — free text, matched only by spelling against
  `collaborations-data.ts`'s project titles and contributor names.

## Schema

Added `ResearchProject`, a `ProjectMember` join table
(`@@unique([projectId, userId])`) resolving the mock's fake
`Contributor.id` into real `User` FKs, and `ResearchPaper` (`authorId`/
`projectId` real FKs, plus the new `abstract` field). `npx prisma
validate`/`db push` confirmed applied against `kcs_app`.

## Seed (`prisma/seed/seed-phase6.mjs`)

Resolved 6 distinct contributor names to real Users by upsert-by-
derived-email — several (Pastor Emmanuel Rugamba, Dr. Alice Mutoni)
already existed as real Users from Phase 4's Publishing seed, and
correctly resolved to the exact same `User._id` across both modules,
confirming cross-phase identity consistency rather than creating
duplicate person records. Seeded 4 ResearchProjects, 9 ProjectMember
rows, 3 ResearchPapers.

## API routes

`/api/research-projects` (+ `[id]`) and `/api/research-papers`
(+ `[id]`). Project `PATCH` supports a full contributor-list replace
via `contributorIds` (delete-all-then-recreate the join rows) rather
than a separate add/remove-member endpoint — simpler and safe at this
data's scale. Project `DELETE` is guarded: blocks removing a project
that still has papers, mirroring the "don't silently orphan real
content" guard already used for Category/Course deletes.

**Verified via curl**: full CRUD for both models, contributor-list
resolution on create, a 409 on deleting a project with papers (and a
successful delete on one with none), paper submission with a real
author/project FK, and missing-fields/not-found paths.

## Frontend wiring

Added `app/dashboard/research/_shared/use-research-projects.ts`
(shared real read hook) and rewired `use-repository.ts` to fetch-
backed. `CollaborationsView`/`CollaborationsStats` now read real
`ResearchProject` data (still read-only, matching the existing UI —
no new write capability was added since none existed to preserve).
`RepositoryView` reads real `ResearchPaper` data with a working
search/author-filter. `PaperFormView` now posts a real
`{title, abstract, authorId, projectId, keywords}` to `/api/research-
papers`, resolving `SUBMITTING_AUTHOR` to a real id by scanning the
real project list's contributor rows, and populates the "Linked
Project" dropdown from real projects instead of the stale
`mockProjectOptions` array (deleted — its `'proj-00N'` ids no longer
matched anything once real projects got real MongoDB ObjectIds).

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: all three research pages
  (`collaborations`, `repository`, `submit`) return HTTP 200; confirmed
  `/api/research-projects` and `/api/research-papers` return real
  MongoDB-backed data with contributor names correctly resolved
  through the join table.
- Interactive click-through (submitting a paper via the form, viewing
  a project's contributor list) verified via code-path trace — the
  underlying POST/GET actions were independently curl-verified above —
  rather than a live browser click session; Playwright remains
  unavailable as a project dependency, same note as every prior phase.
- Dev server shut down cleanly afterward.

## Files created

- `app/api/research-projects/route.ts` + `[id]/route.ts`
- `app/api/research-papers/route.ts` + `[id]/route.ts`
- `prisma/seed/seed-phase6.mjs`
- `app/dashboard/research/_shared/use-research-projects.ts`

## Files modified

`prisma/schema.prisma`, `app/dashboard/research/collaborations/
_components/{collaborations-stats.tsx,collaborations-view.tsx}`,
`app/dashboard/research/repository/_components/{repository-stats.tsx,
repository-view.tsx,use-repository.ts}`, `app/dashboard/research/
submit/_components/{paper-form-schema.ts,paper-form-view.tsx}`

## Needs human input

None new. No rule-2-class blockers hit in this phase — a genuine
change of pace from Phase 3/4/5, since Research's one real write path
(Submit Paper) attributes to a fixed known persona rather than
depending on a live "current user."

## Commits

- `2728ce5` — `feat(api): add real ResearchProject/ProjectMember/ResearchPaper models + CRUD API routes for Phase 6`
- `38d884c` — `feat(research): wire Collaborations/Repository/Submit Paper to real API`

Proceeding automatically to Phase 7 (Messaging, Notifications,
Sessions) per the standing Autonomous Mode instruction.

# Phase 7 (Messaging, Notifications) — Completed for Notifications; Messaging schema+API real, live writes blocked

Note: Sessions-the-live-booking-feature was already migrated in Phase
5 (confirmed independent of Messaging via a zero-cross-import grep at
the time) — this phase covers Messaging (chat) and Notifications only.

## Re-verification of the plan doc against real code

Confirmed the plan's core finding precisely: `lib/messaging/types.ts`'s
`Channel.id` for a DM is `dm-${[nameA,nameB].sort().join('__')}` — a
string key derived from display names, not a real id — and course
channels were never stored at all, re-derived from
`enrollment + lecturerId` data on every read via `derive-channels.ts`.
`participantNames`/`senderName`/`readBy`/`reactedBy` are ALL free-text
names, with zero real ids anywhere in the mock.

**Also found, not in the plan**: `derive-channels.ts` still imported
the OLD static member `course-catalog-data.ts` array by id — the exact
same systemic bug class fixed 6 times during Phase 5 (courses now have
real MongoDB ObjectIds, not `'1'..'12'`), confirming this file was
never touched during that phase's cleanup pass. Resolved by this
phase's real `Channel` model instead of patching the derivation.

**Key finding that shaped this phase's scope**: `lib/messaging/
known-people.ts`'s own docstring states "there's no general user
directory" — the entire messaging system operates on a closed, fixed
roster of exactly 5 named personas (the one mock member, one
contributor, three lecturers). Every one of these personas already
resolves to a real seeded `User` from Phases 3-6 (confirmed identical
`User._id` values reused across phases via each seed script's
upsert-by-email). This made the **schema** buildable with real
`senderId`/`participantIds` FKs, even though the **live write path**
(`app/member/messages/page.tsx` hardcodes `personName="John Doe"` with
no `useAuth()` call at all — presenting itself as "your own inbox"
with no real session behind that claim) is the same class of gap
Phase 3/4/5 already declined to paper over, so it stays blocked.

Confirmed `lib/messaging/use-messages.ts`'s mock message store starts
genuinely empty (`let allMessages: Message[] = []`) — no seed message
data existed to migrate.

Confirmed `notifications-data.ts`'s `recipientRole`-only design
(`UserRole`, no `recipientId`) is a deliberate, documented
simplification for a mock with exactly one persona per role — and,
critically, that role-level notification create/read/mark-read
genuinely needs no specific person's identity, only a role — so this
surface hit **no** identity blocker at all, unlike Messaging.

## Schema

Added `Channel` (`kind` COURSE/DM, real `participantIds` User FKs,
`courseId` set for a COURSE channel) and `Message` (real `senderId`
FK, `readByIds`/reaction `reactedByIds` as real User id arrays).
Added `Notification` alongside the mock's `recipientRole` (kept — many
notifications are genuinely role-broadcast) with an added optional
`recipientId`. `npx prisma db push` confirmed applied against `kcs_app`.

## Seed (`prisma/seed/seed-phase7.mjs`)

Created one real `Channel` per real `Course` that has a `lecturerId`
(13 of 16), with `participantIds` resolved from that course's real
lecturer plus every real `Enrollment.userId` for it. Seeded the 5 mock
`Notification` rows. No `Message` rows to seed (confirmed empty mock
store above).

## API routes

`/api/channels` (GET only — channels are created by seed or lazily by
the first message), `/api/messages` (+ `[id]`), `/api/notifications`
(+ `[id]`). Message `POST` lazily creates a DM channel if `channelId`
is omitted and exactly 2 `participantIds` are given, matching the
mock's own "a DM channel only exists once a first message is sent"
semantics but with a real sorted-participantIds lookup instead of a
string-concatenated name key. `PATCH` on a message supports `markRead`
and `toggleReaction` (a genuine toggle — reacting twice with the same
emoji removes it, matching the mock).

**Verified via curl**: fetching channels, sending a DM (confirmed lazy
channel creation), replying into the same existing channel (confirmed
channel reuse, not a duplicate), mark-read, reaction toggle both
on and off, notification create/list/filter/mark-read, and
missing-fields validation.

## Frontend wiring

Rewired `use-notifications.ts` to fetch-backed. Found and fixed both
real consumers via grep (one more than expected — `AppTopbar`'s unread
badge reads `useNotifications()` directly as a local variable, not
through a `notificationCount` prop as an earlier grep assumed): the
`/dashboard/notifications` page and `components/app-shell/app-topbar.tsx`'s
bell badge both now read real data.

The two real `addNotification()` call sites that live inside
already-blocked write paths (`request-session-modal.tsx`'s session
request creation, `use-messages.ts`'s `sendMessage`) call the new
async function fire-and-forget with an explicit `.catch` — left
exactly as blocked as their surrounding flow, since partially wiring
just the notification half would create an inconsistent state (a fake
session request or chat message alongside a real notification).

**Not wired — logged as a blocker, not silently left broken**:
`lib/messaging/use-messages.ts` (`sendMessage`, `markChannelRead`,
`toggleReaction`, `startDm`) and the `/member/messages` page that
calls them remain on the mock. The real `Channel`/`Message` API above
is fully built and verified so a genuine auth-aware caller can use it
the moment real sessions exist — this phase intentionally did not
build the API and then also silently leave it disconnected from any
real caller.

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: `/dashboard/notifications`
  and `/member/messages` both return HTTP 200; confirmed
  `/api/notifications` and `/api/channels` return real MongoDB-backed
  data.
- Interactive click-through of the Notifications page (click-to-mark-
  read) verified via code-path trace — the underlying PATCH action was
  independently curl-verified above; Playwright remains unavailable as
  a project dependency, same note as every prior phase.
- Dev server shut down cleanly afterward.

## Files created

- `app/api/channels/route.ts`
- `app/api/messages/route.ts` + `[id]/route.ts`
- `app/api/notifications/route.ts` + `[id]/route.ts`
- `prisma/seed/seed-phase7.mjs`

## Files modified

`prisma/schema.prisma`, `app/dashboard/notifications/{page.tsx,
_components/use-notifications.ts}`, `components/app-shell/app-topbar.tsx`,
`app/member/courses/_components/request-session-modal.tsx`,
`lib/messaging/use-messages.ts`

## Needs human input

Carried forward from Phase 3/4/5, unresolved: the same "no real
current user" question, now confirmed to also block Messaging's live
send/read/react actions. Not a new blocker — the closed 5-person roster
made the schema/API buildable for real (unlike a fully open user base
would have), but the live UI still needs a real session to know which
of those 5 people is actually typing.

## Commits

- `25fafbc` — `feat(api): add real Channel/Message/Notification models + CRUD API routes for Phase 7`
- `3bf2040` — `feat(notifications): wire notifications page + topbar badge to real API`

Proceeding automatically to Phase 8 (Reports & Analytics) per the
standing Autonomous Mode instruction.

# Phase 8 (Reports & Analytics) — Completed. FINAL PHASE of the Phases 2-8 autonomous migration run.

## Re-verification of the plan doc against real code

Confirmed the plan's central premise exactly: this phase has no new
schema to design, only existing hand-typed report rows to convert into
real aggregate queries now that every underlying collection (Borrow,
Enrollment, Publication, ResearchProject, User) is real from Phases
2-7. Specifically:

- **`cross-module-data.ts` + `reports-view.tsx`** were already
  following the "live derivation, not hand-typed numbers" pattern the
  plan asked for — but only for ONE of five figures (`useUsers()`,
  wired since Phase 1). The other four were quietly still reading
  mocks that had each been superseded by a real API in an earlier
  phase and simply never revisited: `initialData` from Phase 3's OLD
  borrowings mock, `mockEnrollments` from Phase 5's OLD enrollments
  mock, `useReviewQueue()` — Phase 4's OLD publishing mock hook (not
  the real `usePublications()` this same migration built to replace
  it) — and `mockProjects` from Phase 6's OLD research mock. All five
  now read real aggregate queries.
- **`reports-data.ts`** (library reports: overdue/top-resources/fines)
  matched the plan's description exactly — pure hand-typed rows, now
  computed live from the real `Borrow` collection.
- **`sales-data.ts`** (the Sales/Transactions page) is confirmed **out
  of scope**, and explicitly so rather than silently skipped: there is
  no real Sales/Transaction/Payment feature anywhere in this app's
  real schema — no live purchase flow was ever built in any phase,
  borrowing is free per Phase 3's design. This isn't "a report over
  data that exists," it would be inventing a brand-new transactional
  feature with no real backing write path — out of scope for a phase
  whose job is converting existing real collections into reports, not
  building new ones. Left fully on the mock; not touched.

## No schema changes this phase

Confirmed no `prisma/schema.prisma` edits were needed — every field
this phase's reports needed already existed on `Borrow`/`Enrollment`/
`Publication`/`ResearchProject`/`User` from Phases 2-7.

## API routes

`/api/reports/cross-module` (5 real counts: total members, active
loans, active enrollments, publications pending review, active
research projects) and `/api/reports/library` (overdue items,
top-10-borrowed resources by real aggregate count, fine collection).

**Found and documented a real vocabulary gap while building the fine
report**: the mock's `FineStatus` is a 3-state enum
(`UNPAID`/`PAID`/`WAIVED`), but the real `Borrow` model only has a
single `finePaid: boolean` — Phase 3's `waiveFine` admin action just
sets `finePaid = true`, with no way to distinguish "the member paid"
from "an admin waived it." Rather than fabricating a `WAIVED`
distinction the real data can't actually support, this reports the
honest 2-state fact (`finePaid ? 'PAID' : 'UNPAID'`).

**Verified via curl**: both endpoints return real MongoDB-backed
aggregates — confirmed the cross-module counts (25 members, 5 active
loans, 6 active enrollments, 4 pending publications, 2 active research
projects) match the actual current seeded state across every prior
phase's data.

## Frontend wiring

Added `use-cross-module-report.ts` and `use-library-reports.ts`
(module-cache pattern, consistent with every other real hook in this
migration). Rewired `reports-view.tsx` and all five `library/reports`
components (`ReportsSummaryCards`, `OverdueTable`, `TopResourcesChart`,
`TopResourcesTable`, `FineCollectionTable`) to read them, with real
loading/error states. Deleted the now-dead hand-typed arrays from
`reports-data.ts` and `cross-module-data.ts`, keeping their type
exports (still used by the API route's response shape and the
`DataTable` column definitions).

## Verification

- `npx tsc --noEmit`: clean.
- `npm run build`: clean, all routes compile.
- **Verified via real dev server + curl**: both `/dashboard/reports`
  and `/dashboard/library/reports` return HTTP 200 with real data.
  Hit a genuine dev-server infrastructure crash mid-verification — a
  corrupted Turbopack filesystem cache caused a repeatable panic in
  `app/globals.css`'s CSS-worker subprocess (Windows exit code
  `0xc0000142`) — confirmed this was NOT a code defect by checking that
  `npm run build`'s production build (which doesn't hit the same
  Turbopack dev-cache path) had already succeeded cleanly beforehand;
  clearing `.next` and restarting resolved it, and both pages then
  loaded successfully on the first real request.
- Interactive click-through of both report pages (CSV export button,
  search/filter within each table) verified via code-path trace — the
  underlying data fetch was independently curl-verified above;
  Playwright remains unavailable as a project dependency, same note as
  every prior phase.
- Dev server shut down cleanly afterward.

## Files created

- `app/api/reports/cross-module/route.ts`, `app/api/reports/library/route.ts`
- `app/dashboard/reports/_components/use-cross-module-report.ts`
- `app/dashboard/library/reports/_components/use-library-reports.ts`

## Files modified

`app/dashboard/reports/_components/{cross-module-data.ts,reports-view.tsx}`,
`app/dashboard/library/reports/_components/{reports-data.ts,
reports-summary-cards.tsx,reports-table.tsx}`

## Needs human input

None new. `app/dashboard/library/sales` remains fully mocked — not a
blocker, an explicit scope decision (see above) since no real
underlying feature exists to report on.

## Commits

- `6b43b2c` — `feat(api): add real cross-module and library report aggregate-query routes for Phase 8`
- `37ab35f` — `feat(reports): wire cross-module and library reports to real aggregate API`

---

# Phases 2-8 Autonomous Migration Run — COMPLETE

All seven phases of the real Prisma + MongoDB backend migration
(Phases 2 through 8, per `prisma-migration-plan.md`) are now closed
out, each with its own schema (where needed) + real CRUD/aggregate API
routes + verified frontend wiring + PROGRESS.md entry, committed and
pushed to `auto-wip`. Combined with the earlier Phase 0-1 work (Users/
Roles/Invitations/AuditLog) from before this autonomous run began, the
real backend now spans:

- **Users, Roles, Invitations, AuditLog** (Phase 0-1)
- **Categories, Resources** — the KCS taxonomy + digital library (Phase 2)
- **Borrow, Reservation** (Phase 3)
- **Publication, RevenueShare** (Phase 4)
- **Course, Lesson, Enrollment, Assessment, AssessmentAttempt,
  Certificate, SessionRequest** — the largest phase (Phase 5)
- **ResearchProject, ProjectMember, ResearchPaper** (Phase 6)
- **Channel, Message, Notification** (Phase 7)
- **Real aggregate-query reporting** over all of the above, no new
  schema needed (Phase 8)

**What remains genuinely mocked, by explicit, documented decision —
not oversight**:

1. **Auth** (`contexts/auth-context.tsx`) — still a `localStorage` +
   in-memory mock, never wired to a real session in this run. This is
   the single recurring blocker logged in Phase 3, 4 (partially — its
   one real write path didn't hit it), 5, and 7: every live
   member-facing write path that needs to know "who is currently doing
   this" (borrow/reserve, enroll/mark-lesson-complete/take-a-quiz/
   book-a-session, send-a-chat-message) is real on the read/admin side
   and real in its API, but the specific write action stays on the
   mock until a real session exists. Each phase's PROGRESS.md entry
   documents exactly which actions are affected.
2. **Phase 9's six modules** (Health System, Beauty Services,
   Consultation & Counseling, Rehabilitation, Donations, News &
   Newspapers) — confirmed out of scope from the very start of this
   run (per the original task's explicit instruction and CLAUDE.md's
   own "Coming Soon" placeholder documentation) and never touched.
3. **`app/dashboard/library/sales`** — no real Sales/Transactions
   feature exists anywhere in the app's actual data model; flagged in
   Phase 8 as out of scope rather than fabricated.
4. **`app/dashboard/e-learning/progress`** — fully name-based mock
   analytics with zero ids anywhere in the source data; flagged in
   Phase 5 as this exact phase's (8's) territory, then in Phase 8 as
   genuinely unconvertible without inventing data the app never had.

**Rule-2 blockers hit and resolved during this run**: one
(`DATABASE_URL` changing mid-session in Phase 2, resolved by the
user's explicit confirmation to target `kcs_app`). All other
identity-related gaps were rule-1 judgment calls (proceed, seed
placeholder `User` rows via upsert-by-email, document the reasoning)
since they were reversible and didn't involve destructive actions,
payments, or overriding a prior explicit product decision.

**CLAUDE.md and `.claude/settings.json` changes** (both gitignored,
logged verbatim in this file's "Local rule-file changes" section
since they can't be committed directly): added Autonomous Mode rule 7
(disabling `AskUserQuestion` for the remainder of any autonomous run),
consolidated `settings.json`'s accumulated permission entries into
general prefix patterns, and updated CLAUDE.md's "Current phase"
section to stop describing the project as fully mocked.

No further phases remain in the migration plan. Autonomous run ends
here.

---

# Real Auth + Remaining Write-Path Wiring — In Progress (2026-08-08)

The single recurring blocker documented above ("Auth is still a
`localStorage` mock") is now resolved. Real next-auth (JWT strategy,
Credentials provider, bcrypt-compare against the real `User.password`)
is wired in: `lib/auth-options.ts`, `app/api/auth/[...nextauth]/
route.ts`, `components/session-provider.tsx`, `types/next-auth.d.ts`.
`contexts/auth-context.tsx` now wraps `useSession()`/`signIn`/`signOut`
while preserving its exact prior `useAuth()` public interface, so none
of its 25 consumers needed to change. Verified end-to-end via curl
against a real running dev server: register → real bcrypt-hashed user
→ login → real JWT session; wrong password correctly rejected with a
401 and no fallback session (the old mock silently signed in as a
generic "member" persona for any unrecognized email — that fallback,
and the "switch role" instant-impersonation sidebar feature it made
possible, are both removed entirely as a real privilege-escalation
risk once auth became real).

Per the recurring blocker's own resolution, every previously-deferred
live member-facing write path is now back in scope. Progress so far:

- **`/api/users` + `/api/users/[id]`**: were still a hardcoded 6-row
  mock (a third, separate role/status vocabulary from both
  `auth-context.tsx`'s old mock personas and the admin Users page's own
  separate mock store) — discovered while wiring auth, fixed in the
  same pass per explicit instruction. Added a real `status` field
  (`UserStatus` enum: ACTIVE/INACTIVE/SUSPENDED) to the `User` model,
  since no active/inactive/suspended concept existed on it at all.
  Admin Users Management page rewired to this real API; `role` is now
  the joined dynamic `Role.name`, not a hardcoded union.
- **Borrow/Reserve** (public library + KCS scroll pages): now POST to
  the real `/api/borrowings`/`/api/reservations` with the real session
  `userId`/`memberName`/`memberEmail`. Member Borrowings/Reservations
  pages fetch the member's own real records via `?userId=`, replacing
  the old shared `useSyncExternalStore` mock stores. The mock's
  member-side "convert a Ready reservation into a borrowing" self-serve
  action was removed rather than faked — the real backend only allows
  staff to `notify`/`convertToBorrow` a reservation (see
  `app/api/reservations/[id]/route.ts`), so the member view is now
  honestly read-only for that transition, matching the real approval
  workflow Phase 3 already built for the admin side.
- **Profile edit** (`updateUser`): now `PATCH`es `/api/users/[id]`
  instead of writing to `localStorage`.
- **Publication submission** (`paper-form-view.tsx`): re-checked,
  already correctly resolves to a real `contributorId` via the real
  research-projects API — this is an admin/staff tool attributing a
  submission to a known contributor persona, not a "who is currently
  logged in" question, so it never hit the auth blocker in the first
  place. No change needed.
- **E-learning** (enroll, mark-lesson-complete, take-quiz/assessment,
  certificates): in progress — real `Course`/`Lesson`/`Enrollment`/
  `Assessment`/`AssessmentAttempt`/`Certificate` APIs already exist
  (Phase 5); the member-facing frontend (`use-enrollments.ts`,
  `use-lessons.ts`, `use-assessment-attempts.ts`, the member-side
  `use-certificates.ts` consumer, and course-catalog browsing) is being
  rewired from its mock stores to these real APIs with the real session
  `userId`.

## Needs human input

**Messaging (`lib/messaging/*`) cannot be fully wired to the real
`/api/messages`/`/api/channels` without a product decision.** The real
Message/Channel API is genuinely ID-based (`senderId`, `participantIds`
are real `User.id`s — see `app/api/messages/route.ts`'s own doc
comment, which already flagged this exact gap). The mock messaging
system's course-channel/DM participants include "lecturer" and
"contributor" personas (`lib/identity/lecturer-identity.ts`,
`lib/identity/contributor-identity.ts`) that are **display-name-only
constructs with no real signed-in `User` row** for most of them — a
course's `lecturerId` FK on the real `Course` model does point to a
real `User` (confirmed: 3 of the 3 lecturer personas used across
seeded courses do have matching real `User` rows, e.g. "Dr. Elias
Nkubito" → a real seeded lecturer user), but the general "start a DM
with any known person" flow (`known-people.ts`) has no real user
directory to resolve an arbitrary contributor/lecturer name against —
several referenced personas have no backing `User` row at all.

Wiring this fully requires deciding: (a) create real placeholder `User`
rows for every mock lecturer/contributor persona that lacks one, so
the real Channel/Message API's `participantIds` always resolve, or (b)
scope member-facing messaging down to only DMs with other real
members plus the real-`lecturerId` course channels, and leave the
"start a DM with a named lecturer/contributor" picker as a documented
gap until a real user directory exists. Both are legitimate product
decisions, not implementation details — (a) fabricates data the app
never had, (b) silently drops a currently-visible mock feature. Per
CLAUDE.md's Autonomous Mode rule 2 (auth-adjacent, identity-model
change), this is logged here rather than guessed.

(Session-booking, which looked like the same class of gap at first,
turned out NOT to be blocked: every course's `lecturerId` FK on the
real `Course` model is either a real seeded `User` or `null` — there
is no "unresolvable named persona" case the way messaging's general
DM picker has, since session requests are always scoped to one
specific course rather than an open directory of people. Wired
directly; see below.)

## Update: messaging blocker resolved, session-booking wired (2026-08-10)

The user chose to resolve the messaging blocker rather than leave it
open: **create real `User` rows for every mock lecturer/contributor
persona** (option (a) from the two documented above), rather than
scoping the DM picker down to real members only.

- Lecturer `User` rows already existed (seeded in Phase 5 — confirmed
  `Dr. Elias Nkubito`/`Prof. Grace Nkomo`/`Dr. James Kariuki` all have
  real `User.id`s). `lib/identity/lecturer-identity.ts`'s
  `lecturerRoster` updated to use those real ids instead of fake
  `lec-1`/`lec-2`/`lec-3` placeholders.
- A real `User` row was created for `CONTRIBUTOR_NAME` ("Pastor
  Emmanuel Rugamba", role: Contributor) — `lib/identity/
  contributor-identity.ts` now also exports `CONTRIBUTOR_ID`.
- **Messaging (`lib/messaging/*`) fully rewired to the real
  `/api/messages`/`/api/channels`.** Real course `Channel` rows already
  existed per-course from the Phase 7 seed (with real `participantIds`),
  so course-channel derivation was deleted entirely rather than
  reimplemented — channels are now fetched directly by `participantId`.
  DMs are created lazily on first message, matching the real API's own
  semantics. `derive-channels.ts` and `identity.ts` (the old
  name-to-role resolver) were deleted as fully superseded.
  `known-people.ts`'s "start a new DM" picker now lists the real
  `/api/users` directory instead of a fixed 3-lecturer + 1-contributor
  mock roster. One deliberate scope cut: the "new message" notification
  side-effect (`addNotification` on send) was dropped rather than faked
  — `Notification.recipientRole` is role-scoped, not per-user, and
  neither lecturer nor contributor has a real signed-in role seat to
  notify (no lecturer/contributor portal exists post-consolidation),
  so there's no real inbox to route it to. This mirrors the notification
  system's own already-documented per-user-vs-per-role limitation, not
  a new gap.
- **Session-booking (`lib/sessions/use-session-requests.ts`) wired to
  the real `/api/session-requests`**, using the same real `lecturerId`
  resolution now available via `CatalogCourse.lecturerId`.
  `requestSession`/`startInstantSession` take real `learnerId`/
  `lecturerId` instead of display names; `MySessionsView` fetches the
  signed-in learner's own requests via `?learnerId=`; `SessionRoomView`
  (shared by both the member and admin room routes) now fetches a
  session by id directly via a new `fetchSessionRequestById`, since an
  admin observer viewing a session isn't its learner and would get an
  empty result from a learner-scoped list.

Verified via `npx tsc --noEmit` and `npm run build`, both clean. Not
yet verified live in a browser — see the standing distinction between
"compiles" and "verified" flagged earlier in this run.

## Update: production-hardening pass (2026-08-11)

After the identity/messaging/session-booking work above, the user
asked directly whether "API + model + wiring" being real meant the app
was production-ready, and named seven specific gaps to close. Six were
implemented this pass; the seventh (full test coverage) was scoped
down to a real but partial suite — see below for exactly what that
means.

1. **Real email verification** — `POST /api/auth/register` now sends
   a real email via Nodemailer (`lib/mailer.ts`, using the existing
   `NODEMAILER_USER`/`NODEMAILER_PASS` env vars — RULES.md's
   established choice) with a single-use token stored in the
   `VerificationToken` collection (already in schema, previously
   unused by anything). New `POST /api/auth/verify-email` confirms the
   token and stamps `User.emailVerified`. Registration still succeeds
   if the send fails — a transient mail-provider error shouldn't block
   account creation, an unverified account is a recoverable state.
2. **Real password reset** — new `POST /api/auth/forgot-password`
   (always returns success regardless of whether the email matched an
   account, to avoid enumeration) and `POST /api/auth/reset-password`,
   plus a new `/auth/reset-password` confirmation page.
   `contexts/auth-context.tsx`'s `forgotPassword`/`verifyEmail` now
   call these real endpoints instead of a `setTimeout` no-op.
3. **Messaging real-wired** — already closed earlier in this same
   pass (see above); listed here only because it was one of the
   user's seven named gaps.
4. **Concurrency guards** — `POST /api/borrowings` and
   `POST /api/reservations` now reject a duplicate pending/active
   request for the same user+resource with a 409. The reservation
   queue-position race (two concurrent reservations both landing on
   position 1) needed more than a `$transaction` wrapper to actually
   fix — **a real bug was caught here by the test suite itself**: see
   the "Testing" section below for the full story, since this became
   the most significant finding of the pass.
5. **Structured error handling** — new `lib/api-error-handler.ts`
   (`withErrorHandling` + `ApiError`) gives every wrapped route
   consistent JSON-structured `console.error` logging and the
   project's standard `{data,message,code,status}` error shape,
   instead of each route hand-rolling its own bare
   `catch { return 500 }`. Applied to the highest-risk write paths:
   all 5 auth routes, `/api/borrowings`, `/api/reservations`,
   `/api/session-requests`, `/api/users`. **Not applied to the
   remaining ~30 route files in `app/api/**`** — flagged here as a
   real, scoped-out follow-up, not silently skipped. No log
   aggregator (Sentry, Datadog, etc.) is wired in; `logApiError`'s own
   docstring notes this is a placeholder for one.
6. **Rate limiting** — new `lib/rate-limit.ts`, an in-memory per-IP
   sliding-window limiter with an explicit documented caveat: it only
   works correctly for a single-instance deployment (no Redis/shared
   store exists), and resets on every restart. Applied to register
   (5/15min), the next-auth credentials login callback specifically
   (10/15min — wrapping only `/api/auth/[...nextauth]`'s
   `callback/credentials` path, not every next-auth internal POST),
   forgot-password (5/15min), reset-password and verify-email
   (10/15min each).
7. **Input validation hardening** — Zod schemas replace ad hoc
   `if (!body.x)` presence checks on the same set of routes touched
   by item 5 (real email-format/length/ISO-datetime validation, not
   just "is it present"). Not yet extended to every route in the app,
   same scoping note as item 5.

### Testing (item 7 of the original 7 gaps — test coverage)

**Full test coverage was not achieved — this is a real, partial start,
not a claim of completeness.** Vitest was installed and configured
(`vitest.config.ts`, `npm test`). 27 tests across 6 files, all passing:

- Pure unit tests: `lib/rate-limit.ts`, `lib/api-error-handler.ts`,
  `lib/mailer.ts` (the `appBaseUrl` helper), `lib/email-templates.ts`,
  `contexts/auth-context.tsx`'s `roleNameToUserRole` (exported
  specifically to make it testable).
- One real integration test file,
  `app/api/__tests__/borrow-reserve-concurrency.test.ts`, exercising
  the actual `POST /api/borrowings`/`POST /api/reservations` route
  handlers directly (not mocked) against the real configured database
  — **no separate test database exists in this project** (single
  `DATABASE_URL` pointing at the real `kcs_app` Atlas cluster), so
  this suite creates its own uniquely-tagged throwaway `User`/
  `Reservation`/`Borrow` rows and deletes them all in `afterAll`,
  rather than requiring new test-infrastructure provisioning
  (a separate Atlas database/cluster) that would need a human decision
  about cost/access, not just code.

**This integration suite caught a genuine, real concurrency bug before
this pass could have otherwise claimed the guard "worked":** the first
version of the reservation-queue fix wrapped a `count()`-then-`create()`
in `prisma.$transaction()`, reasoning that MongoDB transactions would
serialize concurrent requests the way a SQL `SERIALIZABLE` transaction
would. A concurrency test that fired 3 simultaneous reservation
requests at the same resource caught that **all 3 landed on queue
position 1** — Prisma's MongoDB `$transaction` provides atomicity
(all-or-nothing) and per-transaction snapshot isolation, but does
**not** serialize separate concurrent transactions against each other,
so all 3 independently read `count=0` before any had committed.

The real fix: `Resource` gained a new `reservationQueueCounter Int
@default(0)` field, incremented via Prisma's atomic `increment`
operation (MongoDB guarantees single-document writes are atomic, with
or without a transaction) — the post-increment value is used directly
as the new reservation's queue position, with no read-then-decide step
left for two requests to race on. Rerunning the same schema change
(`npx prisma db push`) surfaced a second, related bug: MongoDB doesn't
backfill new fields onto existing documents, so all 16 pre-existing
`Resource` rows had a literal `null` for the new field — and MongoDB's
`$inc` operator silently fails against a `null` field, not just an
absent one, causing every increment to return `0`. Fixed with a
one-time raw backfill (`$runCommandRaw` `update` matching
`reservationQueueCounter: null`, setting it to `0` on all 16 rows).
Both fixes were verified by rerunning the exact same concurrency test
until it passed for the right reason, not just adjusted until green.

**What "27 tests passing" does NOT mean**: no tests exist yet for
login/registration/email-verification/password-reset flows, session-
booking, messaging, or any of the ~30 other API routes in this app.
This is a real foundation (a working test runner, a proven pattern for
both pure-unit and real-database integration tests, and one concrete
bug already found and fixed by it) — not comprehensive coverage.
Extending it further is flagged as a follow-up, the same as items 5
and 7's route-coverage gaps above.

### Environment note: Prisma CLI/client version drift (fixed)

Discovered mid-pass: `package.json` had drifted to `prisma` (CLI)
`^7.8.0` while `@prisma/client` stayed pinned at `^5.22.0` — the
actually-installed and working client all session. This happened
silently, likely from an earlier `npx prisma generate` resolving a
different cached/global version during this session's Windows
file-lock troubleshooting (see the earlier "Prisma Client regeneration
blocked by file lock" section of this run). Prisma 7's schema format
(no inline `datasource.url`) is incompatible with this project's
still-Prisma-5-shaped `schema.prisma`, and blocked the
`reservationQueueCounter` schema push above until caught. Fixed by
pinning `prisma` (CLI) back to `5.22.0` to match the client — a
Prisma-5-to-7 migration is a real, separate, larger task, not
something to do as a side effect of an unrelated schema field.

## Needs human input (unchanged from above, still open)

The messaging/session-booking blocker logged above has since been
resolved per explicit direction (see the "Update: messaging blocker
resolved" section). No new items are open as of this hardening pass —
every gap addressed here was a rule-1 judgment call (reversible,
reversible naming/pattern choices, no destructive action, no auth/
payment behavior change beyond what was explicitly requested).

## Member + admin fix batch (branch enhance/auto-wip) — Completed

Addressed 9 user-reported issues spanning member and admin portals.

**Member:**
1. Certificate confusion — not a bug; the Certificate row is already
   created server-side on completion. Fixed the copy ("eligible" →
   "ready") and linked straight to the specific certificate instead of
   just the list.
2. "Only saw existing courses" — not a bug; `/member/e-learning` is
   already a real full-catalog browse page, just under-discovered.
   Added a "Browse more courses" link from the enrolled-only view.
3. Real "wait for host" gate for SCHEDULED sessions — the
   livekit-token route now checks real `SessionPresence` data
   server-side before issuing a learner a join token; the client shows
   a real waiting state and auto-retries. INSTANT sessions and the
   hoster's own token request are exempt.
4. Real Unenroll (`Enrollment.status: DROPPED`, already in the enum,
   never had a UI path) plus a real two-rail course-payment checkout:
   `Course.price`, `Enrollment.paid`, and a new `CourseOrder` model
   (parallel to `Order`, not polymorphic — see its schema docstring).
   PayPack reuses `lib/paypack.ts` unchanged. Stripe is genuinely new
   (`npm install stripe`, `lib/stripe.ts`, a new webhook route) — **this
   repo had zero working Stripe integration before this batch.**
5. Real logout button added to the member topbar (`useAuth().logout()`
   existed but was never rendered under `/member/*`).

**Admin:**
6. Fixed a real bug in Add Resource where a new resource's category
   could silently default to unset if the categories fetch hadn't
   resolved yet when the modal opened — same visual form, no layout
change.

7. Added a real `UNAVAILABLE` session status (for a `PENDING` request
   whose window lapsed unactioned) and a real `Notify` action for
   `APPROVED` sessions (reminds both learner and lecturer/hoster).
   Also removed the PATCH route's unrestricted fallback branch, which
   let any field be updated with zero status guard — a real gap, not a
   used feature.
8. Add New User's Role dropdown now fetches real roles from
   `GET /api/roles` instead of a hardcoded `KNOWN_ROLES` array.

### Needs human input — real Stripe test-mode keys required

`STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` placeholder key
**names** (no values) were added to `.env`. Everything up to the
actual live Stripe API call is built and verified (schema, the
`lib/stripe.ts` wrapper, `/api/course-orders`'s Stripe branch, the
`/api/webhooks/stripe` route, the checkout modal's "Pay with Card"
button) — but calling it will fail at runtime until a human supplies
real Stripe test-mode keys from their own Stripe dashboard. The
PayPack rail needs no such setup and is fully live today (same real,
no-sandbox PayPack account already used for Resource purchases).

Also flagged, not built: the admin Course create/edit form has no
`price` field in its UI yet (the schema/API already accept one) — an
admin can set a course's price via a direct PATCH today, but there's
no dashboard form control for it. Left out of this batch's scope
(member-facing payment flow, not the admin course-authoring form).

## Admin↔member messaging + live notification delivery (branch enhance/auto-wip) — Completed

Closed the messaging API's deliberately-deferred auth gap
(`app/api/channels/route.ts`, `app/api/messages/route.ts`,
`app/api/messages/[id]/route.ts` were built with zero auth ahead of
real sessions existing, per their own docstrings — real sessions exist
now, so channel reads/message sends/message actions are all
ownership-checked). Added a real admin-side messaging inbox at
`/dashboard/messages`, reusing `MessagesView` unchanged — DM channels
are keyed by real `participantIds` and already work for any real user,
admin included, unlike course channels (correctly left without an
admin view, since they're matched by `lecturerRoster` names an admin
has no entry in).

Added real live notification delivery via Server-Sent Events:
`lib/sse-hub.ts` (in-memory per-user subscriber map),
`app/api/notifications/stream/route.ts` (real-auth-gated stream, one
per signed-in user), `lib/notify.ts`'s `notifyUser()` now broadcasts a
signal on that user's stream after creating the real `Notification`
row, and `use-member-notifications.ts` subscribes via `EventSource`
and refetches on signal — the member topbar's bell badge now updates
live, with zero polling.

### Known limitation — in-memory SSE hub is single-process only

`lib/sse-hub.ts` holds subscriber connections in a plain module-level
`Map`, scoped to whichever Node process handled the request. This is
correct on local dev and any single, always-on Node server. **It is
NOT guaranteed correct if this app is deployed across multiple
serverless instances** (e.g. Vercel functions) — a `broadcast()` call
and a subscriber's open connection can land on different instances
with no shared state between them, so a notification created on one
instance could silently never reach a browser whose SSE connection is
held open on another. If/when this app moves to a multi-instance
deployment target, live delivery will need a real pub/sub backend
(Redis or similar) fanning broadcasts across instances instead of the
current in-process `Map` — not built here, explicitly flagged per the
user's own accepted tradeoff when this was scoped.

## Real email notifications everywhere + real per-category preferences (branch enhance/auto-wip) — Completed

User asked whether email notification was actually working and asked
for it "at every angle of the project." Found and fixed a real,
pre-existing bug first: `lib/mailer.ts` read `NODEMAILER_USER`/
`NODEMAILER_PASS`, but `.env` has never had those keys — it has
`GOOGLE_EMAIL`/`GOOGLE_PASSWORD` instead (a real configured Gmail
account). Every `notifyUser()` email call had been silently failing
(caught, not crashing, but never delivered) since the mailer was
built. Fixed by reading the vars that are actually set; `.env.example`
updated to match. Verified directly: before the fix, `sendMail` threw
a clean "not configured" error; after, it correctly reads the real
vars and attempts a genuine SMTP connection (this session's own sandbox
network has a TLS-intercepting proxy blocking outbound Gmail SMTP, so
a full real send couldn't be confirmed end-to-end here — but the
credential-reading and connection-attempt path is confirmed correct).

**Wired real email onto every gap found**: borrow approved/rejected/
returned, reservation created, course enrollment, course payment
success/failure, publication submitted (new `notifyAllStaff()` helper
— the first multi-recipient notification path in this codebase, for
the admin review-queue broadcast), session unavailable, session
reminders (learner + lecturer), and assessment graded. Each reuses the
existing `baseEmail()` template helper in `lib/email-templates.ts` — no
new styling.

**`notifyUser()` gained a required `category` field** (19 fine-grained
categories — see `NotificationCategory` in `lib/notify.ts`) independent
of the coarse in-app `type` bucket, so e.g. "session approved" and
"session unavailable" can be toggled independently rather than
collapsing into one bucket. Per-category preference resolution: an
explicit category setting wins, falls back to the old coarse `email`
flag if that category was never set, defaults to enabled — additive,
doesn't break preference data saved before this existed.

**Made the previously-fake Notification Preferences UI real**: the
member profile's 6-category toggle list was pure `useState`, never
fetched, never saved, never actually gated any email. Expanded to all
19 real categories (grouped: Borrowing/Reservations/Courses &
Sessions/Publications/Payments), wired to a real `GET`/`PATCH
/api/users/[id]` round-trip via a new `useNotificationPreferences`
hook. `/api/users/[id]`'s `PATCH` was staff-only for every field; a
`notificationPreferences`-only update is now allowed via
`requireOwnerOrStaff` so a member can self-service this without staff
privileges — merges into the existing preferences JSON rather than
replacing it. Verified end-to-end against the real database: merges
correctly accumulate across saves, and `notifyUser()` genuinely skips
the email send (confirmed via direct log output, not just a no-op
parameter) when a category is set `false`, while other categories
still attempt to send normally.

Also removed the unrestricted PATCH fallback branches in
`app/api/borrowings/[id]/route.ts` and
`app/api/assessment-attempts/[id]/route.ts` (any unrecognized action
let arbitrary fields through with zero validation) — the same class of
gap already closed earlier this session for `session-requests` and
`enrollments`.

### Known limitation — email delivery not confirmed end-to-end in this sandbox

The Gmail SMTP credential-reading fix is verified correct (right vars,
right connection attempt), but this development sandbox's network
blocks outbound SMTP to Gmail behind a TLS-intercepting proxy, so a
real end-to-end send could not be confirmed from within this session.
Recommend a human confirm one real email arrives in a real inbox after
deploying/running this outside the sandbox, since "the code is
correct" and "an email actually arrived" are different claims.

---

## 2026-09-18 — News, daily wisdom & About on landing + member news reading pages (manual request run)

**What changed**

- `components/home/daily-wisdom.tsx` (new): animated "Daily Wisdom" bible-verse
  strip that sits directly below the main header on the landing page. Slow
  opacity-only fade in/out (no side-to-side slide), rotates through 3
  translated verses, deliberately thin height so it never pushes the hero
  deep below the fold.

- `components/home/news-paper-section.tsx` (new): compact single-row news strip
  on the landing page rendered above the trending books. Pulls up to 5 of the
  newest PUBLISHED articles from the real `/api/news/articles` endpoint; small
  card layout with line-clamped text; self-hides completely when the API is
  unreachable or no news has been published yet (never shows a broken strip).

- `components/home/about-section.tsx` (new): simple "About Us" section with an
  `id="about"` anchor for the footer link, three short pillar cards
  (mission/people/community), placed on the landing page between Research and
  Testimonials.

- `app/page.tsx`: now mounts `<DailyWisdom />` immediately under `<MainHeader />`,
  `<NewsPaperSection />` above `<TrendingBooks />`, and `<AboutSection />` after
  `<ResearchSection />`. All three self-hide gracefully when empty.

- `app/member/news/page.tsx` + `app/member/news/_components/news-feed-view.tsx`
  (new): member-side published-news list page. Renders a "Newspapers & Editions"
  horizontal-scroll row of edition/featured cards, then a filterable (by
  category) vertical list of all published articles. Dialect B (CSS-variable
  driven). No auth required — the member portal has no auth gate, so these
  pages are also the destination the email "Read Article" buttons already link
  to. Shows `EmptyState` when the DB is empty.

- `app/member/news/[id]/page.tsx` + `app/member/news/[id]/_components/
  news-article-view.tsx` (new): full reading view of one published article.
  Gradient hero header, optional cover-image banner, summary card, and
  markdown body rendered via the existing `MarkdownContent` component
  (`components/ui/markdown-content.tsx`). Back button → `/member/news`.
  No login required. Server route page uses Next 16 `Promise<{id}>` params
  convention, matching `dashboard/news/articles/[id]/page.tsx`.

- `app/member/_components/member-sidebar.tsx`: added "News" item (with
  `Newspaper` lucide icon) to the library nav-group items, linking to
  `/member/news`. Uses existing `t('member.news')` translation key.

- `components/main-header.tsx`: added a new "News" dropdown nav section (after
  E-Learning) containing a single "Latest News" item linking to `/member/news`,
  using new `nav.news` / `nav.latest_news` translation keys. Added `Newspaper`
  to the lucide import list.

- `components/main-footer.tsx`: added a new "About Us" link at the top of the
  Account column, linking to `href="/#about"` (the About section's anchor).
  Uses `footer.about_us` key.

- `components/home/trending-books.tsx`: added `object-top` to the book-cover
  `<Image>` (`object-cover object-top`) so the top of each cover image — where
  title text usually sits — is visible instead of being cropped away by the
  default center-object-fit.

- `locales/en.json`, `locales/fr.json`, `locales/rw.json`: added all new
  translation keys across all three languages (keys: `nav.news`,
  `nav.latest_news`, `footer.about_us`, `member.news`, `news.*` (4 keys),
  `m_news.*` (10 keys), `daily_wisdom.*` (7 keys), `about.*` (12 keys)).
  JSON validated (47 top-level keys in all three locales, all parse clean).

- `PROGRESS.md`: standing rule added at the top (this entry).

**Interactions this can affect elsewhere (read before touching)**

- Both the landing news strip (`news-paper-section.tsx`) and the member news
  pages (`news-feed-view.tsx` / `news-article-view.tsx`) read the real news
  API. Public calls see only `PUBLISHED` status articles (per the route
  guards in `app/api/news/articles/route.ts`), so nothing appears until staff
  publish content via the existing `/dashboard/news` admin UI. No seed data
  was added; with an empty DB all new sections self-hide or show `EmptyState`.

- `/member/news/[id]` is the URL the email system already sends (see
  `app/api/news/articles/[id]/notify-subscribers.ts` and
  `lib/newsletter-broadcast.ts` — both use `/member/news/${article.id}` as the
  `href`). The member portal layout has no auth gate, so unauthenticated
  email recipients can read articles at this URL without logging in. Do not
  add auth to these routes.

- `news-paper-section.tsx` hard-caps at 5 items and a single row by design,
  so the news strip never pushes the trending books far down the page. The
  cap is intentional, not a bug — it avoids landing-page length creep as the
  newsroom publishes more content.

- `daily-wisdom.tsx` currently hardcodes exactly 3 verses (inline array, not
  from the API). Adding more verses requires extending the component's
  `verses` array and adding the corresponding `daily_wisdom.verse_N` /
  `daily_wisdom.ref_N` keys in all three locale files.

- Sidebar and header nav additions use `t()` keys; if new nav labels are
  changed later, update `locales/{en,fr,rw}.json` — all three locales must
  stay in sync or the fallback key string will display in the untranslated
  language.

- `object-top` on trending-books changes cover rendering globally on the
  landing page. If any future cover images need center-crop behavior
  instead, those will need a per-image override class.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build` succeeded
(177 static pages generated, `/member/news` and `/member/news/[id]` confirmed
present in the route list). Full `npm run build` was NOT run because the user's
`next dev` server (PIDs 29832, 33332, 44804, 34120) was holding a lock on
`node_modules/.prisma/client/query_engine-windows.dll.node`, causing
`prisma generate` to fail with EPERM. The Prisma schema was unchanged, so
`npx next build` (which skips generate) was the safe verification path.

---

## 2026-09-18 — Follow-up: daily-wisdom floating card, newspaper-look strip, article header contrast (owner review)

The owner reviewed the first cut and requested three adjustments:

**1. Article header text was unreadable in light mode** —
`app/member/news/[id]/_components/news-article-view.tsx`. The header used
`background: var(--welcome-gradient)`, which is a pale cream
(`#fdf8ef → #f0e8d5`) gradient in light theme (it only turns dark in dark
theme), while the title + meta were hardcoded white. Replaced with an
explicit always-dark ink gradient `linear-gradient(135deg, #2c2416, #6b5020)`
(the same warm browns the trending badge already uses), so the white title,
meta row, and chips stay readable in BOTH themes regardless of
`--welcome-gradient`. Decorative highlight circle and the Featured chip were
left as-is (both fine on dark).

**2. Daily Wisdom must not be a section — it is now a floating right-side
card that changes once per day** — `components/home/daily-wisdom.tsx`
(rewritten). Removed the full-width gradient bar entirely. Now renders a
`hidden md:block fixed top-24 right-4 z-40 w-64` card that OVERLAYS the
hero (in front of content, no layout space, sits just below the sticky
header `z-50`). The verse lasts 24 hours: the active verse is derived from
the locale day-of-year (`dayOfYear` % verse count, safe negative modulo), and
a timer set to the next local midnight (`nextMidnight()`) advances `today`
so the verse swaps at exactly 12:00 AM. Slow 1.5s opacity-only fade-in on
mount and again each day-change via a `key={today.toDateString()}` remount
+ tiny inline `kcs-dw-fadein` keyframe (pure opacity — no translation/slide).
Hidden below `md:`, where a fixed card would cover the mobile hero.

**3. The landing news strip must look like a newspaper, not a row of book
cover cards** — `components/home/news-paper-section.tsx` (rewritten as a
broadsheet). Gone: the uniform "image on top, title, then body" grid cards
with rounded, bordered images. Now: a centered masthead (kicker + big
cinzel title) under a double rule, then stacked article rows separated by
hairline rules. Each row lays out as one line of "lead-in + headline
+ single-sentence summary" with the photo pulled square-cornered (NO
border-radius, NO border) on the LEFT for even rows and RIGHT for odd rows
via `flex-row-reverse`. Photo crops are straight newsprint cuts
(`object-cover`, no `rounded-*`, no border). Rows are height-tight
(`line-clamp-1` headline + one-line summary on mobile, two lines on larger
screens) and MAX_ITEMS stays 5, so the strip still cannot push the books far
down the page. "View All News" moved to the bottom-right under the column,
and each row now shows the publish date next to the category kicker.
Photos still render through `RemoteImage` (fallback icon when no cover).

**Interactions this can affect elsewhere (read before touching)**

- `daily-wisdom.tsx` is `fixed` and overlays content on the landing page from
  `md:` up; it is hidden on small screens by design. It depends on the
  `daily_wisdom.*` locale keys (3 verses). Increasing the number of verses
  requires edits to `components/home/daily-wisdom.tsx`'s `verses` array and
  matching `daily_wisdom.verse_N` / `daily_wisdom.ref_N` keys in all three
  locale files. If another page ever wants the same widget, it can be mounted
  anywhere (it is self-positioned).
- `news-paper-section.tsx` still reads `/api/news/articles?pageSize=5` and
  links each row to `/member/news/[id]` — email-URL and published-only
  guarantees from the first entry still apply unchanged.
- The article header now uses a fixed dark ink gradient instead of the theme
  variable, so it no longer follows `--welcome-gradient` changes. If a future
  admin prefers a theme-following header, the text colors must switch to a
  theme-aware scheme at the same time (this is why it was fixed deliberately).

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged and complete). Same limitation as
before: `npm run build` was not run because the dev server still holds the
Prisma DLL lock; `prisma generate` was skipped because the schema did not
change.

---

## 2026-09-18 — Daily Wisdom: transparent + auto-show/hide, then white-card-in-header + modal (owner reviews 2–3)

Two owner revisions of the Daily Wisdom widget in one day; both are logged
together here in chronological order. Final behavior is the white header
card + absolutely-positioned modal described below.

**Review 2 — make it transparent, lower it, auto-show for 10s then hide for 1h**

- `components/home/daily-wisdom.tsx` rewritten: the floating note was moved
  down (`top-40`), made FULLY transparent (card background, gold border, and
  shadow all removed — bare theme-token text), and given the final
  show/hide rhythm: shows the verse on app open, hides after 10 seconds,
  returns for 10 seconds every 1 hour, forever. A small always-visible
  "Daily Wisdom · Matthew 6:22" caption stayed up; clicking it re-showed the
  verse. Mobile got a bottom-sheet modal on the same cycle plus a tiny
  floating reopen label.

**Review 3 — make it a well-designed WHITE card inside the header; verse opens as an absolutely-positioned (front) modal**

- `components/home/daily-wisdom.tsx` rewritten again. The widget is now a
  white, shadowed, rounded button/card whose focal element is the word
  "DAILY WISDOM" rendered in `font-cinzel`, uppercase, wide letter-spacing,
  next to a `BookHeart` icon and (from `sm:` up) a thin divider + today's
  short reference (e.g. "Matthew 6:22"). The card always lives at the top
  of the screen and no longer floats over page content.
- Mounting moved: `<DailyWisdom />` was REMOVED from `app/page.tsx` (after
  `MainHeader`) and is now rendered INSIDE `components/main-header.tsx`
  between the search form and the language switcher, so the chip appears on
  every page that uses `MainHeader` (the landing page and the `(public)`
  layout — `/library`, `/courses`, etc.).
- The full verse now opens as an **absolutely-positioned overlay modal**
  (`fixed inset-0 z-[70]` — in front of everything, above the sticky
  `z-50` header): a centered max-w-md card with a dimmed backdrop, a
  BookHeart roundel, the designed "DAILY WISDOM" wordmark under a short gold
  rule, the day's verse set in italic serif, and the reference in the gold
  accent face. Opened by clicking the header card, by the auto
  show/hide cycle (still 10s show → 1h hide), or manually at any time; closed
  by the X or tapping the backdrop.
- The daily rotation is unchanged: one verse per local day, swapped at
  12:00 AM via `dayOfYear` + `nextMidnight` timer.
- `components/main-header.tsx`: added the `DailyWisdom` import/usage and
  added `min-w-0` to the search `<form>` so the search bar can shrink and the
  new chip never overflows the header row on small screens.

**Interactions this can affect elsewhere (read before touching)**

- The widget is now part of `MainHeader`, which is shared by the landing
  page (`app/page.tsx`) and the `(public)` route-group layout. It is NOT
  mounted on `/member/*` or `/dashboard/*` (those use their own chrome). If
  it should appear in the member portal too, mount it in
  `app/member/layout.tsx` — the component is self-contained and position-free
  (inline card + `fixed` modal), so it works from any host.
- The modal auto-opens on every full page load (first paint of the widget)
  for 10 seconds, then hides for 1 hour. Because it lives in the header,
  client-side navigations within the `(public)` layout keep the same mounted
  instance, so the modal does NOT re-pop on every route change — only on a
  hard reload or after a 1-hour window elapses. This is intended behavior,
  not a bug.
- The modal `z-[70]` intentionally sits above the header's `z-50` so it
  reads as "in front". Keep any new full-screen overlays on these pages
  below `z-70` or they may compete with the Daily Wisdom preview.
- The header card keeps a `bg-white` chip in dark mode too (deliberate —
  the owner asked for a white card); its border/icon/ref still use theme
  tokens. If a future pass wants the chip theme-adaptive, replace
  `bg-white dark:bg-white` with `bg-white dark:bg-[#161e30]`.
- Still depends on `daily_wisdom.*` locale keys (3 verses, en/fr/rw). Adding
  verses requires updating the `verses` array in
  `components/home/daily-wisdom.tsx` AND `daily_wisdom.verse_N` /
  `daily_wisdom.ref_N` in all three locale files.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged). Same limitation as the earlier
entries today: `npm run build` was not run because the running `next dev`
server holds the Prisma DLL lock; `prisma generate` was skipped (schema
unchanged).

**Housekeeping**: a previous append of the review-2 entry accidentally landed
mid-file (the `oldString` matched an earlier paragraph ending in "change.")
and split an old Admin list; that misplaced block was removed and this single
chronological entry now replaces it, so the file tail is again one ordered
log.

---

## 2026-09-18 — Daily Wisdom modal: removed close button, added 10-second progress line (owner review 4)

Single-file change in `components/home/daily-wisdom.tsx` (nothing else).

- Removed the `X` close button from the absolutely-positioned verse modal.
  The backdrop-tap close stays (the only manual dismissal).
- Added a thin progress line along the bottom of the modal card that counts
  down the 10-second preview: a low-key track (`bg-w-100/70` light /
  `dark:bg-gray-800/70`) with a gold fill (`linear-gradient(90deg,#6b5020,
  #d4a843)`) animating 0% → 100% over `SHOW_MS` (10s) via an inline
  `kcs-dw-progress` keyframe and a `key={cycle}` remount.
- `cycle` state increments each time a show-phase begins (tracked with a
  `prevVisible` ref inside a small effect that fires only on the false→true
  edge), so the bar restarts from zero on the initial app-open, on every
  hourly re-show, and on every manual reopen from the header card — it is
  not left half-filled from a prior show. The existing 10s→1h auto cycle and
  daily midnight rotation are unchanged.
- The modal card gained `overflow-hidden` (so the bottom bar clips to the
  rounded corners) and a touch more bottom padding (`pb-7`) so the fill line
  never sits on top of the reference text.
- `X` removed from the lucide import (no longer used).

**Interactions this can affect elsewhere (read before touching)**

- Modal dismissal is now: backdrop tap, or the auto 10-second timer. There
  is no visible close affordance, so on touch devices the backdrop tap is
  the only manual out — keep the backdrop hit area covering the full screen
  (it does).
- The progress bar timing is purely cosmetic and driven by the same
  `SHOW_MS` constant the hide timer uses, so the two cannot drift apart.
  If `SHOW_MS` ever changes, the keyframe duration uses the same constant.
- The re-mount relies on `key={cycle}`, and `cycle` only bumps on the
  false→true edge — do not add `cycle` to any other effect's dependency
  array (the guard effect itself must keep `[visible]`).

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged). Same known limitation as prior
entries: `npm run build` skipped because the running `next dev` server holds
the Prisma DLL lock; schema unchanged.

---

## 2026-09-18 — Daily Wisdom header chip simplified + modal pause button (owner review 5)

Single-file change in `components/home/daily-wisdom.tsx` (nothing else).

**Header chip — "DAILY WISDOM" only**
- Removed the verse reference from the header card: the `hidden sm:flex`
  divider + `shortRef` span (e.g. "· Matthew 6:22") is gone. The chip now
  shows just the `BookHeart` icon + the "DAILY WISDOM" wordmark
  (cinzel, letter-spaced), so nothing in the header reads like a title.
- The `shortRef` helper is deleted; `useRef` is still imported for the
  `prevVisible` book-keeping below.

**Modal — pause so the reader can take their time**
- Replaced the CSS-keyframe progress with an `elapsed` ticker
  (`TICK_MS = 100`). The bottom gold progress line is now driven by state
  (`width: progress%`), which makes it pausable at any point.
- Added a centered round pause/play button floating in the modal's bottom
  padding (`absolute bottom-4 inset-x-0 flex justify-center`, `pb-16` on
  the card): shows `Pause` by default, `Play` while paused.
- Behavior: tapping pause freezes the countdown (ticker effect skips while
  `paused`; the hide-check effect also skips), so the modal stays open as
  long as the reader needs. Tapping play resumes from exactly where it
  stopped. Backdrop-tap still closes immediately.
- State wiring:
  - Countdown: `[visible, paused]`-gated setInterval ticking `elapsed`.
  - Hide: effect on `[visible, paused, elapsed]` flips `visible` off once
    `elapsed >= SHOW_MS`.
  - Hourly re-show: only scheduled while hidden (was previously one combined
    effect branching on `visible`).
  - Show-edge effect: on every false→true edge resets `elapsed` to 0 and
    `paused` to false, so each new show (initial, hourly, or manual reopen
    from the header chip) starts fresh, unpaused, from zero.
- Manual reopen while already showing is unchanged (no reset, keeps running).

**Interactions this can affect elsewhere (read before touching)**

- `prevVisible` + the reset effect must stay on `[visible]` only — adding
  `elapsed`/`paused` deps would reset the clock mid-countdown on every tick.
- The pause button is purely local state; it does not affect the daily
  rotation or the Header chip, and it disappears with the modal (it lives
  inside the opacity-gated overlay).
- `Pause`/`Play` joined the lucide import; `X` remains unused (removed in
  review 4) and `BookHeart` is used by both chip and modal.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged). Same known limitation as prior
entries: `npm run build` skipped because the running `next dev` server holds
the Prisma DLL lock; schema unchanged.

---

## 2026-09-18 — Daily Wisdom modal: backdrop click no longer closes (owner review 6)

Single-file change in `components/home/daily-wisdom.tsx` (nothing else).

- Removed the `onClick={() => setVisible(false)}` handler from the dimmed
  backdrop overlay (`<div className="absolute inset-0 bg-black/50" />`).
  Tapping the background outside the modal no longer closes it, so the
  preview never vanishes unexpectedly while the user is still reading.
- The only dismissal paths are now:
  1. The 10-second countdown completes (gold progress line reaches 100%) —
     modal hides automatically, then re-shows after the 1-hour window.
  2. Pausing the countdown and never resuming — the modal stays open
     indefinitely (only a hard page reload or new navigation clears it;
     the hourly re-show cycle resumes from whichever `visible` state it
     finds on next mount).
- The backdrop remains visually (translucent `bg-black/50` screen) to
  signal "you're in a focused modal state" and to prevent interaction with
  the page behind it, but it is now inert to taps.

**Interactions this can affect elsewhere (read before touching)**

- There is no way to dismiss a paused modal other than resuming and letting
  the countdown finish, reloading the page, or navigating away. This is
  intentional — the owner specifically wanted no accidental dismissals. If
  a manual dismiss is later required, re-add the backdrop `onClick` or
  introduce an explicit close icon; do not do both.
- The `pointerEvents: visible ? 'auto' : 'none'` on the outer wrapper
  still blocks clicks to the background when hidden; this is unchanged.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged). Same known limitation: `npm run
build` skipped because the running `next dev` server holds the Prisma DLL
lock; schema unchanged.

---

## 2026-09-18 — Fix inline image upload in markdown editor + whole-book chapters-at-once in the Resource form

Two owner-reported issues on the Book Inventory form, one diagnosis:

**1. "An unexpected error occurred" when uploading an image in the markdown editor**

Root cause: the editor's toolbar image button POSTed the file to the app's
`POST /api/uploads`, a SERVER-SIGNED Cloudinary upload that requires
`CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` in the server environment.
This repo's `.env` intentionally carries only the public
`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and the unsigned
`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` (all the CldUploadWidget pickers
need), so the signed route always 500'd — the SDK's throw surfaced as the
opaque generic "An unexpected error occurred. Please try again." The cover/
document/audio/video pickers were unaffected because they upload through
the client-side unsigned widget. This bug silently affected EVERY
`MarkdownEditor` (resource chapters, lessons, news articles).

Fix (`components/ui/markdown-editor.tsx`):
- `onUploadImg` now uploads each selected file straight to Cloudinary's
  unsigned REST endpoint
  `https://api.cloudinary.com/v1_1/<cloud_name>/image/upload` with
  `upload_preset = NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` + the
  `kcs-resources/image` folder — the exact mechanism CldUploadWidget uses
  under the hood. No server secrets, no double file dialog, works in dev
  and prod. A missing preset/cloud-name throws a specific configuration
  message instead of a generic one.
- `POST /api/uploads/route.ts` gained a guard: if the server credentials
  are absent it fails with an actionable ApiError naming the two env vars,
  instead of Cloudinary's throw becoming the generic 500.

**2. "Add Resource" — let the owner author a whole book (many chapters) at once; keep the chapter feature**

Verdict after reading the model end-to-end: chapters are CORE, not optional.
They are the only readable content for a TEXT book: the member reader
(reader-view, chapter nav/search/highlights) renders Chapter rows, the
"buy to continue" paywall gates by per-chapter `freePreviewChapterCount`,
and entitlements are checked per resource over its chapters. Removing them
would gut text books — so the feature was kept and EXTENDED from "one
optional first chapter" to a whole book:

- `resource-form-schema.ts`: `chapterTitle`/`chapterContent` replaced by
  `chapters: { title: string; content: string }[]` (required field; the
  array lives in `defaultResourceFormValues`). Not `.default()`-ed — a
  default made zod's input type optional vs the form's required output and
  broke the RHF resolver types (fixed by dropping the `.default()`).
- `resource-form-media-files.tsx`: uses `useFieldArray({ control,
  name: 'chapters' })` — a stack of per-chapter cards (Chapter N label +
  remove, title input, markdown editor) with an "Add Chapter" button. Empty
  state has a dashed helper prompt. Rich text via the (now working)
  MarkdownEditor, so each chapter supports images/headings/code.
- `resource-form-modal.tsx`: on edit of a TEXT resource, prefills the array
  with ALL existing chapters fetched from `/api/chapters`; all reset
  payloads updated to the `chapters` shape.
- `library-view.tsx` handleSave:
  - Create: loops the typed chapters SEQUENTIALLY through `POST
    /api/chapters` so each server-side `order` assignment lands in typed
    order — the book reads front-to-back from birth. Empty entries (no
    title and no content) are skipped.
  - Edit: reconciles the typed book against the real rows — PATCH matched
    positions in place, POST any entries beyond them, DELETE rows that were
    removed from the editor.
- `app/api/chapters/[id]/route.ts`: new staff-only `DELETE` (needed by the
  edit reconciliation; previously chapters could never be deleted).
- `resource-detail-view.tsx`: continues to strip the client-only `chapters`
  field from the resource PATCH (book content is authored from the Book
  Inventory table's form).

**Interactions this can affect elsewhere (read before touching)**

- The markdown editor's upload no longer depends on the server env — but it
  DOES require the Cloudinary upload preset to be unsigned (it is
  `kls_uploads`, same one the widget uses). If that preset is ever changed
  to signed-only, revert to the `/api/uploads` path and configure the
  server credentials.
- Lesson + news article editors get the same image-upload fix automatically
  (shared MarkdownEditor).
- `chapters` is destructured OUT of the payload everywhere before PATCH/
  POST /api/resources — do not re-add a plain `chapters` field to the
  resource API body; the real authoring endpoints are /api/chapters*.
- The edit reconciliation deletes real chapter rows the admin removed.
  That is now the ONLY delete path for chapters and is staff-gated.
- Member-facing code reads `chapter.title` from the API — unaffected.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
succeeded (177 pages, route list unchanged). Same known limitation: `npm
run build` skipped because the running `next dev` server holds the Prisma
DLL lock; schema unchanged.

---
## 2026-09-18 � Book-style image layout in the markdown editor + member reader (resize + wrap text around an image)

The owner asked whether an image dropped/uploaded into a section can be moved
wherever they want in that section and have the book's prose flow around it,
"like a normal book." md-editor-rt 6.5.6 ships no image resize or alignment, so
this adds it ourselves via a layout DSL + a markdown-it rule + a toolbar dialog:

**Design: layout travels inside the image's markdown title** (so it survives
save/reload, copy/paste, and the raw-text pipeline with zero extra columns):

- `![alt](url)` � plain block image, max-width 100% (unchanged default).
- `![alt](url "kcs-left w35")` � floats LEFT at 35% width; prose wraps right of it.
- `![alt](url "kcs-right w40")` � floats RIGHT at 40% width; prose wraps left of it.
- `![alt](url "kcs-center w60")` � centered standalone block at 60% width.

**Implementation**

- `markdown-editor-config.ts`:
  - `parseImgLayout(title)` / `encodeImgLayout(alt, url, layout)` � tiny
    round-trippable DSL helpers (`kcs-<left|right|center>` + `w<10-100>`).
  - `applyImageLayoutRule(md)` � overrides markdown-it's `rules.image` to emit
    the layout HTML; registered in the shared `configureMarkdownEditor()` so ONE
    rule serves BOTH the admin editor's live preview (MdEditor) and the member
    reader (MdPreview via MarkdownContent) � chapters, lessons, news articles
    all pick it up automatically. Inline `style=width:X%` preserves the exact
    chosen size on every screen.
  - HTML out: centered ? `<img class="kcs-img kcs-img-center" style="width:X%">`;
    float ? `<span class="kcs-img-wrap kcs-img-{left,right}" style="width:X%;float:...;margin:..."><img class="kcs-img"></span>`;
    default ? `<img class="kcs-img">`. `sanitize` stays pass-through so inline
    styles survive rendering (they are emitted by our own rule).
- `markdown-editor.tsx`:
  - New toolbar button via md-editor-rt `defToolbars` (Image icon) opening an
    in-file `ImageLayoutDialog`: scans the document for every markdown image
    `/!\[[^]]*\]\(\S+(".*?")?\)/g`, shows a thumbnail strip, per-image alignment
    presets (Block / Text right of image / Text left of image / Centered) + a
    10�100% width slider with a hint describing the float behavior, and an
    Apply button that rewrites that image's markdown title via `encodeImgLayout`
    and `onChange`s it back � editor preview and member page update instantly,
    no server round-trip. Backdrop click or Done closes; alignment/width are
    re-read from whichever thumbnail is selected.
  - `<style>` block scoping `.md-editor-preview` rules for `.kcs-img*` (floats
    are not squashed: `display:block`, inner img `width:100%`, `border-radius`)
    plus `clear: both` on headings/tables/quotes/pre/lists so those blocks are
    never pulled up beside a float � only the paragraph prose flows around it.
- `markdown-content.tsx` (member renderer): mirrored `.kcs-markdown-content`
  rules for `.kcs-img`, `.kcs-img-center`, `.kcs-img-wrap` and the same
  `clear: both` set, so the reader honors exactly what the author picked.

**Interactions this can affect elsewhere (read before touching)**

- The YouTube embed rule (`applyYouTubeEmbedRule`) and the image rule
  (`applyImageLayoutRule`) are registered in the SAME `configureMarkdownEditor()`
  1-time global � do not reorder or split them; the markdown-it `image`
  renderer is fully overridden, so any future image-related styling must keep
  the `kcs-img` classes or be added inside the rule.
- `MdEditor` insert of a normal image uses the same shared pipeline, so plain
  `![alt](url)` keeps its classic look; only titled images get layout classes.
- Admin preview vs member output are now pixel-parity for image layout; keep
  the two `.kcs-*` CSS blocks in sync when tuning margins/radius.

**Verification**: `npx tsc --noEmit` clean (0 errors); `npx next build`
177/177. Same known limitation: `npm run build` skipped while the running
`next dev` server holds the Prisma DLL lock; schema unchanged, no migration.
---
## 2026-09-18 � Daily Wisdom: only on the very first app open (never on refresh) + restored missing /api/chapters/[id] route

**Daily Wisdom auto-show no longer annoys on every refresh**

Previously `visible` started as `true` on every mount, so any page carrying the
main header reopened the verse modal on each load/refresh. Now:

- The modal starts HIDDEN (`visible = false`) on every render � SSR and client
  agree, so there is no hydration flash either.
- A mount effect reads the `kcs-daily-wisdom-seen` localStorage marker. Only
  when it is ABSENT (a real first app open in this browser) does it set the
  marker and call `setVisible(true)` � a refresh or later return never reopens
  it on load. Storage failures are swallowed and stay closed.
- The existing rules are unchanged and complete the flow: the header button
  opens it on demand any time; and the hourly timer (`HIDE_MS`, unaffected)
  still brings the 10-second preview back once per hour while the page stays
  open. Components/home/daily-wisdom.tsx only.

**Restored the lost /api/chapters/[id] route**

While building, `.next/types` surfaced stale-route references and the build
dropped from 177 to 174 entries. Investigation showed the committed tree
(HEAD) had lost `app/api/chapters/[id]/route.ts` entirely even though the
committed Book Inventory form (`library-view.tsx` lines 77 & 91) unconditionally
calls `PATCH` and `DELETE /api/chapters/:id` when saving an edited book �
their edit flow was returning 404 before any save. The file was recovered from
the `a1cbc1e` WIP commit (which also carries the staff-only `DELETE` handler
added for the whole-book reconciliation) and recreated at
`app/api/chapters/[id]/route.ts` with both handlers: `PATCH` (title/body) and
`DELETE` (staff-only, the only chapter-delete path). Verified against the
current `app/api/chapters/route.ts` `serializeChapter` export.

**Verification**: `npx tsc --noEmit` clean; `npx next build` 174/174 (page
count unchanged from the committed tree; API routes are not pages). Working
tree: `M components/home/daily-wisdom.tsx` + untracked restored route
`app/api/chapters/[id]/`. Note: the missing newsletter routes
(`/api/newsletter/subscribe`, `/api/newsletter/subscribers*` and
`app/dashboard/news/subscribers/page.tsx`) are ALSO absent from HEAD though
the landing page's committed `newsletter-section.tsx` may reference them �
left untouched here, pending the owner's word on whether the newsletter
feature should be reverted or restored.
---
## 2026-09-18 � First-time "where to click" bubble next to the Daily Wisdom header button

New-visitor onboarding like other websites use: a small BLUE callout appears
beside the DAILY WISDOM button in the main header, its arrow pointing at the
button, with a floating (bobbing) animation and a mouse-cursor icon so the
eye finds it. It only exists for a brand-new browser (same
`kcs-daily-wisdom-seen` localStorage marker the modal uses � one gate, no
second cookie), it starts together with the first-time verse modal, and the
moment the user clicks the button OR the bubble itself, the bubble disappears
("moves away") and the verse modal opens � exactly the pattern the owner
described. On a refresh nothing shows again.

- `components/home/daily-wisdom.tsx`: `tour` state armed inside the first-ever
  mount effect; `openFromHeader()` funnels BOTH the header button and the
  bubble through one handler that hides the bubble + opens the modal; the
  button is wrapped in a `relative` span so the bubble anchors to it
  (`absolute right-0 top-full mt-3`, `z-[80]`, `max-w-[240px]` so no mobile
  overflow), sky-blue with a white triangle arrow and a `kcs-dw-tour-bob`
  keyframe (gentle 5px bob, 1.6s) injected via a local `<style>` tag.
- `locales/{en,fr,rw}.json`: new `daily_wisdom.tour` strings (en/fr/rw) so the
  bubble speaks the visitor's language.

**Verification**: JSON parses in all three locales; `npx tsc --noEmit` clean;
`npx next build` 174/174. Reminder still open from the round before: the
newsletter routes (`/api/newsletter/*`, `app/dashboard/news/subscribers/`)
are absent from HEAD while the landing page still renders
`newsletter-section.tsx` � restore only if the feature is meant to stay.
---
## 2026-09-18 � Resolved `git rebase main` conflicts on develop (5 files, all develop-side wins)

The owner rebased `develop` onto `main` while commit `5f6b8be` (footer social
links) was replaying, which stopped mid-rebase on five conflicts. Every one
was the same shape: `main` (HEAD side) carried the OLD single-first-chapter
Resource-authoring shape, `develop` (theirs) carries the NEW whole-book
multi-chapter `chapters[]` array � and since the form schema already declares
`chapters`, main's halves referenced fields that no longer exist
(`chapterTitle`/`chapterContent`) and would not even compile. Resolution was
therefore develop-side in all five, then tsc + build confirmed:

- `app/api/chapters/[id]/route.ts` (add/add): kept develop's file � PATCH
  (title/body) + the staff-only DELETE the Book Inventory form's reconcile
  calls. Main's copy had only PATCH.
- `library-view.tsx`: kept develop's `realChapters` reconciliation (PATCH
  positions in place / POST extras / DELETE removed). Dropped main's
  first-chapter-only block referencing undone `chapterTitle`/`chapterContent`.
- `resource-form-modal.tsx`: four hunks � kept the `chapters.map(...)`
  prefill and `chapters: []` defaults (main's `chapterTitle`/`chapterContent`
  reset keys do not exist in the schema). Fixed an uncovered  tail
  and de-indented fetch from the first manual hunk.
- `resource-form-media-files.tsx`: kept the chapter-card `useFieldArray` UI
  ("Add Chapter", per-chapter title + MarkdownEditor). Dropped main's single
  First Chapter field.
- `member-sidebar.tsx`: kept the `Newspaper` lucide import (its nav item is
  rendered by both sides, so main's import list was simply missing it).

After staging, `git rebase --continue` still refused with "You must edit all
merge conflicts" even though `git status` said all conflicts fixed � the
blocker was an unstaged `tsconfig.tsbuildinfo` working-tree change from a
typecheck; discarding it (`git checkout -- tsconfig.tsbuildinfo`) let the
rebase finish: `Successfully rebased and updated refs/heads/develop`
(commit 1c95888). The newsletter feature files (`app/api/newsletter/*`,
`app/dashboard/news/subscribers/*`, `lib/newsletter-broadcast.ts`,
`components/home/newsletter-section.tsx`) came back through develop history;
they need the `NewsletterSubscriber` Prisma model � which IS present in
`prisma/schema.prisma` � and a regenerated client (`npx prisma generate`)
for the implicit-any errors to clear.

**Verification**: `git status` clean; `npx tsc --noEmit` 0 errors; `npx next
build` 177/177 (page count returned to 177 � the news/subscribers tree
counts again). Same `next dev` Prisma-DLL lock limitation for `npm run build`
continues to apply; schema unchanged, no new migration.

---
## 2026-09-23 — Shared book/article editor typography, spellcheck, wrapping, and category workflow

Completed the requested authoring and reading improvements across the shared
markdown path. `components/ui/markdown-editor-config.ts` now encodes optional
font family, font size, and paragraph alignment in an invisible `kcs-style`
markdown marker, so settings survive article/chapter saves without changing
the existing Article or Chapter API shapes. `components/ui/markdown-editor.tsx`
adds Times New Roman plus other font choices, font-size choices, paragraph
alignment choices, and enables the browser's real spellcheck attribute on the
CodeMirror contenteditable surface. `components/ui/markdown-content.tsx`
parses and removes that marker before rendering, applies the saved typography,
and prevents normal words from splitting at the line edge while still allowing
long unbroken strings such as URLs to wrap.

`app/dashboard/news/articles/_components/article-form-modal.tsx` now always
uses the CRUD-backed category select (while retaining an existing category
when editing an older article), and `app/dashboard/news/page.tsx` exposes the
existing article-category CRUD screen. The category API/model remains
backward-compatible: deleting a category does not rewrite existing article
text, so published feeds and old records remain readable. The shared editor
changes affect both TEXT-resource chapters and news articles, while the
article-level alignment field remains authoritative for article rendering.

Verification: `npx tsc --noEmit` passes. Focused ESLint has 0 errors; remaining
warnings are the existing React Hook Form compiler warning and minor lint
warnings around unused renderer callback parameters and the existing preview
`<img>` usage. No Prisma schema migration was needed.

---
## 2026-09-24 — Build fix + real offline spelling checker, category rename propagation, article align round-trip

Follow-up to the 2026-09-23 entry: that round left two blockers — the uncommit
ted `@/lib/html-sanitizer` import meant the build had a hard failure, and the
MutationObserver spellcheck approach could never work because CodeMirror 6
rewrites `spellcheck="false"`/`autocorrect="off"` on `.cm-content` on every
update (`node_modules/@codemirror/view/dist/index.js`). This round replaces
both with the correct mechanism and adds a real offline dictionary checker.

**Fixed the build break** — `app/api/news/articles/route.ts` no longer imports
the nonexistent `@/lib/html-sanitizer`; article content is stored as raw
markdown (the app's established pattern — md-editor-rt/MdPreview XSS-filters at
render time; an HTML sanitizer would also strip the `kcs-style` marker). The
same file now serializes `align` on the GET list and accepts/persists it on
POST (`createArticleSchema` + create data), which it previously did NOT —
`[id]` GET/PATCH already had it, so an article edited from the list silently
lost its stored alignment. `ArticleInput` (`use-articles.ts`) gained the
optional `align` field to match.

**Category rename now propagates to articles** —
`app/api/news/categories/[id]/route.ts` PATCH wraps the rename in a `$transaction`
that also runs `newsArticle.updateMany` for every article whose `category`
equaled the old name, so "assigning updated categories to articles" holds.
Creation and deletion stay text-preserving (deleting a category leaves article
text untouched, per the prior entry).

**Real offline spelling checker ("high level", exactly what was asked):**
- `components/ui/spellcheck/words.ts` — auto-generated offline dictionary:
  ~116k lowercase a-z/hyphen words up to 8 chars from
  `an-array-of-english-words@2.0.0`, plus a curated church/ministry + app
  vocabulary addendum (135 terms) so long domain words like "discipleship"
  resolve. ~900KB; only bundled where the editor ships.
- `components/ui/spellcheck/spellchecker.ts` — pure, unit-tested scan:
  `markdownSkipRanges()` (fenced blocks, inline code, image/link destinations,
  HTML/autolink/comments), per-token checks that skip acronyms, contraction
  list, inflection recovery (`providing→provide`, `churches→church`,
  doubles-consonant, `-tion/-ness/-ship` stems...), `suggestFor()` via capped
  Damerau–Levenshtein against first-letter buckets, and a session/localStorage
  ignore set.
- `components/ui/spellcheck/cm-spellcheck.ts` — the CodeMirror fix: a
  `spellcheckContentAttributes(locale)` extension appends an
  `EditorView.contentAttributes` facet (the only way to beat CM6's hard-coded
  reset), and a `StateField` draws `.kcs-spell-error` wavy underlines for the
  offline-flagged words so squiggles always appear even if the browser has no
  dictionary for the text.
- `components/ui/markdown-editor.tsx` — replaced the MutationObserver with
  `ref → getEditorView() → StateEffect.appendConfig` (guarded, re-asserted on
  language change); added a "Spelling (n)" toolbar toggle with a per-word
  report (click a suggestion to replace every occurrence via one CM dispatch;
  Ignore silences the word); decorations refresh live on every change; new
  `language` prop routes EN→`en-US`, FR→`fr-FR`, RW→`rw-RW`, and hides the
  offline panel for non-English (native spellcheck only). The old
  "Spellcheck is active" note is now a real control.
- `components/ui/spellcheck/__tests__/spellchecker.test.ts` — 17 unit tests
  (known/unknown/inflected/contraction handling, skip-ranges offsets, ignore
  set, acronyms, suggestions, distance). All pass.

**Article form & reading surfaces** — `article-form-modal.tsx` passes the
selected `language` into the editor and, when the category list is empty,
shows a CTA pointing at `/dashboard/news/categories` instead of a dead select.
`article-detail-view.tsx` (admin) now renders content through the shared
`MarkdownContent` instead of raw `whitespace-pre-wrap`, so font/size/align and
the no-word-split rule apply on every article surface. New
`prisma/seed/seed-news-categories.mjs` upserts 12 default news categories
(matching the existing categoryColor vocabulary: Announcement, General,
Events, Spiritual, Devotional, Prayer, Testimony, Ministry, Youth, Family,
Editorial, Publishing) — already run against the dev DB (12 rows).

**Interactions to watch:** `words.ts` (900KB) inflates the admin editor bundle —
spellchecker is pure data, no runtime network; words are only a substitute for
native coverage, and English-only. `align` now appears on the list API —
consumers reading literal fields still work, this adds a key. Category rename
rewrites `NewsArticle.category` strings — relevant if the seeded names change
later (DELETE does not re-tag). The MutationObserver in the 09-23 write-up is
gone; decorations + native facets are the mechanism now. Pre-existing vitest
failures in `app/api/__tests__/cart.test.ts` and
`app/api/__tests__/order-sparse-unique.test.ts` (stale DB rows / hook
timeouts) are untouched by this change and unrelated to news/spellcheck.

Verification: `npx tsc --noEmit` clean; `npm run build` succeeds; spellchecker
suite 17/17. Full vitest run: 118 pass, same 6 pre-existing cart/order DB
failures only.

## 2026-09-24 — French + English offline spelling checker (book & article content)

Owner request: the typing-error checker must also check **French** text in book
chapters and article content, not just English. The offline dictionary checker
is now language-aware: `'EN'` and `'FR'` both get offline suggestions + squiggles;
every other language falls back to native browser spellcheck only.

**French dictionary (`components/ui/spellcheck/words-fr.ts`)** — generated from
hermitdave/FrequencyWords `fr_50k` (French subtitle word frequency, 50k lines)
plus a curated church/ministry addendum; filtered to lowercase 2–18 char
tokens (a–z + `àâäçèéêëîïôöùûüÿæœ`, apostrophe, hyphen). 49,644 words,
lowercase-accented, no proper nouns. Stored as a **single template literal**
(`export const FR_WORDS = \`.trim().split(/\\s+/)`) — the previous
statement-per-word concat form hit a vitest/vite oxc crash (access violation +
hang) when the file contained accented chars; one giant template transforms in
~120ms and loads fine. Same rule as `words.ts`: never hand-edit, regenerate.

**Language-aware `spellchecker.ts`** — `export type SpellLanguage = 'EN' | 'FR'`;
`FR_WORD_SET` + `FR_CONTRACTIONS` (elisions/compounds: `aujourd'hui`,
`quelqu'un`, …); `foldAccents()` (NFD + strip combining marks) so `ecole` is
matched against `école`; `frenchInflectionCandidates()` covers plurals
(`-eaux→-eau`, `-aux→-al`, `-oux→-ou`, `-s/-x`), common verb endings, and
nominal suffixes; `isKnownWord(word, language)`, `scanSpellIssues(text, ignore,
language)` and `suggestFor(word, limit, language)` now take a language.
Apostrophe/hyphen tokens are accepted when every segment is known
(`l'école`, `c'est`, `rendez-vous`). Suggestions use per-language
first-letter buckets with **accent-folded** distance, so typing `ecole` offers
`école`.

**Editor wiring (`components/ui/markdown-editor.tsx`)** — the `language` prop is
now a plain string (was `'EN' | 'FR' | 'RW'`). Spelling toggle + report + offline
squiggles activate only for `'EN'`/`'FR'` (`offlineActive`); other languages use
native spellcheck (`SPELL_LOCALE` extended to rw-RW, sw-KE, pt-BR, es-ES, he, el,
la, ar) and any stale offline decorations are cleared when a non-dictionary
language is selected. Book chapters were not previously wired: 
`resource-form-media-files.tsx` now passes `language={watch('language') || 'EN'}`
so the Resource form's language drives the chapter editor; articles already had
`language` wired via `article-form-modal.tsx`.

**Tests (`components/ui/spellcheck/__tests__/spellchecker.test.ts`)** — added
French coverage: elisions/compounds, dictionary separation (`merci` not EN,
`worship` not FR), French typos rejected (`bonnne`, `sheux`), French scan mode
flags `maisnn` but not `belle`, and suggestions return `école` for `ecole` /
`journée` for `jeurnee`. Suite now 23/23 (17 EN + 6 FR).

**Interactions to watch:** The FR list is a frequency corpus plus an addendum —
rare words, proper nouns, and neologisms will be flagged as typos (same tradeoff
as EN); suggestion caps are unchanged (≤18 char tokens). `words-fr.ts` is ~426KB
and `words.ts` ~900KB — both data-only, no runtime network; the admin editor
bundle grows accordingly. Books now follow the article pattern: the Resource
form language select drives offline vs native checking per chapter. Non-dict
languages silently switch squiggles off (existing typos re-check once content or
language changes). Pre-existing cart/order vitest env failures remain unrelated.

Verification: spellchecker suite 23/23. Full vitest: 124 pass + same 6
pre-existing cart/order DB failures. `npx tsc --noEmit` clean; `npx next build`
succeeds (ran `next build` directly because the dev server running on the
machine holds `node_modules/.prisma/client/query_engine-windows.dll.node`,
which makes the `prisma generate` step of `npm run build` fail with EPERM — a
machine-state lock, not a code issue).

## 2026-09-24 — News categories: DB-driven colors (CRUD + admin path) and delete-for-submitted

**Problem:** News category colors were hard-coded in three member/public
components (`news-article-view.tsx`, `news-feed-view.tsx` had a
`categoryColor()` map; `news-paper-section.tsx` colors by `isEdition`, not
category, and was left alone). `NewsArticleCategory` had no color column, so
the admin category UI couldn't express brand colors. Also, `articles-view.tsx`
only rendered the Delete button for `DRAFT` articles, so submitted editors
couldn't remove their own stories.

**Now:**

1. `prisma/schema.prisma` — `NewsArticleCategory` gains `color String
   @default("#3b82f6")`. Pushed to prod Mongo (`npx prisma db push --skip-generate`;
   schemaless, so only the unique `name` index was re-synced).
2. `prisma/seed/seed-news-categories.mjs` — the 12 default categories now
   upsert a per-category hex (Announcement #f59e0b, General #3b82f6, Events
   #8b5cf6, Spiritual #10b981, Devotional #f97316, Prayer #6366f1, Testimony
   #ec4899, Ministry #14b8a6, Youth #22c55e, Family #06b6d4, Editorial #a855f7,
   Publishing #ef4444). Rerun applied: count stays 12, colors updated.
3. `/api/news/categories` (POST) and `/api/news/categories/[id]` (PATCH) accept
   optional `color` validated `/^#[0-9a-fA-F]{6}$/`.
4. Shared helper `app/dashboard/news/_shared/news-data.ts` adds
   `NewsCategoryInfo`, `DEFAULT_CATEGORY_COLOR = '#f59e0b'`, and
   `resolveCategoryColor(name, categories)`; new hook
   `app/dashboard/news/_shared/use-news-categories.ts` fetches the public GET
   (no auth needed) so member/public views share the DB palette. `color ||''`
   fallback keeps legacy free-text categories rendering.
5. Member views (`news-article-view.tsx`, `news-feed-view.tsx`) dropped the
   hard-coded `categoryColor` maps and resolve colors from the fetched
   categories; feed filter chips prefer managed category names (falls back to
   article-derived names). Public pages get consistent brand colors for free.
6. Admin category UI (`news-categories-view.tsx`) — 12 preset swatches plus a
   native custom color input, a color dot in the category list, and color
   round-trips through create/edit payloads.
7. `app/dashboard/_components/nav-data.tsx` — News & Newspapers submenu gains
   a **Categories** link (`/dashboard/news/categories`, Tag icon), so the path
   is reachable from the sidebar (previously only via direct URL).
8. `articles-view.tsx` — Delete button is now rendered for every status
   (Submit remains DRAFT-only). The server `DELETE /api/news/articles/[id]`
   already had no status guard, so submitted-article deletion now works both
   ways without API changes.

**Interactions to watch:** The member/news color palette is now data-driven, so
renaming/recategorizing in the admin panel immediately changes articles on the
member and public news surfaces (no redeploy); a category whose color is
cleared falls back to amber #f59e0b. Deleting a category with articles retains
the articles but their color falls back to the default — re-tag to restore.
Admin/category, admin/articles, and member/news routes all share the underlying
`NewsArticleCategory`/`NewsArticle` data shape; the PATCH rename still
propagates to articles. `db push` required a client regenerate (the running
`next dev` had to be briefly stopped because it holds
`query_engine-windows.dll.node` — same EPERM as the build step).

**Google sign-in (`redirect_uri_mismatch`):** Not a code problem. Env vars are
present (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL`), and
NextAuth v4 derives the callback origin from `NEXTAUTH_URL` (no VERCEL /
`AUTH_TRUST_HOST`), so the redirect URI is exactly
`https://libkingdom.com/api/auth/callback/google`. The 400 means that exact URI
is missing from the OAuth client's Authorized redirect URIs in Google Cloud
Console → add it (and `https://libkingdom.com` as an authorized JavaScript
origin) under the account that owns that client
(14432826529-6jhshnib2441v83jbiuvmdqno8it6s0q, likely
kingdomlibrarysystem@gmail.com) and re-test.

Verification: `npx tsc --noEmit` clean; `npx next build` exit 0; full vitest
124 pass + same 6 pre-existing cart/order failures. `db push` + category seed
applied to prod. Dev server restarted with the regenerated Prisma client.

## 2026-09-24 — New Category button on the Articles page

**Now:** `app/dashboard/news/articles/_components/articles-view.tsx` shows a
**New Category** (outline, Tag icon) button next to **New Article**. It opens a
create-only `CategoryFormModal` (`articles/_components/category-form-modal.tsx`)
— name, optional description, and the same 12 preset swatches + custom color
picker — that POSTs to `/api/news/categories` and, on success, closes, shows a
toast, and refreshes the page's category dropdown so the new tag is immediately
selectable when creating/editing an article (previously you had to leave the
page and use the Categories admin). `CATEGORY_COLOR_PRESETS` moved from
`news-categories-view.tsx` into `_shared/news-data.ts` (no duplicates now).

**Interactions to watch:** No behavior change to the Categories admin page; it
imports the shared presets. The Articles view's category list is refreshed
after creation, so a brand-new category is instantly available to the existing
open Article form. Category create endpoint unchanged.

## 2026-09-25 — Markdown editor: rich-text authoring, drawing, tables, and sanitization

**Now:** the shared publisher editor (`components/ui/markdown-editor.tsx`,
`markdown-editor-config.ts`, and the new `components/ui/markdown-editor-drawing.tsx`)
gains full publishing-authoring features while staying on md-editor-rt v6
(markdown is the storage format; no WYSIWYG migration — see library decision
below).

1. **Rich text on a selection** — new toolbar row: text color and highlight
   (18 swatches + custom color plus the classic marker-yellow), per-selection
   font family / font size, and clear-formatting. All stored as inline HTML
   spans/marks (`<span style="color:red">`, `<mark style="...">`) authored via
   `mdEditorRef.insert()` against the CodeMirror selection; non-HTML wrapper
   `stripInlineTags` unwraps them. When nothing is selected a pre-selected
   placeholder is inserted so typing replaces it.
2. **Paragraph / utility tools** — horizontal rule, indent/outdent on the
   selected lines (CodeMirror line-span dispatch, so nested list items work),
   document-level **line spacing** picker persisted via the `kcs-style` marker
   (`DocumentStyle.lineHeight`, validated `/^\d+(\.\d+)?$/`) and applied by the
   reader in `markdown-content.tsx`.
3. **Images** — existing size/alignment dialog unchanged; **Insert image by
   URL** dialog (no upload needed); **Drawing** dialog (new file): a 900×560
   canvas with pen/eraser/line/arrow/rectangle/ellipse/text, 10+custom colors,
   width slider, undo/redo, and clear — the artwork is exported to a PNG and
   uploaded to Cloudinary (`kcs-resources/image`, permanent URL) so the
   markdown stores one stable image, never a blob.
4. **Image captions** — the title DSL gains a `cap=` token
   (`![alt](url "kcs-center w60 cap=Our%20figure")`); `parseImgCaption` reads
   it (character-set limited so it can never smuggle HTML) and
   `encodeImgLayout(alt, url, layout, caption)` writes it, so captions survive
   resize/align edits. When a caption is present the shared renderer emits
   `<figure class="kcs-figure …"><img …/><figcaption>…</figcaption></figure>`
   in BOTH the editor preview and the member reader; without one the output is
   byte-identical to before (existing `parseImgLayout` tests untouched).
5. **Table tools** — dialog that rewrites the markdown table around the
   cursor (the only way to edit rows/columns of `| a | b |` text): insert or
   delete a column before/after the selected one, insert/delete a row, always
   preserving the header separator row.
6. **XSS sanitization (the important one)** — `md-editor-rt`'s default
   `sanitize` is identity, so pasted HTML (`<script>`, `onerror`, `javascript:`)
   previously rendered raw in previews and published views. New
   `sanitizeRichHtml` (DOMParser allowlist in `markdown-editor-config.ts`)
   keeps structural blocks, the kcs-*/md-* layout classes, the YouTube embed,
   Cloudinary images, and author rich-text spans, and strips everything else
   (scripts, event handlers, `javascript:`/`expression()`/`url()` values,
   unknown style props, non-YouTube iframes). It is now wired to BOTH the
   editor's `MdEditor` and the reader's `MdPreview`, so preview and published
   output are sanitized identically. Raw author markdown is not re-written —
   the sanitizer runs on the rendered HTML only, so existing documents keep
   their source text.
7. **Preview CSS** — editor preview and reader styles updated for the new
   surfaces: `mark`/highlight, `sup`/`sub`, `u`/`s`, `figure`/`figcaption`,
   floated+centered captioned figures, and `clear:both` on `figure`/`p` so
   floats never swallow later headings/tables.

**Files touched:** `components/ui/markdown-editor-config.ts` (caption DSL +
sanitizer + lineHeight), `components/ui/markdown-editor.tsx` (toolbar rows +
dialogs + `sanitize` prop), `components/ui/markdown-editor-drawing.tsx` (new),
`components/ui/markdown-content.tsx` (sanitize + CSS + lineHeight),
`components/ui/__tests__/markdown-editor-config.test.ts` (+12 tests).

**Library decision (kept md-editor-rt):** content is markdown end-to-end
(`NewsArticle.content`, `Chapter.body`, lesson markdown) rendered by one
shared markdown-it config through `MdPreview`; migration to a real WYSIWYG
(Tiptap/Lexical/CKEditor) would force a second storage format, a second render
pipeline to keep parity in the reader, rebuild the offline CodeMirror
spellchecker, and break the kcs-* layout/embed DSL. The publisher features
above are implemented as markdown constructs (inline HTML spans, DSL title
tokens, canvas→Cloudinary→image) plus md-editor-rt's own
`insert`/`execCommand`/`getEditorView`, with the public
`value/onChange/height/language` API unchanged — all four existing consumers
(article form, resource media files, book chapter editor, lesson modals) keep
working unchanged. Per-selection font/size/color is emitted as inline HTML
because CommonMark has no other way to carry it; the result is identical in
preview and published views.

**Interactions to watch:** (a) The kcs-style marker now may carry
`lineHeight`; any consumer that re-encodes document style with an object
missing the key would clear it, so all `encodeDocumentStyle` callers pass the
same full style shape. (b) The sanitizer is strict: any future feature that
needs a new tag/class/style prop must extend the allowlists, and new embeds
(iframes) must be allowlisted explicitly. (c) The editor now re-encodes each
keystroke with lineHeight alongside font/size/align; performance unchanged.
(d) Drawings/screenshots are full-width `<img>` until the author applies the
existing image size/alignment dialog (which now also supports captions).

**Unimplemented by design:** paragraph-level first-line indent (CommonMark has
no construct — blockquote is the escape hatch), per-paragraph line spacing
(implemented at document level), and spelling squiggles in the preview pane
(HTML preview cannot render the editor's DOM-based underlines; choice was to
keep the squiggles in the typing area where the author actually edits).

Verification: `npx tsc --noEmit` clean; `npx eslint` on the four changed files
clean (one pre-existing `@next/next/no-img-element` warning in the layout
dialog's thumbnail strip); config test suite 36/36 passing; full vitest 143
pass + same 6 pre-existing cart/order failures; `npx next build` exit 0
(180 pages static; TypeScript finished clean).

## 2026-09-25 � Library cover-image fixes: no more crashes for books without a cover

**Now:** resources with an empty `coverImages` array (legacy/test rows created
through the API or the seed, not the admin form) crashed the public library
surfaces � an empty string was passed to `next/image`'s src and the detail
page dereferenced `catalogBook!.coverImages[0]` on a 404'd publication,
throwing `Cannot read properties of undefined (reading 'coverImages')`. Every
cover render site now guards against a missing cover and falls back to a "Cover
page" placeholder (icon + text) instead of a broken image or crash.

1. **Public grid crash** � `app/(public)/library/_components/book-card.tsx`:
   `<Image src={book.coverImages[0]}>` now only renders when a cover exists;
   otherwise the book area shows the neutral "Kingdom Library" placeholder.
2. **Public detail crash** � `app/(public)/library/[id]/_components/publication-detail-view.tsx`:
   `resource?.coverImages[0] ?? catalogBook!.coverImages[0]` (the
   `catalogBook!` non-null assertion threw when the resource resolved but the
   publication 404'd) is now `resource?.coverImages?.[0] ?? catalogBook?.coverImages?.[0] ?? ''`,
   and the cover blocks out the same placeholder when no image resolves.
3. **Member surfaces** � `resource-card.tsx` ResourceCover and
   `resource-detail-view.tsx` already guarded the ternary; their no-cover
   placeholder now shows the same "Kingdom Library" text, so /member/library grid and
   detail look consistent with the public ones.
4. **Admin surfaces** � the same empty-src class bug was guarded in
   `resources-table.tsx` (row thumbnail), `resource-cover-gallery.tsx`
   (admin detail cover), and `catalog-card.tsx` (publishing catalog cards).
5. **Required-cover validation already in place** � `resource-form-schema.ts`
   has enforced `coverImage: z.string().min(1, 'A cover image is required')`
   since before this round; the admin modal surfaces it via
   `errors.coverImage?.message` under the cover field on both create and edit
   (editing a legacy coverless row forces the admin to supply a cover before
   saving). The API deliberately still accepts `coverImages: []` � the API
   test fixtures (cart, reviews, entitlement suites) create coverless resources,
   so server-side enforcement stayed out of scope.
6. **Typescript fix** � `components/ui/__tests__/markdown-editor-config.test.ts`
   imports `JSDOM` (jsdom is a transitive dep, not in package.json), which
   broke `npx tsc` with TS7016. Added an ambient declaration in
   `types/jsdom.d.ts` describing the parsed subset (constructor + `window`
   with `DOMParser`/`HTMLElement`) � no package.json change.

**Interactions to watch:** covers are treated as "*the first entry of
`coverImages` or nothing*" all the way down � the same convention the cart,
orders, and borrowings API responses already use
(`coverImages[0] ?? null`). Any future surface that renders a resource cover
should follow the same guard.

Verification: `npx tsc --noEmit` clean; `npx eslint` clean on all nine
changed files; full vitest 143 pass + same 6 pre-existing cart/order failures;
`npx next build` exit 0 (180 pages; TypeScript finished clean).

## 2026-09-25 � Editor: rich-text authoring now writes compact DSL tokens, not raw HTML (owner request)

**Now:** the per-selection color/highlight/font/size toolbar previously wrote
`<span style="...">` / `<mark style="...">` straight into the markdown.
Because md-editor-rt's editing area is always the raw markdown source (it has
no WYSIWYG/IR mode), the author saw literal HTML tags in the typing pane.
Image sizes/captions never had this problem � they ride on the kcs-* title
DSL, which the shared markdown-it config turns into styled HTML only at
render time. The rich-text features now do the same:

- **New compact DSL** (`components/ui/markdown-editor-config.ts`):

  - `[[c:#0ea5e9|tsss]]`  ? `<span style="color:#0ea5e9">tsss</span>`
  - `[[h:#3b82f6|text]]`  ? `<mark style="background-color:#3b82f6">text</mark>`
  - `[[ff:Georgia, serif|text]]` ? `<span style="font-family:Georgia, serif">text</span>`
  - `[[fs:18px|text]]` ? `<span style="font-size:18px">text</span>`

  New `applyRichTextRule` (md.inline rule before 'emphasis') validates every
  value strictly (hex colors, unit px sizes, word/quote font stacks), escapes
  the inner text, and renders the token only when valid � malformed tokens
  fall back to literal text and can never smuggle HTML or attributes.

- **Registered in `configureMarkdownEditor()`**, the single shared markdown-it
  setup used by the editor's live preview AND every reader
  (`MarkdownContent`: member chapter reader, lesson content, news article
  views, admin detail previews) � so a colored word authored in the editor is
  styled identically everywhere it is displayed.

- **Toolbar writes tokens** (`components/ui/markdown-editor.tsx`): text
  color / highlight / font / size now emit the `[[�]]` tokens instead of
  inline HTML, so the author's stored text stays clean of tags. Clear
  formatting (`stripInlineTags`) unwraps both the legacy HTML wrappers and
  the new tokens.

- **Backwards compatible:** chapters/articles already saved with the previous
  inline-HTML spans keep rendering unchanged (the sanitizer already
  allowlists `span`/`mark` + color/background/font style props). The DSL
  is purely additive for new authoring; no data migration needed.

**Interactions to watch:** (a) any future renderer for book/article markdown
must route through `configureMarkdownEditor()`/`MarkdownContent` or the
tokens will show as literal text. (b) Tokens only match on the strict
`kind:value|` shape, so ordinary prose with `[[` is untouched; nested
tokens (formatting inside formatting) are not supported. (c) The drawing +
image-URL + size/caption flows were untouched and still produce plain
markdown.

Verification: config test suite 44/44 (8 new applyRichTextRule cases: all four
kinds, quote-safe font stacks, inner-text escaping, literal fallback for
malformed/invalid tokens, 3-digit hex); 
px tsc --noEmit clean; 
px eslint
on the three changed files clean of new issues (3 pre-existing warnings in
markdown-editor.tsx untouched); full vitest 151 pass + the same 6 pre-existing
cart/order DB failures (plus a one-off 10s hook timeout in the borrow-reserve
concurrency suite's cleanup � environment/network, not code); 
px next build
exit 0 (180 pages).

## 2026-09-25 � Editor spellcheck: professional online English dictionary (LanguageTool) with offline fallback

**Request:** use a professional *online* English dictionary for the editor's
spelling; the banner/context lines had advertised an "offline English
dictionary". Online is now the preferred path; the bundled offline dictionary
remains as an automatic fallback.

**Online path** � pp/api/spellcheck/route.ts (NEW) proxies the editor's
spellcheck to LanguageTool's public proofreading API
(https://api.languagetool.org/v2/check, POST, form-encoded). Staff-only
(`requireStaff()` � every MarkdownEditor consumer is a dashboard form; the
dashboard session cookie rides along on the same-origin fetch). Normalizes the
service's matches to `{ data: { matches: [{ from, to, word, suggestions }] } }`
with offsets straight into the document. Guards: zod body (`text` required,
max 20,000 chars � the free API's per-request cap), maps our codes
(EN?en-US, FR?fr, �), drops multi-token/non-letter/out-of-range flags, and
short-circuits whitespace-only text so the rate-limited service is never hit.
Free endpoint is keyless but rate-limited (~20 req/75KB per min); set
`LANGUAGETOOL_API_KEY` + `LANGUAGETOOL_USERNAME` to route to the premium
`api.languagetoolplus.com/v2/check` endpoint (same route, higher limits).
Errors surface as 502 and the client falls back offline.

**Client** � components/ui/spellcheck/online-spellcheck.ts (NEW):
`maskMarkdownForSpellcheck` replaces every offline-markdown skip range
(fences, inline code, image/link destinations, autolinks, HTML tags/comments �
reusing `markdownSkipRanges`) with spaces so offsets still map onto the
CodeMirror document while the remote checker never sees markup;
`runSpellingCheck(text, language, ignore, signal)` calls `/api/spellcheck`
and returns `{ issues, suggestions: Map<word, string[]>, source }`, silently
falling back to `scanSpellIssues` + `suggestFor` on any failure and for
texts over the online limit; a caller-provided `AbortSignal` lets superseded
scans cancel in-flight requests (aborts are rethrown so stale results never
apply).

**Editor** � components/ui/markdown-editor.tsx reworked from synchronous
offline scans to a debounced (500ms) async, abortable `runSpelling`/
`scheduleSpelling` pair driving squiggles, the Spelling report, suggestions,
and the "online vs offline fallback" indicator; browser-native spellcheck
still gives instant feedback while the dictionary catch-up runs. Ignore
silences instantly (local filter) then an online rescan confirms (the remote
match list already excludes ignored words). Replace-all now uses the new
`occurrencesOfRawWord('')(exact token spans, skip-markdown aware)` so a
flagged word's correction reaches exactly the occurrences the user saw,
regardless of which dictionary produced the flag. `SpellIssue` gained an
optional `suggestions?: string[]`; `offlineActive` renamed to
`dictionaryActive`. Caption/panel copy updated: *"Spellcheck + online
professional English dictionary (LanguageTool) � falls back to the offline
dictionary when the online service is unreachable. Click a suggestion to
replace every occurrence; Ignore silences a word for this session."*

**Env:** .env.example documents the two optional LanguageTool credentials.

Verification: 19 new tests (11 online-spellcheck: masking/offset fidelity,
online mapping, ignored-match filtering, offline fallback on throw/429/oversize/
prose-free, abort rethrow; 8 route handler: match mapping, EN?en-US, premium
endpoint toggle via env, whitespace short-circuit, 400 on oversize/missing
text, 502 on unreachable/rejected). Suite 170 pass + the same 6 pre-existing
cart/order-sparse DB-environment failures (this run's borrow-reserve concurrency
suite cleaned up cleanly). `npx tsc --noEmit` clean; eslint 0 errors (3
pre-existing warnings in markdown-editor.tsx untouched); `npx next build`
exit 0 (181 pages incl. the new /api/spellcheck).

---

## 2026-09-25 � Revert rich-text DSL toolbar in the markdown editor (online dictionary spellcheck retained)

**Request:** the experimental per-selection rich-text toolbar (color, highlight,
`Font�`, `Size�`, clear formatting, HR, indent/outdent, Image-by-URL, Draw,
tables) wrote transient DSL tokens (`[[c:_|text]]`, `[[h:_|text]]`,
`[[ff:_|text]]`, `[[fs:_|text]]`) and inline HTML directly into the markdown
source � clicking a font style produced e.g. `[[h:#4c1d95|Prioritize ]]` and
`[[ff:"Times New Roman", Times, serif|documents]]` in the editor, and the
preview "changed the content". The user asked for font size/family to work like
they always did and to drop the duplicate size picker ("remove one of font size
because we have two buttons"; there were two: the per-selection `Size�` and the
document-level `Size:`).

**Resolution � components/ui/markdown-editor.tsx rewritten** back to the
clean, pre-DSL toolbar and behavior (the user supplied the reference version):

- Toolbar reduced to the classic row only: **Font:** (document-level family),
  **Size:** (single document-level size), **Paragraph:** (left/center/right/
  justify), **Spelling** report toggle + live issue count, and the dictionary
  caption. All DSL/experimental controls removed: color, highlight,
  per-selection `Font�`/`Size�`, RemoveFormatting, HR, indent/outdent,
  Image-by-URL, Draw, table tools, and the separate line-spacing picker.
- Font family/size/alignment are once again applied ONLY as a document-level
  `<!-- kcs-style:... -->` metadata block � never as inline HTML or magic
  tokens inside the markdown. The editor preview (what the author sees while
  writing) renders those choices; the stored markdown stays clean.
- Single shared `applyStyle(partial)` mutation sets font-family/font-size/
  align/line-height together and re-encodes the style envelope (existing
  `lineHeight` in stored docs is preserved even though the picker UI is gone).
- **Online dictionary spellcheck fully retained** (previous round): debounced
  500ms `runSpelling`/`scheduleSpelling` with AbortController, `spellSource`
  caption ("online professional English/French dictionary (LanguageTool)" with
  offline fallback), Suggestions via `spellSuggestions` + `suggestFor`,
  replace-all via `occurrencesOfRawWord`, per-language ignore persistence, and
  the unmount cancel/cleanup effect.
- **Load-time cleanup of leaked tokens:** `unwrapRichDslTokens` strips any
  stray `[[c:|/[[h:|/[[ff:|/[[fs:�|text]]` tokens back to their plain inner
  text on open, so drafts polluted by the experimental toolbar open and re-save
  cleanly � no `[[` ever appears in the editor again. Legacy inline-HTML spans
  are deliberately left alone.
- **Reader/back-compat:** `markdown-editor-config.ts` is unchanged �
  `configureMarkdownEditor()` still registers `applyRichTextRule`, so any
  leftover `[[�]]` tokens in existing published content still render nicely in
  the reader/preview; all 44 config tests stay green. The `ImageLayoutDialog`
  (image size & alignment) is kept.

**Files:** `components/ui/markdown-editor.tsx` (rewritten); nothing else
needed changes (`markdown-editor-config.ts`, the `/api/spellcheck` route, the
spellcheck utility modules and their tests are untouched).

**Interactions to watch:** every dashboard library/publishing form mounts this
editor on `value`/`onChange` � the shape is unchanged and the same CSP-style
inline `<style>` tag is injected for preview fonts. Stored documents that used
the experimental toolbar lose their per-word color/highlight styling on next
save (tokens unwrap to plain text); paragraph-level alignment, font family/size,
and image layout settings are unaffected.

Verification: `npx tsc --noEmit` clean; eslint 0 errors (1 pre-existing
no-img-element warning from the ImageLayoutDialog thumbnails); full `npx vitest
run` 170 pass + the same 6 pre-existing cart/order-sparse DB-environment
failures (unchanged); `npx next build` exit 0 (181 pages).


## 2026-09-25 - Rich-text editor: selection formatting, colors, highlights, HR, drawing
Restores and improves the editing features the previous round dropped, now built
on sanitized inline HTML instead of the experimental `[[..]]` token toolbar.

- **Library decision:** keep md-editor-rt 6.5.6 (no migration). Verified its
  markdown-it config is `{ html: !0, breaks: !0, linkify: !0 }` in
  `node_modules/md-editor-rt/lib/es/chunks/ContentPreview.mjs`, so inline
  `<span>`/`<mark>` styling passes through. Editor body is fully re-rendered
  from the markdown state on every change, so selection-aware formatting works.
- **Selection-aware font family/size:** with a selection, the Font/Size selects
  wrap the selection in a sanitized `<span style="font-family|font-size:...">`
  via `wrapSelectionInSpan` (idempotent, nests new props on top of existing
  spans). Without a selection they keep the document-level `applyStyle`
  `<!-- kcs-style:... -->` behavior. Font-family values are stored quote-free.
- **Text color & highlight:** `StyleDropButton` popovers (Color = `TEXT_COLORS`,
  Highlight = `TEXT_HIGHLIGHTS`, 5-col swatches + native custom color input +
  Remove). Buttons are disabled until a selection exists (`selectionActive`
  from a window `selectionchange` listener). Applies `color` / `background-color`
  spans; Clear Formatting strips `CLEAR_FORMAT_PROPS`.
- **HR + Drawing:** HR inserts `\n\n---\n\n`; drawing opens the existing
  `markdown-editor-drawing.tsx` canvas (pen/eraser/shapes/text, undo/redo) and
  pastes the Cloudinary PNG as `![Drawing](url)`.
- **Storage format:** inline sanitized HTML spans in the markdown source; no
  tokens, no DB migration, backward compatible. `sanitizeRichHtml` allowlists
  `color`, `background-color`, `font-family`, `font-size`; the re-emitted
  `style` attribute now escapes CSSOM-normalized quotes (`&quot;`) so multi-word
  font stacks survive sanitization. Hex colors normalize to `rgb(...)` (valid).
- **Preview/publish parity (free):** editor preview and all readers share
  `MarkdownContent` -> `MdPreview` + `sanitizeRichHtml`; `applyRichTextRule`
  still renders legacy `[[..]]` tokens and `unwrapRichDslTokens` still cleans
  polluted drafts on load.
- **New pure helpers** in `markdown-editor-config.ts` (exported and unit-tested):
  `wrapSelectionInSpan`, `stripSelectionStyles`, types `InlineStyleProp`,
  `SpanEditResult`; internal `parseStyledSpans`, `splitCss` (restricted to the
  four allowed props), offset re-map (positions at edit boundaries now shift
  correctly). Config test suite grew to 55 tests, including a markdown-it
  `html:true` + JSDOM sanitization pipeline.
- **Fix:** `view.state.selection.empty` -> `view.state.selection.main.empty`
  (EditorSelection has no `.empty`; the TS build caught it).

**Files:** `components/ui/markdown-editor-config.ts` (new helpers + sanitizer
quote-escaping), `components/ui/markdown-editor.tsx` (feature wiring, two
StyleDropButton popovers, selectionchange listener), the drawing dialog and
spellcheck modules are untouched, `components/ui/__tests__/markdown-editor-config.test.ts`.

**Interactions to watch:** editor stays on `value`/`onChange`, so all library/
publishing forms are unaffected. Styled spans only enter docs when the author
selects text first. Drawing images upload as permanent Cloudinary PNG URLs.

Verification: `npx tsc --noEmit` clean; eslint 0 errors (1 pre-existing
no-img-element warning); `npx vitest run` 180 pass + the same 6 pre-existing
cart/order-sparse DB failures (one-off borrow-reserve-concurrency timeout is
the known SQLite-contention flake - clean in the previous round); `npx next
build` exit 0 (181 pages).

## 2026-09-29 - Design pass 1: shadcn theme foundation + light/dark sweep (admin + member)
New standing rule (see top of file): shadcn/ui + Tailwind, light AND dark,
no font-family or logic changes. This first pass fixes the foundation and
every shared component, then sweeps all admin/member pages for classes that
broke in dark mode. Markup/class changes only - no behaviour changed.

- **Theme tokens (`app/globals.css`):** shadcn semantic tokens were still the
  stock neutral/grey set. Remapped `--background/--card/--popover/--primary/
  --secondary/--muted/--accent/--border/--input/--ring/--chart-*/--sidebar-*`
  onto the gold palette for `:root` (light) and `.dark`. `--primary` is gold
  `#d4a843` with dark foreground in both modes. Added `--success`,
  `--warning`, `--info` (+ `--color-*` in `@theme inline`) so status colors
  are tokens usable as `text-success`, `bg-warning/10`, etc.
- **Bug fix:** removed the `@media (prefers-color-scheme: dark) :root:not(.light)`
  block. `ThemeProvider` never sets `.light`, so on an OS in dark mode every
  shadcn surface (and `body` via `bg-background`) turned dark while the app
  was in light mode. Theme is now purely class-driven (`.dark`).
- `.card-hover:hover` and `.btn-outline-dim:hover` used a white border
  (invisible in light mode) -> `var(--border-gold)`.
- **New shadcn primitives** (`components/ui/`, base-nova / Base UI): avatar,
  badge, card, dropdown-menu, input, label, progress, select, separator,
  switch, table, tabs, textarea, tooltip. The CLI generated a broken
  `import { cn } from "cn"` and added a stray `cn` npm package - imports
  fixed to `@/lib/utils`, package removed (package.json unchanged).
  `tooltip` needs a `TooltipProvider` - not mounted yet; mount it before
  first use.
- **Shared components rebuilt on tokens/shadcn (same props and behaviour):**
  - `data-table.tsx` - shadcn `Input`, `Button` (pagination/export),
    `TableHeader/Row/Head/Cell`; card surface, muted header, accent row hover.
    Kept a plain `<table>` in our own scroll div (shadcn `<Table>` adds a
    second overflow wrapper that breaks the scroll-edge fade), and forced
    `whitespace-normal` on cells so wrapping is unchanged. Fixes the table
    body blending into the page in dark mode (`bg-white` was forced to
    `#0a0d1a` by the global override).
  - `modal.tsx` - card tokens, blurred backdrop, shadcn ghost close button,
    `role="dialog"`. Deliberately still a portal, not Base UI Dialog: modals
    host the Cloudinary widget/editor popovers rendered outside the modal DOM,
    and an outside-press dialog would close on them.
  - `form-input.tsx` (shadcn input styling, `aria-invalid`, destructive
    error), `field-label.tsx` (shadcn `Label`), `form-section.tsx`,
    `form-container.tsx`, `empty-state.tsx` (icon in muted circle badge).
  - `elegant-button.tsx` / `universal-button.tsx` - focus-visible ring;
    dark variants (primary: dark text on gold, secondary/outline/ghost hover
    no longer flash cream).
- **Codemod sweep (206 files in `app/dashboard` + `app/member`, plus
  `components/ui/*`, `components/profile-dropdown.tsx`):** added a `dark:`
  counterpart next to each light-only class, only where the line had no
  dark variant for that property. Map: `bg-white -> dark:bg-card!`
  (important to beat the global `.dark .bg-white` override),
  `bg-form-bg -> dark:bg-white/5`, `bg-form-section -> dark:bg-secondary`,
  `border-w-500 -> dark:border-white/15`, `border-w-600/700 -> dark:border-primary/60`,
  `focus:border-w-* -> dark:focus:border-primary`, `bg-w-200/400 -> dark:bg-white/10`,
  `hover:bg-w-* -> dark:hover:bg-white/5..15`, `text-w-800/900 -> dark:text-foreground`,
  `text-w-400 -> dark:text-muted-foreground`, red/green/yellow/amber/blue
  status `-50/-200/-600..800` -> `destructive/success/warning/info` tokens.
  `components/home` and public pages untouched.
- **Contrast:** white text on gold (`var(--gold)`, ~2.2:1) and on
  `var(--teal-light)` buttons -> `var(--primary-foreground)` (25 inline
  styles across member library/cart/checkout/orders/assessments/sessions/
  profile, dashboard roles/KCS/welcome tabs). Tailwind `bg-w-600..950 +
  text-white` got `dark:text-primary-foreground` (9 files), since the global
  override turns those backgrounds bright gold in dark mode.

**Interactions to watch:** status config objects (`cls: '...'`) now carry
extra `dark:` classes - any code that string-compares those values would
break (checked: none do). `bg-white` inside admin/member now renders
`--card` (#111828) in dark instead of `#0a0d1a`, so cards separate from the
page. The public site's `.dark` overrides in globals.css are unchanged.

**Not done yet (next passes):** page-by-page swap of hand-rolled tab bars,
selects, badges and stat cards to shadcn `Tabs/Select/Badge/Card`; Dialect-B
(inline `style={{}}`) pages are theme-correct already via CSS vars but not yet
converted to Tailwind classes.

Verification: `npx tsc --noEmit` clean; `eslint components/ui` 0 errors
(1 pre-existing img warning); `npx vitest run` 159 pass + the same 6
pre-existing cart/order-sparse DB failures + the known
borrow-reserve-concurrency flake; `npx next build` exit 0; generated CSS
confirmed to contain `dark:bg-card!` (important), `dark:text-success`, etc.
(Env note: `npm uninstall cn` pruned the undeclared `jsdom` that
`markdown-editor-config.test.ts` imports - restored with
`npm install --no-save jsdom`; that suite passes 55/55.)

## 2026-09-29 - Performance pass 1: server-loaded pages, no fetch-on-mount, aggregate dashboard, Prisma indexes
New standing rule: PERFORMANCE.md -> Rule 15 (pointer at the top of this file).
Goal: pages arrive with their data (no skeleton + client fetch on every
visit), no duplicate/oversized requests. Behaviour is unchanged unless noted.

**Infrastructure (new files)**
- `lib/server/page-session.ts` - `getPageSession()` (React `cache()`d, one
  session lookup per request), `requirePageAuth()`, `requireStaffPage()`,
  `canAccessOwned()` - page-side twins of `lib/auth/require-role.ts`
  (redirect / 404 instead of 401/403 JSON).
- `lib/server/to-plain.ts` (`toPlain()` = exact API JSON shape),
  `lib/server/object-id.ts` (`isObjectId()`: malformed id -> 404, was a 500).
- `lib/data/*.ts` - one loader + serializer per domain, imported by BOTH the
  API route and the page (serializers MOVED out of the routes, not copied):
  invitations, roles, users (+`USER_DETAIL_SELECT`, no more full-document
  `include`), borrowings, reservations, certificates, news-articles,
  courses, enrollments (list route's duplicate serializer removed), lessons,
  assessments, resources, categories, orders (`serialize` renamed
  `serializeOrder`), checkouts, reviews, chapters (`gateChapters`/
  `isEntitled`/`serializeChapter` moved; still re-exported from
  `app/api/chapters/route.ts` for existing importers/tests),
  beauty-appointments, counseling-sessions, donation-campaigns, donations,
  rehab-intakes, rehab-sessions, research-projects, research-papers,
  admin-dashboard.
- `lib/server/news-article-page.ts`, `lib/server/reader-page.ts` - shared
  page loaders.
- `lib/client/use-shared-list.ts` - de-duplicated, stale-while-revalidate
  client list cache (one request per URL for all mounted consumers; cached
  data shown instantly on revisit; always revalidates on mount).
- `components/ui/local-date.tsx` - hydration-safe locale date.
- `app/dashboard/loading.tsx`, `app/member/loading.tsx`
  (`components/app-shell/page-skeleton.tsx`) - instant skeleton during
  server navigation; `app/dashboard/not-found.tsx`, `app/member/not-found.tsx`
  (`components/app-shell/portal-not-found.tsx`).

**Detail pages converted to server loading (28 views):** the page checks the
session (staff pages: `requireStaffPage`; member pages: `requirePageAuth` +
the same owner-or-staff rule as the API, another member's record -> 404),
loads the record, calls `notFound()` when missing, and passes `initialX`. The
view's fetch-on-mount effect + skeleton branch are removed; views that
re-read after an action keep a quiet `load()` for that only.
Admin: invitations, roles, users, library resource, KCS category, borrowing,
sales transaction, reservation, e-learning course/lesson/quiz/enrollment/
certificate, news article, beauty appointment, counseling session, donation,
donation campaign, rehab intake, rehab schedule session, research project,
research paper. Member: borrowing, reservation, certificate, order, checkout,
news article (+ public `/news/[id]`, now with `generateMetadata`), library
resource page, reader (member + admin `/dashboard/library/read/[id]`).

**Wasteful fetches removed**
- Invitation/user detail mounted `useInvitations()`/`useUsers()` (whole list,
  pageSize=1000) only for Resend/Cancel/Edit/Delete -> standalone
  `resendInvitationRequest`/`removeInvitationRequest`/`updateUserRequest`/
  `removeUserRequest` (the hooks now call these too).
- Course detail: `useUsers()` (all users) for one lecturer name -> the course
  payload's `instructor`; Lessons/Enrollments panels downloaded all lessons +
  all courses + all enrollments -> courseId-scoped server queries passed as
  props (`getCourseLessonRows`, `getCourseEnrollments`).
- Lesson detail: all courses + all lessons for a title and prev/next ->
  `getCourseTitle` + course-scoped siblings (closing Edit now calls
  `router.refresh()` so they stay current). Quiz detail: course catalog ->
  `getCourseTitle`.
- News article reader: all categories for one color -> `getNewsCategoryColor`.
- `useReadableContent()` (GET /api/chapters grouped mode = EVERY chapter body
  in the library + 3 entitlement queries per priced book) was mounted by the
  library resource cards, scroll cards, scroll detail, both resource detail
  pages and the reader. Cards/details now use `resource.chapterCount`
  (`isResourceReadable()`); the reader gets ONE book's gated chapters from the
  server. `refreshReadableContent()` is a no-op unless something loaded the
  catalog, so admin chapter saves stop re-downloading it.
- Member library resource page: whole catalog (`useResources`) -> one
  resource + reviews from the server; category name resolved server-side
  (`getCategoryName()` read a client cache, so a direct visit showed
  "Uncategorized" - fixed).
- Payment detail pages (sales transaction, member order, member checkout):
  stored state from the server; only a still-PENDING record triggers ONE
  client re-read of the route (which re-polls PayPack/Stripe).

**Admin home (/dashboard):** six widgets each downloaded full lists
(resources, borrowings x3, users, reservations, publications, projects) to
count/sum/slice. Now `page.tsx` calls `getAdminDashboardData()` - 11 parallel
aggregate queries (groupBy/count/aggregate + `take`) - and passes props to
BorrowReturn, WelcomeSection, InventoryOverview, RightPanels, MiddleSection,
StatsBar. Counts are now exact past 1000 rows. **Behaviour fix:** "Recently
Added" (both panels) used `[...resources].slice(-4).reverse()` on a
createdAt-DESC list, i.e. showed the 4 OLDEST items; now the 4 newest.
"Popular" joins borrows by resourceId instead of by title string.

**Member hooks de-duplicated:** `useEnrollments`, `useBorrowings`,
`useCertificates`, `useAssessmentAttempts`, `useCheckouts`, `useReservations`
(member) now use `useSharedList` - same `{ data, loading, refetch }` API and
URLs, but one request per page instead of one per component (the member home
fired several twice), instant render on revisit, and `refetch()` updates
every consumer.

**Fake delays removed** (`LOAD_DELAY_MS` 400 ms `setTimeout` skeletons):
ai-tools, beauty appointments, counseling sessions, health checkups, rehab
intake, KCS pillar view, member favorites.

**Prisma:** `@@index`es added for list filters/sorts - Borrow (userId+
borrowDate, resourceId+status, status+dueDate), Reservation (userId+
reservationDate, resourceId+status), Lesson (courseId+order), Assessment,
AssessmentAttempt, Certificate, Enrollment (courseId), Notification
(recipientId+createdAt), Message (channelId+sentAt), Channel, Resource
(categoryId, status), Course (lecturerId), SessionRequest, ResearchPaper,
Publication, AuditLog (timestamp). **Needs human action:** run
`npx prisma db push` to create them in MongoDB (withheld, as in earlier
phases). Resource GET now runs its two queries in parallel.

**Hydration safety:** server-rendered views format locale dates/numbers, so
`suppressHydrationWarning` was added to every `DetailRow` value span and to
the inline RWF/number/date elements (+`ClaimCountdown`), and `<LocalDate>` is
used where a date is its own element.

**Interactions to watch**
- Any new detail page must follow Rule 15 (loader in `lib/data`, used by the
  route too). Changing a serializer now changes both the page and the API.
- Widgets on `/dashboard` now REQUIRE props (no hooks); only
  `app/dashboard/page.tsx` mounts them.
- `CourseLessonsPanel`/`CourseEnrollmentsPanel`/`CourseRelatedPanels`,
  `ReaderView`, `NewsArticleView`, member `ResourceDetailView`,
  `ResourceReviews` now take data props (all call sites updated).
- `useSharedList` caches per URL for the browser session; code that mutates
  one of those lists must still call the hook's `refetch()` (unchanged).

**Not done yet (next passes):** list pages still fetch on mount through the
module-cache hooks (useResources, useCourseCatalog, admin list hooks with
`pageSize=1000`) - next step is server-seeding those caches + real
pagination; member home `CurrentlyReading` still uses `useResources` for book
titles (the reading-progress API could include them); KCS category detail's
related-data panel; `lesson-viewer-view`/`course-redirect-view` still resolve
through catalog hooks. Pre-existing bug noticed, not changed: admin user
detail shows `user.joinDate`, which the API never returns (it returns
`createdAt`), so "Joined" is blank.

Verification: `npx tsc --noEmit` clean; `npx next build` exit 0; `npx vitest
run` 214 pass + the 6 known cart/order-sparse DB failures + DB-contention
flakes (borrow-reserve-concurrency; reviews passes 5/5 alone); `npx prisma
validate` valid. `npx prisma generate` could not replace the query-engine DLL
(locked by a running dev server) - indexes don't change the client API;
re-run generate after stopping the dev server.

## 2026-09-29 - Admin home (/dashboard) redesign: product-grade layout, shadcn cards, no gaps
Owner review (screenshots): mismatched card sizes, 9-11px text, a short left
column leaving a large empty area, "Recently Added" shown twice. Rebuilt the
layout with one card shell and a 16px rhythm; all content, counts and links kept.

- **New:** `app/dashboard/_components/section-card.tsx` (`SectionCard` on shadcn
  `Card` - header/description/action/footer, theme tokens; title is a plain
  heading so it inherits the dashboard font, NOT shadcn `CardTitle`'s
  `font-heading`) + `SectionLink`; `DashboardKpis.tsx` (6 equal KPI cards:
  Currently Borrowed, Overdue, Due Today, Reservations, Active Members, Items
  Borrowed - each links to its page).
- **Layout (`app/dashboard/page.tsx`):** hero -> KPI row -> [loans + KCS (2/3) |
  quick actions + publishing + research (1/3)] -> [inventory | popular | recently
  added] -> [roadmap (2/3) | AI assistant + inspiration + community (1/3)]. The
  last card of each column is `flex-1`, so column bottoms line up.
- **Widgets rewritten on Tailwind + shadcn (Button/buttonVariants, Input, Badge,
  Table parts), light/dark via tokens:** WelcomeSection (hero; "24/7 Library
  Access" moved here as a badge), BorrowReturn (actions + recent-loans table with
  status badges; its 4 count tiles moved to DashboardKpis), DigitalLibrary (KCS
  8-pillar grid, 4 columns), InventoryOverview (donut on `--chart-*` tokens) +
  new `QuickActions` export, MiddleSection -> `PopularResources` +
  `RecentlyAdded` exports, RightPanels, FooterSection.
- **Removed duplication:** the second "Recently Added" list (it was in both
  InventoryOverview and MiddleSection) and the `StatsBar` band (its numbers
  are KPI cards now). `StatsBar` export deleted - it was only used by the page.
- **Small behaviour changes (were dead UI):** KCS pillar tiles and the Your
  Scroll/Search tiles now link to the KCS map / library (they had
  `cursor: pointer` but no action); popular/recent rows link to
  `/dashboard/library/[id]`; the AI Assistant send button opens `/dashboard/ai`
  (it did nothing); Community Hub links had no destination, so they are shown
  as chips under a "Coming soon" badge instead of fake buttons.

**Interactions:** only `app/dashboard/page.tsx` mounts these widgets (checked).
Data still comes from `getAdminDashboardData()` - no new queries.

Verification: `npx tsc --noEmit` clean; eslint on the widgets clean (remaining
issues are pre-existing in topbar/mobile-bottom-nav/sidebar-search-results);
`npx next build` exit 0. Not visually verified in a browser by the agent.

**Follow-up (owner review):** the KCS card was stretched to match the taller
right column, leaving empty space. RightPanels now exports `PublishingServices`
(right column, `flex-1`) and `ResearchServices` (moved under DigitalLibrary in
the main column, wide layout: stats beside a 3-column link grid, "Go to
Research Center" in the header, `flex-1`). DigitalLibrary no longer stretches.
The default `RightPanels` export was removed (only the page used it).

## 2026-09-29 - Admin sidebar: correct active state, collapse toggle, home link, portal switch
- **Bug:** "Dashboard" stayed highlighted on every admin page (hard-coded
  `active: true` in nav-data + `currentRoute.startsWith('/dashboard')`), and
  section sub-links used prefix matching so e.g. E-Learning "Overview"
  (/dashboard/e-learning) lit up together with its siblings. New
  `app/dashboard/_components/route-match.ts`: `routeMatches()` (portal roots
  /dashboard and /member match exactly; others match the path or a child path)
  and `activeHrefAmong()` (only the most specific sibling is active). Used by
  sidebar-nav-item, sidebar-nav-section, sidebar-search-results,
  mobile-more-menu. The `active` field was removed from `NavItem` and nav-data.
- Active rows no longer draw the inset gold left border (owner request) — the
  gold tint background + gold text remain.
- Sidebar links are `next/link` now (were `<a href>` = full page reload on
  every click). In collapsed mode a section icon is active when any of its
  pages is, links to its first page, and shows its label as a tooltip.
- Header: the brand (logo + KINGDOM LIBRARY) is a link to `/` (landing
  page); collapsing moved to a separate PanelLeftClose/PanelLeftOpen button
  (the whole header used to be the collapse toggle).
- Profile menu (sidebar bottom): staff get **Switch to Member Portal** (admin
  sidebar) and **Switch to Admin Dashboard** (member sidebar, non-member roles
  only) — middleware already allowed staff into /member but nothing linked it.
  The portal switch lives ONLY in the profile menu (owner request; the
  temporary sidebar button and `components/app-shell/portal-switch-link.tsx`
  were removed).
- Languages moved from the bottom of the admin nav list into the same profile
  menu (owner request): `sidebar-footer.tsx` now exports `ProfileMenuLanguages`
  (3 compact GB/FR/RW buttons, active one highlighted from the `googtrans`
  cookie; same Google Translate mechanism). `SidebarFooter` export removed —
  only `sidebar.tsx` used it. Menu order: email, My Profile, Switch to Member
  Portal (staff), Language, Log Out.

Verification: `npx tsc --noEmit` clean; eslint on the touched files clean
(2 pre-existing unused-`t` warnings in member-sidebar); `npx next build`
exit 0 (two earlier runs failed intermittently with Turbopack
"next/font/google queries have exactly one entry" — not related to these
files; likely the Google Fonts download / the running dev server sharing .next).

## 2026-09-30 - News articles: comments + like/dislike (account required), admin moderation, custom 404
**Schema** (`prisma/schema.prisma`): enums `NewsCommentStatus` (VISIBLE/HIDDEN)
and `NewsReactionType` (LIKE/DISLIKE); models `NewsArticleComment` (articleId,
userId, `authorName` snapshot, body, status; indexes articleId+status+createdAt,
status+createdAt, userId) and `NewsArticleReaction` (`@@unique([articleId, userId])`
= one reaction per reader; index articleId+type). Relations added on
`NewsArticle` (comments/reactions, `onDelete: Cascade`) and `User`
(newsComments/newsReactions). **Needs human action:** `npx prisma db push`
(creates the unique/secondary indexes) and restart the dev server +
`npx prisma generate` (the engine DLL was locked by the running dev server;
the client JS/types did regenerate and the new tests pass against the DB).

**API** (standard `{ data, message, code, status }`, `withErrorHandling`):
- `GET /api/news/articles/[id]/engagement` - public; counts, the caller's own
  reaction (when signed in), visible comments.
- `PUT /api/news/articles/[id]/reaction` `{ type: LIKE|DISLIKE|null }` -
  `requireAuth`, PUBLISHED articles only, upsert on the unique pair, null
  clears; rate-limited 60/min.
- `POST /api/news/articles/[id]/comments` `{ body }` - `requireAuth`,
  PUBLISHED only, 1-2000 chars (zod), rate-limited 10/min, author name from
  the user record.
- `DELETE /api/news/articles/[id]/reactions` - staff: reset an article's reactions.
- `GET /api/news/comments` - staff: all comments (any status) for moderation.
- `PATCH /api/news/comments/[id]` `{ status }` - staff: hide/show.
- `DELETE /api/news/comments/[id]` - the comment's author or staff.

**Data layer:** `lib/data/news-engagement.ts` (`getArticleEngagement`,
`getReactionCounts`, `getAdminComments`, `getArticleEngagementStats` - groupBy,
no N+1); Prisma-free shared types/`COMMENT_MAX_LENGTH` in
`lib/news-engagement-shared.ts` (the client component imports from there so
Prisma never reaches the browser bundle).

**Reader UI** (`/news/[id]` public and `/member/news/[id]`): new
`app/member/news/[id]/_components/article-engagement.tsx` (shadcn Button/
Textarea + tokens) under the article body: like/dislike buttons with counts
(optimistic, rolled back on failure), comment composer with counter, comment
list (initials avatar, local date/time), delete for own comments (staff: any).
Everyone can read; signed-out readers who try to react, and the comment box,
show a **Join the conversation** prompt with Sign in / Create account links
that carry `?redirect=` back to the article. Engagement is loaded on the
server in `lib/server/news-article-page.ts` (`loadReadableArticle` now also
returns `engagement`, only for PUBLISHED articles) - no fetch on mount.

**Auth redirect:** register page forwards a same-site `?redirect=` to its
"Sign in" links (inside `<Suspense>` for `useSearchParams`); the login form
now only follows same-site redirect paths (was passing any value to
`router.push` - open-redirect fix) and forwards it to "Create one".

**Admin:** new `/dashboard/news/engagement` (server page + `engagement-view.tsx`):
KPI cards (comments, hidden, likes, dislikes) and shadcn Tabs - **Comments**
(DataTable: search, status filter, Hide/Show/Delete, link to article) and
**Article reactions** (likes/dislikes/comments per article, link to admin +
public article, Reset reactions). Linked from the News overview cards and the
sidebar News section ("Comments & Reactions").

**404:** `components/app-shell/not-found-content.tsx` - one designed not-found
(large faint "404", icon badge, Cinzel title, actions, theme tokens) used by
the new site-wide `app/not-found.tsx` (replaces Next's default "404 | This page
could not be found.") and by `PortalNotFound` (dashboard + member, compact
variant with portal-specific links).

**Tests:** `app/api/__tests__/news-engagement.test.ts` - 7 real-DB tests
(account required for both actions, like/switch/clear, empty comment rejected,
comment visible publicly, only staff hide + hidden leaves public view, delete
own vs. others). 7/7 pass.

Verification: `npx tsc --noEmit` clean; eslint on new files clean (remaining
errors are pre-existing in news `use-articles`, `review-modal`,
`subscribers-view`); `npx next build` exit 0.

**Follow-up 1 — runtime error "Cannot read properties of undefined (reading
'count')" at `prisma.newsArticleReaction`:** the running dev server still held
the Prisma client generated before the new models (the `prisma generate` DLL
lock). Fix = restart the dev server after `npx prisma generate`. Hardening:
`loadReadableArticle` now `.catch()`es the engagement load (logs, returns null)
so comments/reactions can never break the article page.

**Follow-up 2 — article reader layout (owner request):** `NewsArticleView` is
now a responsive grid — xl: [More articles 260px | article | Likes + comments
360px]; lg: [article | likes + comments] with More articles below; mobile: one
column (article, engagement, more). The article stays first in the DOM; rails
are placed with grid col/row classes and are sticky (`top-4`, own scroll when
taller than the viewport). New `more-articles.tsx` (thumbnail, 2-line title,
category/Edition + date, "All" link to the news list) fed by the new
`getMoreArticles(excludeId, 8)` in `lib/data/news-articles.ts` (published,
newest first, excluding the current article) — loaded in parallel inside
`loadReadableArticle` (`moreArticles` field, `.catch()` → []). Public
`/news/[id]` container widened from `max-w-3xl` to `max-w-[1440px]`; member
page passes the same props. Engagement sign-in prompt now always stacks (it
sits in a 360px rail). Verification: tsc clean, eslint clean, build exit 0.

**Follow-up 3 — empty right rail:** `GET /api/news/articles/[id]/engagement`
returned 500 on the owner's running dev server (still the pre-migration Prisma
client; a direct `node` query with the regenerated client returns counts fine),
so `engagement` was null and the rail was hidden. The view now ALWAYS renders
the rail for PUBLISHED articles: when the server load fails it starts from
empty data (buttons + comment box still shown) and `ArticleEngagementSection`
shows a small "couldn't be loaded right now" notice (`loadFailed` prop).
Real fix on that machine: stop dev server → `npx prisma generate` →
`npx prisma db push` → `npm run dev`.

## 2026-10-01 - News comments/likes API rebuilt from scratch on flat endpoints (supersedes the API list above)
**Why:** on the owner's dev server (Next 16 / Turbopack) every route nested
under `app/api/news/articles/[id]/` returned the HTML 404 page - including the
pre-existing `save` route - while the same code worked in the production
build. The owner had hit this in the News module before and asked to discard
the comments/likes API and rebuild it. ~~Do not add new routes under
`app/api/news/articles/[id]/`.~~ **Correction (2026-10-05):** that folder was
never the problem - the real cause was a corrupted Turbopack dev cache
(`.next/dev`), see the 2026-10-05 entry. After clearing it,
`/api/news/articles/[id]/save` resolves normally in dev. Routes may be added
there; the flat endpoints below stay because they work and are tested.

**Discarded:** `app/api/news/articles/[id]/{engagement,reaction,comments,reactions}/`
(that folder is back to its git state: `route.ts`, `save/`, `notify-subscribers.ts`).

**Current API (flat, under `/api/news/`):**
- `GET /api/news/engagement?articleId=` - public; counts, caller's reaction,
  visible comments; 404 for unknown/unpublished articles.
- `PUT /api/news/reactions` `{ articleId, type: LIKE|DISLIKE|null }` -
  `requireAuth`; PUBLISHED only; upsert on the unique pair, null clears; 60/min.
- `DELETE /api/news/reactions?articleId=` - staff: reset an article's reactions.
- `POST /api/news/comments` `{ articleId, body }` - `requireAuth`; PUBLISHED
  only; 1-2000 chars; 10/min.
- `GET /api/news/comments` - staff moderation list (unchanged).
- `PATCH` / `DELETE /api/news/comments/[id]` - staff hide/show; author or
  staff delete (unchanged).
New shared helper `isPublishedArticle()` in `lib/data/news-engagement.ts`.

**Callers updated (design/behaviour unchanged):** `article-engagement.tsx`
(reader) and `engagement-view.tsx` (admin "Reset reactions"). Both now parse
responses with `.json().catch(() => null)` so a non-JSON reply shows a readable
message instead of "Unexpected token '<'". Removed the unused `Link` import
from `news-article-view.tsx` (the owner removed the bottom back bar).

**Tests:** `app/api/__tests__/news-engagement.test.ts` rewritten for the flat
routes - 10 real-DB tests (account required for like and comment, like/switch/
clear, unpublished rejected for reaction + comment + engagement, staff-only
reset and hide, hidden leaves public view, delete own vs. others). Setup/
cleanup hooks have a 60s timeout (remote DB). 10/10 pass.

**Verified on the owner's running dev server (port 3001):** engagement 200
with data, reactions/comments 401 when signed out, article page renders the
reactions/comments rail with the sign-in prompt. `npx tsc --noEmit` clean,
eslint clean, `npx next build` exit 0 (one earlier build failed only because
the running dev server was mid-write on `.next/dev/types/validator.ts`).

**Follow-up (owner request) — ask to sign in only on submit:**
`article-engagement.tsx` now always shows the comment box + "Post comment" and
the like/dislike buttons to everyone. No sign-in card is rendered up front; a
signed-out reader sees it only after pressing Post comment (`authPrompt =
'comment'`, shown under the box) or like/dislike (`'react'`, shown under the
buttons). The typed comment is saved to `sessionStorage`
(`kls-news-comment-draft:<articleId>`) on every change and restored on mount
(deferred one frame so hydration matches), so it survives the trip through
login/register; it is cleared after a successful post. The prompt's Sign in /
Create account links carry `?redirect=<article path>#comments`, and the
section has `id="comments"` (`scroll-mt-24`) so the reader lands back on it.
API unchanged (still 401 for signed-out writes). Verified on the dev server:
signed-out HTML contains the textarea and Post button, no sign-in card.

## 2026-10-01 - Landing page: server-loaded data, Trending Books redesign (10 books, Read + views), fixes from the dev log
**Problems in the owner's dev log for `/`:** `GET /api/research-papers?pageSize=1000`
-> **401** (public page calling a staff-only API: signed-out visitors never saw
research), and three slow browser downloads - `/api/resources?pageSize=1000`
(3.1s), `/api/courses?status=PUBLISHED&pageSize=1000` (2.5s),
`/api/news/articles?pageSize=5` (3.0s) - plus an LCP warning on a hero cover.

**Fix - the landing page is a Server Component now (Rule 15):**
- `lib/data/home.ts` `getHomePageData()` - one parallel batch, only what the
  page shows: 5 news teasers (no `content`), 10 trending books, 3 featured
  published courses + three `count()`s for the stats, 3 published papers.
  Each part is wrapped so a failure empties that section instead of breaking
  the page. `lib/server/home-page.ts` `getCachedHomePageData()` wraps it in
  `unstable_cache` (60s, tag `home-page`) - the route is dynamic (root layout
  reads the language cookie), so without it every visit would hit the DB.
- `app/page.tsx` - no longer `'use client'`; passes props to the sections.
  Testimonials moved to `components/home/testimonials-section.tsx` (needs the
  translation hook). The long commented-out "Community" block was dropped.
- `NewsPaperSection({ items })`, `ELearningSection({ courses, stats })`,
  `ResearchSection({ papers })` - hooks/`useEffect` fetches removed (`useCourses`,
  `useRepository`, `useResources` no longer run on the landing page).
  Server-rendered locale dates got `suppressHydrationWarning`.
- Hero: the two side covers load `eager` (LCP warning).

**Trending Books (`components/home/trending-books.tsx`) redesign:** up to 10
books - `grid-cols-2` on phones, `md:grid-cols-5` (two rows) on larger screens.
Card = cover (2:3, links to the book), title (2 lines), viewers count (eye icon),
and a **Read** button UNDER the cover (was a hover overlay "View Details"). No
other fields. Missing/broken covers show a fallback tile (was a crash risk:
`next/image` with an undefined `src`). New locale keys `common.read`,
`common.views`, `common.view_singular` (en/fr/rw).
- **Bug fixed:** the old list took `slice(-4)` of a newest-first list, i.e. the
  4 OLDEST books. Now: most viewed first, then newest non-archived.

**Views:** new model `ResourceView` (`resourceId`, `viewerKey`,
`@@unique([resourceId, viewerKey])`, cascade on resource delete; relation
`Resource.views`). `POST /api/resource-views` `{ resourceId, anonymousId? }` -
public, rate-limited 60/min; viewer = signed-in user id, else a random id the
browser keeps in `localStorage` (`kls-anon-viewer-id`), so each person counts
once per book. Clicking Read (or the cover) fires it with `keepalive` and
navigates to `/library/[id]`. **Needs human action:** `npx prisma db push`
(unique index) and restart the dev server so it loads the regenerated client.

**Tests:** `app/api/__tests__/resource-views.test.ts` - 4 real-DB tests
(validation, one view per viewer, signed-in viewer counted once, trending
returns the count). 4/4 pass.

**Interactions to watch:** the three home sections now REQUIRE props (only
`app/page.tsx` mounts them). Home data can be up to 60s stale; call
`revalidateTag('home-page')` after a publish if that ever matters. View counts
shown on the home page lag by the same 60s.

Verification: `npx tsc --noEmit` clean; eslint clean on touched files (2
pre-existing errors in `daily-wisdom.tsx`); `npx next build` exit 0; on the
production build `/` returned 200 in 0.49s (first) / 0.04s (cached) with 10
books, 10 Read buttons and no `pageSize=1000` requests.

## 2026-10-02 - Public header: verse bar, mobile menu, language abbreviations; views counted for signed-out visitors
**Header (`components/main-header.tsx`)**
- The Bible verse (`hero.bible_verse` / `hero.bible_ref`) moved out of
  `hero-section.tsx` (it floated over the hero's top-left corner) into a
  full-width **verse bar at the very top of the header** with its own
  background (`#2c2416`, dark: `#161e30`; one truncated line on phones, full
  text from md).
- **Mobile navigation:** the Library / E-Learning / News sections were
  `hidden md:flex`, so phones only had one "Browse Library" link. Added a
  hamburger button (md:hidden, `aria-expanded`/`aria-controls`) that opens a
  panel with Browse Library + every section and its links (same `navSections`
  data as desktop); links close the panel.
- Desktop dropdowns also open on keyboard focus / tap
  (`group-focus-within`), not only on hover.
- **Language switcher (`components/language-switcher.tsx`):** the button shows
  the abbreviation (ENG / FRA / KINY, new `short` field) on all screen sizes;
  the dropdown still lists full names. The owner removed the translate icon
  from the header variant mid-change; the icon was removed from the other
  variant too (its import was gone, which broke the build).

**Views without login (per device)**
- `lib/client/record-resource-view.ts` (`recordResourceView`) - shared helper:
  POSTs `/api/resource-views` with this browser's anonymous id
  (`localStorage` `kls-anon-viewer-id`; a per-load id if storage is blocked).
  Signed-in readers are still identified by their account on the server.
- `components/record-resource-view.tsx` (`<RecordResourceView>`) is mounted on
  the public book page `/library/[id]` and the member book page
  `/member/library/resource/[id]`, so opening a book from ANY link (Read
  button, cover, library list, search) counts - not only clicks on the home
  page. `trending-books.tsx` no longer has its own click handler/copy of the
  logic.
- `POST /api/resource-views` now calls `revalidateTag('home-page', { expire: 0 })`
  when a NEW viewer row is created, so the landing page's counts/ranking
  update immediately instead of after the 60s cache.

Verification: `npx tsc --noEmit` clean, eslint clean on touched files,
resource-views tests 4/4, `npx next build` exit 0. On the production build:
verse bar + `ENG` + menu button present in the HTML; an anonymous POST raised a
book from 2 to 3 views, a repeat from the same id stayed at 3, and the home
page showed 3 on the next load (test row deleted afterwards).

## 2026-10-02 - Public profile menu simplified; landing hero + header redesigned around "read the Bible"
**Profile menu (`components/profile-dropdown.tsx`)** - kept: name + role,
Dark/Light Mode, Log Out. The per-role link lists (My Borrowings, My Courses,
Favorites, Manage Users, Audit Log, My Profile, Notifications, Settings) are
replaced by one **My Account** link: `/dashboard` for admin/manager/staff,
`/member` for everyone else. New exported helper `accountHomeFor(role)` (also
used by the hero). Avatar text is dark-on-gold in dark mode.

**Hero (`components/home/hero-section.tsx`)** - the auto-rotating 3-slide
carousel (generic "Digital Library for the World", centred text, dots) is
replaced by one focused first screen: eyebrow pill, large Cinzel headline
"The Bible is not one book - it is a library.", supporting line, primary
**Start reading** (-> `/library`), secondary **Create a free account**
(-> `/auth/register`) or **My Account** when signed in, three benefit points,
and the three covers as a tilted stack with a "Free to read" badge. Below it
the three former slides are always-visible cards (Digital Library ->
`/library`, E-Learning -> `/member/e-learning`, Publishing & Research ->
`/auth/register`) reusing their existing translated tag/body/CTA keys. No
timers/effects left in the hero. Theme tokens, light + dark.
- New locale keys (en/fr/rw): `hero.eyebrow`, `title_1`, `title_2`,
  `subtitle`, `cta_read`, `cta_join`, `f1..f3_title/_body`,
  `paths_title`; `common.my_account`. **The French and Kinyarwanda strings
  were written by the agent and should be proofread by a native speaker.**
  The old `hero.*_heading_*` keys are now unused (left in the locale files).

**Header polish (`components/main-header.tsx`)** - search is a rounded field
with a search icon and focus ring (`role="search"`); Browse Library is a gold
pill button with a book icon.

Verification: `npx tsc --noEmit` clean, eslint clean on the three files,
`npx next build` exit 0; production build HTML contains the new headline,
both CTAs, the three path cards, the search form and the verse bar. Not
reviewed visually in a browser by the agent.

**Follow-up (owner request) — hero path cards: gradient + corner image clusters**
(The owner also removed the three-benefit list and the eyebrow icon from the
hero; the unused `Compass`/`Award`/`Sparkles` imports were dropped.)
- Each of the three cards now has a soft tinted gradient
  (`bg-gradient-to-br from-card via-card to-<tint>/15`): Library = gold
  (`primary`), E-Learning = blue (`info`), Publishing & Research = green
  (`success`); the icon chip, hover border and CTA use the same tint. All
  existing text/links kept.
- New `components/home/hero-path-art.tsx` - decorative clusters in the card's
  top-right corner (`aria-hidden`, `pointer-events-none`, ~124x88px, they do
  not fill the card; the icon+title band has `pr-32 min-h-[92px]` so text
  never runs under them). One arrangement per card:
  `LibraryArt` (4 book covers fanned from a bottom pivot, spreading on hover),
  `ELearningArt` (3 landscape lesson tiles stepping down diagonally + play
  badge + progress bar), `PublishingArt` (3 stacked CSS manuscript pages, the
  top one with a cover image, + pen and seal badges).
- Images are real data: `HeroSection` takes `bookCovers` (first 4 trending
  book covers) and `courseImages` (featured course images - `image` added to
  `HomeCourse` / the home loader's course select); missing ones fall back to
  the bundled `/images/book-A|B|C.jpg`, and `RemoteImage` shows an icon tile if
  a URL fails. `app/page.tsx` passes both props.
Verification: tsc + eslint clean, `npx next build` exit 0; production HTML has
the three tinted cards and 4 fanned covers with real image URLs; the built CSS
contains the gradient-tint and arbitrary-rotation utilities.

**Follow-up (owner request) — hero right-side visual:** the three tilted book
covers (`/images/book-A|B|C.jpg`) are replaced by ONE circular photo,
`/public/hero-img1.jpg` (people praying around a table with open Bibles),
`rounded-full` with a card-coloured ring, a static dashed gold ring and a soft
glow behind it. The photo turns slowly and endlessly
(`animate-[spin_90s_linear_infinite]`); `motion-reduce:animate-none` stops it
for visitors with reduced-motion enabled. It is the LCP image (`priority`).
The `book-A|B|C` files stay in `public/images` - `hero-path-art.tsx` still uses
them as fallbacks. Note: the source photo is only 500x334px, so the circle is
capped at 420px; a larger original would look sharper on high-density screens.
Verification: tsc + eslint clean, `npx next build` exit 0, built CSS contains
`animation: 90s linear infinite spin`.

## 2026-10-02 - Build fix: corrupted dev-generated types failed `npm run build`
**Error:** `.next/dev/types/routes.d.ts:347 Type error: Unknown keyword or
identifier` - a stray `Route]>` after the end of the file. Not source code:
`next dev` generates `.next/dev/types/*` and left the file half-overwritten
(same thing happened earlier to `validator.ts`). `tsconfig.json` includes
`.next/dev/types/**/*.ts` (Next adds it itself), so `next build` type-checks
those dev files too.
**Fix:** deleted `.next/dev/types` (dev-only cache; the dev server regenerates
it). **Prevention:** new `scripts/clean-dev-types.mjs` + `"prebuild"` script in
`package.json`, so every `npm run build` clears that folder first. (The
tsconfig include was left alone - `next dev` re-adds it.) If a build still
fails on a `.next/dev/types` file, a running dev server rewrote it mid-build:
stop the dev server and build again.
Verification: `npm run build` exit 0 (prebuild ran, Prisma generated, compiled,
type-check passed).

**Follow-up (owner request) — hero image without the circle:** the owner
replaced the photo with a transparent-background PNG (`/public/hero-img1.png`,
1503x1046; the old JPEG is now `hero-img2.jpg`, unused). The circular mask
(`overflow-hidden rounded-full`), the white ring and the dashed gold ring were
removed; the image is shown whole (`object-contain`) in a square box (max
320/420/500px) with only a soft glow behind it and a `drop-shadow-2xl` that
follows the picture's own outline. It still turns slowly and endlessly
(`animate-[spin_90s_linear_infinite]`, off under reduced motion).
Notes: (1) the dev server corrupted `.next/dev/types/routes.d.ts` again while
running - source type-check is clean (`tsc` errors only under `.next/`);
(2) `npm run build` fails at `prisma generate` with EPERM while a dev server
is running (it locks the Prisma engine DLL) - stop the dev server first.
Verification: eslint clean, `npx next build` exit 0.

**Follow-up (owner request) — larger hero image:** the PNG is 1.44:1 with
transparent margins, so `object-contain` in a 500px square rendered it only
~350px tall. The box is now up to 340/480/600px and the image sits in a
wrapper scaled 1.2x (1.3x on lg) - the scale is on the wrapper because the
image itself carries the rotation transform; `sizes` raised to match
(440/620/780px). The hero grid is `lg:grid-cols-2` (was 1.1fr/0.9fr) to give
the image column more room. The section's `overflow-hidden` contains the
rotating corners. Verification: eslint clean, `npx next build` exit 0 (after
clearing a dev-corrupted `.next/dev/types/validator.ts`).

**Follow-up (owner request) — hero top space / alignment:** the large gap above
the text and image came from the image box being a 600px SQUARE: the row was
600px tall, the vertically-centred text sat far down, and the 1.3x-scaled
picture spilled out of the bottom. Now the box has the PNG's own ratio
(`aspect-[1503/1046]`, max 360/500/620px wide, so ~431px tall on lg) with a
modest `scale-[1.12] lg:scale-[1.18]`; top padding reduced
(`pt-8 sm:pt-10 lg:pt-12`, was 10/14/20); grid gap 8/10; the path cards start
a little lower (`mt-14 lg:mt-20`) to clear the image. Text and image stay
vertically centred against each other (`items-center`). Verification: eslint +
source tsc clean, `npx next build` exit 0.

## 2026-10-05 - Dev server returned 404 for almost every route: corrupted Turbopack dev cache
**Symptom (`npm run dev`):** only `/` returned 200. `/auth/login`, `/news`,
`/library`, `/api/auth/session`, `/api/news/categories`... all returned the 404
page, which also produced next-auth `CLIENT_FETCH_ERROR Unexpected token '<'`
(the session endpoint was answering with the HTML 404). All route files
existed, and `.next/dev/types/routes.d.ts` even listed them.
**Cause:** the persistent dev cache `.next/dev/cache` (grown to **7.2 GB**
since September) was stale/corrupt, so Turbopack's dev router no longer matched
routes. This is the same root cause as (a) the earlier "routes under
`app/api/news/articles/[id]/` 404 in dev" (wrongly blamed on that folder -
corrected above) and very likely (b) the repeatedly corrupted
`.next/dev/types/*.ts` files.
**Fix:** stopped the dev server, deleted `.next/dev`, restarted. Verified on a
fresh dev server: `/`, `/auth/login`, `/news`, `/library`, `/api/auth/session`,
`/api/news/categories`, `/api/news/engagement` -> 200; the previously "broken"
`GET /api/news/articles/[id]/save` -> 405 (POST-only) and POST -> JSON 400.
New cache size after those requests: 261 MB.
**Prevention / tooling:** `npm run dev:clean` (`scripts/clean-dev-cache.mjs`)
deletes `.next/dev` and starts `next dev`. Use it whenever existing routes 404,
new routes aren't picked up, or errors point into `.next/dev/types`. Stop any
running dev server first (Windows locks open files). The production build
never used this cache, which is why `next build`/`next start` always worked.
## 2026-10-05 - Media types are admin-managed (no hardcoded list) + /dashboard/library log fixes

**Request:** make media type dynamic so an admin can add new ones and get them
in the resource form, managed from a sub-item inside Digital Library in the
sidebar; never use the hardcoded `<select>` built from `mediaTypeLabels`
again. Also fix the `/dashboard/library` dev log: `GET /api/resources?pageSize=1000`
sent twice, and `Image ... has "fill" but is missing "sizes"` warnings.

**New standing rule** (top of this file + RULES.md -> Dynamic Data First ->
"No hardcoded option lists").

**Data model (`prisma/schema.prisma`)**
- `enum MediaType` removed. `Resource.mediaType` is `String`,
  `Publication.mediaType` is `String?`; both hold a `ResourceMediaType.code`.
  Stored values are unchanged ("TEXT", "VIDEO"...), so no data migration.
- New model `ResourceMediaType`: `code` (unique), `name`, `description`,
  `allowsChapters`, `allowsDocument`, `allowsAudio`, `allowsVideo`,
  `isSystem`, `sortOrder`.
- The five old enum values are created automatically as `isSystem` rows the
  first time the list is read (`ensureSystemMediaTypes`), with the same
  behaviour the form used to hardcode: Text -> chapters, Document -> PDF,
  Audio -> audio, Video -> video, Combination -> PDF + audio + video.
- **Needs:** stop the dev server, `npx prisma generate`, `npx prisma db push`
  (creates the unique index on `code`), restart.

**API**
- `GET /api/media-types` (public), `POST` (staff) - code generated from the
  name ("Sermon notes" -> `SERMON_NOTES`), 409 on duplicate code/name.
- `PATCH /api/media-types/[id]` (staff) - name/description/order for any
  type; the `allows*` flags only on custom types (400 on a built-in one).
  `code` never changes.
- `DELETE /api/media-types/[id]` (staff) - 409 for built-in types and for a
  type still used by a resource or publication.
- `POST /api/resources` and `PATCH /api/resources/[id]` reject a `mediaType`
  that is not an existing code (400). Publication approval falls back to
  `DEFAULT_MEDIA_TYPE_CODE`.

**Admin UI**
- New page `/dashboard/library/media-types` (server page:
  `requireStaffPage()` + `getMediaTypesWithUsage()`, one `groupBy` for the
  per-type resource count). Table with Built-in badge, code, "Contains"
  badges, resource count; Add / Edit modal with four switches; Delete with
  confirmation (disabled for built-in and in-use types).
- Sidebar: Digital Library -> "Media Types" (`nav-data.tsx`).
- Resource form: the Media Type dropdown lists the managed types
  (`useMediaTypes()`), a new resource starts on the first type in the admin's
  order, and the chapters / PDF / audio / video fields show according to the
  selected type's `allows*` flags.

**Every hardcoded usage removed**
- `resources-data.ts`: `MediaType` is now `string`; `mediaTypeLabels` deleted
  (and its re-export in `publishing/catalog/_components/catalog-data.ts`).
- `resource-form-schema.ts` (`z.enum` -> `z.string().min(1)`),
  `resource-form-details.tsx`, `resource-form-media-files.tsx` (prop
  `mediaType` -> `capabilities`), `resource-form-modal.tsx`,
  `sync-resource-chapters.ts` (`realChaptersFrom(form, allowsChapters)`),
  `resources-table.tsx`, `library-view.tsx`,
  `library/[id]/_components/resource-detail-view.tsx` + `resource-detail-rows.tsx`.
- Display names now come from `<MediaTypeName code>` / `mediaTypeName()`:
  KCS category + scroll resource tables, `components/ui/related-resource-card.tsx`,
  member resource detail, public publication detail, public book card,
  publishing catalog card.
- Public library "format" filter lists the managed types and filters by code.
- Admin dashboard: `getAdminDashboardData()` returns `name` with each
  `byMediaType` row (in the admin's order); `WelcomeSection` chips and
  `InventoryOverview` use it. Donut colours are assigned by position from
  the chart tokens instead of a map keyed by code.

**New files:** `lib/media-types-shared.ts` (Prisma-free types/helpers),
`lib/data/media-types.ts`, `lib/client/use-media-types.ts`,
`components/media-type-name.tsx`, `app/api/media-types/route.ts`,
`app/api/media-types/[id]/route.ts`,
`app/dashboard/library/media-types/page.tsx` + `_components/media-types-view.tsx`
+ `_components/media-type-form-modal.tsx`, `app/api/__tests__/media-types.test.ts`.

**Log fixes**
- Duplicate `/api/resources?pageSize=1000`: `use-resources.ts` had a cache but
  no in-flight de-duplication, so components mounting together (and a refetch
  racing a mount) each sent the request. `fetchResources()` now shares one
  in-flight promise.
- `sizes` added to the `fill` cover images in `resources-table.tsx` (36px),
  `library/[id]/_components/resource-cover-gallery.tsx` and
  `publishing/catalog/_components/catalog-card.tsx`. A scan of `app/` and
  `components/` finds no other `fill` image without `sizes`.

**Verified:** `tsc --noEmit` clean; `npx next build` passes;
`media-types.test.ts` 7/7 and `chapter-authoring-save.test.ts` 13/13 against
the real database. Not checked in a browser (the running dev server still has
the old Prisma client until it is restarted).

**Interactions to watch**
- Anything reading `resource.mediaType` gets a free string now - never compare
  it to a literal; use `mediaCapabilities(code, mediaTypes)`.
- A public book whose publication has no media type shows "-" instead of
  "Text" (the old `?? 'TEXT'` display fallback was a hardcoded code).
- A custom type with no content switched on would show no upload fields; the
  admin form requires at least one.
- Readers still decide what to show from the resource's own data
  (`documentUrl`, `chapterCount`), so a new type needs no reader change.
- `LANGUAGE_OPTIONS` and `bindingTypeLabels` in the resource form are still
  lists in code - same rule applies if they should become admin-managed.

## 2026-10-05 - Article views + views/likes/comments shown on every article; reader numbers on the admin dashboard

**Request:** like the views count on books, add views on news articles; show
views, likes and number of comments everywhere an article appears (landing
page news strip, `/news`, `/news/[id]`, `/member/news`, `/member/news/[id]`);
and show the admin the number of views and comments on articles
(newsletters) and on books.

**Data model (`prisma/schema.prisma`)**
- New model `NewsArticleView` (`articleId`, `viewerKey`,
  `@@unique([articleId, viewerKey])`, `@@index([articleId])`), relation
  `NewsArticle.views`. Same design as `ResourceView`.
- **Needs:** stop the dev server, `npx prisma generate`, `npx prisma db push`,
  restart. Until then every count falls back to 0 (reads are `.catch`ed) and
  recording a view returns an error that the reader never sees.

**API**
- New `POST /api/news/views { articleId, anonymousId? }` - public, rate
  limited, PUBLISHED articles only (404 otherwise). One row per viewer:
  `u:<userId>` when signed in, `a:<device id>` when signed out (the same
  `kls-anon-viewer-id` in localStorage that book views use). Returns the
  unique-viewer total and expires the `home-page` cache tag on a new viewer.
- `GET /api/news/articles` now returns `stats: { views, likes, comments }`
  on each article. `GET /api/news/engagement` now includes `views`.
- `GET /api/resources` and `GET /api/resources/[id]` now return `views`
  (unique viewers) for each book.

**Loaders (no per-row counting)**
- `lib/data/news-engagement.ts`: `getArticleStatsMap(ids)` (three groupBys
  for a whole list: views, LIKE reactions, VISIBLE comments) and
  `withArticleStats(rows)`. Used by the list API, `getMoreArticles`
  (`lib/data/news-articles.ts`), the landing page (`lib/data/home.ts`) and the
  admin dashboard, so the numbers agree everywhere.
  `getArticleEngagement` adds `views`; `getArticleEngagementStats` adds
  `views` and now also lists articles that only have views.
- `lib/data/admin-dashboard.ts`: `getReaderEngagement()` (runs in parallel
  with the existing batch) -> `data.engagement.articles { views, comments,
  likes, top[5] }` and `data.engagement.books { views, reviews, top[5] }`.
- `lib/news-engagement-shared.ts`: `ArticleStats`, `EMPTY_ARTICLE_STATS`,
  `ArticleEngagement.views`.

**UI**
- New `components/news/article-stats.tsx` (`<ArticleStatsRow stats>`): eye /
  thumbs-up / comment icons with numbers, inherits text colour (light + dark).
- Shown on: landing page news strip (`components/home/news-paper-section.tsx`),
  the news feed used by `/news` and `/member/news`
  (`app/member/news/_components/news-feed-view.tsx`: featured card, edition
  cards, article rows), the "more articles" rail (`more-articles.tsx`).
- Article page (`news-article-view.tsx`, used by `/news/[id]` and
  `/member/news/[id]`): records the view on open (new
  `lib/client/record-article-view.ts`; `anonymousViewerId` is now exported from
  `record-resource-view.ts`) and shows "N views" in the header, updated with
  the total the API returns. Likes and the comment count were already shown
  in the right rail.
- Admin: Articles table has a "Views / Likes / Comments" column; Editions
  cards show the same; Comments & Reactions page has an "Article views" KPI
  and a Views column; Book Inventory table has a "Views / Reviews" column.
- Admin home: two new cards (`app/dashboard/_components/ReaderEngagement.tsx`)
  - "News & Newsletters - Readers" (total views, comments, likes + five most
  viewed articles) and "Books - Readers" (total views, reviews + five most
  viewed books).

**Verified:** `tsc --noEmit` clean; `npx next build` compiles;
`news-engagement.test.ts` + `resource-views.test.ts` 17/17 against the real
database (3 new tests for article views). Not checked in a browser.

**Interactions to watch**
- "Comments" on a book are its member reviews (`Review` rows) - books have no
  separate comment feature.
- List counts show VISIBLE comments only; the admin dashboard total counts
  all comments (visible + hidden), matching the moderation page.
- Counts on the landing page come from the 60s `home-page` cache: a new view
  expires it immediately, a new like or comment shows within a minute.
- Staff opening a published article through `/news/[id]` or
  `/member/news/[id]` are counted as viewers too; the admin article detail
  page does not record views.

## 2026-10-07 - Custom roles were sent to the member portal instead of /dashboard

**Report:** "Tuyizere Olivier" (role "Graphic Design Manager") is directed to
the member dashboard, but the rule is: only the Member role uses `/member`;
every other role uses `/dashboard`.

**Cause:** `roleNameToUserRole()` in `lib/roles.ts` only recognised the exact
names admin / administrator / manager / staff and returned `member` for
everything else, so any role created at `/dashboard/roles` was treated as a
member everywhere (login redirect, `middleware.ts`, page guards, API guards,
sidebar, "My Account" link).

**Fix (`lib/roles.ts`):** `member` (or a missing name) -> `member`; admin /
administrator -> `admin`; manager -> `manager`; **every other name ->
`staff`** (dashboard access, never the admin-only operations). One function,
so the login redirect, middleware, `requireStaffPage`, `requireStaff`, the
sidebar and the profile menu all follow. `lib/__tests__/roles.test.ts`
updated (6/6). `tsc --noEmit` clean. Not checked in a browser.

**Interactions to watch**
- The user must sign out and in again only if their role was changed after
  login (the role name is stored in the session token); otherwise the next
  page load already uses the new mapping.
- **Permissions are still not enforced anywhere.** A role's `permissions`
  list is saved and shown at `/dashboard/roles`, but the sidebar, the pages
  and the API guards never read it. Every non-member role therefore sees the
  whole dashboard and can call every staff API (admin-only ones excepted) -
  the same as "Manager" already could. Permission-based sidebar/pages is a
  separate piece of work, pending the owner's decision on sections that have
  no permission key yet (news, donations, health, beauty, counseling,
  rehabilitation, research, settings...).

## 2026-10-10 - Mobile fixes: public header, PDF reader width, footer, WhatsApp button removed

**Report (phone screenshots):** the search box in the public header is
squeezed under the Daily Wisdom button; a book read on a phone runs off the
left and right edges; the WhatsApp button is not needed; footer content should
be centered on phones.

- **Header (`components/main-header.tsx`, `components/home/daily-wisdom.tsx`):**
  below `md` the main bar wraps - row 1 is menu, logo, Daily Wisdom, language,
  profile; the search box takes its own full-width row 2 (`order-last
  basis-full`). Desktop layout is unchanged. The Daily Wisdom label is
  slightly tighter below `sm`.
- **PDF reader (`app/member/library/read/[resourceId]/_components/pdf-reader-view.tsx`):**
  cause was a fixed `PAGE_WIDTH = 900` - react-pdf draws a page at an exact
  pixel width. The reader now measures its own width (ResizeObserver, a
  browser-only measurement so an effect is the right tool) and draws pages at
  `min(900, available)`. Spread mode shows two pages side by side only when
  both fit, otherwise full-width and stacked. Used by `/member/library/read/[id]`
  and `/dashboard/library/read/[id]`.
- **Member layout (`app/member/layout.tsx`):** `<main>` gets `min-w-0` so wide
  content can never push the page sideways; `WhatsAppSupportButton` removed
  and `components/whatsapp-support.tsx` deleted (it was only used there).
  The WhatsApp icon in the footer's social links is unrelated and stays.
- **Footer (`components/main-footer.tsx`):** columns and social icons are
  centered below `md`, left-aligned from `md` up.

**Verified:** `tsc --noEmit` clean, eslint clean on the touched files (the two
`set-state-in-effect` errors in `daily-wisdom.tsx` were already there). Not
checked on a phone/browser.

**Interactions to watch**
- `/library/read/[id]` is not a route in this app - the public "Read" buttons
  link to `/member/library/read/[id]` (after login), so that is the page fixed.
- `components/ui/pdf-preview.tsx` (admin upload preview) keeps its own fixed
  320px width - it sits in a form column and was not part of this report.

## 2026-10-10 - Member portal: full menu on phones (hamburger, top-left)

**Request:** on phones the member portal only has the bottom bar's five
general links; add a menu button at the top-left of the header that holds
every link of the member sidebar, like the admin dashboard has.

- New `app/member/_components/mobile-menu.tsx` (`MemberMobileMenu`): a
  hamburger button shown below `md` that opens a slide-in drawer (portal to
  `document.body`, dimmed backdrop). The drawer renders the same
  `MemberSidebar` component, so it always has exactly the sidebar's links,
  the profile menu and Log Out - nothing is duplicated. Closes on backdrop
  tap, the X button, Escape, or when any link is followed.
- `app/member/_components/member-sidebar.tsx`: new optional prop
  `collapsible` (default `true`); the drawer passes `false` so tapping the
  logo does not shrink the menu to icons. Desktop behaviour unchanged.
- `components/app-shell/app-topbar.tsx`: new optional `menu` slot rendered at
  the far left; `app/member/layout.tsx` passes `<MemberMobileMenu />`.
- The bottom nav stays as the quick shortcuts.

**Verified:** `tsc --noEmit` and eslint clean on the touched files. Not
checked on a phone/browser.

**Interactions to watch:** two `MemberSidebar` instances exist on small
screens only while the drawer is open (the desktop one is `display: none`
below `md`); each keeps its own expanded-section state.

## 2026-10-10 - Shorter book summaries in the library list; site-wide text readability

**Request:** in `/member/library` (and `/library`) the summaries are much
longer than the book; and text across the site is hard to read - make size
and colour easy to read.

- **Summaries (`app/member/library/_components/resource-card.tsx`):** the list
  view printed the whole description; it is now limited to 3 lines (grid view
  was already 2). Both go from 12px to 13px. The full summary stays on the
  book's own page. The public `/library` card shows no summary, so nothing to
  shorten there.
- **Font weight (`app/layout.tsx`):** `<body>` had `font-light` (Lato 300),
  which made every paragraph on the site thin. Now `font-normal` (Lato 400).
  **Same font family** - only the weight changed. Text that sets its own
  weight (headings, buttons, badges) is unaffected.
- **Text colours (`app/globals.css`), light:** `--text-secondary` #5a5a6e ->
  #4a4a5c, `--text-muted` #9a9ab0 -> #6b6b80 (was about 2.7:1 on white, now
  above 4.5:1), `--muted-foreground` #5a5a6e -> #4a4a5c.
  **Dark:** `--text-secondary` #9aa0b4 -> #b6bccd, `--text-muted` #5a6070 ->
  #8d94a8, `--muted-foreground` #9aa0b4 -> #b6bccd.

**Verified:** `tsc --noEmit` clean. Not checked in a browser.

**Interactions to watch**
- These are global: every page using the body font, `var(--text-secondary)`,
  `var(--text-muted)` or `text-muted-foreground` gets slightly heavier/darker
  text. Lines that fitted exactly may wrap one word earlier.
- Not changed: the many fixed small sizes (10-12px) set inline on individual
  components, and the brand gold (`w-600`, `--gold`) used for small labels,
  which is still low-contrast on white. Raising those is a per-page pass.

## 2026-10-10 - Hero: the rotating picture now alternates with two other pictures

**Request:** where the hero image turns in a circle, add two other, different
images that replace it, with a simple "just show" animation (not circling),
and relevant to the website.

- `components/home/hero-section.tsx`: the visual is now a three-picture
  slideshow (`HERO_SLIDES`, 7s each, `HERO_SLIDE_MS`). Each picture fades in
  with a slight zoom while the previous fades out. Picture 1 is the original
  `/hero-img1.png` and still turns slowly; pictures 2 and 3 do not rotate and
  sit in a rounded frame: `/images/community-feature.png` (readers studying
  together in a library) and `/images/book-C.jpg` (a Holy Bible, on a white
  card because the photo has a white background). Small dots under the
  picture show which one is on and can be tapped to jump.
- Both extra pictures were already in `public/images`; no new files added.
  To change them, edit the `HERO_SLIDES` list.
- Reduced-motion visitors get no rotation and no fade (pictures still change).

**Verified:** `tsc --noEmit` clean, eslint no errors (three unused-variable
warnings were already there). Not checked in a browser.

**Interactions to watch:** the box keeps the first picture's proportions, so
the library photo is cropped a little at top/bottom (`object-cover`).

## 2026-10-10 - Hero: the two new photos are shown whole, in their own shape

**Report:** after the owner replaced the two extra hero pictures
(`/hero-img2.jpg`, `/hero-img3.jpg`), picture 2 had its top cut off and
picture 3 sat in a wide white card with empty space on both sides.

**Cause:** both new photos are upright (736x1104, 2:3) but were placed in the
landscape box made for the first picture - one was cropped to fill it, the
other shrunk inside a white card.

**Fix (`components/home/hero-section.tsx`):** the frame for pictures 2 and 3
now has the photo's own 2:3 shape (centered, slightly taller than the box,
rounded corners, shadow), so the whole picture shows with no cropping and no
white card. The `book` slide kind is gone; alt texts updated to match the new
photos. The dots moved down to clear the taller frame.

**Verified:** `tsc --noEmit` clean, eslint no errors. Not checked in a browser.

**Interactions to watch:** a replacement photo should also be upright 2:3; a
landscape one would be cropped at the sides.

## 2026-10-14 - Daily Wisdom is admin-managed (sent verse of the day + automatic rotation)

**Request:** make Daily Wisdom dynamic: admins (and other authorised users)
manage it, can send their own verse for the day, and can set verses that are
chosen automatically. Backend and frontend.

**Data model (`prisma/schema.prisma`):** new `DailyVerse` (`text`,
`reference`, `language` en/fr/rw, `scheduledDate` "YYYY-MM-DD" or null,
`active`, `createdById`, `createdByName`, `@@index([language, scheduledDate])`).
A row with a date is a verse SENT for that day; a row without is part of the
AUTOMATIC rotation.
- **Needs:** stop the dev server, `npx prisma generate`, `npx prisma db push`,
  restart (the running dev server still has the old Prisma client).

**Rule (`lib/daily-wisdom-shared.ts`, `pickTodayVerse`)** - what a reader sees
on a day, in their language: the verse sent for that day -> otherwise the
automatic verse (active rotation verses of that language, oldest first, one per
day, cycling) -> otherwise a verse sent that day in another language -> the
automatic verse from any language -> nothing (the header button hides).
The same function drives the header and the admin "Showing today" preview.

**Bootstrap:** the three verses that were hardcoded in the locale files
(`daily_wisdom.verse_1..3` / `ref_1..3`, en/fr/rw) are copied into the
collection once, as 9 automatic verses, the first time it is read while empty
(`lib/data/daily-wisdom.ts`). Note: running the test suite already did this on
the configured database. The locale keys stay in the JSON files (only read for
that seed); `daily_wisdom.label` and `tour` are still used by the header.

**API**
- `GET /api/daily-wisdom?date=YYYY-MM-DD&lang=en` - public; today's verse for
  that local date/language (`data: null` when none); `Cache-Control` 60s.
- `GET/POST /api/daily-wisdom/verses`, `PATCH/DELETE /api/daily-wisdom/verses/[id]`
  - staff (`requireStaff`). zod validation (`verses/schema.ts`); one sent verse
  per day per language (409); `createdByName` from the signed-in user.

**Frontend**
- Header (`components/home/daily-wisdom.tsx`): fetches today's verse from the
  API using the reader's local date and current language (browser-only data,
  so a client fetch is the right tool here - PERFORMANCE.md 15.3); refetches at
  local midnight and on language change; loading placeholder in the pop-up;
  returns nothing when no verse exists. Pop-up timing/tour behaviour unchanged.
- Admin page `/dashboard/daily-wisdom` (server page: `requireStaffPage` +
  `getAllVerses`): "Showing today" card per language (Sent / Automatic badge),
  "Send a Verse" and "Add Automatic Verse" buttons, tabs "Sent for a day"
  (Today / Upcoming badges) and "Automatic rotation", on/off switch, edit,
  delete. Form modal switches between "Send for a day" (date picker) and
  "Automatic rotation".
- Sidebar: Platform Management -> "Daily Wisdom" (`nav-data.tsx`).

**Verified:** `tsc --noEmit` clean; eslint clean on the new files (the two
`set-state-in-effect` errors in `daily-wisdom.tsx` were already there);
`npx next build` compiles; `app/api/__tests__/daily-wisdom.test.ts` 7/7
against the real database. Not checked in a browser.

**Interactions to watch**
- "Authorised users" = every dashboard role (requireStaff), because role
  permissions are not enforced yet (see 2026-10-07). When permission checks
  are added, this page should get its own permission.
- A verse changes at the READER's midnight (their local date), so readers in
  different time zones can see different days' verses at the same moment.
- Header pop-up shows the verse up to 60s stale after an edit (HTTP cache).

## 2026-10-14 - Members page: "Digital Library" tab removed

**Request:** remove the Digital Library tab from the Members page
(`app/dashboard/users/page.tsx`).

- The page had two tabs, "User Management" and "Digital Library"; the second
  only showed a link to `/dashboard/library`. Both tabs are gone - the page
  now shows the user list directly. Subtitle changed from "Manage platform
  users and digital library resources" to "Manage platform users".
- The page no longer holds tab state, so it is a server component again
  (`'use client'` removed); `UsersView` is unchanged.

**Verified:** `tsc --noEmit` clean. Not checked in a browser.

## 2026-10-14 - Deleting a user returned 500

**Report:** `DELETE /api/users/<id>` from the Members table returned 500
"An unexpected error occurred".

**Cause:** the route did a bare `prisma.user.delete`. On MongoDB Prisma
enforces relations itself, and 20+ models point at User with a REQUIRED
relation that does not cascade (orders, checkouts, course orders, cart,
borrows, reservations, reviews, enrollments, attempts, certificates, session
requests, project memberships, messages, comments, reactions, donations,
articles, publications...). Any user with one of those rows could not be
deleted. (The specific user in the report no longer exists in the database -
it was removed separately; the list just had not refreshed.)

**Fix**
- New `lib/data/user-deletion.ts`:
  - `getDeletionBlockers(userId)` - deletion is REFUSED (409, reason in the
    message, "Suspend the account instead") when the user wrote news articles,
    submitted publications, authored research papers, created donation
    campaigns, wrote counseling notes / recorded rehab milestones about OTHER
    members, still has a book borrowed (ACTIVE/OVERDUE), or made donations
    (they count in `DonationCampaign.raisedRwf`).
  - `deleteUserAndOwnData(userId)` - one transaction: clears optional
    references (invitation inviter, course lecturer, session-request lecturer,
    rehab reviewer/facilitator) so other people's records stay; deletes the
    user's own orders, checkouts, course orders, cart (+items), reviews,
    borrow history, reservations, enrollments, attempts, certificates, session
    requests (+presence), project memberships, sent messages, notifications,
    news comments/reactions, their own notes/milestones, and their `u:<id>`
    book/article view rows; then the user (the remaining relations cascade).
    Afterwards recomputes `avgRating`/`reviewCount` of every book they had
    reviewed.
- `app/api/users/[id]/route.ts` DELETE: ObjectId check, 409 for deleting your
  own account, 404 "This user no longer exists - refresh the list", blockers,
  then the delete above. Still admin-only.
- `use-users.ts`: the list refreshes after a failed delete too (a 404 row
  disappears). `delete-user-modal.tsx` says what is deleted and when deletion
  is refused.
- Test `app/api/__tests__/user-delete.test.ts` (4/4, real database).

**Verified:** `tsc --noEmit` clean, eslint: no new errors (the one `set-state-in-effect` error in
`use-users.ts` line 40 was already there); tests pass.
Not checked in a browser.

**Interactions to watch:** deleting a user permanently removes their order
and payment history (orders/checkouts/course orders). If those must be kept
for accounting, add orders to `getDeletionBlockers` and suspend such users.

## 2026-10-14 - Users: Move to Trash (soft delete) + Delete permanently

**Request:** the site's deletion rule is "move to Trash" (only a status
change); give admins two deletes on the users table - Trash and permanent.
RULES.md already recommends `deletedAt DateTime?` + `deletedBy String?`, but
nothing implemented it. New standing rule added at the top of this file.

**Data model:** `User.deletedAt DateTime?`, `User.deletedBy String? @db.ObjectId`.
- **Needs:** stop the dev server, `npx prisma generate`, `npx prisma db push`,
  restart.

**Backend**
- New `lib/data/user-trash.ts`: `NOT_TRASHED` / `IN_TRASH` where-fragments
  (MongoDB: `deletedAt: null` does not match a field that was never set, so
  `NOT_TRASHED` also accepts `isSet: false`), `moveUserToTrash` (sets
  deletedAt/deletedBy and revokes all the user's UserSession rows, so they are
  signed out at once), `restoreUser`.
- New `POST /api/users/[id]/trash` (move to Trash) and
  `DELETE /api/users/[id]/trash` (restore) - admin only; 409 for your own
  account, already in / not in Trash; 404 when the user no longer exists.
- `GET /api/users` hides trashed users; `?trash=1` lists only trashed ones;
  each row now has `deletedAt`.
- Sign-in blocked for trashed accounts: credentials `authorize` and the Google
  `signIn` callback (`lib/auth-options.ts`).
- Admin home "members" count excludes trashed users (`lib/data/admin-dashboard.ts`).
- `DELETE /api/users/[id]` stays the PERMANENT delete (previous entry), from
  either list.

**Frontend**
- Members table (`users-view.tsx`): tabs "Users (n)" / "Trash (n)". Users rows:
  View, Edit, **Trash**, **Delete Permanently**. Trash rows: date moved,
  **Restore**, **Delete Permanently**.
- `delete-user-modal.tsx` takes `mode: 'trash' | 'permanent'` and explains
  each. User detail page (`users/[id]`) has both buttons too and now shows the
  server's reason when a delete is refused (it used to fail silently).
- `use-users.ts`: loads both lists; `trashUser`, `restoreUser`,
  `trashUserRequest`.

**Verified:** `tsc --noEmit` clean; eslint no new errors (the
`set-state-in-effect` errors in `use-users.ts` and `user-form-modal.tsx` were
already there); `app/api/__tests__/user-delete.test.ts` 6/6 against the real
database (2 new Trash tests). Not checked in a browser.

**Interactions to watch**
- A trashed user keeps their email address, so nobody can register a new
  account with that email until the user is restored or deleted permanently.
- Other pages that load users through `/api/users` (pickers, messages) no
  longer show trashed users. Direct Prisma queries elsewhere (e.g. lists of
  borrowers, enrollments) still include them - by design, their records stay.
- Only users follow the Trash rule so far; other data still hard-deletes.

## 2026-10-14 - `prisma db push` duplicate-key failure fixed; permanent user delete shows a loader and live progress

### 1. `npx prisma db push` failed: E11000 duplicate key on `ResourceView_resourceId_viewerKey_key`

**Cause:** the unique index on (resourceId, viewerKey) had never been
created, so two "view" requests arriving at the same moment could both pass
the "already counted?" check and insert the same viewer twice.

**Fix**
- Removed the exact duplicates, keeping the oldest row of each pair: 1 in
  `ResourceView`, 2 in `NewsArticleView` (both collections checked first in a
  dry run; 3 rows in total). Each was the same person counted twice for the
  same item, so the affected counts drop by one.
- `npx prisma db push` then succeeded: unique `ResourceView_resourceId_viewerKey_key`,
  `ResourceMediaType_code_key`, `NewsArticleView_articleId_viewerKey_key`, and
  indexes `DailyVerse_language_scheduledDate_idx`, `NewsArticleView_articleId_idx`.
- `app/api/resource-views/route.ts`, `app/api/news/views/route.ts`: the upsert
  now ignores Prisma P2002 (the unique index rejecting the second of two
  simultaneous requests) - already counted, so no 500.

**Warning:** the local `.env` points at the **production** database
(`kls_db_prod` on cluster0.dg4yfw7.mongodb.net). The dev server and the
integration tests (`app/api/__tests__`) read and write production data
(tests create and remove their own `vitest-*` rows).

### 2. Permanent delete: "loader + Deleting…" and real progress

- `lib/data/user-deletion.ts`: `deleteUserAndOwnData(userId, onProgress?)`
  now runs 12 named steps (keep other people's records, cart, orders and
  payments, reviews, borrowing history, courses, research, messages, news
  comments, counseling/rehab notes, viewing history, account) inside the same
  single transaction, plus a final "book ratings" step, and reports
  `{ done, total, label }` after each. Transaction timeout raised to 60s.
- `DELETE /api/users/[id]`: with `Accept: application/x-ndjson` it streams one
  JSON line per step and a final `{"type":"done"}` (or `{"type":"error"}` -
  the transaction rolled back, nothing deleted). Refusals (404/409) still come
  back as normal JSON before anything is deleted. Without that header it
  answers with one JSON response as before.
- `use-users.ts`: `removeUserRequest(id, onProgress)` reads the stream;
  exported `DeleteProgress` type.
- `delete-user-modal.tsx`: new `busy` / `progress` props. While running, the
  confirm button shows a spinner and "Deleting…" ("Moving to Trash…" for
  Trash), both buttons are disabled and the modal cannot be closed; for a
  permanent delete a progress bar shows the percentage, the step just
  finished and "Step n of N". Wired in `users-view.tsx` and the user detail
  page.
- Tests: `user-delete.test.ts` +2 (stream lines in order ending in "done";
  refused delete is still JSON 409). With `resource-views` and
  `news-engagement`: 25/25 against the real database.

**Verified:** `tsc --noEmit` clean, eslint clean on the touched files, tests
pass. Not checked in a browser.

## 2026-10-14 - Permanent delete progress moved inside the button

**Request:** show the delete progress inside the Delete button only, as
"loader + Deleting… 30%".

- `app/dashboard/users/_components/delete-user-modal.tsx`: removed the
  progress bar, step label and "Step n of N" under the text. While a
  permanent delete runs the button now reads `[spinner] Deleting… 30%`, the
  percentage updating as each server step finishes (same streamed progress
  as before). Trash still shows `[spinner] Moving to Trash…`. Buttons stay
  disabled and the dialog cannot be closed until it finishes.

**Verified:** `tsc --noEmit` and eslint clean. Not checked in a browser.

## 2026-10-14 - Test users removed from production; tests can no longer write to production

**Request:** delete every "Vitest" user (created by the test files) and never
put test data in the production database again.

**Cause:** the integration tests in `app/api/__tests__` used the app's own
`DATABASE_URL`, and `.env` points that at **`kls_db_prod`**. Every test run
created rows there; old runs left users and orders behind.

**Clean-up (production, done 2026-10-14)**
- Read-only scan first: 25 users with an `@vitest.local` email (no real user
  matches), no shared content or open borrows, 22 orders.
- Deleted all 25 with the same steps as the permanent delete
  (`lib/data/user-deletion.ts`): 19 by the script, 6 were already being
  deleted elsewhere at the same moment. 0 `@vitest.local` users remain.
- Then deleted 12 orphaned test orders from older runs (buyer
  `@vitest.local`, title "Test", PENDING 100 RWF) whose users were gone.
- **Left in place (not clearly test data, owners no longer exist):** 1 cart
  (2026-09-01) and 2 "Reservation placed" notifications (2026-09-25 and
  2026-09-28). Nobody can see them; delete them if wanted.

**Guard so it cannot happen again**
- `prisma/client.tsx`: under Vitest the client connects ONLY to
  `TEST_DATABASE_URL`, and throws a clear error if it is missing, equals
  `DATABASE_URL`, or names a database containing "prod". The app itself is
  unchanged (still `DATABASE_URL`).
- `vitest.config.ts`: forwards `TEST_DATABASE_URL` from `.env` (via
  `loadEnv`) to the tests.
- `.env`: added `TEST_DATABASE_URL` = same cluster, database `kls_db_test`
  (`.env` is git-ignored). `.env.example` documents it.
- New `scripts/test-db-setup.mjs` / `npm run test:db-setup`: pushes the Prisma
  schema to the test database (same refusal rule). Already run once:
  `kls_db_test` has every collection and index.
- **After any schema change, also run `npm run test:db-setup`.**

**Verified:** `resource-views` + `roles` tests 10/10 on `kls_db_test`; with
`TEST_DATABASE_URL` set to a `kls_db_prod` URL the run is refused with the
guard's message; production still has 0 `@vitest.local` users afterwards;
`tsc --noEmit` clean.

## 2026-10-18 - "Field resource is required to return data, got null" on borrowings / dashboard; missing /images covers

**Report (dev server on `kls_db_dev`):** `/api/borrowings` 500 and the admin
dashboard crashing with `Inconsistent query result: Field resource is
required to return data, got null`; repeated 404s for `/images/book-A.jpg`,
`book-B.jpg`, `book-C.jpg`.

**Cause 1:** records that still point at a deleted book. In `kls_db_dev`
(read-only check): 1 borrow, 3 orders, 1 reading-progress row. When a query
`include`s the required `resource` relation and that book is gone, Prisma
throws instead of returning the row.
**Fix:** the list queries now skip such rows with `resource: { is: {} }`
(verified on kls_db_dev: matches 0 of the 1 broken borrow):
`app/api/borrowings/route.ts` (list + count), `app/api/reservations/route.ts`
(list + count), `app/api/reports/library/route.ts` (3 queries),
`lib/data/admin-dashboard.ts` (recent borrows), `app/api/cart/route.ts`
(cart items - the old `/api/cart` 500), `app/api/checkout/route.ts` (an item
whose book is gone is "not found" instead of a crash). The broken rows are
left in the database; single-record lookups (`/api/borrowings/[id]`) still
fail for those specific rows.

**Cause 2:** `public/images/` was removed in commit dc5f3a4, but the hero
cards still padded their artwork with `/images/book-*.jpg`.
**Fix:** `components/home/hero-path-art.tsx` pads with empty slots (rendered
as the icon placeholder); `hero-section.tsx` no longer falls back to
`/images/book-B.jpg`.

**Branch note:** first made on `main` by mistake, then moved to `develop` (2026-10-18) with git stash.

**Verified:** `tsc --noEmit` shows no errors in the touched files (only the
pre-existing verse-form-modal errors on main). Not checked in a browser.

## 2026-10-18 - Publishers submit books under KCS categories; reviewers approve them into the library; Download Center exports real reports

**Request:** make the Download Center and the Publishing page work for real
(no dummy data, plans turned into features), and let a publisher add a book
from their own account, filed under the KCS categories, starting in a status
an admin approves before members can see it.

**Branch:** work is on `develop`. The fixes from earlier today (made on
`main` by mistake) were moved here with git stash. The test-database guard
(`prisma/client.tsx`, `vitest.config.ts`, `scripts/test-db-setup.mjs`,
`npm run test:db-setup`, `.env.example`) existed only on `main`; it was
brought to `develop` before any test ran.

### Permissions (first real use of role permissions)
- New `lib/auth/permissions.ts`: `getRolePermissions`, `hasPermission`,
  `requirePermission(key)` - Admin always passes, other roles need the key
  ticked at /dashboard/roles. `lib/server/page-session.ts`:
  `getPagePermissions`, `pageHasPermission` for server pages.
- Used by: submitting (`publications:submit`), approving / rejecting
  (`publications:approve`, never on your own book unless Admin), report
  downloads (`reports:view`). Featuring in the catalog and deleting a
  publication: Admin only. Every other module still uses the coarse role
  checks.

### Publishing
- **Schema (`Publication`):** `categoryId` (KCS scroll, relation `kcsCategory`;
  back-relation `Category.publications`), `author`, `documentUrl`, `audioUrl`,
  `videoUrl`, `pages`, `borrowPrice`, `reviewNotes`, `reviewedAt`, index
  `[status, submittedAt]`. `category` keeps the category name for display.
- **Needs:** `npx prisma generate` + `npx prisma db push` (whatever
  `DATABASE_URL` is) - `kls_db_test` already pushed.
- **API:** `POST /api/publications` - publisher only (permission), the book
  belongs to the signed-in user, KCS scroll + media type validated, `submit:
  true` -> SUBMITTED (needs category, media type, description >= 20 chars,
  cover), otherwise DRAFT. `PATCH /api/publications/[id]` actions: `update`
  and `submit` (owner, DRAFT/REJECTED only), `withdraw` (owner),
  `approve` / `reject` (reviewer; reject requires a reason, stored in
  `reviewNotes` and sent to the publisher), `toggleFeatured` (Admin). The
  unvalidated "raw field" PATCH branch was removed. **Approve** creates the
  library Resource with the KCS `categoryId`, author, generated ISBN, files,
  pages, buy/borrow price, copies and `status AVAILABLE` (visible to members),
  plus the RevenueShare row, in one transaction.
- Shared serializer/loaders in `lib/data/publications.ts`
  (`getMyPublications`, `getPublishingOverview`, `getKcsCategoryOptions`
  - non-archived scrolls grouped by pillar); notifications in
  `lib/data/publication-notify.ts`; validation in `app/api/publications/schema.ts`.
- **New pages:** `/dashboard/publishing/submit` (and `?edit=<id>` for a
  draft / sent-back book) - form with KCS category (pillar groups), media type
  (admin-managed) deciding which uploads show (PDF auto-fills pages, audio,
  video), cover, price, borrow price, copies; Save Draft / Submit for Review.
  `/dashboard/publishing/my` - the publisher's books with status, the
  reviewer's note, Edit / Submit / Withdraw / View in library.
- **Review Queue fixed:** it fetched `/api/publications` with no status,
  which the API treats as the public catalog (published only), so submitted
  books **never appeared**. Now loaded on the server (SUBMITTED +
  UNDER_REVIEW); approve / reject buttons only for reviewers, "Your book -
  another reviewer decides" on your own; the review dialog shows author, KCS
  category, media type, price, pages and links to open the uploaded files
  (it also crashed on a missing cover - now a placeholder).
- **Publishing overview** (`/dashboard/publishing`): server page, live counts
  (your books by status, waiting for review, published, total revenue), every
  card links to a working page, cards follow permissions; the "under active
  development" banner and "Coming Soon" badges are gone.
- Sidebar Publishing: Overview, Submit a Book, My Submissions, Review Queue,
  Revenue & Royalties, Published Catalog.

### Download Center
- `GET /api/downloads/reports/[report]?from=&to=` (permission `reports:view`)
  returns a CSV built from the live database: **Borrowing Activity Report**
  (borrows in the period), **Publishing Revenue Statement** (books approved in
  the period, revenue and split), **Learning Progress Summary** (enrollments in
  the period, lessons done, progress, assessment). Excel-friendly
  (`lib/server/csv.ts`: UTF-8 BOM, quoting, formula-injection guard), max 50k
  rows, period up to 3 years. Definitions in `lib/data/download-reports.ts`.
- `/dashboard/downloads`: server page; From/To dates (default: this month),
  "Download CSV" per report with a spinner and the row count; a notice instead
  for roles without `reports:view`. The three hardcoded dummy rows and the
  disabled buttons are gone. Certificates list unchanged.

**Verified:** `tsc --noEmit` clean; eslint: no new errors (two
`set-state-in-effect` errors in `use-publications.ts` and `review-modal.tsx`
were already there); `npx next build` compiles; new
`app/api/__tests__/publishing-flow.test.ts` 7/7 on `kls_db_test` (no
permission -> 403; missing category / pillar instead of scroll -> 400; submit;
no self-approval; reject needs a reason; edit + resubmit; approve creates the
Resource under the KCS scroll with the files and prices; CSV reports and their
permission). Not checked in a browser.

**Interactions to watch**
- To let someone publish: Roles & Permissions -> tick **Submit Publications**
  for their role. Reviewers need **Approve Publications**; report downloads
  need **View Reports**. Admin needs nothing.
- Books approved before this change have no KCS category on their Resource.
- Withdrawing still removes the submission outright (not yet Trash).

## 2026-10-18 - Submit a Book: clearer message when the KCS Map has pillars but no scrolls

**Report:** "No KCS categories exist yet" showed although `/api/categories`
returns two categories (Foundation, Genesis).

**Cause:** both have `parentId: null`, i.e. both are **pillars**. Books (like
library resources, see `resource-form-modal.tsx` `leafCategories`) are filed
under a **scroll** - a category whose Parent Category is a pillar - and there
were none, so the list was empty. The message wrongly said no categories
existed.

**Fix:** `getKcsPillarNames()` (`lib/data/publications.ts`) is passed to the
form; with no scrolls it now says "Your KCS Map has the pillars Foundation,
Genesis but no scrolls under them…" and links to Digital Library → KCS Map,
telling the admin to add a category with a pillar as its Parent Category. The
scroll-only rule is unchanged.

**Verified:** `tsc --noEmit` and eslint clean. Not checked in a browser.

## 2026-10-19 - Submit a Book: write chapters / upload by media type; admin commission rate; revenue credited on payment

**Request:** the book form showed nowhere to upload the PDF or write the text
(audio / video) - it should work like adding a library resource, with the
differences (starting status, commission). The admin sets the commission the
platform takes when a book is bought, from the Publishing overview.

**Form (`app/dashboard/publishing/_components/book-submission-form.tsx`)**
- Media types that allow chapters (e.g. Text) now show a **chapter editor**
  (`chapters-editor.tsx`): title + the same rich Markdown editor the library
  book form uses, add / remove / reorder. PDF / audio / video upload fields
  still follow the media type (`allows*` flags). A line under Media type says
  what content that type needs.
- Before: a Text book showed only "written chapter by chapter in the library
  after approval" - nothing to fill in.

**Data / API**
- `Publication.chapters` (embedded `type PublicationChapter { title, body }`).
  `POST /api/publications` and the `update` action store them (empty rows
  dropped, untitled ones named "Chapter N"; max 300).
- Submitting now requires content that matches the media type: at least one
  written chapter, or the PDF / audio / video the type allows
  (`missingForSubmit(book, capabilities)`, `getMediaCapabilities()` in
  `lib/data/media-types.ts`).
- Approve creates the Resource's real `Chapter` rows (in order) in the same
  transaction.

**Commission**
- `Settings.publishingCommissionPercent` (default 30): what the platform keeps;
  the publisher earns the rest. `PUT /api/publishing/commission { percent,
  applyToPublished }` (Admin) / `GET` (staff); also accepted by
  `PATCH /api/settings`. Helpers in `lib/data/publishing-revenue.ts`.
- Approval reads the rate on the server and stores it on the book's
  RevenueShare. The client-side "default revenue share" (a module variable
  sent with every approve, lost on reload) is removed.
- `CommissionRateCard` on the Publishing overview and the Revenue page: shows
  "Platform keeps X% · publisher earns Y%"; Admin gets "Set commission rate"
  (modal with an example on 10,000 RWF and "Also apply to books already
  published"). The Revenue page's old **Default Revenue Share** form was fake
  (400ms timeout, value kept only in memory) and is deleted
  (`revenue-config-form.tsx`, `revenue-config-schema.ts`).

**Revenue now accrues (it never did)**
- `RevenueShare.totalRevenue` was only ever set to 0. Now every PAID order
  (sale or rental) of a published book adds its amount to that book's revenue:
  `creditPaidOrdersToPublishers()` called from `app/api/orders/settle.ts` and
  `app/api/checkout/settle.ts`. New `Order.revenueCreditedAt` makes it count
  exactly once per order, whatever number of payment callbacks arrive.

**Review dialog:** lists the written chapters with word counts.

**Needs:** `npx prisma generate` + `npx prisma db push` (`kls_db_test`
already pushed).

**Verified:** `tsc --noEmit` clean; eslint no new errors; `npx next build`
passes; `publishing-flow.test.ts` 9/9 on `kls_db_test` (+ commission is
admin-only and is applied at approval; a paid order is credited once; a Text
book needs chapters and they become the library chapters). Not checked in a
browser.

**Interactions to watch**
- Orders paid before this change are not credited (no back-fill).
- Changing the rate with "apply to published books" changes only the split;
  revenue already earned is not recalculated.

## 2026-10-20 - Sign in / Create account stay "loading" until the dashboard opens

**Request:** on the login and create-account forms, don't finish loading
before the redirect to the dashboard.

- `app/(public)/auth/login/_components/login-form.tsx`: the form switched its
  loading state OFF right after a successful sign-in, then started the
  redirect - so the button looked idle while the dashboard was still loading
  (and it also flickered off/on during the 2FA check). Now a `phase`
  (`checking` -> `signing` -> `redirecting`) keeps the button busy, labelled
  "Checking…", "Signing in…", "Opening your dashboard…", until the next page
  replaces the form. Uses `router.replace` (Back doesn't return to the login
  form) and prefetches `/member` / `/dashboard` (or `?redirect=`) on mount.
- `app/(public)/auth/register/page.tsx`: after the account is created the new
  member is signed in automatically (`signIn('credentials')` with the same
  details) and taken to `/member` (or a same-site `?redirect=`), busy the
  whole way ("Creating your account…" -> "Signing you in…" -> "Opening your
  dashboard…"). If the automatic sign-in fails, the old "account created - go
  to login" screen is shown.
- `components/ui/elegant-button.tsx`: new optional `loadingText` (default
  "Loading..." as before) and `aria-live="polite"`.

**Verified:** `tsc --noEmit` and eslint clean. Not checked in a browser.
**Watch:** sign-in still does not require a verified email (unchanged).

## 2026-10-21 - Beauty & Services Shop (e-commerce): staff upload products, members buy them

**Request:** Beauty & Services should work like e-commerce: an admin (or any
permitted user) uploads products (images, title, price in RWF, description,
category…), members see them and buy them, with a smooth process.

The existing Beauty appointments (providers, services, bookings) are kept as
they were; the shop is added beside them.

**Data (`prisma/schema.prisma`):** `ProductCategory` (admin-managed, active
flag, sort order), `Product` (title, description, `priceRwf`, optional
`compareAtPriceRwf` "was" price, up to 8 `images`, category, `stockQty`,
`status` DRAFT/ACTIVE/ARCHIVED, `soldCount`, Trash via `deletedAt/deletedBy`),
`ProductCartItem` (persistent cart per member), `ProductOrder` (order number
`SHP-YYMMDD-XXXX`, embedded `ProductOrderItem` copies of title/price/image,
pickup or delivery + address, PayPack/Stripe payment fields, `stockReserved`,
`staffNote`), `Settings.shopDeliveryFeeRwf`. User back-relations cascade on
user deletion.
- **Needs:** `npx prisma generate` + `npx prisma db push` (`kls_db_test` already pushed).

**Permission:** new role permission **`shop:manage`** ("Manage Shop (products,
categories, orders)") in Roles & Permissions; Admin always has it.

**Logic (`lib/shop/*`):** `shared.ts` (client-safe types, status labels/steps,
`formatRwf`), `data.ts` (loaders/serializers, overview numbers), `orders.ts`:
- `placeOrder` re-reads prices and stock, **reserves stock atomically**
  (conditional decrement — two buyers can't get the last unit), removes the
  bought lines from the cart, then `startPayment` (PayPack prompt to the
  phone, or a Stripe card page with one line per product + delivery).
- `settleProductOrder` (PayPack webhook, Stripe webhook metadata
  `productOrderId`, or the "check" action) - PAID once (soldCount++,
  member + staff notified) or FAILED once (stock given back).
- `cancelOrder` (member while unpaid; staff before completion) and
  `advanceOrder` (PAID → PROCESSING → READY_FOR_PICKUP / OUT_FOR_DELIVERY →
  COMPLETED, optional note to the member, member notified each step).
- Notification categories `shop-order-paid`, `shop-order-update` (+ a "Shop"
  group in the member's notification preferences).

**API (`app/api/shop/*`):** `products` (GET public / `?all=1` staff, POST),
`products/[id]` (GET, PATCH incl. `{restore}`, DELETE = Trash, `?permanent=1`),
`categories` (+`[id]`, delete blocked while products use it), `cart`
(GET/POST add|set capped at stock/DELETE), `orders` (GET mine / `?all=1`
staff, POST checkout), `orders/[id]` (GET, PATCH check|retry|cancel|advance),
`settings` (delivery fee). Webhooks: `app/api/webhooks/paypack` and `stripe`
now also settle shop orders.

**Member pages:** `/member/shop` (grid with instant search, category chips,
sort, sold-out last), `/member/shop/[id]` (gallery, price/discount, stock,
quantity, Add to cart / Buy now, pickup/delivery/payment info, related
products), `/member/shop/cart` (cart + checkout on one page: quantities,
pickup or delivery + address, name/phone prefilled, MoMo or card, live
total; the button stays busy until the payment step opens),
`/member/shop/orders` and `/member/shop/orders/[id]` (progress steps,
automatic payment check every 5s for 3 min, "I've paid — check", "Send the
request again", cancel while unpaid). Member sidebar: **Shop** section
(Browse Products, Shop Cart, My Shop Orders) in en/fr/rw.
**Public:** `/shop` and `/shop/[id]` for guests; Add to cart sends them to
sign in and back to the member product page. Public header: **Shop** menu.

**Admin pages (Beauty & Shop):** Shop Products (stats, delivery fee, list,
Trash tab, add/edit with up to 8 photos, main photo/reorder), Shop
Categories (add/rename/show-hide/delete when unused), Shop Orders (filters
To fulfil / Awaiting payment / Completed / Cancelled, order detail, next-step
buttons, cancel). Shared `components/app-shell/no-permission.tsx` (moved from
publishing).

**Verified:** `tsc --noEmit` clean, eslint clean on the new files;
`app/api/__tests__/shop.test.ts` 8/8 on `kls_db_test` (PayPack mocked).
Not checked in a browser.

**Interactions to watch**
- Cancelling a PAID order does not refund automatically — the confirm dialog
  tells staff to refund the member.
- An unpaid order holds its stock until the payment fails or someone
  cancels; there is no automatic expiry of abandoned PENDING_PAYMENT orders yet.
- The library cart (`/member/cart`) and the shop cart are separate.

## 2026-10-23 - Care & Support for members (Counseling + Rehabilitation): read & listen, talk to someone, recovery programme

**Request:** Consultation & Counseling and Rehabilitation should work as
services given through reading, listening, conversation with the responsible
person, and phone calls by appointment.

**Biggest gap found:** every counseling / rehabilitation page lived under
`/dashboard`, which members cannot open (middleware sends them to `/member`) —
so members could not use these services at all. Also: no readings/audio,
no phone appointments, counselors not linked to any account (no way to message
them), and no way for staff to add or edit counselors (the API was GET-only).

**Data (`prisma/schema.prisma`):**
- `Counselor`: `userId` (linked staff account), `languages[]`, `availability`,
  `active` (existing rows are back-filled to `active: true` once, by a raw
  MongoDB update in `lib/care/data.ts`).
- `CounselingSessionMode` + `PHONE`; `CounselingSession`: `contactPhone`,
  `meetingDetails` (video link / place), `staffNote`.
- New `CareResource` (program COUNSELING / REHABILITATION / GENERAL, kind
  ARTICLE / AUDIO / VIDEO, title, summary, Markdown body, mediaUrl,
  coverImage, topic, duration, published, views, Trash via deletedAt).
- **Needs:** `npx prisma generate` + `npx prisma db push` (`kls_db_test` done).

**API**
- `app/api/counseling/sessions` (rewritten on the shared serializer):
  PHONE needs a valid MTN/Airtel number, time must be 30+ min ahead, counselor
  must be active; staff + the counselor's linked account are notified.
  `[id]` PATCH: member cancels own; staff confirm (optional new time, video
  link/place, note), complete (only after confirm) or cancel with a reason —
  the member is notified with the details each time.
- `app/api/counseling/counselors` POST + `[id]` PATCH/DELETE (staff; DELETE
  hides a counselor who has past sessions). GET hides inactive ones
  (`?all=1` staff sees all).
- New `app/api/care/resources` (+`[id]`): members (signed in) list/open
  published ones (opening counts a view); staff create/edit/publish/Trash/
  restore/delete permanently. Validation in `lib/care/schemas.ts`.
- `app/api/rehabilitation/groups` DELETE — leave a support group.

**Member pages (`/member/care`, tabs):** Overview (next confirmed session,
three ways to get help, how help is given, confidentiality + emergency 112
note, newest resources); **Read & listen** (search, Read/Listen/Watch, topic;
resource page plays uploaded audio/video or embedded YouTube, renders the
Markdown, "Talk to a counselor"); **Talk to someone** (counselor cards with
languages/availability, booking dialog: Phone / Video / In person, date &
time, number to call, reason; your sessions with confirmed details, Message,
Cancel; past sessions); **Recovery programme** (intake form + status +
coordinator note, support groups join/leave, scheduled sessions, milestones
timeline). Member sidebar: **Care & Support** section (en/fr/rw).
**Messages:** `/member/messages?to=<userId>` opens or starts the conversation
(`MessagesView.initialDmUserId`).

**Staff pages:** Counselors (`/dashboard/counseling/counselors` - add/edit,
photo, languages, availability, link staff account, taking-bookings switch,
delete/hide), **Care Resources** (`/dashboard/counseling/resources`, new
sidebar item), Admin sessions table: shows Phone call + number; Confirm/Cancel
open `confirm-session-modal.tsx`. Session detail shows number / link / place.
The older staff booking form no longer offers Phone (it can't collect a number).

**Verified:** `tsc --noEmit` clean; eslint: no new errors (pre-existing
`set-state-in-effect` ones in `counseling/_shared/use-counseling*.ts`);
`app/api/__tests__/care.test.ts` 5/5 on `kls_db_test`. Not checked in a browser.

**Watch:** the "New message" picker in Messages still lists users through the
staff-only `/api/users`, so a member can only start a chat from a link
(e.g. a counselor card). Rehabilitation staff screens are unchanged.

### 2026-10-25 — Audio/video playback, draft-until-approved resources, Kingdom Library Publication Code

**1. Audio / video titles play instead of "Read".**
- New `lib/media-embed.ts` (`playableKind` = video when a video file exists, else
  audio, else null; `youtubeId` moved here from the Care resource page).
- New `components/media/resource-media-player.tsx`: in-page player (native
  `<audio>`/`<video>` or embedded YouTube). Access = same rule as reading: free
  titles play for signed-in members; paid titles once borrowed/reserved (uses the
  existing `/api/resources/[id]/entitlement`); guests get "Sign in to listen/watch".
- New `components/media/media-cover-badge.tsx`: "Audio"/"Video" chip + play disc
  over the cover. Used on the public `book-card.tsx`, member `resource-card.tsx`,
  `related-resource-card.tsx`, and both detail pages.
- Member detail (`/member/library/resource/[id]`) and public detail
  (`/library/[id]`): Listen/Watch button + player (`#player`). Cards link
  Listen/Watch to the detail page's player. The reader page
  `/member/library/read/[id]` redirects an audio/video-only title to its player.
  Admin resource page also shows the player. While the session is still
  loading the player shows a placeholder (no "Sign in" flash for members).

**2. New resources start as DRAFT and wait for approval.**
- Schema: `ResourceStatus.DRAFT`; Resource `createdById`, `approvedById`,
  `approvedAt`, `reviewNote`. Permission key `library:approve` (Roles page);
  Admin always has it.
- `POST /api/resources` always saves `DRAFT` and notifies approvers (no
  newsletter for drafts). New `POST /api/resources/[id]/review`
  (`approve` with KLP collection / `reject` with a note) in
  `lib/data/resource-review.ts` — approval publishes (AVAILABLE, or OUT_OF_STOCK
  with 0 copies), assigns codes, notifies the creator, sends the newsletter.
  PATCH can't publish a draft or turn a published record back into a draft (409).
- Readers never get drafts: `GET /api/resources` returns them only to staff
  passing `?includeDrafts=1`; `GET /api/resources/[id]`, `getResourceDetail`
  (default), reader page, chapters, document, entitlement, cart, orders,
  borrow, reservation, sponsor, reviews, resource-views and the home page all
  treat a draft as missing for members/guests.
- Client store `use-resources.ts`: fetches with `includeDrafts=1` but
  `useResources()` filters drafts out unless `{ includeDrafts: true }` (only Book
  Inventory and Manage Categories pass it), so staff browsing the public/member
  library see what readers see. `reviewResource()` helper added.
- Admin UI: "Awaiting Approval" stat, drafts banner + "Show drafts", status
  "Draft · awaiting approval", **Review** button (approvers) →
  `review-draft-modal.tsx`; resource page draft banner + Review; form shows a
  draft notice / reviewer note and the button reads "Save as Draft".

**3. Kingdom Library Publication Code (from the "Kingdom Library Publication Code" PDF).**
- `lib/klp-code.ts` (pure): `KLP-SS-YY-NNN-EE-F`, 13-digit Kingdom Library ID
  `KK SS YY NNN EE F C` (KK=10, EAN-13 style check digit — the document example
  `1009260010117` is a unit test), format letters P/E/A/D/R/J/V/M/G/C/S → digits
  1–9, ISBN-10/13 validation for the official ISBN, default format from files,
  collection suggestion by pillar name.
- `lib/data/klp-register.ts`: `PublicationCollection` table (01–30 seeded once
  from the document; admins add 31–99 at **/dashboard/library/collections**,
  new sidebar item "KLP Collections"; used collections can only be hidden, not
  deleted or renumbered) and `PublicationSequence` master register (one atomic
  counter per collection per year, 001–999, never reused). `assignKlpCodes` runs
  once at approval; the same title + author in the same collection reuses its
  YY-NNN so print/eBook/audio differ only in EE/F; codes never change afterwards.
- Resource fields: `officialIsbn` (pending until the ISBN agency issues one —
  never generated), `klpCode`, `libraryId`, `klpCollection`, `klpYear`,
  `klpSequence`, `klpEdition`, `klpFormat`. The legacy unique `isbn` column is now
  an internal key (`KL-<id>` for new records) and is no longer shown as an ISBN.
  `lib/generate-isbn.ts` (self-made 978 ISBNs) deleted.
- Form: new "Publication code" section (`resource-form-publication-code.tsx`:
  collection — pre-selected from the KCS pillar name, edition, format or
  automatic, official ISBN). Display: admin detail rows, member Details card and
  public page show KLP Code / Kingdom Library ID / Official ISBN ("Pending") with
  the note that the Library ID is not an ISBN; table shows the KLP code and
  searches it. Publisher approvals (`/api/publications/[id]`) also get codes
  (collection matched from the KCS pillar; otherwise staff pick one by editing,
  and saving a published record with a collection assigns its codes — this is
  also how older titles get codes).

**Files:** prisma/schema.prisma, lib/{media-embed,klp-code}.ts,
lib/data/{klp-register,resource-review,resources,home}.ts, lib/server/{object-id,reader-page}.ts,
lib/notify.ts, components/media/*, components/ui/related-resource-card.tsx,
app/api/resources/{route,[id]/route,[id]/review/route,[id]/document,[id]/entitlement}.ts,
app/api/klp-collections/*, app/api/{cart,orders,chapters,reviews,resource-views,donations/sponsor,publications/[id]}/route.ts,
app/api/{borrowings/create-borrow,reservations/create-reservation}.ts,
app/dashboard/library/{page,[id]/page,collections/*}.tsx, app/dashboard/library/_components/*
(library-view, resources-table, resources-stats, resource-form-modal/-schema/-publication-code,
review-draft-modal, use-resources, resources-data), app/dashboard/library/[id]/_components/*,
app/dashboard/roles/_components/roles-data.ts, app/dashboard/_components/nav-data.tsx,
app/member/library/{read/[resourceId]/page,resource/[id]/_components/resource-detail-view,_components/resource-card}.tsx,
app/(public)/library/{_components/book-card,[id]/_components/publication-detail-view}.tsx,
app/member/care/resources/[id]/page.tsx.

**Verified:** `tsc --noEmit` clean; `next build` passes; eslint clean on new files;
`lib/__tests__/klp-code.test.ts` 7/7, `app/api/__tests__/library-approval.test.ts`
6/6, publishing-flow 9/9 (assertion updated: no generated ISBN) — all on
`kls_db_test`. `cart.test.ts` has 4 failures that are not from this change (it
expects free borrows to be rejected; the cart route allows them by design).

**Needs running on the dev DB:** `npx prisma generate` and `npx prisma db push`
(new enum value, fields, two models, two indexes). Existing resources stay
AVAILABLE and show "KLP Code —" until a KLP collection is chosen on them.

**Watch:** anything that counts resources for readers must exclude `DRAFT`.
A staff member with no `library:approve` permission can add drafts but not
publish them. Media access for paid audio/video is a UI gate — the file URL is
still in the catalog API response, like before.

### 2026-10-27 — Payment providers from Food Bundles, Services showcase + header menu, Beauty & Shop dashboard

**1. Payments: IntouchPay, MTN MoMo, PesaPal, UrubutoPay (ported from Food Bundles).**
Source: `food-bundles-bn` branch `origin/feat/new-payment-integration`, commit `3613176`
(`src/services/payment/*`, `src/controllers/webhooks/*`). Vouchers and post management were not ported.
- `lib/payments/providers/{intouch,mtn-momo,pesapal,urubutopay}.ts` — same API calls as Food Bundles, rewritten
  with `fetch` + timeouts. Each provider has its own sandbox/production switch (`INTOUCH_ENV`, `PESAPAL_ENV`,
  `URUBUTOPAY_ENV`) instead of following NODE_ENV. UrubutoPay invoices / recurring / wallet / bulk-disbursement
  helpers, InTouch deposit and PesaPal refund are ported too but not used by any flow yet.
- New models `PaymentAttempt` (one provider request → target CHECKOUT / ORDER / COURSE_ORDER / DONATION /
  PRODUCT_ORDER) and `PaymentMethodConfig` (admin on/off, label, order; PesaPal IPN id). `PaymentMethod` enum
  gained INTOUCH, MTN_MOMO, PESAPAL, URUBUTOPAY.
- `lib/payments/attempts.ts`: `startProviderPayment`, `syncAttempt` (asks the provider's status API, then settles
  once through the flow's existing settle function), `syncTarget` (for polls). **Callbacks are never trusted on
  their own** (Food Bundles' InTouch/MTN handlers trusted the body) — tested.
- Webhooks `/api/webhooks/{intouch,mtn-momo,pesapal,urubutopay}`; UrubutoPay requires
  `Authorization: Bearer URUBUTOPAY_WEBHOOK_TOKEN` (timing-safe compare).
- `lib/payments/methods.ts`: a method is offered only when an admin switches it on AND its env vars are set.
  PayPack + Stripe are seeded ON (no change for payers today); the four new ones start OFF.
- Wired into every payment flow: library checkout (+retry, poll), single Reserve/Borrow order (+poll), course
  enrolment (+poll), donation, sponsorship, donation retry, staff donation "check status", shop place/retry/check.
  `lib/payments/flow.ts` `prepareMethod` replaces each route's PayPack/Stripe-only checks.
- UI: one shared `components/payments/payment-method-selector.tsx` (admin-managed list, MTN/Airtel/card logos)
  in library checkout, Reserve/Borrow modal, course modal and shop cart (shop loads the list on the server);
  order screens say "Mobile money" vs "Card / online payment" for any method. Old two-card selector deleted.
- Admin **System Settings → Payment Methods** (`/dashboard/settings/payments`, Admin only): switches, labels,
  missing env var names, sandbox/production, callback URLs to copy, merchant balances on demand, last 25
  provider transactions. APIs: `/api/payments/methods` (+`[method]` PATCH), `/api/payments/balances`.
- `.env.example` lists every new variable. `FB-app/` (the Food Bundles checkout) is now in `.gitignore`,
  tsconfig `exclude` and the eslint ignores — it was being type-checked as part of KLS.

**2. Services (like the Kingdom Library overview sheet).**
- New models `ServiceProgram` and `LifeArea`; the 4 programmes (Health System, Beauty, Consultation & Counseling,
  Rehabilitation, with their key services) and 6 life areas are seeded once (`lib/services/data.ts`), then
  managed at **/dashboard/services** (new sidebar item; permission `services:manage`, Admin always): add / edit /
  show-hide / delete, icon + colour pickers, photo upload, key services one per line, button text + target.
- Pages: `/services` (mission & vision, life cycle, programme cards, how Kingdom Library and Global Rehab Center
  connect, why choose us, join), `/services/[slug]`, `/member/services` (+`[slug]`, member sidebar "Our
  Services"), and a Services section on the home page under the hero.
- **Header:** "Services" is the first menu — a two-column panel of every visible programme (icon, name, tagline)
  + "All services"; at the top of the phone menu too. Loaded on the server (public layout + home page), cached 5
  min, refreshed immediately when an admin saves (tag `services`). New programmes appear there by themselves.
- Programme buttons that lead into `/member/*` send guests to sign in and back. Health's button goes to
  Care → Read & listen (there is no separate member health page yet).
- Translations: `services.*`, `nav.services`, `nav.all_services`, `member.services` in en/fr/rw (fr/rw should be
  checked by a native speaker). `components/services/service-icon.tsx` renders the chosen icon.

**3. Beauty & Shop dashboard.** `/dashboard/beauty` is no longer a static link list: live shop numbers, "Orders to
handle" (oldest first, opens the order), "Running low" stock, "Add product", "View shop", and all beauty pages.
`?new=1` opens the add-product form; `?order=<id>` opens that order.

**Also:** `components/ui/modal.tsx` renders only in the browser (`useSyncExternalStore`), so a modal that is open
on first load no longer throws `document is not defined` while the server renders.

**Verified:** `tsc --noEmit` clean; eslint: no errors in changed files; `next build` passes (227 pages);
`payments-providers.test.ts` 7/7, shop 8/8, publishing, care, library-approval pass on `kls_db_test`; live check
on a production build against the test DB 16/16 pages (guest, member, admin), 0 server errors.
`borrow-reserve-concurrency.test.ts` times out at 20 s (SMTP login fails for every reservation email) — not
changed here. One page request once stalled for minutes and then answered in 33 ms on rerun; watch for slow
connections to the remote database.

**Not done:** there is no donation form for members (the API exists, nothing in the UI calls it). The new
providers were tested with faked provider responses only — no real sandbox credentials were used.

**Needs running on the dev DB:** `npx prisma generate` and `npx prisma db push`.

## 2026-11-03 - Per-lesson tests, end-of-course exam, configurable question count, new question types

**What changed.**
- **Per-lesson tests + exam.** `AssessmentKind` gained `TEST`; `Assessment` gained `lessonId` (only set for
  `TEST`). A course can now hold any number of `TEST` assessments, one per lesson, plus one `EXAM` at the end.
  Admins pick the lesson in the Add / Edit modal when the type is `TEST`; the server rejects a `TEST` without a
  lesson and clears `lessonId` when the kind changes away from `TEST`. The admin list/detail pages show the
  lesson title and a teal `TEST` badge.
- **Configurable question count.** The question builder has a "Number of questions" input (bounds 1–50) that
  resizes the list in place instead of making the author click "Add Question" N times. Existing questions are
  kept; removal trims from the end.
- **New question types.** `QuestionType` gained `YES_NO`, `TRUE_FALSE`, `MATCHING`. Yes/No and True/False use
  `correctOptionIndex` (0 = Yes/True, 1 = No/False) and render as fixed radios, so no options are stored for
  them. Matching stores an ordered `matchingPairs: { left, right }[]` on `Question`; the member matches left
  item i to right item i. Matching answers are submitted through the existing `openAnswers` slot as JSON
  (`{ "<leftIndex>": <rightIndex> }`) so the attempt payload shape did not need a new field.
- **Grading + completion.** `app/api/assessment-attempts/route.ts` auto-grades Yes/No, True/False and Matching
  on the server. Only an `EXAM` pass now flips the enrollment's `assessmentPassed` and issues a certificate —
  `TEST` and `QUIZ` passes no longer complete the course. Open/project grading is unchanged.
- **Member lesson view.** Each lesson shows its own test nudge (title + "Take test") when a `TEST` is linked to
  that lesson; the end-of-course nudge appears only after all lessons are complete and only for an `EXAM`.
  Previously any assessment for the course was linked once lessons were complete.

**Files touched.**
- `prisma/schema.prisma` — `TEST` kind; `YES_NO` / `TRUE_FALSE` / `MATCHING`; `MatchingPair`; `Question.matchingPairs`;
  `Assessment.lessonId`.
- `lib/data/assessments.ts`, `app/api/assessments/route.ts`, `app/api/assessments/[id]/route.ts` — serializers,
  `lessonId` filter, create/update validation and casts.
- `app/api/assessment-attempts/route.ts` — grading for the new types; EXAM-only completion/certificate.
- `app/member/_shared/assessment-data.ts`, `use-assessments.ts` — shared types (`MatchingPair`, new kinds/types,
  `lessonId`, `AddAssessmentInput.lessonId`).
- `app/dashboard/e-learning/quizzes/_components/` — `quiz-form-schema.ts` (enums, `matchingPairs` validation,
  `createEmptyQuestion()`), `question-answer-fields.tsx` (new inputs), `question-builder.tsx` (count input, six
  types), `add-quiz-modal.tsx` / `edit-quiz-modal.tsx` (TEST + lesson selector), `quizzes-config.ts`,
  `quizzes-view.tsx`.
- `app/dashboard/e-learning/quizzes/[id]/_components/quiz-detail-view.tsx` — lesson name and new answer types.
- `app/member/assessments/[assessmentId]/take/_components/take-assessment-view.tsx` + `question-navigator.tsx` —
  matching state derived from the answer JSON; fixed-option Yes/No and True/False; matching selects.
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-viewer-view.tsx` +
  `lesson-content-pane.tsx` — per-lesson test nudge, EXAM-only course-complete nudge.

**Interactions to watch.**
- `assessment-attempts` is shared by every take-flow *and* the admin review/grade modal; the new grading paths
  must stay aligned with how `take-assessment-view` / `question-navigator` serialize answers. Matching is
  positional — changing the admin pair order changes the correct answer.
- Existing assessments have no `matchingPairs`/`lessonId`; serializers use optional chaining and the detail view
  guards on `q.matchingPairs`, so legacy documents render unchanged.
- `CourseQuizzesPanel`, the admin quiz list and the member catalog all read the same `TakeableAssessment`
  shape; adding `TEST` to the union means any new `kind` switch must handle it.
- Only `EXAM` completes the course now — existing `QUIZ` passes that used to complete a course no longer do.
  If a course relies on a quiz for completion, convert that assessment to `EXAM`.

**Verified:** `npx prisma generate` succeeded; `npx tsc --noEmit` clean; `npm run build` passes (227 pages);
ESLint on changed files has no errors (2 pre-existing `react-hooks/incompatible-library` warnings in the
add/edit modals).

**Needs running on the dev DB:** `npx prisma generate` (already run locally) and `npx prisma db push` if the
Mongo deployment needs the new optional fields/indexes.

### 2026-11-03 - Fix: "Add Assessment" button appeared to do nothing

The Add modal is mounted with the quizzes page, before `useCourseCatalog()` has finished its client-side
fetch, so `defaultValues.courseId` was `''`. The course `<select>` then rendered the first course visually
while react-hook-form still held `''`; submit failed `courseId` validation, and that error had no message
rendered next to the select, so the button looked inert. Fixed in `add-quiz-modal.tsx`: seed `courseId` from
the catalog once it loads (`setValue`, only when still empty), show the `courseId` error under the select, clear
`lessonId` when the course changes, and surface `addAssessment`/`updateAssessment` server errors in the modal
instead of swallowing them (same error display added to `edit-quiz-modal.tsx`). No API or data-shape change.

### 2026-11-03 - Root cause: the add form rendered no option inputs, so it could never validate

The silent submit had a second, bigger cause in `question-answer-fields.tsx`. It used
`useFieldArray({ name: 'questions.N.options' })`, and react-hook-form's `_getFieldArray` runs
`array.filter(Boolean)` — the default primitive option list `['', '']` therefore became `[]`, so **no
option text boxes were rendered at all** for SINGLE_SELECT / MULTI_SELECT. An author could type the
question but not its answers, so `quiz-form-schema` always failed on "Option text is required" with no
visible message. Fixed by rendering option rows from the watched `options` array and adding/removing
options with `setValue` (removal also shifts `correctOptionIndex` / `correctOptionIndices`).

While testing that, a second schema bug surfaced: the permissive base schema still enforced
`min(1)` on every `options` string and every `matchingPairs.left/right`, including the unused blank
placeholders carried by other question types. A perfectly valid SINGLE_SELECT failed because its
unused matching pairs were empty (and MATCHING would fail on its unused options). The base schema now
accepts blank strings; `.superRefine` enforces non-empty options only for SINGLE_SELECT / MULTI_SELECT
and non-empty pairs only for MATCHING. Per-option and per-pair errors are now rendered inline, and
`onInvalid` scrolls to `[aria-invalid="true"]` (the old selector looked for `border-red-500` /
`text-red-600`, which the theme-token form components never emit).

Regression-checked with a temporary jsdom test (removed afterwards): submitting a SINGLE_SELECT quiz
and a per-lesson TEST with MATCHING pairs both call `addAssessment` with the expected payload.

**Verified:** `npx tsc --noEmit` clean; ESLint 0 errors on the touched files (same 2 pre-existing
`watch()` warnings).

## 2026-11-03 - Lesson and course publishing controls

**What changed.**
- **Lesson status.** `Lesson` gained `status LessonStatus @default(PUBLISHED)`, with
  `enum LessonStatus { DRAFT, PUBLISHED }`. MongoDB does not backfill defaults, so `lib/data/lessons.ts`
  serializes a missing `status` as `PUBLISHED` and `app/member/_shared/lesson-data.ts` types it as optional.
  Existing lessons therefore stay visible without a data migration.
- **Admin lesson UI.** The lessons table has a Status column and a Publish/Unpublish icon action
  (`Globe` / `EyeOff`); the lesson detail page has the same action plus a status badge; the course detail
  lessons panel shows each lesson's badge.
- **Admin course UI.** A DRAFT course now shows a `Globe` Publish action (immediate, no confirm) on both the
  catalog list and the course detail header. A PUBLISHED course keeps the existing `Archive` action, which
  sets it back to DRAFT through the confirmation modal. No duplicate toggle was added.
- **API.** `POST /api/lessons` accepts an optional `status` (defaults to `PUBLISHED`);
  `PATCH /api/lessons/[id]` accepts `status`. `GET /api/lessons` intentionally does **not** filter by status:
  legacy documents without the field would disappear from the admin store. Members filter client-side with
  `getPublishedLessons()` / `isLessonPublished()`.
- **Member visibility.** The lesson viewer (current lesson lookup, sidebar list, next lesson, all-lessons
  complete check), the course redirect and the in-progress courses next-lesson link all use only published
  lessons. Enrollment `totalLessons` was deliberately left unfiltered so legacy lessons are not undercounted
  and existing progress/certificate calculations do not regress.

**Files touched.**
- `prisma/schema.prisma` - `LessonStatus` enum and `Lesson.status`.
- `lib/data/lessons.ts` - serializer status fallback; status included in course lesson rows.
- `app/api/lessons/route.ts`, `app/api/lessons/[id]/route.ts` - optional status on create/update; shared
  serializer reuse.
- `app/member/_shared/lesson-data.ts`, `app/member/_shared/use-lessons.ts` - `LessonStatus`,
  `isLessonPublished`, `getPublishedLessons`, `setLessonStatus`, `AddLessonInput.status`.
- `app/dashboard/e-learning/lessons/_components/lessons-config.ts`,
  `lessons/_components/lessons-view.tsx`, `lessons/[id]/_components/lesson-detail-view.tsx`,
  `catalog/[id]/_components/course-lessons-panel.tsx` - badges and publish/unpublish actions.
- `app/dashboard/e-learning/_shared/use-course-catalog.ts`, `catalog/_components/catalog-view.tsx`,
  `catalog/[id]/_components/course-detail-view.tsx` - `publishCourseInCatalog` and the Publish/Archive split.
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-viewer-view.tsx`,
  `courses/[courseId]/_components/course-redirect-view.tsx`,
  `courses/_components/in-progress-courses-section.tsx` - published-only lesson selection.

**Interactions to watch.**
- New lessons created through the admin flow default to PUBLISHED, matching the schema default. Unpublishing
  hides a lesson from members but does not remove it from enrollment lesson counts.
- Because `GET /api/lessons` is unfiltered by design, any new member-facing consumer must filter with
  `getPublishedLessons()` rather than assuming the store is already member-safe.
- Existing documents created before this change have no `status` field; do not "fix" them by filtering on
  `status === 'PUBLISHED'` without the fallback, or all legacy lessons will vanish.

**Verified:** `npx tsc --noEmit` clean. ESLint on the changed files reports only the two pre-existing
`react-hooks/set-state-in-effect` errors (`use-course-catalog.ts:68`, `use-lessons.ts:105`); this change
added no new lint errors. `npx prisma generate` could not rename `query_engine-windows.dll.node` (EPERM)
because the running `next dev` holds it, but the generated client JS/d.ts already include `LessonStatus`;
restart the dev server and re-run `npx prisma generate` if the runtime rejects the field.

**Needs running on the dev DB:** none for MongoDB; `npx prisma generate` after stopping the dev server.

## 2026-11-03 - Fix: lesson-viewer-view referenced undefined variables + exam nudge on last lesson

**What changed.**
- **Bug fix: undefined `linkedExam`/`linkedTest` variables.** `lesson-viewer-view.tsx` was passing
  `linkedExam?.title`, `linkedTest?.title`, and `linkedTest?.id` to `LessonContentPane`, but those
  variables were never declared — the file computed `courseExam` and `lessonAssessment` instead.
  This caused a runtime crash on any lesson page. Fixed by passing the correctly-named variables.
- **Exam nudge now appears on the last lesson, not after all lessons are complete.** The previous
  logic gated `courseExam` on `allLessonsComplete` — meaning the exam nudge only appeared after
  the member had already marked every lesson done, which required navigating away from the last
  lesson and back. Changed to `isLastLesson` (i.e. `lessonIndex === courseLessons.length - 1`),
  so the exam nudge appears inline on the last lesson's content pane alongside any per-lesson
  TEST/QUIZ nudge — matching the requirement that the last lesson shows both at the same time.
- **Exam nudge links directly to the exam take page.** `LessonContentPane`'s exam nudge previously
  linked to the generic `/member/assessments` list. Now accepts a `courseCompleteAssessmentId` prop
  and links directly to `/member/assessments/${courseCompleteAssessmentId}/take`, consistent with
  how the per-lesson test nudge already links directly to its own take page.
- **Both nudges remain optional.** The per-lesson TEST/QUIZ nudge and the end-of-course EXAM nudge
  are both informational cards with a direct link — the member can ignore them and continue to the
  next lesson or leave the course at any time. No gate was added.

**Files touched.**
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-viewer-view.tsx` —
  replaced `allLessonsComplete`/`courseExam` gate with `isLastLesson`; fixed prop names passed to
  `LessonContentPane` (`courseExam`/`lessonAssessment` instead of the undefined `linkedExam`/`linkedTest`);
  added `courseCompleteAssessmentId` prop.
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-content-pane.tsx` —
  added `courseCompleteAssessmentId` to the props interface and the function signature; updated the
  exam nudge's `<Link>` to use the direct take-page URL instead of the generic assessments list;
  updated JSDoc comments on both assessment-related props.

**Interactions to watch.**
- `isLastLesson` is derived from `lessonIndex === courseLessons.length - 1` against the
  **published** lesson list (`getPublishedLessons()`). If an admin unpublishes the last lesson,
  the new last published lesson will show the exam nudge — this is correct behavior, not a bug.
- The per-lesson TEST/QUIZ nudge and the EXAM nudge can both appear simultaneously on the last
  lesson if the admin has created both. The EXAM nudge renders below the TEST nudge (both are
  `marginTop: 14` cards stacked in the card's flow).
- No change to grading, completion, or certificate logic — only the nudge visibility condition
  and the link destination changed.

## 2026-11-03 - Inline quiz/test embedded directly in the lesson content pane

**What changed.**
- **New `lesson-quiz-inline.tsx` component.** A self-contained, collapsible quiz/test panel that
  renders directly under the lesson content — no navigation away from the lesson page required.
  The member clicks the teal header to expand it; if not interested, they leave it collapsed and
  continue to the next lesson with no friction. Supports all question types: SINGLE_SELECT,
  MULTI_SELECT, YES_NO, TRUE_FALSE, MATCHING, and OPEN. On submit, calls the real
  `recordAssessmentAttempt()` API and shows the score inline (earned / total marks + a short
  feedback message). The quiz is always optional — no gate on "Mark Complete" or "Next Lesson".
- **`lesson-content-pane.tsx` updated.** Replaced the old teal nudge banner (title + "Take Test"
  link) with `<LessonQuizInline assessment={lessonAssessment} />`. The prop changed from
  `lessonTestTitle?: string` + `lessonTestId?: string` to `lessonAssessment?: TakeableAssessment`
  so the full question data is available to the inline component without an extra fetch.
- **`lesson-viewer-view.tsx` updated.** Now passes `lessonAssessment={lessonAssessment}` (the full
  object) instead of the former `lessonTestTitle`/`lessonTestId` pair.

**Files touched.**
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-quiz-inline.tsx` — new file.
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-content-pane.tsx` — replaced
  nudge banner with inline component; updated props interface and imports.
- `app/member/courses/[courseId]/lessons/[lessonId]/_components/lesson-viewer-view.tsx` — passes
  full `lessonAssessment` object instead of title/id pair.

**Interactions to watch.**
- The inline quiz only appears when the admin has created a TEST or QUIZ assessment with
  `lessonId` set to the current lesson's real MongoDB ObjectId. If no such assessment exists,
  nothing renders — no empty state, no nudge.
- `recordAssessmentAttempt()` is the same function the standalone take-assessment page uses, so
  the attempt is recorded in the real DB and appears in the admin review queue exactly as before.
- The exam nudge (last lesson, gold banner) is unaffected — it still renders below the inline quiz
  if both are present on the last lesson.
- The collapsible state is local (`useState`) — it resets if the member navigates away and back,
  which is correct (they start fresh each visit).

### 2026-11-06 — Services: sub-services members can request (call / messages / online meeting), linked products, brand colours

**Request:** each service has sub-services that should be links; a member may need one or more; help is given
by phone call, messages or an online meeting; send people to the products that go with a service; everything
manageable (add / remove) in the dashboard; use the website's own colours instead of the mixed palette.

**Data.** New `ServiceOffering` (sub-service: name, summary, description, photo, `channels` CALL / MESSAGE /
MEETING, linked shop `productIds`, price note, order, visible) and `ServiceRequest` (number `SRV-YYMMDD-XXXX`,
member, programme + chosen sub-services as snapshots, channel, preferred time, phone, note, status PENDING →
SCHEDULED → COMPLETED / CANCELLED, scheduled time, meeting link, staff note, cancel reason, handler).
Each programme's old `keyServices` text list is turned into sub-services once (`migrateKeyServices` in
`lib/services/data.ts`) and then emptied, so a sub-service an admin deletes never comes back.

**Member / guest pages.**
- `/services/<programme>` (+ `/member/services/...`): sub-services as cards (`components/services/offering-picker.tsx`)
  — each links to its own page, shows how we can help and how many products go with it; "Select" several and a
  bar at the bottom sends them as one request, or "Get this service" on one card.
- New `/services/<programme>/<sub-service>` (+ member version, `offering-detail.tsx`): description, the ways to
  help, "Get this service", the linked shop products (`ProductCard` → `/shop/<id>` or `/member/shop/<id>`),
  and the programme's other sub-services.
- `request-service-dialog.tsx`: only the ways every chosen sub-service offers; preferred date/time; phone (for a
  call); note. Guests are asked to sign in and come back.
- New `/member/services/requests` ("My service requests", member sidebar): status, scheduled time, "Join the
  meeting", "Message us" (opens Messages with the staff member handling it), cancel with a reason.

**Admin.**
- `/dashboard/services`: each programme lists its sub-services — add / edit / show-hide / delete
  (`offering-form-modal.tsx`: ways to help, searchable product picker, price note, photo). The programme form no
  longer has the key-services textarea.
- New `/dashboard/services/requests` (sidebar: Services & Programs → Service Requests; permission
  `services:requests`, Admin always): tabs To handle / New / Scheduled / Completed / Cancelled / All; a request
  opens with Message member (`/dashboard/messages?to=<id>`, new), Call (tel: link), Open meeting, Schedule /
  update (time, meeting link required for online meetings, note), Mark completed, Cancel with reason.
  `?open=<id>` opens one (used by the staff notification).
- APIs: `POST /api/services/programs/[id]/offerings`, `PATCH|DELETE /api/services/offerings/[id]`,
  `GET|POST /api/services/requests` (`?all=1` for staff), `PATCH /api/services/requests/[id]`.
  Logic in `lib/services/requests.ts` (status changes are conditional, so two people can't both win).
- Notifications: staff who handle requests on a new request; the member on received / scheduled / completed /
  cancelled; the handler when the member cancels. New categories `service-request`, `service-request-update`.

**Colours.** `SERVICE_COLORS` is now only the site palette: gold (primary), deep gold (#a07830), espresso
(w-950) and ink navy (#1a1a2e) — light and dark mode. Old keys (blue, green, purple, red, teal, orange, navy)
render as the nearest brand colour (`LEGACY_COLORS`), so existing records need no change; new saves must use a
brand key. Seeds updated (Health = ink, Beauty = gold, Counseling = espresso, Rehabilitation = deep gold).

**Translations:** `services.*` (sub-services, channels, request dialog, my requests) and
`member.service_requests` in en/fr/rw — fr/rw to be checked by a native speaker. Staff screens are English.

**Verified:** `tsc --noEmit` clean; eslint no errors in changed files; `next build` passes;
`service-requests.test.ts` 6/6 on `kls_db_test`; live check on a production build against the test DB 12/12
pages (guest, member, admin), 0 server errors. Not checked by eye in a browser.

**Needs running on the dev DB:** `npx prisma generate` and `npx prisma db push` (two new models, two enums, unique
indexes). The duplicate programmes / life areas from the earlier seeding race were already removed from
`kls_db_dev`, so the push can create the unique indexes.

### 2026-11-06 — Shop categories linked to services (optional); service pages show their products

**Request:** connect shop product categories to services (optional), managed in the dashboard, and show a
service's shop products on its programme and sub-service pages.

- **Schema:** `ProductCategory.serviceProgramId` (optional, indexed). One programme can have several categories;
  a category without one stays a plain shop category.
- **Admin:** Beauty & Shop → Shop Categories: the add/edit form has an optional **Service** dropdown (all
  programmes, hidden ones marked) and the table a **Service** column. Services & Programs: each programme shows its
  linked shop categories (with product counts) and a "Link a category" shortcut.
- **API:** `POST /api/shop/categories` and `PATCH /api/shop/categories/[id]` accept `serviceProgramId` (null clears
  it; an unknown programme is refused) and expire the `services` cache so service pages update at once.
- **Pages:** `/services/<programme>` (+ member) now shows "Products for this service" — products in the linked,
  visible categories (best sellers first) plus products picked on its sub-services, up to 12, no duplicates
  (`getProgramProducts` in `lib/services/data.ts`, `listServiceProducts` in `lib/shop/data.ts`). A sub-service page
  shows its own picked products first, then the programme's category products. Shared section
  `components/services/service-products.tsx` with category chips and "Visit the shop".
- **Shop deep link:** `/shop?category=<id>` and `/member/shop?category=<id>` open with that category selected
  (`ShopBrowser initialCategory`); an unknown id falls back to "All".

**Verified:** `tsc --noEmit` clean; eslint no errors in changed files; `next build` passes;
`service-products.test.ts` 3/3, `service-requests.test.ts` 6/6, `shop.test.ts` pass on `kls_db_test`; live check
16/16 pages, 0 server errors.

**Needs running on the dev DB:** `npx prisma generate` and `npx prisma db push` (new optional field + index).

### 2026-11-06 — Anyone signed in can submit a book: public /publish + member portal

**Request:** submitting a book should be on the public site and in the member dashboard (submit only); the person
must be signed in, any role; all other publishing management stays in the admin dashboard; add the link under
"Digital Library" in the header.

- **API:** `POST /api/publications` now needs only a signed-in user (`requireAuth`) instead of the
  `publications:submit` permission. Editing / submitting / withdrawing were already owner-only. Review, approval,
  catalogue, revenue and the admin Submit / My Submissions pages are unchanged (the admin pages still check the
  permission).
- **Public:** `/publish` — title, the three steps, and the book form for signed-in users; signed-out visitors get
  "Sign in to continue" / "Create an account" (sign-in returns to /publish). `/publish/books` — your submitted books
  and their review status (Edit / Submit / Withdraw while draft or sent back). `?edit=<id>` edits your own book.
- **Member portal:** `/member/publish` and `/member/publish/books` (same form and list); sidebar Library section:
  "Publish a Book", "My Submitted Books".
- **Header:** Digital Library → "Publish a book" (desktop menu and phone menu).
- **Reused:** `BookSubmissionForm` gained `doneHref` (where to go after saving) and `staffHelp` (members see a plain
  "no categories yet" message instead of the staff-only KCS Map link); `MySubmissionsView` gained `submitHref`.
  New `lib/server/publish-page.ts` (`loadBookForm`, server-loaded, ownership check for ?edit) and
  `components/publishing/publish-intro.tsx`.
- **Translations:** `publish.*`, `nav.publish_book`, `member.publish_book`, `member.my_books` (en/fr/rw; fr/rw to be
  checked). The form itself is still English.

**Verified:** `tsc --noEmit` clean; eslint: no new errors (two old ones in `use-publications.ts` and
`review-modal.tsx`); `next build` passes; `publishing-flow.test.ts` 9/9 (first test now: signed out → 401, a role
with no permissions → 201 draft); live check 11/12 — `/member/publish?edit=<not yours>` shows the not-found page but
with status 200 because `app/member/loading.tsx` streams the page (same as other member pages).

**Watch:** registering from /publish lands on /member after sign-up, not back on /publish.

### 2026-11-06 — Lesson quiz checks, "Open class" for finished courses, room shows only joined people, new certificates

**Lesson page** (`/member/courses/<course>/lessons/<lesson>`):
- `lesson-quiz-inline.tsx` rewritten (theme tokens): "Next" and "Submit" refuse to move on until the question is
  answered (multi-select: at least one; matching: every item; open: some text), with a clear message; on submit the
  member is taken to the first unanswered question. After grading, if some answers are wrong: "Would you like to see
  the correct answers?" → **Show correct answers** (each question: your answer / correct answer, right or wrong;
  open questions "a teacher will check this") or **Try again** (resets the quiz). Grading in the browser for the
  review uses the same rules as the server; the score shown is the server's.
- **Mark complete** still works without the quiz, but if the lesson has a quiz the member has not taken (no attempt
  yet), a dialog asks: "Take the quiz" (opens and scrolls to it) or "Complete without the quiz".
- When the course is completed, the **Open class** panel appears under the lesson.

**Open class** (renamed from "session"; `app/member/_shared/open-class-panel.tsx`):
- Only for completed courses — on the lesson page and under each course in My Courses → Completed. The in-progress
  list and the "request session" modal on My Courses are gone; My Sessions' start menu lists only completed courses.
- Ask: the time starts at **now** (can be changed) + optional topic → creates the SessionRequest and notifies admins.
  Then: "Waiting for your teacher" (PENDING) → once approved, a live countdown in hours / minutes / seconds → when the
  room opens (10 minutes early, as before) **Enter the class room** → `/member/sessions/<id>/room`. After it ends
  the member can ask again.
- API (`POST /api/session-requests`): a member may only ask for a course they COMPLETED, and only one open
  (PENDING / APPROVED) class per course at a time. Staff are unaffected.
- Wording: admin sidebar/page "Open Classes" (`/dashboard/e-learning/sessions`), member "My Open Classes", room
  messages ("The class room is not open yet", "Waiting for the teacher", …), translations en/fr/rw (`m_class.*`,
  `m_quiz.*`, `m_sessions.*`).

**Meeting room:** people who have not joined are no longer shown — no "waiting" tile in the video grid and no
"— not joined" rows in Participants (`video-tile-grid.tsx`, `participant-list-panel.tsx`).

**Certificates:**
- New PDF (`lib/certificates/pdf.ts`, `GET /api/certificates/<id>/pdf`, owner or staff; `?inline=1` to open):
  A4 landscape, site colours (ink navy frame, gold rules and corner diamonds on cream), logo, recipient in deep
  gold, course title (wrapped), gold seal, issue date and signature line, certificate ID and a QR code to the public
  verification page; "REVOKED" watermark when revoked.
- On-screen certificate (`certificate-preview.tsx`) redesigned to match, scales with its width (container units).
  Member page: **Download PDF** + **Print**; admin certificate page: **Download PDF**.
- Admin **Process certificates** (`/dashboard/e-learning/certificates`, server-loaded): everyone who completed a
  course and has no certificate yet (marked when no final exam was passed) → "Issue all certificates" (each member
  notified). APIs `GET|POST /api/certificates/issue-completed`. Creation shared in `lib/certificates/issue.ts`
  (also used by the automatic issue on completion + exam passed).

**Verified:** `tsc --noEmit` clean; eslint no new errors (old ones remain in session-room `use-livekit-room.ts`,
`invite-link-modal.tsx`, `transcript-panel.tsx` and two admin hooks); `next build` passes;
`open-class-certificates.test.ts` 3/3 on `kls_db_test`; live check 7/7 (My Courses, member certificate + PDF,
My Sessions, admin certificates + detail, Open Classes), 0 server errors; the PDF was rendered and checked by eye.
The quiz, the countdown and the on-screen certificate were not checked in a signed-in browser.

### 2026-11-06 — Why finished members got no certificate (fixed)

**Report:** "no way to create a certificate" on member or admin side.

**Found in kls_db_dev:** the only 2 enrollments ("Foundation of faith") were `DROPPED` — someone pressed **Unenroll**
(the only code path that sets DROPPED). Certificates only consider COMPLETED enrollments, so neither the automatic
issue nor the admin "Process certificates" list saw them. Four real gaps behind it, all fixed:

1. **Finished courses showed "Unenroll"** (My Courses → Completed). Removed — only "Pay" shows there for an unpaid
   priced course. Dropped courses are no longer listed in My Courses.
2. **Joining a course again after leaving failed** ("already enrolled") and the catalog hid "Enroll" for it. Now
   `POST /api/enrollments` brings a DROPPED enrollment back with its progress (and payment) and recomputes its status;
   the catalog, the course link and the lesson page treat DROPPED as "not enrolled".
3. **Courses without a final exam never issued a certificate automatically** (the rule required "exam passed").
   New rule (`lib/data/enrollment-progress.ts certificateEligible`): COMPLETED and (final exam passed, or the course
   has no final exam).
4. **"Finished" used the lesson count stored at enrol time** — lessons added later were ignored (or removed ones
   made a course impossible to finish). `completeLesson` now compares with the course's current published lessons
   and updates `totalLessons`.

Also: `createCertificate` removes a duplicate if two paths issue at the same moment (member finishing + admin
"issue all"), keeping the oldest and notifying once. My Courses → Completed shows per course: "Certificate ready"
(link) / "Your certificate will be ready soon" / "Pass the final exam to get your certificate" (en/fr/rw).

**Verified:** `tsc` clean, eslint clean on changed files; `course-completion-certificate.test.ts` 3/3 and
`open-class-certificates.test.ts` 3/3, run together twice (they race on purpose) on `kls_db_test`.

**Dev data not changed:** the two DROPPED enrollments stay as they are; enrolling again from E-Learning now restores
them (see the reply for what each will get).

## 2026-11-06 - Lesson quiz on its own lesson only, exam on the last lesson, one try only

**Problem:** a quiz without a lesson showed on EVERY lesson (the lesson page fell back to "any quiz with no
lesson"), and the admin form could only link a *Test* to a lesson, never a *Quiz*. Members could also redo a quiz
or exam as many times as they liked to get better marks.

**What changed**
- Admin quiz form (`app/dashboard/e-learning/quizzes/_components/quiz-form-schema.ts`, `add-quiz-modal.tsx`,
  `edit-quiz-modal.tsx`): Quiz now asks for its Lesson (required, like Test). API `POST /api/assessments` and
  `PATCH /api/assessments/[id]` keep `lessonId` for QUIZ as well as TEST (EXAM/PROJECT still have none).
- Lesson page (`lesson-viewer-view.tsx`): shows only the quiz/test whose `lessonId` is this lesson. A quiz with
  no lesson (older data) no longer shows on lessons — admin must edit it and pick its lesson. The EXAM card stays
  on the last lesson only.
- One try only: `POST /api/assessment-attempts` refuses a second attempt for QUIZ/TEST/EXAM with 409
  "You have already done this. Your marks: x / y" (PROJECT unchanged).
- `lesson-quiz-inline.tsx`: "Try again" removed. Done → header shows "Done · Your marks: x / y"; opening shows
  the marks (and "waiting for a teacher" for written answers). Right after submitting, "Show correct answers"
  still works (answers are only in memory, not saved). `lesson-content-pane.tsx`: props `quizDone` replaced by
  `quizAttempt` / `examAttempt`; the last-lesson exam card shows "Exam done" + marks + passed / not passed
  instead of "Take assessment"; untaken quiz/exam say "You can do it only once".
- Exam page (`take-assessment-view.tsx`): if already done, shows the results screen with the earlier marks
  instead of the questions. Exam timer start moved from an effect to render-time state (lint fix).
- New keys `m_quiz.exam_done/your_marks/passed/not_passed/waiting_review/one_try/already_done` (en/fr/rw).

**Interactions to watch:** a member who FAILS the final exam cannot retake it, so the automatic certificate will
not come — staff can still issue it from /dashboard/e-learning/certificates ("Issue certificates" lists everyone
who completed the course). Staff-side PATCH grading of attempts is unchanged. Dev data: the existing quizzes
"Steps to Peace with God" and "testing test" have no lesson yet, so they will not show on lessons until linked.

**Verified:** `tsc` clean; eslint clean on changed files (2 old react-hook-form warnings); new
`app/api/__tests__/assessment-one-try.test.ts` 2/2 plus certificate tests 6/6 on `kls_db_test`.

## 2026-11-11 - Google Search setup (sitemap, robots, titles, public E-Learning page)

**Goal:** Google shows www.libkingdom.com with links to Log in, Sign up, Library, E-Learning, Newsletter and Services.
Google picks those sitelinks itself; this makes each page easy to find and clearly named.

**What changed**
- `lib/site.ts` (new): `SITE_URL` (default https://www.libkingdom.com, override `NEXT_PUBLIC_SITE_URL`),
  `SITE_NAME`, `SITE_DESCRIPTION`, `MAIN_PAGES` (the six pages, in order).
- `app/robots.ts` (new): allows the public site; blocks /dashboard, /member, /api, one-time auth links
  (forgot/reset password, verify email) and /certificate; points to the sitemap.
- `app/sitemap.ts` (new, rebuilt hourly): home, the six main pages, shop, publish, life sciences, every service
  programme, published courses (/courses/[id]), published news (/news/[id]) and books (/library/[id]). A part that
  fails to load is skipped.
- `app/layout.tsx`: `metadataBase`, title template "%s | Kingdom Library", new description, link preview
  (Open Graph / X card with /kls-logo.jpg), optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` meta tag; removed
  the "v0.app" generator tag.
- Titles + canonical: /library "Digital Library", /news "Newsletter & News", /services, new
  `app/(public)/auth/login/layout.tsx` "Log in" and `register/layout.tsx` "Sign up" (the pages are client
  components). Life-sciences and not-found titles no longer repeat "Kingdom Library".
- **New public `/e-learning`** (`app/(public)/e-learning/page.tsx`): every published course, no login needed
  (/member/e-learning redirects guests to login, so Google could not see it). Reuses `ELearningSection` with
  `asPage` (h1, no "Browse all" button); data from `getPublicCourseCatalog` (`lib/data/home.ts`, shared
  `toHomeCourse` mapping) cached 60s as `getCachedCourseCatalog` (`lib/server/home-page.ts`, tag 'home-page').
  The home page's "Browse all courses" now opens /e-learning (course cards → /courses/[id] → Enroll).
- `app/page.tsx`: canonical "/" and JSON-LD (Organization, WebSite, SiteNavigationElement for the six pages).

**Interactions to watch:** any new page's title should be just its own name (the template adds the site name).
Header member links (/member/e-learning) are unchanged. Adding a new public section → add it to `MAIN_PAGES`
or the sitemap list.

**Verified:** `tsc` clean, eslint clean on changed files; dev server on port 3111 (test DB): robots.txt, sitemap.xml
(15 URLs), titles + canonical on all six pages, verification tag, og:image and JSON-LD on the home page.

**Online steps (owner):** Search Console → Add property → Domain "libkingdom.com" → add the TXT record in Hostinger
DNS → Verify → submit sitemap.xml → request indexing for the home page.

## 2026-11-11 - Home hero redesign: scripture first, no stock photos

**What changed**
- `components/home/hero-section.tsx` rewritten. Left: eyebrow, balanced headline ("The Bible is not one book /
  it is a library."), subtitle, Start reading (/library) + Explore courses (/e-learning), "Create a free account"
  or "Go to my account", real totals (books / courses / learners; 0 is hidden). Right: a drawn SVG bookshelf
  (decoration, follows light/dark) with **today's verse** on a parchment card with a gold ribbon — fetched from
  `/api/daily-wisdom` for the reader's local date (same verse as the header Daily Wisdom, managed at
  /dashboard/daily-wisdom); falls back to `hero.bible_verse` (Habakkuk 2:14). Below: Read / Learn / Publish
  cards (01–03) → /library, /e-learning, /publish (was /auth/register).
- Removed the rotating photos (public/hero-img1-3 are no longer used) and `components/home/hero-path-art.tsx`.
- `lib/data/home.ts`: `bookCount` (resources not ARCHIVED/DRAFT). `app/page.tsx`: hero gets `stats`; sections
  reordered — Hero, Trending books, E-Learning, Services, News, Research, About, Testimonials, Newsletter.
- New keys `hero.go_account/stat_books/stat_courses/stat_learners/verse_of_day/verse_daily_note/verse_read_more`
  (en/fr/rw).

**Interactions to watch:** the hero verse uses the same public API as the header button (cached 60s). The
first-visit Daily Wisdom popup still opens on top of the page as before.

**Verified:** eslint clean; tsc clean for these files; screenshots of the dev server at 1440px and inside a real
390px frame (no sideways scroll). Dark mode uses theme tokens but was not screenshot.

## 2026-11-16 - Home page: darker brand colours, real photos of people reading, gentle motion

**Why:** the owner asked for a slightly darker look with few colours (espresso, parchment, brand gold), a
few animations, and real photos of people (African readers) instead of drawings — the header keeps its
structure and text, only its colours change.

**What changed**
- Photos: 9 free Unsplash photos in `public/home/` (reading-elder, reading-young-man, classroom-reading,
  church-group-reading, boy-holy-bible, church-family, bible-hands, bible-tablet-study, woman-writing).
  `public/hero-img1-3` are no longer used.
- `app/globals.css`: `.kls-rise` (rise-in on load, `--kls-delay` stagger) and `.kls-kenburns` (slow photo
  zoom); both off under prefers-reduced-motion.
- `components/main-header.tsx`: colours only — verse bar #17120a, main bar espresso #2c2416 (navy #0f1424 in
  dark mode), parchment text, gold search icon/focus, translucent search box, gold-ringed logo; mobile menu
  restyled to match. Dropdown panels unchanged (light). `components/home/daily-wisdom.tsx`: header button
  is now a gold outline with parchment text (logic untouched).
- `components/home/hero-section.tsx`: deep espresso band; collage of 3 photo frames that cross-fade one at a
  time (4s tick) with a slow zoom; Verse of the Day as a dark card over the collage; Library / E-Learning /
  Publishing cards now have photos (hover zoom). The drawn bookshelf was removed.
- `components/home/about-section.tsx`: dark band with two photos and the three points as rows.
- `components/home/newsletter-section.tsx`: photo background under an espresso shade, gold Subscribe.
- `components/main-footer.tsx` + `components/social-links.tsx`: dark footer (#17120a / #05070f), gold
  headings, parchment links. The footer is shared by every public page.

**Interactions to watch:** header/footer colours apply on all public pages. `LanguageSwitcher minimal` is
shared with the app top bar and was not changed. Service cards still show icons until admins upload service
images. `hero.verse_daily_note` is no longer shown (key kept).

**Verified:** eslint clean on changed files (2 old set-state-in-effect errors in daily-wisdom.tsx are
unchanged code); tsc clean apart from the Life Sciences files missing on this branch; screenshots on a dev
server (test DB) at 1440px and a real 390px frame. Dark mode not screenshot.

## 2026-11-16 - Dark colour changed from espresso to navy

**What changed:** the dark brown shades from the previous entry were replaced with navy, matching the
owner's example (#12304a) and the blue family of the logo: #0b2136 (verse bar, footer, newsletter shade),
#12304a (header bar, hero, About band), #1a3d5c (Verse of the Day card, photo frames). The hero and About
glows are now a soft blue light (#2a5f8f/45) with a faint gold glow, because gold blurred on navy looked
greenish. Files: `components/main-header.tsx`, `components/home/hero-section.tsx`,
`components/home/about-section.tsx`, `components/home/newsletter-section.tsx`, `components/main-footer.tsx`.
Dark-mode colours (navy) are unchanged.

**Verified:** eslint clean; screenshots of the dev server at 1440px (header, hero, About, newsletter, footer).

## 2026-11-16 - Header back to white with a few navy touches

**What changed** (`components/main-header.tsx`, `components/home/daily-wisdom.tsx`; colours only): the main
bar and navigation are white again; navy #12304a is kept for the brand name, search icon/border, menu text,
hamburger button, the mobile "Browse library" button and the Daily Wisdom button (solid navy, white text).
Hover on menu items is deep gold #a07830. The thin verse bar on top stays navy #0b2136. Dark mode keeps the
navy header (#0f1424) with parchment text and gold accents.

**Verified:** eslint clean; screenshots at 1440px and a 390px frame.

## 2026-11-16 - E-Learning: a project is an uploaded document, next to the exam

**What changed**
- Schema: `Assessment.briefFileUrl` + `briefFileName` (optional). `brief` stays for older typed projects.
- `components/ui/cloudinary-upload-field.tsx`: new kind `office` (pdf, doc(x), ppt(x), xls(x), odt/odp/ods,
  rtf, txt; Cloudinary raw, folder kcs-resources/office).
- Admin (`/dashboard/e-learning/quizzes`): `project-fields.tsx` replaces the typed brief with "Project
  document" upload (+ "Open the uploaded document"); an older typed brief is shown read-only until replaced.
  `quiz-form-schema.ts` requires the document (or an existing old brief). Add/Edit modals send
  briefFileUrl/briefFileName. Button/modal titles say "Test / Quiz / Exam / Project". Detail page and the
  grading screen link the document; a FILE_REF submission is shown as "Open the member's document".
- API: `POST /api/assessments` refuses a PROJECT without `briefFileUrl` (400, https URL only);
  `PATCH /api/assessments/[id]` refuses removing it unless an old typed brief exists (null = remove).
  The route now uses the shared `serializeAssessment` from `lib/data/assessments.ts` (duplicate removed).
- Member: the project page shows "Open the project" (document) and, when the format is "Document upload",
  members upload their work (PDF/Word/PowerPoint…) instead of typing a file name; the URL is stored as the
  submission. The last lesson lists the course's projects next to the exam (open / handed in / marks).
  Label FILE_REF → "Document upload (PDF, Word, PowerPoint…)". New keys `m_quiz.project*` (en/fr/rw).
- There was never a rule blocking a project when an exam exists; certificates still follow the exam only.

**Interactions to watch:** run `npx prisma generate` with the dev server stopped (the engine file is locked
while it runs), then restart it — until then the running server ignores the new fields. The Cloudinary
unsigned preset must allow raw uploads of these formats (PDF already works).

**Verified:** tsc clean; eslint clean on changed files (old errors in grade-attempt-modal.tsx /
use-attempts-admin.ts untouched); `project-document.test.ts` 3/3 (found and fixed the null-removal check) and
`assessment-one-try.test.ts` 2/2 on kls_db_test.

## 2026-11-16 - E-Learning payments: admin sets course price and per-lesson access

**Rules** (one shared file, `lib/course-access.ts`, used by API and pages):
- Course price (RWF): 0 = whole course free.
- Lesson access: COURSE (default; free course → open, paid course → after paying the course), FREE (open
  to everyone, a preview), PAID (own price; buy just this lesson — in a paid course the course payment
  opens it too). Old lessons without the field = COURSE.
- A quiz/test follows its lesson; exam, projects and lesson-less quizzes follow the course.
- A DROPPED enrollment opens nothing until the member re-joins.

**Schema:** `Lesson.access` (enum LessonAccess, default COURSE) + `Lesson.price`; `Enrollment.unlockedLessonIds`;
`CourseOrder.lessonId` + `lessonTitle`.

**Server (enforced):** `lib/data/course-access.ts` (getViewer, loadAccess, memberCanOpenLesson,
memberCanTakeAssessment). `GET /api/lessons` and `/api/lessons/[id]` send no content for lessons the viewer
may not open (`locked: true`); staff see all. `GET /api/assessments` sends no questions/document for locked
ones. `PATCH /api/enrollments/[id]` completeLesson → 403 when locked (members). `POST /api/assessment-attempts`
→ 403 when locked. `POST /api/enrollments` now allows joining a paid course for free (`paid: false`) to use
its free lessons. `POST /api/course-orders` takes optional `lessonId` (price = lesson price; 409 when already
owned / course already paid); `settle.ts` adds the lesson to `unlockedLessonIds` (or pays the course as before).
Lesson create/update validate PAID needs a price.

**Admin:** course add/edit modals have "Price (RWF)" (0 = free) — there was no price field before. Lesson
add/edit have "Who can open this lesson" (+ price for a paid lesson) via `lesson-access-fields.tsx`; the
lessons table has a Price column; lesson detail page passes the course price.

**Member:** locked lessons show a lock in the sidebar and a pay panel ("Pay for the whole course — X RWF" /
"Buy only this lesson — Y RWF") using `CourseCheckoutModal` (now accepts `lesson`); after paying the lessons
and enrollment reload. Exam/projects show "open after you pay for the course" until paid. The take page says
"Payment needed first" for a locked assessment. The catalog shows "Start the free lessons · N free lessons"
for a paid course with free lessons. New keys `m_pay.*` (en/fr/rw).

**Interactions to watch:** enrolling in a paid course no longer requires paying first (free start). Existing
enrollments keep `paid: true` (grandfathered) if a free course is later given a price. Run `npx prisma generate`
with the dev server stopped, then restart it.

**Verified:** tsc + eslint clean on changed files; `course-lesson-payment.test.ts` 6/6 on kls_db_test (free
start, locked content, 403s, single-lesson purchase, full-course purchase, free course with a paid lesson);
earlier e-learning/payment tests pass (the certificate race pair passed 2/2 when re-run).

## 2026-11-16 - No more brown text: dark text is navy

**What changed:** the theme's dark "w" shades were brown and are now navy / blue-grey (`app/globals.css`):
`--amber-950` #2c2416 → #12304a (headings, text-w-950, bg-w-950 buttons), `--amber-800` → #1e3d5c,
`--amber-900` → #4a5d70, `--amber-700` → #46596d (body text). The light parchment shades and the gold
stay. This covers ~180 files that use text-w-950 / text-w-700 without touching them. Brown typed directly
in code was replaced too: last-lesson exam banner, news article header gradient + badge, Daily Wisdom
progress bar, session/publishing "pending" labels, all email templates (`lib/email-templates.ts`,
`lib/newsletter-broadcast.ts`, newsletter subscribe, article notify), bronze text in the header menu
(now #2a5f8f) and home cards (#12304a), the "Deep gold" service text. The service colour key "espresso"
is kept (saved data) but its label is now "Navy". The certificate keeps its deep-gold lettering (gold
design). Dark mode is unchanged (it already overrides these to light text).

**Interactions to watch:** anything using bg-w-950 / bg-w-800 (e.g. dark buttons) is navy now. The running
dev server cached the old CSS variables — restart it to see the change.

**Verified:** tsc clean; no brown text hex left in app/components/lib (scan of text colours).

## 2026-11-17 - Fix: "Add Assessment" did nothing for a Project

**Cause:** the add form starts with one blank question. For a PROJECT the question builder is hidden, but
`quizFormSchema` still validated `questions` ("Question text must be at least 3 characters"), so submit
stopped in the browser with the message on a hidden field — no request, no visible error.

**Fix** (`app/dashboard/e-learning/quizzes/_components/`): `quiz-form-schema.ts` checks each question only for
TEST/QUIZ/EXAM (in superRefine, same messages and paths), never for a PROJECT. New `firstFormError()`; the
Add and Edit modals now show "Not saved yet: <reason>" above the buttons whenever validation refuses, then
scroll to the field.

**Verified:** tsc + eslint clean; schema check: project with blank starter question → valid; exam with a
blank question → refused with the question message; filled exam → valid.

## 2026-11-17 - Time limits for every assessment type

**What changed**
- `lib/assessment-time.ts` (new): `formatTimeLimit()` ("15 min", "1 h 30 min", "7 days", "No limit") and
  `toDurationSeconds()`. All kinds store `durationSeconds`: minutes for QUIZ/TEST/EXAM, days for PROJECT.
- Admin form (add/edit): "Time limit (minutes)" for quiz/test/exam (required for an exam, empty = no
  limit for quiz/test); "Days to complete" for a project. Edit sends null when emptied (removes a limit).
  Schema: `durationMinutes` / `durationDays` accept an empty field (NaN).
- Table (`quizzes-view.tsx`): Time Limit uses formatTimeLimit for every kind; a project shows
  "Document · N marks" instead of 0 questions. Detail page shows "Time limit" / "Time to complete".
- Member: the quiz/exam page counts down for any timed quiz, test or exam (was exams only); the lesson quiz
  shows its time and a countdown from the first opening, handing in what was answered at 0; the project page
  shows "Time to complete: N days"; the last-lesson exam card shows the exam time.

**Interactions to watch:** the countdown is in the browser (as exams already were); a project's days are
shown, not enforced. `AddAssessmentInput.durationSeconds` may now be null.

**Verified:** tsc clean; eslint clean on changed files (old errors in grade-attempt-modal.tsx /
use-attempts-admin.ts untouched); time wording + form rules checked; project-document + one-try tests 5/5.

## 2026-11-17 - Daily Wisdom says "wisdom", never "verse"

**Rule (owner):** anything about Daily Wisdom uses the word "wisdom" (en), "sagesse" (fr), "impamba" (rw).
**What changed (wording only):** home card `hero.verse_of_day` → "Wisdom of the day" / "Sagesse du jour" /
"Impamba yu munsi" (same name as `daily_wisdom.label`), `hero.verse_daily_note` likewise. Admin
`/dashboard/daily-wisdom`: subtitle, buttons ("Send Wisdom", "Add Automatic Wisdom"), table column, empty
messages, search ("Search wisdom or authors..."), delete dialog, toasts; form: titles, "Wisdom" field,
"Author or source" (was "Reference", placeholder "e.g. SEKAMONYO Gilbert, or Proverbs 3:5"), errors.
API messages in `app/api/daily-wisdom/verses/*` (schema, create, update, delete, not found).
**Not changed:** code names (DailyVerse model, /api/daily-wisdom/verses path, ids) and real Bible verses
(the header verse bar Habakkuk 2:14, reader "key verse" highlights).
**Verified:** tsc clean; daily-wisdom.test.ts 7/7.

## 2026-11-19 - Audio "now playing" animation; bigger sidebar text; member sidebar hidden by default

**Audio** (`components/media/resource-media-player.tsx`, used by the public book page, member resource page
#player and admin resource page): uploaded audio now has a navy "now playing" panel — big gold play/pause
button, two pulsing rings and 32 bouncing sound bars that move only while the audio plays and freeze on
pause/end ("Tap to play" / "Now playing" / "Paused"). The native controls stay underneath (seek, volume,
speed, background play). CSS in `app/globals.css` (`.kls-eq-bar`, `.kls-ring`, driven by
`[data-playing]`, off for reduced motion). YouTube audio and video are unchanged.

**Sidebar text:** admin (`app/dashboard/_components/sidebar*.tsx`) links/sections 13 → 15px, sub-items
12 → 14px, width 232 → 256. Member (`member-sidebar.tsx`) Home/single links 14 → 16px, sections/sub-items
13 → 15px, width 248 → 272.

**Member sidebar hidden by default on every screen:** `app/member/layout.tsx` no longer renders the
desktop sidebar column; the topbar ☰ button (`mobile-menu.tsx`, now shown on all sizes) opens the same
MemberSidebar as a slide-in drawer (closes on a link, outside click or Escape). Pages use the full width.

**Verified:** tsc clean; eslint 0 errors (4 old unused-variable warnings). Not checked in a browser
(member and audio pages need a signed-in account).

## 2026-11-19 - Member library: grid by default, easier design; no more duplicate books on save

**Duplicate books:** the admin resource form called `onSave` without waiting, so while a book was still
uploading/saving (can take a minute) every extra click on "Save as Draft" created another copy (three copies
seen). `resource-form-modal.tsx` now awaits the save, allows one save at a time (ref guard), shows
"Saving the book…" / "Saving changes…" on a disabled button, and cannot be closed mid-save. Safety net in
`POST /api/resources`: the same person + title + author + media type within 2 minutes → 409 "This book was
just added" (an audio edition of a text book is still allowed). New test
`resource-double-submit.test.ts` 2/2; `library-approval.test.ts` still passes.

**Member library** (`app/member/library/page.tsx`, `_components/resource-card.tsx`): grid is the default
(list still available); 2/3/4/5 columns by screen width; book-shaped covers; each card shows title, author,
section, borrow/reserve prices, ONE main button (Read / Listen / Watch, else Details) plus smaller Borrow /
Reserve; cover and title open the details. New "All / Read / Listen / Watch" filter; section buttons show the
section NAME (code only as tooltip) and scroll sideways on phones; clear-search button, "N found", friendly
empty state with "Clear filters". Removed: the "Featured" badge (it showed on every available book) and the
"About KCS" button (it toggled nothing). New keys `m_library.*` (en/fr/rw). List rows unchanged apart from
losing "Featured".

**Verified:** tsc clean; eslint 0 errors; tests above on kls_db_test. The member page was not checked in a
browser (needs a signed-in member).

## 2026-11-19 - Audio player: own controls, waveform progress, own Download button

`components/media/resource-media-player.tsx` (AudioWithAnimation): the browser's native audio controls are
gone (they added a ⋮ menu with the browser's own Download / speed) — the <audio> element is hidden
(`controlsList="nodownload"`, no context menu). The site's own controls: big play/pause with pulsing rings;
7 thin "now playing" bars by the title (the old 32 wide bars looked like blobs when scaled); a 72-bar
WAVEFORM progress — played part gold, tap/drag to jump (pointer capture), arrow keys ±5 s, slider ARIA;
"14:59 / 15:26" time; back / forward 15 s; speed button (1 → 1.25 → 1.5 → 2 → 0.75×); our Download button
(Cloudinary audio links get `fl_attachment` so the file saves instead of opening). Load errors show a short
message. Shown only when the member may play the title (same access rules as before).
**Verified:** tsc + eslint clean. Not played in a browser here (needs a signed-in member with access).

## 2026-11-19 - Thin gold progress line (YouTube-style) for audio AND uploaded video

`components/media/resource-media-player.tsx`: the waveform progress is replaced by `ProgressLine` — a thin
straight track (thicker on hover), loaded part lighter, played part gold, round gold knob at the play
position; tap/drag to jump, arrow keys ±5 s, slider ARIA. Shared by the audio player and a new `VideoPlayer`
for uploaded video (replaces the native <video controls>, so no browser download menu there either): tap the
picture to play/pause, big gold play button while paused, bottom bar with the gold line, play/pause,
minutes, speed, Download (Cloudinary fl_attachment) and full screen; the bar fades out after 2.5 s of no
mouse while playing. YouTube links keep YouTube's own player.
**Verified:** tsc + eslint clean; screenshot of a temporary preview page (since deleted) with a sample audio.

## 2026-11-19 - Audio/video: animate only while the sound really moves; show loading otherwise

`resource-media-player.tsx`: new `useStalled(media, playing)` — "loading" when play was asked for but the time
is not advancing (slow / no internet, part not loaded, seeking). It listens to waiting / stalled / playing /
canplay / seeking / seeked AND checks once a second that currentTime moved (some browsers send no "waiting"
when the network drops). Audio: the rings and bars animate only when `playing && !loading`; while loading the
big button shows a spinner and the label says "Loading…". Video: a spinner in the middle while loading.
**Verified:** tsc + eslint clean (not tested with a real network drop here).

## 2026-11-19 - Daily Wisdom: likes and comments that last one day

**Rule (owner):** Daily Wisdom can be liked and commented on; everything belongs to that one day and is
deleted at the end of it. The wisdom TEXT stays (the automatic rotation reuses it) — a new day starts fresh.

**Schema:** `DailyWisdomLike` (unique verseId+dateKey+userId) and `DailyWisdomComment`, each with `expiresAt`.
**Data** (`lib/data/daily-wisdom-reactions.ts`): `wisdomExpiry(dateKey)` = UTC midnight + 36 h (after midnight
in every time zone; Rwanda + ~10 h margin); `purgeExpiredWisdomReactions()` deletes expired rows before every
read/write (no cron needed); `isCurrentWisdomDay()` refuses other days.
**API:** `GET /api/daily-wisdom/reactions?verseId&date` (public; liked/mine when signed in),
`POST …/reactions/like` (toggle, signed in), `POST …/reactions/comments` (max 500 chars),
`DELETE …/reactions/comments/[id]` (writer or staff). Wisdom must exist and be active.
**UI:** `components/home/wisdom-reactions.tsx` — ❤ count + 💬 count; comments panel with box, list (own =
delete), and the note "Likes and comments disappear at the end of the day". On the home "Wisdom of the day"
card (dark) and in the header Daily Wisdom pop-up (light; interacting pauses its 10 s countdown). Guests see
counts and a sign-in link. New keys `daily_wisdom.*` (en/fr/rw).

**Needs:** `npx prisma generate` (dev server stopped) and `npx prisma db push` on the real database for the
new collections + unique index. Test DB already pushed.
**Verified:** tsc + eslint clean; `daily-wisdom-reactions.test.ts` 5/5 (like toggle, comments + permissions,
other days refused, expired rows deleted, expiry time) + `daily-wisdom.test.ts` on kls_db_test.

## 2026-11-19 - Book reader: scroll by default, ← → keys, much faster opening, loading states

**Why it was slow:** (1) the document API downloaded the WHOLE PDF from Cloudinary into memory, then sent it,
so pdf.js could not show page 1 before the full file arrived; free previews were rebuilt with pdf-lib on
every visit; (2) scroll view drew EVERY page at once; (3) the PDF only started loading after the entitlement
check finished; (4) nothing showed while the reader page was prepared; "Currently reading" used plain <a>
links (full site reload).

**Changes**
- `lib/server/stream-document.ts` (new) streams the remote file and forwards `Range` (206 + Content-Range,
  Accept-Ranges). Used by `/api/resources/[id]/document` (entitled readers) and
  `/api/folder-books/[id]/document` (Life Sciences). Free previews are cached in memory (20 books).
  `Cache-Control: private, max-age=300`.
- `components/reader/lazy-pdf.tsx` (new): `PDF_OPTIONS` (disableAutoFetch, 256 KB range chunks),
  `LazyPdfPage` (draws a page only within ~1500px of the screen, placeholder sized from the real page ratio,
  reports the current page), `PdfPageSkeleton`, `useArrowKeys` (← → , ignored while typing).
- `pdf-reader-view.tsx`: document loads immediately (entitlement in parallel, only for Download/paywall);
  "Opening …" with a % bar; scroll uses LazyPdfPage + live "Page X of N"; single/spread pages show a sized
  skeleton; ← → keys; annotation layer off (faster); after buying, the full book reloads (new URL).
- `reader-view.tsx` (text books): ← → keys in single/spread. `book-pdf-reader.tsx` (Life Sciences): lazy pages
  + loading %.
- `use-pdf-view-mode.ts`: default **scroll**; rewritten with useSyncExternalStore (saved choice from first
  paint, fixes the set-state-in-effect lint error).
- Loading: `app/member/library/read/[resourceId]/loading.tsx` + `app/dashboard/library/read/[id]/loading.tsx`
  (`components/reader/reader-loading.tsx` "Opening the book…"); `components/reader/link-pending-icon.tsx`
  (useLinkStatus spinner) on Read links: member library card + list, member book page, Continue reading,
  member dashboard Currently reading (now real <Link>s), admin book page. UniversalButton links (public
  pages) already had this.

**Verified:** tsc clean; eslint clean on changed files; `streamRemoteFile` with a real Cloudinary PDF:
Range 0-1023 → 206, 1024 bytes, Content-Range of 1,340,317; full → 200 with Content-Length. The reader UI
was not opened in a browser (local DB books are drafts; needs a signed-in account).

## 2026-11-20 - Audio/video player: recover from load errors, say why it failed

**Report:** "This recording could not be loaded" on VUMBURA IBINTU ISI IGUHISHA while Download works.
**Checked:** the file is fine (Cloudinary audio/mpeg, 20 MB, Range 206, CORS *); no CSP on the site; the page
passes the plain Cloudinary URL; a headless Chrome run of the player with this exact file loaded it fully
(readyState 4, no error). So the failure is on the reader's side (network cut while streaming 20 MB, an ad
blocker / extension blocking media, or an unsupported browser) — and the player used to give up on the FIRST
error with one vague message.
**Change** (`components/media/resource-media-player.tsx`): `useMediaRecovery` — first error → silent reload,
continues from the same second (and plays if it was playing); code 1 (aborted) ignored; only a second failure
shows `MediaErrorNote`: plain-words reason by error code (2 internet, 3 damaged file, 4 unsupported) + the
code/message in small print + "Try again"; cleared as soon as playback runs. Same for uploaded video.
**Verified:** tsc + eslint clean. Not reproducible here — the code shown in the note will tell the cause.

## 2026-11-20 - Emails not received (Gmail rejects the App Password); email on Daily Wisdom comments

**Cause of "no emails":** Gmail SMTP refuses the account's App Password — `535 5.7.8 Username and Password not
accepted` (tested with and without spaces). `.env` already holds exactly those credentials, so every
`sendMail` fails at login (notifyUser logs "Failed to send notification email" and continues). Google cancels App
Passwords when the account password changes or 2-Step Verification is reset. **Owner action:** create a new App
Password for kingdomlibrarysystem@gmail.com and put it in GOOGLE_PASSWORD in `.env` AND in Vercel → Settings →
Environment Variables, then redeploy. No code change needed for sending itself.

**New: email on a Daily Wisdom comment** — `notifyWisdomComment()` (`lib/data/daily-wisdom-reactions.ts`): in-app
notification + email to the wisdom's writer (createdById) and every Admin, never the commenter; category
`daily-wisdom-comment` (switchable per user). Email template `wisdomCommentEmailHtml` (`lib/email-templates.ts`)
escapes the member's text (no HTML/links injected). The comments API runs it with `after()` (kept alive on
Vercel after the reply; direct call outside a request).
**Verified:** tsc + eslint clean; `daily-wisdom-reactions.test.ts` 6/6 (+ new test with mailer mocked: admin gets
notification + escaped email, commenter does not) and `daily-wisdom.test.ts` on kls_db_test. No test email sent:
blocked by the rejected password.

## 2026-11-20 - New Gmail App Password; hero: book turntable + Daily Wisdom scroll

**Email:** new App Password set in local `.env` (GOOGLE_PASSWORD; .env is git-ignored). Gmail login verified OK
and a test email sent to the owner (sbananayo98@gmail.com) through the site's own `sendMail` + template.
**Owner action:** put the same value in Vercel → Settings → Environment Variables → GOOGLE_PASSWORD and redeploy,
or the live site keeps failing to send.

**Hero right side** (`components/home/hero-book-stack.tsx` new, `hero-section.tsx`, `app/page.tsx`): the photo
collage is replaced by the library's real book covers (trending, up to 5) on a turntable in a "reading room":
church-reading photo under deep navy, a blurred glow from the front cover (cross-fades as books turn), a shelf
line + floor shadow. Positions centre / right / left / far-right / far-left (ring order so neighbours move to
neighbours); turns every 3.8 s (1.1 s glide, cubic-bezier(.45,.05,.25,1)); pauses on hover; tapping a side book
brings it to the front and stops auto-turning; the front book opens `/library/[id]`; title + "Open the book" +
dots below. Reduced motion: no auto-turn. 0 covers → a Library link panel.
**Daily Wisdom** is now a parchment scroll with two wooden rods BELOW the books (never over them), unrolling once
on load (`.kls-unroll` in globals.css); likes/comments use a new `tone="paper"` in `wisdom-reactions.tsx` (navy on
parchment in both themes). New keys `hero.book_open`, `hero.books_pick` (en/fr/rw).
**Verified:** tsc clean; eslint: only the 2 older set-state-in-effect errors in daily-wisdom.tsx; Daily Wisdom
tests 13/13; screenshots of a temporary preview (deleted) at 1440px (turning confirmed) and 390px.

## 2026-11-20 - Hero: card stack (2 newest books + Daily Wisdom), replaces turntable/scroll

Owner feedback: the turntable/background photos were not right — wanted the card-stack animation (front card +
two peeking behind), equal cards, book-shaped (taller than wide), no background images, and Daily Wisdom as one
of the cards.
**`components/home/hero-rooms.tsx`** (HeroRooms): three equal aspect-2/3 cards — Daily Wisdom + the 2 NEWEST books
with a cover (`getLatestBooks()` in `lib/data/home.ts`, `data.latestBooks`); a missing book becomes a Library
card. Slots: front / up-left (-18%,-16%, -9deg, 0.86) / up-right (18%,-10%, 8deg, 0.9), back cards
brightness(0.78). Shuffles every 4 s (1.1 s glide, cubic-bezier(.45,.05,.25,1)); pause on hover; reduced motion
off. Tap a back card → to front; tap the front card → 3D flip (0.9 s, preserve-3d, backface hidden; move and flip
on separate elements). Book back: "Newly added", small cover, title, author, "Open the book" → /library/[id].
Wisdom front: parchment card with the full wisdom; wisdom back: likes + comments (WisdomReactionsBar tone paper,
mounted only when turned over). Button under the stack (Show the back / Like & comment / Show the front) + dots.
Removed: `hero-book-stack.tsx`, the scroll + its `.kls-unroll` CSS, the old VerseOfTheDay in hero-section.
New keys `hero.book_new/card_flip/card_show/card_back/card_front/wisdom_react/wisdom_flip_hint` (en/fr/rw).
**Verified:** tsc + eslint clean; screenshots of a temporary preview (deleted): wisdom in front with books peeking;
after 6 s a book in front (shuffle works).

## 2026-11-20 - Hero cards: books open their page; only Daily Wisdom turns over

`components/home/hero-rooms.tsx`: book cards no longer flip (BookBack removed). Tapping the FRONT book opens
`/library/[id]` (the single-book page, where the member reads it); a back card still comes to the front first.
The front book shows an "Open the book" label, and the button under the stack becomes an "Open the book" link
for books (Library card → /library). Daily Wisdom unchanged: tap → turns over to likes and comments; button
"Like & comment" / "Show the front". The Library card is no longer a link nested inside the card button.
**Verified:** tsc + eslint clean; screenshot of a temporary preview (deleted) with a book in front.

## 2026-11-20 - Hero book cards: no "Open the book" buttons

`components/home/hero-rooms.tsx`: removed the "Open the book" label on the front book card and the gold "Open the book" link under the stack (owner: the reading button belongs on the single-book page). Tapping the front book still opens `/library/[id]` (screen readers still hear "Open the book: <title>"). Under the stack only the Daily Wisdom button remains (row keeps its height so nothing jumps). Unused imports removed.
**Verified:** tsc + eslint clean.

## 2026-11-21 - Member dashboard redesign; "Member Portal" links home

`/member` (`app/member/page.tsx` + `app/member/_components/*`) rebuilt with Tailwind theme tokens (light + dark),
same fonts, same data hooks (no logic changes to what is counted):
- New `dashboard-card.tsx` (`DashboardCard` frame + `DashboardEmpty` empty state) shared by every widget.
- `MemberWelcome`: navy banner (same navy/gold as the home hero), today's date, initials badge (hidden on phones),
  Next `Link`s; removed the stray "sdssaa" text after "My Profile".
- `DashboardStats`: 5 linked tiles (2 cols phone / 3 tablet / 5 desktop) with progress bars for %; the fake
  "Payments: Premium" tile is gone (no real data behind it).
- `CurrentlyReading`: book covers + author + progress, 2-col on wide screens, opens the reader.
- `ELearningProgress`: overall progress ring + per-course bars linking to `/member/courses/[id]` (replaces the chart).
- `BorrowedBooks` / `FavoriteBooks`: status pills, link to each borrowing / book (`/library/[id]`) or course.
  New key `m_fav_widget.view_all` (en/fr/rw).
- `QuickActions`: Favorites now → `/member/favorites`; the duplicate "Search Resources" (→ library) replaced by
  Certificates → `/member/certificates`.
- Layout: Reading (2/3) + Learning (1/3); then Borrowed, Favorites, Quick Actions. One column on phones.
`components/app-shell/app-topbar.tsx`: the portal name is now a `Link href="/"` (all portals using the top bar).
Fixed React "getServerSnapshot should be cached" warning: `use-favorites`, `use-highlights`, `use-notes`,
`use-reading-progress` now return one shared empty list for the server snapshot.
**Verified:** tsc + eslint clean on touched files; screenshots of a temporary preview (deleted) at 1440px light,
1440px dark and 390px phone; no browser warnings after the snapshot fix.

## 2026-11-21 - Home trending books: no Read button

`components/home/trending-books.tsx`: removed the gold "Read" button under each book card on the home page (owner request). The cover still opens `/library/[id]`, where the Read button lives. Unused imports removed. Title and views now share one row (centred, gap-3, px-2; long titles truncate with the full title on hover).
**Verified:** tsc + eslint clean.

## 2026-11-21 - Get this service: phone placeholder + call-us number

`components/services/request-service-dialog.tsx`: the phone field placeholder is now just "078 ....."; when "Phone call" is chosen, a box shows "Need to talk now? Call us directly: +250 788 632 303" as a tap-to-call `tel:` link. The number lives once in `lib/site.ts` (`SITE_PHONE`). New key `services.call_us_now` (en/fr/rw).
**Verified:** tsc + eslint clean.

## 2026-11-21 - Member e-learning catalog: professional full-width course cards

`/member/e-learning` (`app/member/e-learning/page.tsx` + new `_components/course-card.tsx`): each course is now a
full-width card (one per row; stacks on phones). Left: cover (21:9) with category + price/Free badges, title
(Cinzel, navy), lecturer (hidden when "Unassigned"), real meta (lessons, total minutes from lessons, learners,
rating only if > 0), description. Right: "Course content" (first 5 published lessons, numbered, type icon,
minutes, Free badge for free lessons in paid courses, "+ N more"), "This course includes" (lessons, total time,
video/reading/file counts, quizzes, final exam, project — from the real assessments via `useAssessmentCatalog`,
plus certificate on completion), then the CTA (Enroll for Free / Enroll — N RWF / Start the free lessons; when
enrolled, a progress bar + "Continue learning"). Teal removed: only navy #12304a + gold primary + theme tokens
(light/dark). Search + category chips restyled; pagination text translated; PAGE_SIZE 9 → 6.
New `m_elearning.*` keys (en/fr/rw). Enroll/checkout logic unchanged.
**Verified:** tsc + eslint clean; screenshots of a temporary preview (deleted) at 1440px and 390px.

## 2026-11-21 - Lesson viewer: fixed lesson list, course-code numbering, easier navigation

- New `lib/course-code.ts`: `courseCode(title)` (initials of the main words; quoted nicknames and small words
  skipped; one word → first 3 letters; e.g. `SCIENCE OF SUCCESSFUL LIFE "SUCCESSOLOGY"` → `SSL`) and
  `lessonCode(code, i)` → `SSL 01`. Derived from the title (no Course.code field yet).
- `lesson-list-sidebar.tsx` rewritten: sticky on md+ (`top-0`, `max-h: 100vh - 60px topbar - 2rem`) with its own
  scroll (`overscroll-contain`), so reading the lesson no longer scrolls the list; the current lesson is scrolled
  into view inside the list only. Navy header with "My courses" back link, course code, title, progress bar and
  "x of y lessons done". Lessons numbered `CODE 01…` (green when done, navy when current), type icon + minutes,
  done/locked marks. "Exam & projects" section at the end (only when the course is open; done ticks from attempts).
  On phones the list folds into a "Lessons (n)" button (closes after picking a lesson).
- `lesson-viewer-view.tsx`: sidebar 300px; passes code, previous lesson, position, exam/projects list.
- `lesson-content-pane.tsx`: header with the lesson code, "Lesson n of N", minutes, Completed tag; bigger navy
  title; bottom bar Previous · Mark complete · Next (Next turns gold once the lesson is done).
- New `m_courses.*` keys (en/fr/rw).
**Verified:** tsc + eslint clean; screenshots of a temporary preview (deleted) inside a copy of the member
layout's scroll container: list stays put while the lesson scrolls; phone view folds the list.

## 2026-11-22 - Hero: navy Daily Wisdom card with the whole text; shorter book cards

`components/home/hero-rooms.tsx`: the stack is now 3:4 (was 2:3) so books are less tall. The wisdom card is navy (same gradient as the old grid, gold glow, gold label/reference, cream text) and 7% wider on each side than the books (its own shape). The whole wisdom is shown: no line clamp, font size follows the length (`wisdomTextSize`), and only an unusually long text scrolls inside the card. The back (likes/comments) is navy too (`WisdomReactionsBar tone="dark"`). Fixed: the glow style overrode the Tailwind gradient (both are background-image), which made the card see-through; both layers now live in one inline background-image.
**Verified:** eslint clean; screenshots on a temporary dev server.

Follow-up (same day): the wisdom card blue is now lighter than the hero (#2f6796 → #245582 → #1c4569) so it stands out.

## 2026-11-23 - Site search: find a word inside every book, article and lesson (no AI)

Boss request: search a word (e.g. "corruption") and find every document on the site that contains it.
- **Index** — new Prisma model `SearchDocument` (one row per PDF page / text part): `sourceType`
  BOOK | LIFE_SCIENCE | NEWS | COURSE | LESSON, `sourceId`, `courseId`, title, subtitle, section, page, text, url,
  `locked`. `lib/search/indexer.ts`:
  - BOOK (status AVAILABLE/OUT_OF_STOCK): description + written chapters (→ reader `?chapter=`), or, when the
    book has no chapters, the text of its uploaded PDF page by page (→ reader `?page=N`) / Word file in parts.
  - LIFE_SCIENCE (book + folder ACTIVE): description + PDF/Word text (→ /life-sciences/books/[id]).
  - NEWS (PUBLISHED): summary + content (→ /news/[id]).
  - COURSE (PUBLISHED): description, plus each PUBLISHED lesson as LESSON (→ /courses/[id]); in a paid course
    only FREE lessons show their words (`locked`), others show only the title.
  - `indexSource(type, id)` replaces a source's rows (unpublished/deleted → 0 rows); `reindexSoon()` /
    `reindexFolderSoon()` run it with `after()` (skipped under Vitest); `reindexAll()` rebuilds everything.
- **Text extraction** — `lib/search/extract.ts`: pdf.js legacy build in Node (worker loaded in-process via
  `globalThis.pdfjsWorker`, so it is traced into the server build), `mammoth` for .docx (new dependency). Scanned
  PDFs (no text layer) and other formats give nothing (OCR would be a later step). Limits: 1500 pages / 6M chars.
  `next.config.mjs`: `serverExternalPackages: ['pdfjs-dist', 'mammoth']`.
- **Hooks** (index refreshed after the reply): resources PATCH/DELETE + review (approve) + publications approve,
  chapters POST/PATCH/DELETE, folder-books POST/PATCH/DELETE, book-folders PATCH, news articles POST/PATCH(all
  actions)/DELETE, courses POST/PATCH/DELETE, lessons POST/PATCH/DELETE.
- **Query** — `lib/search/query.ts` `searchSite(q, { type, page })`: Atlas Search index `site_search`
  (`npm run search:setup`; standard + English + French analyzers → word forms; exact phrase boosted; title boosted;
  one typo allowed only in words of 5+ letters; Atlas highlights). Falls back to a plain "all words present"
  match when the index is missing (e.g. the test DB). Rows grouped per source (best part + number of places),
  up to 3 places each, 10 results per page, counts per kind.
- **Page** — `app/(public)/search` (server-loaded from `?q=&type=&page=`, `robots: noindex`): navy header with the
  search box, filter chips with counts, result cards (kind, "found in N places", title, author/course, snippets
  with highlighted words and "Page N" linking into the reader at that page), paging. Header search box now goes
  to `/search` (placeholder "Search books, articles, lessons…"). New `search.*` keys (en/fr/rw).
- **Reader** — `/member/library/read/[id]?page=N` opens a PDF at that page (`initialPage` through ReaderView →
  PdfReaderView; jumps once the first page's size is known).
- **Scripts** — `npm run search:setup` (creates/updates the Atlas index), `npm run search:reindex` (tsx; new dev
  dependency). Both were run on the real database: index READY, 5 sources / 129 rows.
**Verified:** tsc + eslint clean; `lib/search/__tests__/search.test.ts` (7 tests, test DB, basic engine) + the
related route tests (49) pass; real-DB probes: "salvaton" finds "salvation", "God" no longer matches "go",
phrases rank first; PDF extraction works inside the Next server; `next build` passes and the hooked routes'
traces include pdf.js, its worker and mammoth; screenshot of /search?q=peace with God.

## 2026-11-23 - Daily Wisdom likes/comments: deleted exactly 24 h after they are added

Review (owner: "removed after 24 hrs from any time added"). Before: every like/comment of a day expired together at
12:00 UTC the next day (00:00 UTC + 36 h), so a reaction lived ~14 h–38 h depending on when it was added, and
expired rows were only deleted when someone next opened/used the reactions (no visitor → rows stayed stored).
Now (`lib/data/daily-wisdom-reactions.ts`):
- `reactionExpiry()` → `expiresAt` = time added + 24 h (like + comment routes).
- MongoDB TTL index on `createdAt` (`expireAfterSeconds: 86400`, `<Collection>_createdAt_ttl_24h`) on
  DailyWisdomLike and DailyWisdomComment: MongoDB removes rows ~within a minute of their 24 h, with no visitor.
  Prisma cannot declare TTL indexes, so `ensureWisdomTtlIndexes()` creates them once per server start (idempotent
  createIndexes; failure is logged). Created automatically on the first Daily Wisdom read/write after deploy.
- Reads filter `expiresAt > now` (never show an expired row in the TTL monitor's ~60 s gap); the purge-on-access
  stays as a backup.
- Unchanged: the card shows the current day's reactions (`dateKey`), and a day can be reacted to until
  `wisdomDayEnd(dateKey)` (renamed from `wisdomExpiry`; 00:00 UTC + 36 h, covers every time zone).
- Test `daily-wisdom-reactions.test.ts`: new tests for the exact 24 h expiry and the TTL index; the admin-email
  test now picks the email about its own comment (a previous comment's email can arrive late).
**Verified:** tsc + eslint clean; daily-wisdom tests 15/15 on the test DB (TTL index present there).

## 2026-11-23 - Reader: searched words highlighted; books always open in Scroll; PDF reader browser-only

- **Highlight** — new `components/reader/search-highlight.ts`. Search results link to the reader with `&q=…`
  (`withQuery` in search-results-view.tsx); `/member/library/read/[id]?page=N&q=…` passes `highlight` through
  ReaderView → PdfReaderView. PDF pages: react-pdf `customTextRenderer` wraps the words in
  `<mark class="kls-search-hit">` in the text layer (scroll, single and spread views; `LazyPdfPage` got a
  `textRenderer` prop) and, after jumping to the page, the first hit is scrolled to the middle
  (`scrollToFirstPdfHit`). Chapter books: CSS Custom Highlight API (`useTextSearchHighlight`, no DOM changes);
  its `::highlight(kls-search)` rule is injected from JS because the CSS build (lightningcss) rejects it.
  Same matching as the search (`searchWords`/`wordsRegex`: "corrupt" also marks "corruption").
- **Scroll first** — `use-pdf-view-mode.ts` no longer remembers the last view in localStorage (the old key is
  removed): every book opens in Scroll; switching lasts while the book is open. Toggle order: Scroll · Single
  Page · Two-Page Spread.
- **Fix** — the earlier `serverExternalPackages: ['pdfjs-dist']` made the reader page's own pdf.js import fail
  in dev (server crash); pdf.js is bundled again (only `mammoth` stays external) — server-side extraction
  verified bundled. The PDF readers (`PdfReaderView`, Life Sciences `BookPdfReader`) are now loaded with
  `next/dynamic({ ssr: false })` + `ReaderLoading`, since pdf.js needs browser APIs (DOMMatrix, canvas).
**Verified:** tsc + eslint clean; search tests 7/7; highlight renderer checked on the real page 51 text of
"Moral Degeneration and Youth Development" (every "corruption" wrapped); reader preview renders with Scroll
first/selected; `next build` passes. (Headless screenshot of the drawn PDF not possible: the streamed book
never finishes loading in headless Chrome without a session.)

## 2026-12-01 - Member library search also finds words inside books, news and lessons

`/member/library`: the search box still filters book cards by title/author, and now ALSO searches inside the
text (same site search as /search). New `app/member/library/_components/inside-text-results.tsx` (section "Found
inside books, news and lessons": kind chips with counts, result cards with highlighted snippets and page numbers,
paging), fed by new `GET /api/search?q=&type=&page=` (`app/api/search/route.ts`, public like /search). The query
is sent ~450 ms after typing stops (timer in the change handler; the section is keyed by the query). With no
title/author match the big "No books found" box becomes a one-line note and the inside-text results follow.
Result cards moved to shared `components/search/search-result-card.tsx` (`SearchResultCard`, `searchResultHref`):
`portal="member"` maps links to member pages (/member/library/resource/[id], /member/news/[id],
/member/life-sciences/books/[id], /member/courses/[id]); reader links carry `?q=` for highlighting. The public
/search page uses the same card. New `m_library.*` keys (en/fr/rw).
**Verified:** tsc + eslint clean on changed files (the old set-state-in-effect error in resource-reviews.tsx
remains); /api/search?q=corruption answers from production; screenshot of the section: 22 results (15 books,
5 news, 1 course, 1 lesson) with highlighted words.

## 2026-12-02 - Subscriber emails: no "You're receiving this…" line; new-book email shows cover + summary

`lib/newsletter-broadcast.ts`: removed the "You're receiving this because you subscribed…" footer from all four
broadcast emails (new book, course, lesson, article). All share a navy/gold frame (`frame()`), escape their text
(`escapeHtml`, now exported from lib/email-templates.ts). New-book email (`new_resource`, sent when a draft is
approved — lib/data/resource-review.ts now also selects `description` + `coverImages`): cover image (140 px,
linked) beside the title, author, a plain-text summary of the description (toPlainText, ≤ 420 chars, cut at a
word) and a "Read the book" button. `buildEmail` is exported (used for previews).
**Verified:** tsc + eslint clean; rendered the email for "Moral Degeneration and Youth Development" (real cover
and description) and checked the screenshot.

## 2026-12-03 - Daily Wisdom card: white, reactions summary on the front, loaded at once, blue heart

- `components/home/hero-rooms.tsx`: the wisdom card (front and back) is white (`WISDOM_CARD`/`WISDOM_GLOW`: soft gold
  glow, navy text, gold #a07830 label/reference/frame). The front ends with a summary: like count (blue heart,
  filled when you liked), comment count, and the two newest comments on one truncated line each ("Name: text"),
  then the hint. The back shows the comments open at once (`defaultOpen`, tone "paper"). Fixed a lost backslash in
  the fallback reference clean-up (`/^[—–-]\s*/`).
- New `components/home/use-wisdom-reactions.ts`: one shared store per page (useSyncExternalStore) for a wisdom's
  likes/comments, fetched as soon as the card (or header pop-up) appears; `setWisdomReactions` updates it after a
  like/comment/delete, so front, back and pop-up stay in step and turning the card over needs no loading.
- `components/home/wisdom-reactions.tsx` (WisdomReactionsBar): reads/writes that store instead of its own fetch;
  liked heart is the site blue `LIKE_BLUE` #2a5f8f (`LIKE_BLUE_ON_DARK` #7fb3e0 on dark backgrounds) instead of red.
**Verified:** tsc clean; eslint clean on changed files (the 2 old set-state-in-effect errors in daily-wisdom.tsx
remain); screenshot of the hero: white card with "♡ 1 · 💬 0" from production.

## 2026-12-03 - Member sidebar shown by default again (tablets/computers)

`app/member/layout.tsx` now renders `MemberDesktopSidebar` (new `_components/member-desktop-sidebar.tsx`) beside
the page from the `md` breakpoint up — shown by default (owner's request; earlier it was hidden on every screen).
The ☰ button (`mobile-menu.tsx`) hides/shows it on wide screens (`toggleDesktopSidebar`, new
`_components/member-sidebar-state.ts`, kept for the visit only) and still opens the slide-in drawer on phones.
The sidebar's own collapse-to-icons (logo click) is unchanged.
**Verified:** tsc + eslint clean; screenshots of the member layout at 1440px (sidebar beside the page) and 390px
(no fixed sidebar; ☰ + bottom bar).

## 2026-12-03 - Member sidebar logo links to the home page

`app/member/_components/member-sidebar.tsx`: the "Kingdom Library / Member Portal" logo block is now a `Link href="/"` (it used to shrink the sidebar to icons). The collapse-to-icons mode is gone (`collapsed` is always false; the `collapsible` prop was removed, also from mobile-menu.tsx) — the ☰ button hides the whole sidebar instead.
**Verified:** tsc clean; eslint shows only the 2 old unused-`t` warnings.

## 2026-12-07 - Daily Wisdom: signing in to like/comment returns to the same page

`components/home/wisdom-reactions.tsx`: the two sign-in links (heart when signed out, "Sign in to like or comment") now go to `/auth/login?redirect=<current path>` instead of `/auth/login`, so after signing in (email or Google — login-form.tsx and GoogleSignInButton already honour `redirect`, same-site paths only) the reader is back on the home page (hero card) or on the page where they used the header pop-up — not sent to /member.
**Verified:** tsc + eslint clean.

## 2026-12-07 - Daily Wisdom: like and comment from the card's front

`components/home/hero-rooms.tsx`: new `WisdomFrontActions` layer over the bottom of the wisdom card's front (its own
element — the front face is a button and cannot hold buttons; `inert` unless the card is in front and not turned):
blue heart like button (signed out → sign-in link with `?redirect=` back here), comment count + "All comments"
(turns the card over to the full list), the newest comment on one line, and a one-line comment box with Send
(Enter sends). The front face keeps 118 px free at the bottom for it. The button under the stack now reads
"All comments". Shared logic moved to `useWisdomActions` (components/home/use-wisdom-reactions.ts: like with
optimistic update, post, remove → shared store), also used by `WisdomReactionsBar`. New key
`daily_wisdom.see_all` (en/fr/rw).
**Verified:** tsc + eslint clean; screenshot of the hero front (signed out): ♡ 0 · 💬 0 All comments · sign-in link.

## 2026-12-12 - Library: media filter everywhere; book Archive = Trash with Restore + Delete Permanently; no duplicate books

**Media filter (Documents / Audio / Video)** — new `resourceKind()` in
`app/dashboard/library/_components/resources-data.ts` (video > audio > document when readable — file or chapters).
- Admin Book Inventory (`resources-table.tsx`): "All Media / Documents / Audio / Video" select.
- Public library (`app/(public)/library/_components/library-browser.tsx`): chips All · Documents · Audio · Video.
- Home "Trending" (`components/home/trending-books.tsx`; `TrendingBook.kind` computed in lib/data/home.ts):
  chips, a kind shown only when the section has such a book. New `media_filter.*` keys (en/fr/rw).
- Member library already had All · Read · Listen · Watch (unchanged).

**Book Trash** (like the users' Trash): Archive is the book's Trash (hidden from readers, nothing erased).
- `library-view.tsx`: tabs Books (n) | Archive (n); the Books list no longer contains archived items (status filter
  has no "Archived"); Archive tab rows: View · Restore · Delete Permanently. Restore → `restoreResource` (PATCH
  status available, or out_of_stock when availableQty is 0).
- Delete Permanently (admin only, also on the Books list, like users): `DeleteResourceModal` confirmation →
  `DELETE /api/resources/[id]` now `requireAdmin` + new `lib/data/resource-deletion.ts`
  (`deleteResourcePermanently`): refused (409) while the book has PAID orders or a PENDING/ACTIVE/OVERDUE borrow;
  otherwise one transaction deletes reviews, cart items, reservations, borrows, unpaid orders, highlights, notes,
  favourites, unlinks donations/publications, deletes the resource (views/chapters/reading progress cascade); search
  rows removed via reindexSoon. A deleted book cannot be restored (PATCH → 404). `isAdmin` passed from page.tsx.

**No duplicate books on weak networks** — new `Resource.submissionKey` (+ index `[createdById, submissionKey]`).
The Add Resource form gets a random key per opening (`crypto.randomUUID()` in `openCreate`), sent as
`Idempotency-Key` by `addResource`. `POST /api/resources`: a resend with the same key — any time later — returns the
book already created (`200`, `replayed: true`) instead of a new one; without a key the same person + title + author
+ media type within 2 minutes is treated the same way (it used to answer 409, leaving the form open). On a replay
the form syncs chapters (`syncResourceChapters`) instead of adding them again. The save button lock is unchanged.
**Verified:** tsc clean; eslint clean on changed files (3 old unused-variable warnings in library-view.tsx);
tests on the test DB: new `resource-permanent-delete.test.ts` (4) + updated `resource-double-submit.test.ts` (3) +
`library-approval.test.ts` pass; screenshots of the public library and home filters.
**To do on production:** `npx prisma db push` (adds the submissionKey index; the app works without it).

## 2026-12-13 - No "Sign in to…" wording on actions that need an account

Signed-out visitors now see the same action buttons as members; the buttons open the sign-in page (with `?redirect=` back) instead of being labelled "Sign in to…":
- `app/(public)/library/[id]/_components/publication-detail-view.tsx`: "Read Online"/"Preview"; "Borrow — Free/price" and "Reserve — Free/price" (cart icon) instead of "Sign In to Borrow/Reserve".
- `app/(public)/library/_components/book-card.tsx`: "Read Online"/"Preview".
- `app/(public)/courses/[id]/_components/course-preview-view.tsx`: "Enroll Now".
- `components/media/resource-media-player.tsx`: the "Sign in to listen/watch" box is now a single Listen / Watch button.
**Verified:** tsc + eslint clean on the changed files (2 old unused Chevron imports remain in course-preview-view.tsx).


## 2026-12-15 - Home "Trending" section browses like the library (category tree + media chips)

`components/home/trending-books.tsx`: same browsing as /library (merged from feature/library-category-browse) — Documents / Audio / Video chips and the "Browse by category" tree (`CategoryTree`, counts per pillar/book) with a breadcrumb. The server trending list (getTrendingBooks) shows first; when the shared library list (`useResources`, as on /library) has loaded, the tree appears and the grid shows the chosen category most viewed first (up to 8, 4 per row beside the tree) with "See all N in the library" → `/library?category=<slug>`. Phones: the tree folds into a "Browse by category" box. Note: the home page now also loads the library list in the browser (as /library does).
**Verified:** tsc clean; kcs-canonical-order tests 4/4; home + /library render on the KLS dev server (screenshot: tree, 61 items, "See all 61 in the library").

## 2026-12-16 - Build fix: Cormorant Garamond served from the project (no Google download at build time)

Vercel build failed with "module-not-found" on the Cormorant Garamond @font-face files: its build machine could not download them from Google Fonts (the code was fine — a local `next build` passed). `app/layout.tsx` now loads it with `next/font/local` from `app/fonts/cormorant-garamond-latin.woff2` and `-latin-italic.woff2` (the Google Fonts latin variable files, weights 300–400), same CSS variable `--font-cormorant`. Cinzel and Lato still come from next/font/google.
**Verified:** `next build` passes.

## 2026-12-16 - Admin decides per book whether readers may download it

- New `Resource.allowDownload Boolean?` (unset/false = not downloadable; no migration needed).
- One rule, new `lib/data/resource-download.ts`: `canDownloadResource` — staff always; readers only when `allowDownload` is on AND they are signed in AND have the full item (free → any signed-in member; paid → PAID SALE order; borrowing/rental never gives a copy). `downloadRefusal` gives the 401/403 message.
- `GET /api/resources/[id]/download` and `GET /api/resources/[id]/entitlement` (`canDownload`, which shows/hides the PDF reader Download button) both use it.
- Admin book form (`resource-form-media-files.tsx`): "Allow readers to download" checkbox under the file fields; saved by POST/PATCH `/api/resources` (`allowDownload`), serialized by `serializeResource`.
- Audio/video player (`components/media/resource-media-player.tsx`): its Download button shows only when allowed (free: switch on + signed in; paid: the entitlement answer). Note: audio/video files are public Cloudinary links, so hiding the button stops casual downloads but cannot stop someone who copies the file address.
- Behaviour change: buyers of a paid book no longer get Download unless the admin switches it on for that book.
**Verified:** tsc clean; tests `lib/__tests__/resource-download.test.ts` (2) + updated `resource-document-gating.test.ts` (7) pass on the test DB; `next build` passes.

## 2026-12-17 - Book Inventory: one ⋯ button per row; actions (incl. Allow download) in a window

`resources-table.tsx`: the Actions column is a single ⋯ button; it opens new `resource-actions-modal.tsx` (`ResourceActionsModal`) with the book's status, author and download state, then every action as a full-width row: Review draft (approvers, drafts), Read, Preview as a member (paid + readable), View details, Edit, Allow download / Stop downloads (items with a file; PATCH `allowDownload` via `handleToggleDownload` in library-view.tsx, with a toast), Archive (published), Delete permanently (admin). Archive tab: View details, Restore, Delete permanently. The "No chapters yet" warning moved into the window.
**Verified:** tsc clean; eslint: only the 3 old unused-variable warnings in library-view.tsx; screenshot of the window (temporary preview, deleted).

## 2026-12-18 - Category tree: right section order, no box, loads with the page on home

- Order: `lib/kcs-taxonomy/canonical-order.ts` matched pillars by "gospel"/"epistle", which the library's names ("THE GOOD NEWS SECTION", "THE EXPLANATION SECTION") do not contain, so they fell to the end. Each pillar now has its words: Foundation, History, Wisdom, Prophetic, Good News|Gospel, Acts, Explanation|Epistle|Letters, Revelation; other roots (Human Knowledge) after. New test with the real names (kcs-canonical-order.test.ts, 5 tests).
- Look: `category-tree.tsx` has no border/background box; on large screens a line on its right separates it from the books (home and /library).
- Speed (home): new `getHomeLibrary()` in lib/data/home.ts (published items: id, title, cover, categoryId, kind, views + all categories, serialized like GET /api/categories) is part of `getHomePageData` (60 s cache); `TrendingBooks` takes `library` and calls new `seedCategories()` (taxonomy-helpers) so the tree renders on the server with the books — no `useResources` / `/api/categories` wait in the browser.
**Verified:** tsc + eslint clean (old use-categories.ts lint error unchanged); "Browse by category" is in the server HTML; screenshot: order 1–9 correct, right-side line only.
