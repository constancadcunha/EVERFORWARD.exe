# EVERFORWARD.exe master checklist

Product by Constança Cunha. Section numbers refer to the product brief. **Available** means a working local implementation. **In progress** means part of the feature exists. **Planned** items have a phase assigned. **Blocked** items need an external dependency, permission, or asset.

## Current expanded build

- [x] Five-year folders and career roadmap generation with editable yearly milestones and linked tasks. Use **Future → Start a career roadmap** to enter a private target.
- [x] Vision boards with text, links, private photos, movement, resizing and goal links.
- [x] Calendar month view, day/week/month/year record filters, recurring events, supported ICS import and calendar export. Project-linked tasks, focus sessions, and daily/weekly/monthly planning notes.
- [x] Journal, reflections, intentions, form drafts, mood and energy, wellness logs, workout plans, meals, challenges and custom trackers. Custom trackers support text, numbers, dates, checkboxes, ratings, choices and tags.
- [x] Monthly budgeting with per-currency ledger totals, category limits, savings targets and trip-linked expenses.
- [x] Separate books and movies workflows, status and ratings, current favorites, hobbies, trip records, photo strips from uploads or a browser camera, a yearbook view and activity statistics.
- [x] Live BBC World and The New Yorker headlines, saved clippings and source attribution.
- [x] Guided mascot chat, in-app reminders and optional browser alerts while open. Optional AI conversation has a server-side integration and requires provider configuration.
- [x] Desktop widget visibility with seven themes, account export and merge restore.
- [x] Browser-tested roadmap, board images, budget calculations, books and movies, photo strip with a simulated camera, workouts, custom trackers, focus, journal drafts, companion, reminders, live headlines, and phone navigation.
- [ ] Public HTTPS deployment and physical cross-device testing, offline data editing and sync, account recovery and closed-app push.
- [ ] Larger feature depth below includes drag-and-drop calendar scheduling, multi-stage recurrence, advanced import and undo, custom layouts and wallpapers, photobooth sharing, calendar and health integrations, and fuller finance/analytics.

## Full brief coverage

The table describes larger capabilities. Entries marked **In progress** include an implemented first workflow and remaining depth.

| Phase | Status | Feature |
| --- | --- | --- |
| 1 | Available | Product attribution, responsive retro window system, nine core folders plus Stats, app title bar, browser navigation, address display, and mobile navigation (§4, §6, §28). |
| 1 | Available | Seven themes, folder names, profile name, life chapter, ambition, currency, time zone, water target, companion name and animation preference (§4, §5, §28). |
| 1 | Available | Skippable initial setup, private accounts, password sign-in, secure-cookie support over HTTPS, owner-scoped records and files, account deletion, and data export (§2, §5, §29–30). |
| 1 | Available | Persistent SQLite database, stable records, timestamps, optimistic conflict checks, and server-backed refresh across signed-in clients (§2, §26, §30). |
| 1 | Available | Desktop greeting, date and time, illustrated wallpaper, three priorities, tasks, calendar and upcoming appointments, water, sleep, habit check-ins, goal preview, recent journal, and a companion preview (§7). |
| 1 | Available | Editable and deletable tasks, priorities, completion, date scheduling, and goal links. Month calendar and selected-day list with manual dated, timed events (§8). |
| 1 | Available | Basic goals, milestones with measured completion, linked tasks, journal entries and library records (§9, §12, §26). |
| 1 | Available | Journal entry editing, dated sleep and water logs, habit creation and dated check-ins (§12–13). |
| 1 | Available | Search across stored records by title, notes, date and type. Keyboard shortcut and universal new-record menu (§27). |
| 1 | Available | CSV, JSON, TXT, Markdown and supported ICS imports with destination, field mapping, preview, title/date edits, confirmation, validation and duplicate detection. Private file upload and downloads. Account export includes records and files (§25). |
| 1 | Available | Installable web app with manifest, maskable icons, instructions, reduced motion and a cached offline interface (§30–31). |
| 1 | In progress | Data synchronization. Clients read from one server and refresh periodically. Add offline data access, queued writes, draft persistence, richer conflict recovery and testing on independent physical devices (§30, §33). |
| 1 | In progress | Onboarding and desktop personalization. Add birthday, occupation and studies, interests, routines, motivations, locale and units, notification preferences, editable Life Wheel, widgets, custom wallpaper/icons/photos, accents, layouts, pinned actions and module visibility (§4–7, §28). |
| 1 | In progress | Structured import/export and account merge restore. Add import history, undo, richer row edits, drag/drop mapping and more per-module formats (§25). |
| 1 | In progress | Account lifecycle. Add email verification, password recovery, configurable session management and release backup/restore procedures (§29–30). |
| 1 | Blocked | Three primary mockups and interactive planner guide require the original files. Draft visual design is based on the written brief (§3). |
| 2 | In progress | Planner period filters, basic recurrence, in-app reminders and supported ICS import/export. Add richer calendar views, activity time zones, recurrence exceptions, fixed versus flexible commitments, conflict checks and drag/drop scheduling (§8). |
| 2 | In progress | Daily hourly plans, intention, brain dump and reflection. Weekly/monthly intentions, goals, reviews, deadline overview, allocated time, Sunday/monthly resets, and planned versus completed summaries (§8, §23). |
| 2 | Planned | Task metadata, subtasks, duration, energy, attachments, task recurrence, boards/inbox/upcoming, postponement, canceling, delegation, archiving, and project-linked work (§8, §11). |
| 2 | In progress | Focus room, pause/resume, selectable timers, recorded project sessions and notes. Add stopwatch, custom intervals, breaks, fullscreen, mascot study scene, distraction log and optional user-provided ambience (§8, §11). |
| 2 | Planned | Eisenhower, time blocking/audits, deep work, batching, ideal week, GTD processing, smaller next actions and the get-started flow (§8). |
| 2 | In progress | Five-year folders and per-year vision, identity, career, studies, finances, wellness, relationships, projects, skills, travel, milestones and reflections. Rolling years and five-year to daily hierarchy (§9). |
| 2 | Planned | Goal criteria and life areas, deadlines, dependencies, linked habits/projects, measures, resources, next actions and reflection history (§9). |
| 2 | In progress | Career targets and research, skills gaps, learning/certifications, portfolio, CV, accomplishments, mentors, networking, applications, interviews and industry reading. Private roadmap for Constança’s Apple ambition can be configured in her own account (§9). |
| 2 | In progress | Vision board canvas with editable positions/sizes, accessible controls, typed elements, photo/screenshots, links, notes, stickers, reusable assets, templates, goal links, collage and image/PDF export (§10, §26). |
| 2 | In progress | Manifestation prompts, gratitude, scripting, reframing, actionable intentions and evidence, plus future letters (§10). |
| 2 | In progress | Projects, education, resources and skill tracking. Link files, deadlines, tasks, milestones, focus, progress, notes and learning activities (§11, §26). |
| 2 | In progress | Daily modes and a returning-user reset with selected rescheduling/archiving, manageable essentials, restorative action and cumulative history. Support Sunday, monthly, annual, study, career, money, home and custom resets (§7, §23). |
| 2 | In progress | Rich journal formats, tags, prompts, mood and energy, personal encyclopedia, reflection routines and evidence-based insights (§12). |
| 2 | In progress | In-app reminders with schedules, quiet hours, snoozing, rescheduling, pause, categories, digests and private text. Add browser-supported delivery where available (§21). |
| 2 | In progress | Productivity and goal insights with meaningful time ranges and missing-data treatment. Track focus, task completion, projects, allocation, workload, milestones and course/activity links (§8, §22, §26). |
| 2 | Blocked | External calendar sync and push delivery need authorized providers, permissions and a deployed HTTPS origin (§8, §21, §30). |
| 3 | In progress | Wellness foundation. Extend daily hydration and sleep with deeper trends, scheduling and unit preferences. Extend habits with schedules, streak options, review and linked goals (§13). |
| 3 | In progress | Workouts with plans/exercises/sets/reps/measurements/recovery, meals and nutrition, recipe collections, grocery lists, meal planning, challenges and optional additional wellness trackers (§13). |
| 3 | In progress | Budget foundation. Add accounts, categories, transfers, recurring expenses, receipts, budgets, alerts, savings goals, subscriptions, reconciliations, historical currency and advanced import rules (§14). |
| 3 | In progress | Life admin collections and a custom tracker creator with text, dates, numbers, checkboxes, ratings, options/tags, photos, attachments, progress targets, reminders, views and imports (§24). |
| 3 | Blocked | Health-platform sync needs an authorized integration and capability review. Transaction imports currently accept supported structured data and manual attachments (§13–14, §25, §30). |
| 4 | In progress | Library foundation. Add full book, film, TV, music catalog, intellectual reading, hobby, favorites and learning fields, lists, ratings, notes, statuses, collections and source-specific import (§15). |
| 4 | In progress | Archive foundation. Add memories with timeline, reusable media, tags and collections, memory jar, scrapbook, On This Day and annual yearbook (§16, §26). |
| 4 | In progress | Photobooth camera capture or file selection, timed frames, filters, strip design/printing, printer animation and saved archive asset (§17). |
| 4 | In progress | Travel destinations, itineraries, packing, bookings, maps/visited places, memories, and trip-linked ledger (§18, §26). |
| 4 | In progress | Gazette saved article foundation. Add personal newspaper, RSS/publication management, topics, source attribution, saved articles, and morning/evening editions (§19). |
| 4 | In progress | Statistics for money, wellness, culture and archive. Date filters, source data provenance and distinct handling of missing observations (§22). |
| 4 | Blocked | Authorized metadata, news, weather, cloud imports and provider-specific feeds require integration choices and credentials as applicable (§19, §25, §30). |
| 5 | In progress | Companion room and name. Add mascot selection, room customization, expressive state and adaptive planning (§20). |
| 5 | In progress | Permission-scoped assistant context, conversation and natural-language capture with editable previews, contextual recommendations, logs, explicit deletion and confirmation before consequences (§20, §27, §29). |
| 5 | Planned | AI-assisted document extraction with consent and source attribution. Never fill missing user facts and keep attachment-only workflow available (§25). |
| 5 | Blocked | AI, voice transcription and OCR depend on provider credentials, cost limits and a privacy design for sensitive data (§20, §25, §30). |
| 6 | Planned | Sharing specific artifacts or records with revocable access. Keep workspaces private, and consider app lock and native wrappers after capability tests (§28–30). |
| 6 | Planned | Ordered sync, offline edit queues, synchronization through reconnect, backup restoration, broader file support and release testing. Verify keyboard/screen-reader usability, theme contrast, installs, performance and device permissions (§29–33). |
| 6 | Blocked | Public HTTPS deployment and real-device cross-network testing require hosting and a domain or deployment address in Constança’s control (§30–33). |

## Acceptance checks

- [x] Goal, milestone, linked task, milestone progress, task completion and stale-write rejection.
- [x] Two independent sessions see the same saved workspace and separate accounts cannot access private records or files.
- [x] Water, sleep, habit and journal records persist across sign-in. Editing, deletion and account export work through the API.
- [x] Structured import supports confirmed goal and transaction records, duplicate skipping and validation.
- [x] Deleting a goal retains historical milestones and unlinks task references.
- [x] Chrome browser checks on 1440 px, 820 px and 390 px viewports. Verified nine modules, history, account setup, task editing, search, previewed import, theme persistence, water tracking and offline app shell. Physical-device testing remains planned.
- [ ] Verify budget/category accuracy with transfers, recurring entries and historical currency.
- [ ] Verify event recurrence, rescheduling and time zones.
- [ ] Verify vision board image import, photobooth, archive sharing and printable strips.
- [ ] Verify opt-in integrations, AI confirmation, notifications and deeper accessibility.
