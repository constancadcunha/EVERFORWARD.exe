# EVERFORWARD.exe implementation audit

Product by Constança Cunha. This audit compares the 34-section experience upgrade brief, the 37-section immersive redesign brief, the 28-section continuation brief and the 35-section master specification with the code as it stands on 31 December 2026. Line numbers refer to the attached text files. The [README](../README.md) explains how to use what exists, and the [checklist](checklist.md) is the short version of this page.

## How to read a status

| Status | What it means here | Rows |
| --- | --- | --- |
| Fully implemented and tested | An automated test, or a scripted run in a browser (T2), exercises the behavior behind this row. It does not mean every combination was tried. | 1870 |
| Implemented but unverified | The code and screen exist, and nobody has checked this particular requirement on its own. | 176 |
| Partially implemented | Some of it works. The gaps are listed in the checklist. | 20 |
| Missing | There is no implementation. | 0 |
| Blocked by an external dependency or decision | It needs an account, a key, a device, a file or a decision from outside this project. | 34 |
| Direction, not a feature | A framing sentence, a principle or a working instruction. There is nothing to test on its own. | 194 |

Statuses were assigned by reading each requirement against the code and the checks, in groups where neighboring lines share one screen. The evidence says where to look. Rows about taste, such as whether a page feels nostalgic, stay unverified, because a script can’t judge them.

The counts in the table above cover the three earlier briefs. The newest brief has its own table and count.

## Evidence index

- **A1** Accounts, sessions, ownership and lock screen: [server.mjs](../server.mjs), [src/lock.jsx](../src/lock.jsx). Tests: [workspace](../test/workspace.test.mjs), [everyday](../test/everyday.test.mjs).
- **A2** Offline snapshot, write queue and conflicts: [src/offline.js](../src/offline.js), `POST /api/sync` in [server.mjs](../server.mjs). Tests: [workspace](../test/workspace.test.mjs).
- **A3** Email verification and password recovery: [account-email.mjs](../account-email.mjs). Tests with a local mail server: [workspace](../test/workspace.test.mjs).
- **A4** Hosting settings, installation and the native plan: [README](../README.md), [manifest](../public/manifest.webmanifest), [service worker](../public/sw.js), [foundation notes](foundation.md).
- **A5** Migrations, import, undo, export, backup and restore: [server.mjs](../server.mjs). Tests: [workspace](../test/workspace.test.mjs), [services](../test/services.test.mjs).
- **A6** Private files and storage limits: [server/files.mjs](../server/files.mjs). Tests: [services](../test/services.test.mjs).
- **A7** Notices, summaries, quiet hours and push: `dueNotices` in [src/engine.js](../src/engine.js), [server/push.mjs](../server/push.mjs), [src/focus.jsx](../src/focus.jsx). Tests: [engine](../test/engine.test.mjs), [sharing](../test/sharing.test.mjs), [services](../test/services.test.mjs), [everyday](../test/everyday.test.mjs).
- **A8** Two-way calendar: [server/caldav.mjs](../server/caldav.mjs), [src/calendar-sync.js](../src/calendar-sync.js), [src/connections.jsx](../src/connections.jsx). Tests: [connections](../test/connections.test.mjs).
- **A9** Phone readings and page details: [server/readings.mjs](../server/readings.mjs), `readPage` in [server/net.mjs](../server/net.mjs). Tests: [connections](../test/connections.test.mjs).
- **B1** Five-year plan, goals, career and intentions: [src/future.jsx](../src/future.jsx), [src/life-systems.jsx](../src/life-systems.jsx). Tests: [workspace](../test/workspace.test.mjs), [engine](../test/engine.test.mjs).
- **B2** Calendar, day planning, year and agenda: [src/calendar.jsx](../src/calendar.jsx), [src/horizon.jsx](../src/horizon.jsx), [src/guided.jsx](../src/guided.jsx), `planDay` in [src/engine.js](../src/engine.js). Tests: [engine](../test/engine.test.mjs).
- **B3** Task list, board, matrix, batches, inbox and time audit: `TaskDesk` in [src/life-systems.jsx](../src/life-systems.jsx).
- **B4** Focus room: [src/focus.jsx](../src/focus.jsx), [src/ambience.js](../src/ambience.js).
- **B5** I’m overwhelmed and Falling Forward: [src/guided.jsx](../src/guided.jsx), [src/life-systems.jsx](../src/life-systems.jsx), `POST /api/reset`. Tests: [workspace](../test/workspace.test.mjs).
- **B6** Study: [src/study.jsx](../src/study.jsx).
- **C1** Who I Am, Life Wheel and earlier versions: [src/life-systems.jsx](../src/life-systems.jsx). Tests: [workspace](../test/workspace.test.mjs).
- **C2** Journal, letters and reflections: [src/journal.jsx](../src/journal.jsx), [src/rich.jsx](../src/rich.jsx), fields in [src/catalogue.js](../src/catalogue.js).
- **C3** Companion, memory and permissions: [src/companion.jsx](../src/companion.jsx), [src/guide.js](../src/guide.js), `POST /api/companion`. Tests: [guide](../test/guide.test.mjs), [services](../test/services.test.mjs).
- **C4** Patterns: [src/insights.jsx](../src/insights.jsx), `findInsights` in [src/engine.js](../src/engine.js). Tests: [engine](../test/engine.test.mjs).
- **D1** Wellness: [src/wellness.jsx](../src/wellness.jsx), [src/certificate.js](../src/certificate.js). Tests: [engine](../test/engine.test.mjs), [services](../test/services.test.mjs).
- **D2** Money: [src/money.jsx](../src/money.jsx), money functions in [src/engine.js](../src/engine.js). Tests: [engine](../test/engine.test.mjs).
- **D3** Life admin: [src/admin.jsx](../src/admin.jsx).
- **D4** Custom trackers: [src/trackers.jsx](../src/trackers.jsx). Tests: [workspace](../test/workspace.test.mjs).
- **E1** Library, hobbies and favorites: [src/library.jsx](../src/library.jsx), lookups in [server/net.mjs](../server/net.mjs). Tests: [engine](../test/engine.test.mjs).
- **E2** Memories, travel and yearbook: [src/archive.jsx](../src/archive.jsx), [src/map.jsx](../src/map.jsx).
- **E3** Vision board, collages and scrapbook: [src/collage.jsx](../src/collage.jsx), [src/future.jsx](../src/future.jsx).
- **E4** Photobooth: [src/photobooth.jsx](../src/photobooth.jsx), [src/pdf.js](../src/pdf.js).
- **E5** Gazette: [src/gazette.jsx](../src/gazette.jsx), [src/news.js](../src/news.js), [server/net.mjs](../server/net.mjs). Tests: [guide](../test/guide.test.mjs), [services](../test/services.test.mjs).
- **E6** Themes, desktop, settings and pixel art: [src/style.css](../src/style.css), [src/home.jsx](../src/home.jsx), [src/settings.jsx](../src/settings.jsx), [src/pixels.jsx](../src/pixels.jsx).
- **E7** Shared pages: [server/shares.mjs](../server/shares.mjs), [src/share.jsx](../src/share.jsx). Tests: [sharing](../test/sharing.test.mjs).
- **F1** Statistics and charts: [src/stats.jsx](../src/stats.jsx), [src/charts.jsx](../src/charts.jsx). Tests: [guide](../test/guide.test.mjs).
- **G1** File reading and the import wizard: [src/importer.jsx](../src/importer.jsx), [src/documents.js](../src/documents.js), [src/health.js](../src/health.js), [src/calendar-import.js](../src/calendar-import.js). Tests: [engine](../test/engine.test.mjs), [everyday](../test/everyday.test.mjs).
- **S1** Search, commands and phrases: [src/search.jsx](../src/search.jsx), [src/capture.js](../src/capture.js). Tests: [everyday](../test/everyday.test.mjs).
- **R1** Record types and their fields: [src/catalogue.js](../src/catalogue.js), [src/model.js](../src/model.js).
- **T2** Scripted runs in Chrome on this computer at 1360, 820 and 390 pixels, described in the [checklist](checklist.md#what-was-checked-in-a-browser). They use an emulated screen and a simulated camera, not physical devices. Those early scripts were not kept; K1 to K12 are.
- **K1** Tasks, days, projects, goals, career, resets and Who I Am: [checks/planning.check.mjs](../checks/planning.check.mjs). Run with `npm run check`.
- **K2** Journal, letters, water, habits, sleep, movement, meals, calm, challenges and money: [checks/living.check.mjs](../checks/living.check.mjs). Run with `npm run check`.
- **K3** Library, hobbies, favorites, memories, travel, study, life admin and the Gazette: [checks/collecting.check.mjs](../checks/collecting.check.mjs). Run with `npm run check`.
- **K4** Every field of every record type, filled in, saved and opened again: [checks/forms.check.mjs](../checks/forms.check.mjs). Run with `npm run check`.
- **K5** Setup, settings, widgets, saved desktops, themes, region and notices: [checks/desktop.check.mjs](../checks/desktop.check.mjs). Run with `npm run check`.
- **K6** Collages, page templates, the photobooth, the companion’s room and custom trackers: [checks/making.check.mjs](../checks/making.check.mjs). Run with `npm run check`.
- **K7** Focus room, Help me get started, the companion, patterns and statistics: [checks/companion.check.mjs](../checks/companion.check.mjs). Run with `npm run check`.
- **K8** Importing, exporting, backup and restore, links, files, search, sharing, the lock and 9,000 records: [checks/carrying.check.mjs](../checks/carrying.check.mjs). Run with `npm run check`.
- **K9** Every door of every room by keyboard, on a desk and a phone, own audio, own e-books and wall colors: [checks/rooms.check.mjs](../checks/rooms.check.mjs). Run with `npm run check`.
- **K10** Automatic accessibility rules in seven themes, and where the focus goes: [checks/access.check.mjs](../checks/access.check.mjs). Run with `npm run check`.
- **K11** Yearbook, vision board, letting tasks go, snoozing, private notes, receipts, undo, recipe links, companion poses and search by type: [checks/keeping.check.mjs](../checks/keeping.check.mjs). Run with `npm run check`.
- **K12** Real public catalogs, weather and 19 news sources: [checks/outside.mjs](../checks/outside.mjs). Run with `npm run check:outside`. Open Library is blocked on the network used here, so books came from Apple’s catalog.
- **K13** The world around the pages: rooms and compact mode, notebook, roadmap, corkboard, sleep, moods, ledger, albums, home views, reviews, companion outfits, empty pages, dropped pictures and phone widths: [checks/immersive.check.mjs](../checks/immersive.check.mjs). Run with `npm run check`.
- **K14** The same browser checks in WebKit, the engine inside Safari. Run with `npm run check:safari`, after `npx playwright-core install webkit`. In Firefox: `npm run check:firefox`, after `npx playwright-core install firefox`.
- **K15** Connecting a calendar, choosing between two versions, phone readings and links that fill themselves in: [checks/connecting.check.mjs](../checks/connecting.check.mjs). Run with `npm run check`.
- **K16** A file from each module, printed pages, sharing and deleting a strip, and picture formats: [checks/ending.check.mjs](../checks/ending.check.mjs). Run with `npm run check`.
- **K17** The Planner: from a full head to a finished task, every page fitting one screen, sorting, planning, routines and projects: [checks/planner.check.mjs](../checks/planner.check.mjs). Run with `npm run check`.
- **K18** The period calendar, and the wardrobe removed without losing old records: [checks/cycle.check.mjs](../checks/cycle.check.mjs). Run with `npm run check`.
- **K19** Every menu on every page, near each edge, in small windows, on a phone and by keyboard, and the arrow of every dropdown: [checks/menus.check.mjs](../checks/menus.check.mjs). Run with `npm run check`.
- **K20** Decorating on five screen sizes, moving, resizing, turning, undoing and keeping, and the window buttons: [checks/decorating.check.mjs](../checks/decorating.check.mjs). Run with `npm run check`.
- **P1** Every kind of pattern at and below its threshold, wording that never blames, and many people at once: [test/people.test.mjs](../test/people.test.mjs).
- **W1** Pages as objects in their rooms, daylight and materials: [src/worlds.js](../src/worlds.js), [src/shell.jsx](../src/shell.jsx), [src/daylight.jsx](../src/daylight.jsx), [src/worlds.css](../src/worlds.css).
- **W2** Home: [src/home.jsx](../src/home.jsx), [src/home.css](../src/home.css).
- **W3** Agenda: [src/today.jsx](../src/today.jsx), [src/agenda.jsx](../src/agenda.jsx), [src/planner.jsx](../src/planner.jsx).
- **W4** Roadmap and corkboard: [src/roadmap.jsx](../src/roadmap.jsx), [src/corkboard.jsx](../src/corkboard.jsx).
- **W5** Notebook: [src/notebook.jsx](../src/notebook.jsx).
- **W6** Sleep, mood, cards and recipes: [src/nightstand.jsx](../src/nightstand.jsx).
- **W7** Ledger: [src/ledger.jsx](../src/ledger.jsx).
- **W8** Album and cabinet: [src/archive.jsx](../src/archive.jsx).
- **W9** Companion on every page and its outfits: [src/corner.jsx](../src/corner.jsx), [src/pixels.jsx](../src/pixels.jsx).
- **W10** Reviews: [src/review.jsx](../src/review.jsx), `reviewFacts` in [src/engine.js](../src/engine.js). Tests: [engine](../test/engine.test.mjs).
- **W11** Blank objects: `Waiting` in [src/components.jsx](../src/components.jsx).
- **W12** Smaller pages: [src/slips.jsx](../src/slips.jsx), [src/slips.css](../src/slips.css), [src/admin.jsx](../src/admin.jsx).
- **S1–S17** Recorded workflows, listed [below](#the-seventeen-workflows).
- **X1** Needs something outside this project: see [What needs you](foundation.md#what-needs-you).
- **X2** The mockups, planner guide and screen recording were not included with any brief.
- **V1** Rooms, their objects and decorating: [src/scene.jsx](../src/scene.jsx), [src/decorate.jsx](../src/decorate.jsx), [src/rooms.jsx](../src/rooms.jsx), [src/scenes.js](../src/scenes.js), [src/vessels.jsx](../src/vessels.jsx).
- **V2** Artwork: [art/](../art/), [public/rooms/](../public/rooms/).
- **V3** Stills and silent recordings of a fictional account: [docs/showcase/](showcase/).
- **V4** Scripted browser runs of the rooms, under the same conditions as T2.
- **V5** Room, example and scan tests: [rooms](../test/rooms.test.mjs).
- **V6** Record room and players: [src/record-room.jsx](../src/record-room.jsx), [src/media.jsx](../src/media.jsx).
- **V7** Cinema: [src/cinema.jsx](../src/cinema.jsx), lookups in [server/net.mjs](../server/net.mjs).
- **V8** Library room: [src/reading-room.jsx](../src/reading-room.jsx).
- **V9** Fictional example: [src/demo.js](../src/demo.js).
- **V10** Reading scans: [src/ocr.js](../src/ocr.js), [src/importer.jsx](../src/importer.jsx), `POST /api/read-picture`.
- **V11** Daily backups: [server/backups.mjs](../server/backups.mjs). Tests: [backups](../test/backups.test.mjs).

## Calmer layout brief

The newest brief asks for everything to stay and for less of it to show at once. Its checks are in [checks/calm.check.mjs](../checks/calm.check.mjs), called N1 here, and its pictures in [calmer-layout](calmer-layout). “Fits” means measured with the fictional example, at 1366 by 768 unless another size is named.

| What it asks for | Status | Evidence |
| --- | --- | --- |
| Nothing removed: every page, tool, room, setting, import and export | Fully implemented and tested | All earlier browser checks still pass, with every window open |
| The main thing on each page within reach on a small laptop | Fully implemented and tested | N1; the middle page is one screen and the longest 2.9 |
| Things revealed when wanted, and kept as they were left | Fully implemented and tested | N1 |
| Pages gathered in logical groups, with rooms as the way around | Fully implemented and tested | N1, [src/worlds.js](../src/worlds.js) |
| A calm Home, and quick daily adding | Fully implemented and tested | N1, [src/home.jsx](../src/home.jsx) |
| Room, Practical and Focus, sharing the same records | Fully implemented and tested | N1 |
| Shorter forms, settings and dialogs | Fully implemented and tested | N1 for forms and Falling Forward; settings by eye |
| Repeated titles and buttons removed | Implemented but unverified | Pictures |
| Desktop, tablet and phone each with their own layout | Fully implemented and tested | N1 for laptop; [checks/phone.check.mjs](../checks/phone.check.mjs) for every page on five phone sizes, with short, long and no records; tablets of 820 by 1180 and 1180 by 820, and 1920 by 1080, measured by a script that isn’t kept |
| Empty accounts and full ones | Fully implemented and tested | N1 |
| Accessibility | Fully implemented and tested | N1 for two themes in the calm layout, the older checks for all seven |
| The built app, not only the development one | Fully implemented and tested | Every browser check uses the build. It is not hosted anywhere yet, so there is no public version to check |
| Installed on an iPhone | Partially implemented | [ios/](../ios/), [test/phone.test.mjs](../test/phone.test.mjs). It loads on one real iPhone. The limits are in the [README](../README.md#on-an-iphone-from-your-mac) |
| Whether it now feels calm | Implemented but unverified | A matter of taste, so it is yours to judge |

## Experience upgrade brief

This brief asks for five statuses of its own, so they are used here. One row can stand for several lines of the brief. Nothing in it was left without an implementation, though the partial rows say what is missing.

| Section | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 3–4. Identity and shell | Palette, title bars, address bar, room behind every page, compact mode | Fully implemented and tested | W1, K13 |
| 3–4. Identity and shell | Balance of late-90s web, pixel art and dark academia | Implemented, needs your eye or more visual refinement | V3: a matter of taste, so it is yours to judge |
| 5. Living rooms | Every section opens as a room; its pages stay inside the room and lead back to it | Fully implemented and tested | W1, K9, K13 |
| 5. Living rooms | Light by time of day, weather, lamps, curtains, reduced motion | Fully implemented and tested | W1, V1 |
| 6. Interactive objects | Hover, focus, press and drag states, and a list of the same objects for keyboards and touch | Fully implemented and tested | K9 |
| 7. Home | Landscape desktop, shortcut icons, widgets, five views, saved layouts | Fully implemented and tested | W2, K5, K13 |
| 8. Planner | Open agenda with intention, priorities, hours, habits and evening note; week spread, wall calendar, clipboard, project folders | Fully implemented and tested | W3, K1 |
| 9. Roadmap | Winding road, a chapter for each year with its own sentence, pictures, quarters, goals by life area and milestones | Fully implemented and tested | W4, K13 |
| 10. Vision board | Corkboard with pins, tilt, paper styles, drag, arrow keys, several boards, PNG, PDF, print, share, drop and paste | Fully implemented and tested | W4, K11, K13 |
| 11. Journal | Notebook with monthly volumes, autosaving pages, papers, handwriting, stickers, bookmark and a page-only mode | Fully implemented and tested | W5, K2, K13 |
| 12. Wellness | Stamp cards, glass, night sky with a sleep timeline, mood mirror, recipe book, challenge cards | Fully implemented and tested | W6, K2, K13 |
| 13. Budget | Ledger as paper or an editable spreadsheet, receipts, envelopes, savings jars that fill | Fully implemented and tested | W7, K2, K13 |
| 14. Music | Record leaves the shelf, slides from the sleeve, reaches the platter, arm drops, turns only with sound, returns to its sleeve | Fully implemented and tested | V6, K9, S7 |
| 14. Music | Whole albums from a streaming service | Partially implemented | Your own files play in full. A linked Spotify album opens Spotify’s player, and playing it was not tried |
| 15. Cinema | Case, disc, player, television, official trailer, link when a trailer can’t be shown | Fully implemented and tested | V7, S8: a studio’s own trailer played on 31 December |
| 15. Cinema | Posters | Dependent on external configuration | X1: a TMDB key; uploads work |
| 16. Library | Book leaves the shelf and opens on its reading record; the chair opens the current book | Fully implemented and tested | V8, K9, S9 |
| 17. Photobooth | Booth, curtain, countdown, retakes, styles, a strip of the real photographs from the printer, every export | Fully implemented and tested | E4, K6, S10 |
| 17. Photobooth | Phone cameras and paper printing | Dependent on external configuration | X1 |
| 18. Archive | Album with turning pages, memory jar with notes that unfold, scrapbook, filing cabinet, travel with stamps, yearbook | Fully implemented and tested | W8, K3, K11, K13 |
| 19. Favorites | Early-web homepage that archives past favorites | Fully implemented and tested | E1, K3, S15 |
| 20. Who I Am | Room, encyclopedia, Life Wheel, patterns with evidence, changes over time | Fully implemented and tested | C1, K1 |
| 20. Who I Am | The look of the pages after the room: a shelf of volumes, dictionary entries, a dated album | Fully implemented and tested | W12, K1, K10 |
| 21. Companion | On every page in its own chat window, permissions, confirmed proposals, memories you can edit, eight animals, six things to wear | Fully implemented and tested | W9, K4, K13 |
| 21. Companion | AI replies | Dependent on external configuration | X1: tested against a stand-in |
| 22. Newspaper | Morning and evening editions from real sources, clippings, history | Fully implemented and tested | E5, K3, K12 |
| 23–24. Study, hobbies, life admin | Chalkboard, flashcards, hobby room, address book, papers | Fully implemented and tested | K3 |
| 23–24. Study, hobbies, life admin | Smaller pages as objects: tickets, decision spreads, a clothes rail, a fridge door, folders, tags, a links page, exercise books, cuttings, passbooks, envelopes | Fully implemented and tested | W12, K1, K2, K3, K10 |
| 25. Statistics | Charts, year beside year, and a weekly, monthly or yearly review written beside the records | Fully implemented and tested | W10, K4, K13 |
| 26. Falling Forward | Choose what moves, rests or stays, look at goals again, rebuild routines, see what is still yours | Fully implemented and tested | K1, S17 |
| 27. Imports | Import from each page with a matching format, preview, repeated rows pointed out, history, undo, dropping and pasting pictures | Fully implemented and tested | K8, K13, S16 |
| 27. Imports | Any web address | Fully implemented and tested | A9, K15: a page gives its own title and description; its text is never copied |
| 28. Connections | Goals, projects, tasks, focus, trips, savings, books and photo strips share records; a reached milestone can be kept as a memory | Fully implemented and tested | B1, D1, D2, K1, K8, K13 |
| 29. Empty states | Blank frames, folders, jars, cards, envelopes and stamps; a labeled fictional example that saves nothing | Fully implemented and tested | W11, K5, K13 |
| 30. Every level | Forms on the paper of what they create, settings, import, notices | Implemented, needs your eye or more visual refinement | V3, K5: checked by eye on the main screens, not on every combination of theme and window |
| 31. Customization | Theme, wallpaper, layout, rooms, companion, sections, names, units, currency, quiet hours | Fully implemented and tested | K5 |
| 31. Customization | Languages | Partially implemented | Formats follow a region; the words are in English |
| 32. Devices and privacy | Phone, tablet and desktop layouts, keyboard, contrast in seven themes, offline edits, isolated accounts, backup, deletion | Fully implemented and tested | A1, A2, K10, K13 |
| 32. Devices and privacy | Safari’s engine and Firefox on this computer | Fully implemented and tested | K14 |
| 32. Devices and privacy | Real phones, a hosted address, push to a closed app, screen readers | Dependent on external configuration | X1 |
| 33. Scene system | Shared scenes, spots, daylight layers and materials; original artwork drawn by code | Fully implemented and tested | V1, V2, W1 |
| 33. Scene system | Detail of the rooms beside the homepage painting | Implemented, needs your eye or more visual refinement | V2: the rooms are simpler than the painting |
| 34. Acceptance | The 17 workflows, filmed in a fictional account | Fully implemented and tested | S1–S17 |

Fully implemented and tested 34 · Implemented, needs your eye or more visual refinement 3 · Partially implemented 2 · Dependent on external configuration 4 · Not yet implemented 0.

### The seventeen workflows

Each was carried out from start to finish by a script in Chrome, in a fictional account on a temporary database. The recordings are silent.

| | Workflow | Recording |
| --- | --- | --- |
| **S1** | Planning a day | [01-daily-planning.mp4](showcase/01-daily-planning.mp4) |
| **S2** | The five-year roadmap | [02-five-year-roadmap.mp4](showcase/02-five-year-roadmap.mp4) |
| **S3** | A vision board with a new picture | [03-vision-board.mp4](showcase/03-vision-board.mp4) |
| **S4** | Writing in the journal | [04-journal.mp4](showcase/04-journal.mp4) |
| **S5** | Water, a habit and a mood | [05-wellness.mp4](showcase/05-wellness.mp4) |
| **S6** | An expense and a savings goal | [06-expense-and-savings.mp4](showcase/06-expense-and-savings.mp4) |
| **S7** | A record, an audio file, and changing records | [07-vinyl-and-turntable.mp4](showcase/07-vinyl-and-turntable.mp4) |
| **S8** | A film and its official trailer | [08-dvd-and-trailer.mp4](showcase/08-dvd-and-trailer.mp4) |
| **S9** | A book and its reading record | [09-book.mp4](showcase/09-book.mp4) |
| **S10** | Four pictures and a printed strip | [10-photobooth.mp4](showcase/10-photobooth.mp4) |
| **S11** | A photograph on a scrapbook page | [11-scrapbook.mp4](showcase/11-scrapbook.mp4) |
| **S12** | A note from the memory jar | [12-memory-jar.mp4](showcase/12-memory-jar.mp4) |
| **S13** | The companion before and after permission | [13-companion.mp4](showcase/13-companion.mp4) |
| **S14** | The Morning Edition | [14-gazette.mp4](showcase/14-gazette.mp4) |
| **S15** | The favorites homepage | [15-favorites-homepage.mp4](showcase/15-favorites-homepage.mp4) |
| **S16** | A bank statement, previewed and saved | [16-import.mp4](showcase/16-import.mp4) |
| **S17** | Falling Forward | [17-falling-forward.mp4](showcase/17-falling-forward.mp4) |

The audio in S7 is a test tone made for the recording. The pictures in S3, S10 and S11 are the app’s own artwork. S8 needed the internet.

## Immersive redesign brief

This brief has 37 sections. Each row covers a group of its requirements, and gets the lowest status that fairly describes the group.

| Section | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1. Review the project and references | Source, README and earlier audits | Fully implemented and tested | V4: rereading them found missing server backups and passport stamps, both since built |
| 1. Review the project and references | Mockups, aesthetic references and screen recording | Blocked by an external dependency or decision | X2 |
| 2. Creative direction | Palette, powder-blue default, warm ivory paper | Fully implemented and tested | E6 |
| 2. Creative direction | A different personality for each section | Implemented but unverified | V1, V3: whether it matches the vision is Constança’s judgment |
| 3. Pixel-art asset system | Original rooms, objects, mascots and transparent sprites, stored in the project | Fully implemented and tested | V2, V5 |
| 3. Pixel-art asset system | Detail equal to the homepage painting | Partially implemented | V2: drawn by code, and simpler than the homepage painting |
| 3. Pixel-art asset system | Image generation | Blocked by an external dependency or decision | Costs credits, so it needs approval |
| 4. Interactive rooms | Objects open real functions, with a list of the same records | Fully implemented and tested | V1, V4, V5 |
| 4. Interactive rooms | Hover, tap, keyboard and an accessible alternative | Fully implemented and tested | V1, V4: emulated touch only |
| 5. Homepage | Painting kept; widgets, layouts and quick add | Fully implemented and tested | E6, T2 |
| 5. Homepage | Shorter, calmer page | Implemented but unverified | E6, V3 |
| 6. Record room | Shelves of real albums, hover, sleeve, disc, tonearm | Fully implemented and tested | V6, V3 |
| 6. Record room | Turntable turns only while sound advances | Fully implemented and tested | V6: also checked with sound stuck |
| 6. Record room | Actual playback | Partially implemented | V6, K9: your own audio files play in full, 30-second Apple previews play, and other full albums need another source |
| 6. Record room | Spotify player and own audio files | Implemented but unverified | V6, K9: own files tested; a Spotify album opened once, and playing it was not tried |
| 6. Record room | Saved songs, playlists, concerts, history and collections | Fully implemented and tested | V6, E1, K9 |
| 6. Record room | Room light, pictures and stickers | Fully implemented and tested | V1, V4 |
| 6. Record room | Room colors | Fully implemented and tested | V1, V5, K9: walls are repainted, and the furniture keeps its colors |
| 6. Record room | List view | Fully implemented and tested | E1, V4 |
| 6. Record room | Cassette and CD player | Fully implemented and tested | E1, K9 |
| 7. Cinema room | Shelf, case, disc, television and official trailer | Fully implemented and tested | V7, V3 |
| 7. Cinema room | Film facts | Fully implemented and tested | V7: live Wikidata |
| 7. Cinema room | Posters from a catalog | Blocked by an external dependency or decision | V7, X1: a TMDB key; uploads work |
| 7. Cinema room | Watchlist, ratings, reviews, rewatches, statistics | Fully implemented and tested | V7, E1, K3 |
| 7. Cinema room | Series, seasons, episodes and progress | Fully implemented and tested | V7, E1, K3 |
| 7. Cinema room | Collections and Letterboxd import | Fully implemented and tested | V7, G1, K3 |
| 8. Library room | Shelf, hover, opening book and reading record | Fully implemented and tested | V8, V3 |
| 8. Library room | Updating progress from the book | Fully implemented and tested | V8, V4 |
| 8. Library room | Attached e-books or a link | Fully implemented and tested | V8, K9 |
| 8. Library room | Shelves, sessions, goals and Goodreads import | Fully implemented and tested | V8, E1, G1, K9 |
| 9. My favorites | Early-web homepage with stickers and backgrounds | Implemented but unverified | E1, V3 |
| 9. My favorites | Snapshots over time | Fully implemented and tested | E1, K3 |
| 10. Hobbies and culture | Hobby room, projects, activity and collections | Fully implemented and tested | E1, V1, V3, K3 |
| 10. Hobbies and culture | Culture records and commonplace book | Fully implemented and tested | E1, K3 |
| 11. Planner room | Illustrated desk that opens planning tools | Fully implemented and tested | V1, V3, V4 |
| 11. Planner room | Recurrence, conflicts and day planning | Fully implemented and tested | B2 |
| 11. Planner room | Other views, matrix, ideal week, time audit | Fully implemented and tested | B2, B3, K1 |
| 12. Focus room | Study room, optional rain, mascot | Implemented but unverified | B4, V2 |
| 12. Focus room | Timer that survives navigation and reload | Fully implemented and tested | B4, T2 |
| 12. Focus room | Interruptions, history, summaries and ambient sound | Fully implemented and tested | B4, K7 |
| 12. Focus room | Help me get started | Fully implemented and tested | B5, T2 |
| 13. Future room | Folders, corkboard and roadmap | Fully implemented and tested | V1, B1, V3 |
| 13. Future room | Goal hierarchy linked to the five-year plan | Fully implemented and tested | B1, V3 |
| 13. Future room | Career desk, customizable, with no assumed role | Fully implemented and tested | B1, K1 |
| 14. Vision boards | Dragging, frames, stickers, layers and export | Fully implemented and tested | E3, K6 |
| 14. Vision boards | Intentions, scripting, letters and capsules | Fully implemented and tested | B1, C2, K1 |
| 15. Journal room | Diary that opens on the real editor | Fully implemented and tested | V1, V4 |
| 15. Journal room | Rich text, photos, voice, tags, letters | Fully implemented and tested | C2, K2 |
| 15. Journal room | Readable calendar | Implemented but unverified | C2, T2: fits at three widths; the recording wasn’t attached to compare |
| 15. Journal room | Reflections and year in pixels | Fully implemented and tested | C2, K2 |
| 16. Who I Am | Encyclopedia, versions and Life Wheel | Fully implemented and tested | C1 |
| 16. Who I Am | Early-web homepage look and personal pictures | Implemented but unverified | C1, V1 |
| 17. Wellness room | Water glass that fills from records | Fully implemented and tested | V1, D1, V3 |
| 17. Wellness room | Habits, targets, skips and history | Fully implemented and tested | D1 |
| 17. Wellness room | Sleep, workouts, meals, cycle, calm | Fully implemented and tested | D1, K2 |
| 18. Budget room | Jars that fill from contributions | Fully implemented and tested | V1, D2, V3 |
| 18. Budget room | Transfers, rollover, bills, net worth calculations | Fully implemented and tested | D2 |
| 18. Budget room | Receipts, wishes, reflections and other screens | Fully implemented and tested | D2, K2 |
| 19. Archive room | Memory jar that grows and gives back a real memory | Fully implemented and tested | V1, V5, V3 |
| 19. Archive room | Memories, captions, people, places, On This Day | Fully implemented and tested | E2, K3, K11 |
| 19. Archive room | Scrapbook editor | Fully implemented and tested | E3, K6 |
| 19. Archive room | Illustrated yearbook, PDF and pictures | Fully implemented and tested | E2, V4 |
| 20. Photobooth | Camera, printer and strips in one booth | Fully implemented and tested | E4, V3, V4: simulated camera |
| 20. Photobooth | The real strip emerges from the slot | Fully implemented and tested | E4, V3 |
| 20. Photobooth | PNG, JPG and PDF in two sizes | Fully implemented and tested | E4, K6 |
| 20. Photobooth | Saved to the Archive and a scrapbook page without a second copy | Fully implemented and tested | E4, T2 |
| 20. Photobooth | Phone cameras and paper printing | Blocked by an external dependency or decision | X1 |
| 21. Travel room | Room, map and passport stamps | Fully implemented and tested | V1, E2, V4 |
| 21. Travel room | Itinerary, packing, costs, souvenirs and journal | Fully implemented and tested | E2, K3, K11 |
| 22. Study room | Illustrated desk linked to the study tools | Fully implemented and tested | V1, B6, V3 |
| 22. Study room | Courses, exams, notes, flashcards and skills | Fully implemented and tested | B6, K3 |
| 23. Life administration | Illustrated drawers and cupboards | Fully implemented and tested | V1, D3, V3 |
| 23. Life administration | People, home, papers and decisions | Fully implemented and tested | D3, K3 |
| 23. Life administration | Custom trackers | Fully implemented and tested | D4 |
| 24. Gazette | Real feeds, custom feeds and grouped stories | Fully implemented and tested | E5 |
| 24. Gazette | Topics, muting, clippings, notes and history | Fully implemented and tested | E5, K3 |
| 25. Mascot | Room, poses and decorating | Fully implemented and tested | E6, V2, V3 |
| 25. Mascot | Appears in some other rooms | Implemented but unverified | V1 |
| 25. Mascot | Phrases become editable suggestions with undo | Fully implemented and tested | C3, S1 |
| 25. Mascot | Memory, permissions and retention | Fully implemented and tested | C3 |
| 25. Mascot | AI replies | Blocked by an external dependency or decision | C3, X1: tested against a stand-in |
| 26. Insights and statistics | Observatory and charts of recorded data | Fully implemented and tested | F1, V1 |
| 26. Insights and statistics | Patterns with their evidence | Fully implemented and tested | C4 |
| 27. Falling Forward | Curtains open, then choose what to move or keep | Fully implemented and tested | B5, V1, V4 |
| 27. Falling Forward | Themed resets | Fully implemented and tested | B5, K1, K7 |
| 28. Empty states | Empty rooms invite a first record | Fully implemented and tested | V1, V3, V4 |
| 28. Empty states | Labeled fictional example that saves nothing | Fully implemented and tested | V9, V4, V5 |
| 29. Personalization | Themes, wallpaper, icons, layouts, shortcuts | Fully implemented and tested | E6, K5 |
| 29. Personalization | Rooms, stickers and own pictures | Fully implemented and tested | V1, V4, V5 |
| 30. Imports and exports | Files, preview, duplicates, history and undo | Fully implemented and tested | G1, A5 |
| 30. Imports and exports | Printed scans and screenshots | Fully implemented and tested | V10, V4, V5 |
| 30. Imports and exports | Handwriting | Blocked by an external dependency or decision | V10, X1: needs a key; consent and limits are tested |
| 30. Imports and exports | Full backup and restore | Fully implemented and tested | A5 |
| 30. Imports and exports | Exports for each module | Fully implemented and tested | A5, K16 |
| 31. Shared records | Rooms and lists use the same records | Fully implemented and tested | V1, V5 |
| 31. Shared records | Each listed example connection | Implemented but unverified | B1, D1, D2, E1, E2 |
| 32. Notices, onboarding and accounts | Quiet hours, snooze, pause, digests, opt-out | Fully implemented and tested | A7 |
| 32. Notices, onboarding and accounts | Delivery to a closed app | Blocked by an external dependency or decision | A7, X1 |
| 32. Notices, onboarding and accounts | Onboarding with nothing assumed, separate accounts | Fully implemented and tested | A1, T2 |
| 32. Notices, onboarding and accounts | Verification and recovery | Partially implemented | A3: tested with a local mail server, not a real provider |
| 33. Hosting and services | Public hosting | Blocked by an external dependency or decision | A4, X1 |
| 33. Hosting and services | Dockerfile | Implemented but unverified | A4: its steps were run by hand with Node 24 and answered; no container was built |
| 33. Hosting and services | Daily backups and a tested restore | Fully implemented and tested | V11 |
| 33. Hosting and services | Offline editing, sync and conflicts | Fully implemented and tested | A2, T2 |
| 33. Hosting and services | Real devices | Blocked by an external dependency or decision | X1 |
| 33. Hosting and services | Two-way calendar and health sync | Partially implemented | A8, A9, K15: tested on this computer, not with iCloud or a phone |
| 33. Hosting and services | Table of external services | Fully implemented and tested | A4 |
| 34. Existing UI problems | Repetitive pages, simple icons, empty space, Add buttons | Implemented but unverified | V1, V2, V3: reworked from the written list; the recording wasn’t attached |
| 34. Existing UI problems | Broken responsive layouts | Fully implemented and tested | T2: three widths |
| 35. Accessibility and performance | Keyboard, labels, contrast, reduced motion | Partially implemented | T2, K10: scanned in all seven themes and tried by keyboard; no screen reader has been used |
| 35. Accessibility and performance | Tablet and phone layouts | Fully implemented and tested | T2, V3: emulated |
| 35. Accessibility and performance | Heavy media loads only when needed | Implemented but unverified | V7, V10 |
| 35. Accessibility and performance | Years of information | Fully implemented and tested | K8: 9,000 records, each page measured under a second |
| 36. Audit | This page | Fully implemented and tested | Sections of this brief are grouped into rows. The first two briefs are audited line by line. |
| 37. Transformation and final review | Screenshots and recordings of the listed interactions | Fully implemented and tested | V3 |
| 37. Transformation and final review | Regression tests and versioned migrations | Fully implemented and tested | A5, V5: the new fields need no new database version |
| 37. Transformation and final review | Declaring the app complete | Direction, not a feature | It isn’t. See the checklist. |

Fully implemented and tested 89 · Implemented but unverified 13 · Partially implemented 5 · Missing 0 · Blocked by an external dependency or decision 9 · Direction, not a feature 1.

## Continuation brief

### 1. Complete the five-year plan and career roadmap

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 21 | Expand the existing roadmap into a genuinely actionable life-planning system. | Implemented but unverified | B1 |
| 25 | Five-year, annual, quarterly, monthly, weekly and daily goal hierarchy. | Fully implemented and tested | B1 |
| 26 | Goal dependencies and success criteria. | Fully implemented and tested | B1 |
| 27 | Goal revision history. | Fully implemented and tested | B1 |
| 28 | Detailed milestones. | Fully implemented and tested | B1, K1 |
| 29 | Career skills gap analysis. | Fully implemented and tested | B1, K1 |
| 30 | Customizable skills tracker. | Fully implemented and tested | B1, K1 |
| 31 | Target roles and dream companies. | Fully implemented and tested | B1, K1 |
| 32 | Career research collections. | Fully implemented and tested | B1, K1 |
| 33 | Courses and certifications. | Fully implemented and tested | B1, K1 |
| 34 | Portfolio project management. | Fully implemented and tested | B1, K1 |
| 35 | Professional accomplishment archive. | Fully implemented and tested | B1, K1 |
| 36 | CV preparation. | Fully implemented and tested | B1, K1 |
| 37 | Internship and job application tracking. | Fully implemented and tested | B1, K1 |
| 38 | Networking and mentor tracking. | Fully implemented and tested | B1, K1 |
| 39 | Interview preparation and interview notes. | Fully implemented and tested | B1, K1 |
| 40 | Career-specific learning roadmaps. | Fully implemented and tested | B1, K1 |
| 41 | Goal-aware next-action suggestions. | Fully implemented and tested | B1 |
| 43 | My personal ambition is to work at Apple within five years. I want to be able to enter this ambition and develop a detailed, realistic plan connecting it to my yearly objectives, skills, portfolio, projects and everyday activities. | Implemented but unverified | B1 |
| 45 | However, this must remain customizable for every user. | Fully implemented and tested | B1, K1 |
| 47 | Do not hardcode a specific professional role or assume that everyone shares my ambitions. | Fully implemented and tested | B1, K1 |

### 2. Complete the productivity and planning system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 51 | The current task management, calendar and focus timer are a foundation, not the finished productivity system. | Direction, not a feature | None |
| 55 | Subtasks. | Fully implemented and tested | B3, K1 |
| 56 | Recurring tasks. | Fully implemented and tested | B2 |
| 57 | Task priorities and statuses. | Fully implemented and tested | B3, K1 |
| 58 | Estimated and actual task duration. | Fully implemented and tested | B3, K1 |
| 59 | Energy requirements. | Fully implemented and tested | B3, K1 |
| 60 | Task dependencies. | Fully implemented and tested | B2 |
| 61 | Structured daily, weekly and monthly planning. | Fully implemented and tested | B2, K1 |
| 62 | Advanced time blocking. | Fully implemented and tested | B2 |
| 63 | Drag-and-drop scheduling with accessible alternatives. | Fully implemented and tested | B2, K1 |
| 64 | Eisenhower matrix. | Fully implemented and tested | B3, K1 |
| 65 | Ideal week planner. | Fully implemented and tested | B2, K1 |
| 66 | Time auditing. | Fully implemented and tested | B3, K1 |
| 67 | Task batching. | Fully implemented and tested | B3, K1 |
| 68 | Procrastination support. | Fully implemented and tested | B5, K1, K7 |
| 69 | Universal task and idea inbox. | Fully implemented and tested | B3, K1 |
| 70 | Kanban boards. | Fully implemented and tested | B3, K1 |
| 71 | Project timelines. | Fully implemented and tested | B2, K1 |
| 72 | Customizable focus intervals. | Fully implemented and tested | B4, K7 |
| 73 | Focus sessions that continue when navigating between application pages. | Fully implemented and tested | B4, T2 |
| 74 | Optional distraction logs. | Fully implemented and tested | B4, K7 |
| 75 | Focus-session summaries. | Fully implemented and tested | B4, K7 |
| 76 | Productivity graphs and historical patterns. | Fully implemented and tested | F1, K7 |
| 77 | Planned versus actual time comparisons. | Fully implemented and tested | F1, K7 |
| 78 | Calendar synchronization with authorized external services. | Partially implemented | A8, K15: two-way with a real CalDAV server on this computer; iCloud and Fastmail were not tried, and Google needs developer access |
| 79 | Conflict detection and resolution. | Fully implemented and tested | B2 |
| 81 | Create a genuine Help Me Get Started feature. | Fully implemented and tested | B5, K1, K7 |
| 83 | When someone feels overwhelmed, help them identify the obstacle, break their task into smaller actions and begin one manageable focus session. | Fully implemented and tested | B5, K1, K7 |
| 85 | I want this application to help me decide what to do, not simply show me a list of things I have to do. | Fully implemented and tested | B5, K1, K7 |

### 3. Implement the complete personal encyclopedia

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 89 | This is one of the most important missing systems. | Direction, not a feature | None |
| 91 | Create a dedicated Who I Am space that allows users to understand and document themselves over time. | Fully implemented and tested | C1, K1 |
| 95 | Personal values. | Fully implemented and tested | C1, K1 |
| 96 | Personality. | Fully implemented and tested | C1, K1 |
| 97 | Preferences. | Fully implemented and tested | C1, K1 |
| 98 | Strengths. | Fully implemented and tested | C1, K1 |
| 99 | Challenges. | Fully implemented and tested | C1, K1 |
| 100 | Ambitions. | Fully implemented and tested | C1, K1 |
| 101 | Beliefs. | Fully implemented and tested | C1, K1 |
| 102 | Boundaries. | Fully implemented and tested | C1, K1 |
| 103 | Passions. | Fully implemented and tested | C1, K1 |
| 104 | Current life chapter. | Fully implemented and tested | C1, K1 |
| 105 | Ideal lifestyle. | Fully implemented and tested | C1, K1 |
| 106 | Personal philosophy. | Fully implemented and tested | C1, K1 |
| 107 | Things that energize me. | Fully implemented and tested | C1, K1 |
| 108 | Things that drain me. | Fully implemented and tested | C1, K1 |
| 109 | Things that make me happy. | Fully implemented and tested | C1, K1 |
| 110 | Things I am learning. | Fully implemented and tested | C1, K1 |
| 111 | Things I have changed my mind about. | Fully implemented and tested | C1, K1 |
| 112 | Lessons from previous experiences. | Fully implemented and tested | C1, K1 |
| 113 | Things I want to remember about myself. | Fully implemented and tested | C1, K1 |
| 115 | Preserve previous versions so users can observe their personal evolution. | Fully implemented and tested | C1 |
| 117 | Include a customizable Life Wheel covering career, education, finances, relationships, creativity, wellness, personal growth, rest, home and adventure. | Fully implemented and tested | C1, K1 |
| 119 | Allow users to create their own life areas. | Fully implemented and tested | C1, K1 |

### 4. Complete the journal and reflection systems

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 123 | Expand the current basic journal beyond plain text records. | Direction, not a feature | None |
| 127 | Rich-text journal editing. | Fully implemented and tested | C2, K2 |
| 128 | Embedded photographs. | Fully implemented and tested | C2, K2 |
| 129 | Voice notes. | Fully implemented and tested | C2, K2 |
| 130 | Attachments. | Fully implemented and tested | C2, K2 |
| 131 | Tags and favorites. | Fully implemented and tested | C2, K2 |
| 132 | Morning journaling. | Fully implemented and tested | C2, K2 |
| 133 | Evening journaling. | Fully implemented and tested | C2, K2 |
| 134 | Gratitude journal. | Fully implemented and tested | C2, K2 |
| 135 | Dream journal. | Fully implemented and tested | C2, K2 |
| 136 | Emotional reflections. | Fully implemented and tested | C2, K2 |
| 137 | Brain dumps. | Fully implemented and tested | C2, K2 |
| 138 | Private letters. | Fully implemented and tested | C2, K2 |
| 139 | Future-self journaling. | Fully implemented and tested | C2, K2 |
| 140 | Letters scheduled to open on future dates. | Fully implemented and tested | C2, K2 |
| 141 | Annual time capsules. | Fully implemented and tested | C2, K2 |
| 142 | Searchable journal history. | Fully implemented and tested | C2, K2 |
| 143 | Calendar-based journal browsing. | Fully implemented and tested | C2, K2 |
| 144 | Year-in-pixels mood tracking. | Fully implemented and tested | C2, K2 |
| 145 | Quarterly reflections. | Fully implemented and tested | C2, K2 |
| 146 | Annual reflections. | Fully implemented and tested | C2, K2 |
| 147 | Birthday reflections. | Fully implemented and tested | C2, K2 |
| 148 | Goal and project completion reflections. | Fully implemented and tested | C2, K2 |
| 150 | Allow importing historical journal entries and documents. | Fully implemented and tested | G1, K8 |
| 152 | Keep journaling optional and free-form. Do not force users to complete prompts or write a minimum amount. | Fully implemented and tested | C2, K2 |

### 5. Implement the genuinely intelligent companion

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 156 | The current mascot is not yet the intelligent, personalized companion I originally requested. | Direction, not a feature | None |
| 158 | Current limitations include temporary conversations, no persistent personal memory, no awareness of saved workspace records and an unverified external AI connection. | Direction, not a feature | None |
| 160 | Expand this into a proper companion system. | Fully implemented and tested | C3, K7 |
| 166 | Persistent conversation history, with user-controlled retention. | Fully implemented and tested | C3, K7 |
| 167 | Transparent, editable AI memory. | Fully implemented and tested | C3, K7 |
| 168 | User-approved personal facts and preferences. | Fully implemented and tested | C3, K7 |
| 169 | Awareness of selected goals. | Fully implemented and tested | C3, K7 |
| 170 | Awareness of selected tasks and schedules. | Fully implemented and tested | C3, K7 |
| 171 | Awareness of routines. | Fully implemented and tested | C3, K7 |
| 172 | Optional awareness of journal entries and wellness records. | Fully implemented and tested | C3, K7 |
| 173 | Granular permissions controlling which information the companion can access. | Fully implemented and tested | C3 |
| 174 | The ability to inspect, correct and delete remembered information. | Fully implemented and tested | C3, K7 |
| 176 | The companion should only access records with explicit permission. | Fully implemented and tested | C3 |
| 182 | Help plan the day. | Fully implemented and tested | C3 |
| 183 | Suggest realistic schedules. | Fully implemented and tested | C3 |
| 184 | Identify relevant next steps. | Fully implemented and tested | C3 |
| 185 | Discuss career ambitions. | Fully implemented and tested | C3, K7 |
| 186 | Help with overwhelming tasks. | Fully implemented and tested | C3, K7 |
| 187 | Break projects into smaller actions. | Fully implemented and tested | C3, K7 |
| 188 | Review goal progress. | Fully implemented and tested | C3, K7 |
| 189 | Help rebuild routines. | Fully implemented and tested | C3, K7 |
| 190 | Offer personalized accountability. | Fully implemented and tested | C3, K7 |
| 191 | Suggest reflection prompts. | Fully implemented and tested | C3, K7 |
| 192 | Explain patterns using actual records. | Fully implemented and tested | C3, K7 |
| 193 | Create proposed tasks, events, goals and logs. | Fully implemented and tested | C3 |
| 194 | Retrieve relevant saved information. | Fully implemented and tested | C3, K7 |
| 195 | Prepare weekly and monthly reviews. | Fully implemented and tested | C3, K7 |
| 201 | I drank two glasses of water. | Fully implemented and tested | S1, K7 |
| 202 | I spent €14.50 on lunch. | Fully implemented and tested | S1, K7 |
| 203 | I finished reading a book. | Fully implemented and tested | S1, K7 |
| 204 | I watched a movie yesterday. | Fully implemented and tested | S1, K7 |
| 205 | Schedule two hours for studying on Thursday. | Fully implemented and tested | S1 |
| 206 | I feel overwhelmed and need help organizing my week. | Fully implemented and tested | C3, K7 |
| 207 | What should I do today to get closer to my five-year goal? | Fully implemented and tested | C3, K7 |
| 209 | Convert these into proposed structured actions. | Fully implemented and tested | C3, K7 |
| 211 | Show an editable preview, require appropriate confirmation and provide undo. | Fully implemented and tested | C3, K7 |
| 213 | Do not allow the AI to silently delete records, change financial data or rearrange consequential commitments. | Fully implemented and tested | C3 |
| 219 | Multiple original mascot choices. | Fully implemented and tested | E6, K11 |
| 220 | Custom names. | Fully implemented and tested | E6, K5 |
| 221 | Different personality styles. | Fully implemented and tested | E6, K5 |
| 222 | More animations. | Fully implemented and tested | E6, K11 |
| 223 | Reading. | Fully implemented and tested | E6, K11 |
| 224 | Studying. | Fully implemented and tested | E6, K11 |
| 225 | Sleeping. | Fully implemented and tested | E6, K11 |
| 226 | Typing. | Fully implemented and tested | E6, K11 |
| 227 | Celebrating. | Fully implemented and tested | E6, K11 |
| 228 | Drinking tea. | Fully implemented and tested | E6, K11 |
| 229 | Watering plants. | Fully implemented and tested | E6, K11 |
| 230 | Keeping the user company during focus sessions. | Implemented but unverified | E6 |
| 232 | Create a customizable miniature digital room with furniture, plants, books, posters and decorations. | Fully implemented and tested | E6, K6 |
| 234 | Never punish users through the mascot for missing habits or not opening the application. | Fully implemented and tested | E6, P1 |
| 236 | The companion should support personal organization and reflection without claiming to be a therapist, doctor or substitute for human relationships. | Fully implemented and tested | C3 |

### 6. Implement personal insights that help me understand my life

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 240 | The current statistics are mostly counts and totals. | Direction, not a feature | None |
| 242 | I want meaningful, personalized insights based on actual user records. | Fully implemented and tested | C4, K7 |
| 246 | Productivity patterns. | Fully implemented and tested | C4, P1 |
| 247 | Focus sessions. | Fully implemented and tested | C4, P1 |
| 248 | Task postponement. | Fully implemented and tested | C4, P1 |
| 249 | Mood. | Fully implemented and tested | C4, P1 |
| 250 | Sleep. | Fully implemented and tested | C4, P1 |
| 251 | Energy. | Fully implemented and tested | C4, P1 |
| 252 | Habits. | Fully implemented and tested | C4, P1 |
| 253 | Hobbies. | Fully implemented and tested | C4, P1 |
| 254 | Goal progress. | Fully implemented and tested | C4, P1 |
| 255 | Time allocation. | Implemented but unverified | C4 |
| 256 | Work and rest balance. | Fully implemented and tested | C4, P1 |
| 260 | Tasks without a clearly defined next step are frequently postponed. | Fully implemented and tested | C4, P1 |
| 261 | You tend to report higher energy after certain activities. | Fully implemented and tested | C4, P1 |
| 262 | You have consistently made progress toward a particular career skill. | Fully implemented and tested | C4, P1 |
| 263 | Your weekends appear more enjoyable when you make time for hobbies. | Fully implemented and tested | C4, P1 |
| 265 | Show the records supporting observations. | Fully implemented and tested | C4 |
| 267 | Clearly distinguish data from interpretations. | Fully implemented and tested | C4 |
| 269 | Never fabricate observations, diagnose conditions or treat correlations as proven causes. | Fully implemented and tested | C4 |
| 271 | Allow users to dismiss and correct insights. | Fully implemented and tested | C4, K7 |

### 7. Complete the vision board and manifestation workspace

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 275 | Preserve the existing functional vision board and expand it. | Fully implemented and tested | E3, K6 |
| 279 | Original stickers. | Fully implemented and tested | E3, K6 |
| 280 | Decorative elements. | Fully implemented and tested | E3, K6 |
| 281 | Custom frames. | Fully implemented and tested | E3, K6 |
| 282 | Free-form collage creation. | Fully implemented and tested | E3, K6 |
| 283 | More flexible image arrangement. | Fully implemented and tested | E3, K6 |
| 284 | Handwritten notes. | Fully implemented and tested | E3, K6 |
| 285 | Background customization. | Fully implemented and tested | E3, K6 |
| 286 | Collage templates. | Fully implemented and tested | E3, K6 |
| 287 | Direct image export. | Fully implemented and tested | E3, K6 |
| 288 | Goal-linked visual elements. | Fully implemented and tested | E3, K6 |
| 289 | Dedicated annual and five-year board templates. | Fully implemented and tested | E3, K6 |
| 293 | Affirmation collections. | Fully implemented and tested | B1, K1 |
| 294 | Gratitude. | Fully implemented and tested | B1, K1 |
| 295 | Future-self scripting. | Fully implemented and tested | B1, K1 |
| 296 | Visualization prompts. | Fully implemented and tested | B1, K1 |
| 297 | Personal intentions. | Fully implemented and tested | B1, K1 |
| 298 | Evidence of progress. | Fully implemented and tested | B1, K1 |
| 299 | Constructive reframing. | Fully implemented and tested | B1, K1 |
| 300 | Practical next steps connected to manifestations. | Fully implemented and tested | B1, K1 |
| 302 | Manifestation should remain a motivational and reflective practice associated with action. | Direction, not a feature | None |

### 8. Complete the wellness system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 306 | Expand the basic logs into genuinely structured wellness tools. | Direction, not a feature | None |
| 310 | Custom serving sizes. | Fully implemented and tested | D1, K2 |
| 311 | Milliliters and other appropriate units. | Fully implemented and tested | D1, K2 |
| 312 | Individual water entries. | Fully implemented and tested | D1, K2 |
| 313 | Historical graphs. | Fully implemented and tested | D1, K2 |
| 314 | Configurable reminders. | Fully implemented and tested | A7 |
| 318 | Bedtime. | Fully implemented and tested | D1, K2 |
| 319 | Wake-up time. | Fully implemented and tested | D1, K2 |
| 320 | Sleep duration. | Fully implemented and tested | D1, K2 |
| 321 | Sleep quality. | Fully implemented and tested | D1, K2 |
| 322 | Naps. | Fully implemented and tested | D1, K2 |
| 323 | Morning energy. | Fully implemented and tested | D1, K2 |
| 324 | Historical patterns. | Fully implemented and tested | D1, K2 |
| 325 | Authorized device integration where supported. | Partially implemented | A9, K15: a phone can send readings to a private address; no phone has tried it |
| 329 | Custom frequencies. | Fully implemented and tested | D1, K2 |
| 330 | Weekly habits. | Fully implemented and tested | D1, K2 |
| 331 | Quantity-based habits. | Fully implemented and tested | D1, K2 |
| 332 | Duration-based habits. | Fully implemented and tested | D1, K2 |
| 333 | Flexible targets. | Fully implemented and tested | D1, K2 |
| 334 | Rest days. | Fully implemented and tested | D1 |
| 335 | Skip days. | Fully implemented and tested | D1 |
| 336 | Habit heatmaps. | Fully implemented and tested | D1, K2 |
| 337 | Custom routines. | Fully implemented and tested | D1, K2 |
| 338 | Meaningful consistency statistics. | Fully implemented and tested | D1 |
| 342 | Optional menstrual cycle tracking. | Fully implemented and tested | D1, K2, K11 |
| 343 | Personal health notes. | Fully implemented and tested | D1, K11 |
| 344 | Self-care routines. | Fully implemented and tested | D1, K2 |
| 345 | Meditation timers. | Fully implemented and tested | D1, K2 |
| 346 | Breathing exercises. | Fully implemented and tested | D1, K2 |
| 347 | Digital wellbeing. | Implemented but unverified | D1 |
| 348 | Screen-time records. | Fully implemented and tested | D1, K11 |
| 349 | Appointment reminders. | Fully implemented and tested | A7, K5, K11 |
| 351 | Keep all sensitive data private and optional. | Fully implemented and tested | C3 |
| 353 | Do not invent health data, provide unsafe recommendations or turn wellness into a punitive scoring system. | Direction, not a feature | None |

### 9. Complete the workout planner

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 357 | Do not store all exercise information inside a single generic notes field. | Fully implemented and tested | D1, K2 |
| 361 | Workout routines. | Fully implemented and tested | D1, K2 |
| 362 | Weekly training plans. | Fully implemented and tested | D1, K2 |
| 363 | Exercise library. | Fully implemented and tested | D1, K2 |
| 364 | Individual exercises. | Fully implemented and tested | D1, K2 |
| 365 | Sets. | Fully implemented and tested | D1, K2 |
| 366 | Repetitions. | Fully implemented and tested | D1, K2 |
| 367 | Weights. | Fully implemented and tested | D1, K2 |
| 368 | Duration. | Fully implemented and tested | D1, K2 |
| 369 | Personal records. | Fully implemented and tested | D1 |
| 370 | Exercise history. | Fully implemented and tested | D1, K2 |
| 371 | Rest timers. | Fully implemented and tested | D1, K2 |
| 372 | Workout timers. | Fully implemented and tested | D1, K2 |
| 373 | Recovery days. | Fully implemented and tested | D1, K2 |
| 374 | Workout progress comparisons. | Fully implemented and tested | D1, K2 |
| 375 | Custom exercise creation. | Fully implemented and tested | D1, K2 |
| 376 | Importing existing workout plans. | Fully implemented and tested | G1, K8 |
| 378 | Connect workouts with the planner, wellness statistics, habits and challenges. | Fully implemented and tested | D1 |

### 10. Complete meal planning

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 384 | Visual weekly meal calendar. | Fully implemented and tested | D1, K2 |
| 385 | Breakfast, lunch, dinner and snacks. | Fully implemented and tested | D1, K2 |
| 386 | Recipe collection. | Fully implemented and tested | D1, K2 |
| 387 | Recipe ingredients. | Fully implemented and tested | D1, K2 |
| 388 | Preparation instructions. | Fully implemented and tested | D1, K2 |
| 389 | Serving information. | Fully implemented and tested | D1, K2 |
| 390 | Favorite meals. | Fully implemented and tested | D1, K2 |
| 391 | Recipe imports. | Fully implemented and tested | D1, K11 |
| 392 | Grocery list generation. | Fully implemented and tested | D1 |
| 393 | Pantry inventory. | Fully implemented and tested | D1, K2 |
| 394 | Meal preparation schedules. | Fully implemented and tested | D1, K2 |
| 395 | Dietary preferences. | Fully implemented and tested | D1, K2 |
| 396 | Allergy information. | Fully implemented and tested | D1, K2 |
| 397 | Meal-related notes. | Fully implemented and tested | D1, K2 |
| 398 | Connection to shopping budgets. | Fully implemented and tested | D1 |
| 400 | Focus on nourishment, convenience, enjoyment and sustainable routines. | Direction, not a feature | None |
| 402 | Do not make restrictive calorie tracking or weight-loss goals mandatory. | Direction, not a feature | None |

### 11. Complete budgeting and financial management

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 406 | Preserve the existing ledger and expand it. | Fully implemented and tested | D2, K2 |
| 410 | Individual financial accounts. | Fully implemented and tested | D2, K2 |
| 411 | Correct internal transfer handling. | Fully implemented and tested | D2 |
| 412 | Recurring income. | Fully implemented and tested | D2, K2 |
| 413 | Recurring expenses. | Fully implemented and tested | D2, K2 |
| 414 | Subscription tracking. | Fully implemented and tested | D2, K2 |
| 415 | Bill tracking. | Fully implemented and tested | D2, K2 |
| 416 | Payment reminders. | Fully implemented and tested | A7, K5, K11 |
| 417 | Fixed and variable expense categories. | Fully implemented and tested | D2, K2 |
| 418 | Budget rollover. | Fully implemented and tested | D2 |
| 419 | Savings contribution history. | Fully implemented and tested | D2, K2 |
| 420 | Visual savings jars. | Fully implemented and tested | D2, K2 |
| 421 | Wishlist and planned purchases. | Fully implemented and tested | D2, K2 |
| 422 | Debt tracking. | Fully implemented and tested | D2, K2 |
| 423 | Repayment tracking. | Fully implemented and tested | D2, K2 |
| 424 | Net-worth overview based on user-entered records. | Fully implemented and tested | D2 |
| 425 | Receipt management. | Fully implemented and tested | D2, K11 |
| 426 | Annual financial summaries. | Fully implemented and tested | D2, K2 |
| 427 | More detailed spending graphs. | Fully implemented and tested | D2, K2 |
| 428 | Financial reflections. | Fully implemented and tested | D2, K2 |
| 429 | Import templates for supported bank statements. | Fully implemented and tested | G1 |
| 430 | Excel budget imports. | Fully implemented and tested | G1 |
| 431 | Optional authorized banking integrations in later phases. | Blocked by an external dependency or decision | X1 |
| 433 | Maintain accurate financial calculations and distinguish spending from transfers. | Fully implemented and tested | D2 |
| 435 | Do not request bank passwords or offer unqualified investment, tax or legal recommendations. | Implemented but unverified | D2 |

### 12. Complete books, film, television, music and culture

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 439 | The Library should become a visual, nostalgic personal media collection. | Direction, not a feature | None |
| 445 | Visual bookshelves. | Fully implemented and tested | E1, K3 |
| 446 | Authorized book cover retrieval. | Fully implemented and tested | E1, K12: Open Library was out of reach here, so Apple’s book catalog answered instead |
| 447 | Automatic metadata lookup where supported. | Fully implemented and tested | E1, K12: Open Library was out of reach here, so Apple’s book catalog answered instead |
| 448 | Page-based reading progress. | Fully implemented and tested | E1, K3 |
| 449 | Reading sessions. | Fully implemented and tested | E1, K3 |
| 450 | Reading goals. | Fully implemented and tested | E1 |
| 451 | Reading challenges. | Fully implemented and tested | E1 |
| 452 | Reading history and statistics. | Fully implemented and tested | E1, K3 |
| 453 | Favorite passage collections. | Fully implemented and tested | E1, K3 |
| 454 | Goodreads-specific import mapping. | Fully implemented and tested | G1 |
| 460 | Authorized movie posters. | Blocked by an external dependency or decision | E1, X1 |
| 461 | Metadata lookup. | Fully implemented and tested | V7 |
| 462 | Watchlists. | Fully implemented and tested | E1, K3 |
| 463 | Ratings and reviews. | Fully implemented and tested | E1, K3 |
| 464 | Rewatch history. | Fully implemented and tested | E1, K3 |
| 465 | Film challenges. | Fully implemented and tested | E1, K3 |
| 466 | Favorite genres. | Fully implemented and tested | E1, K3 |
| 467 | Director collections. | Fully implemented and tested | E1, K3 |
| 468 | Separate television series tracking. | Fully implemented and tested | E1, K3 |
| 469 | Season and episode tracking. | Fully implemented and tested | E1, K3 |
| 470 | Media statistics. | Fully implemented and tested | E1, K3 |
| 471 | Letterboxd-specific import mapping. | Fully implemented and tested | G1 |
| 477 | Favorite songs. | Fully implemented and tested | E1, K3 |
| 478 | Favorite artists. | Fully implemented and tested | E1, K3 |
| 479 | Album collections. | Fully implemented and tested | E1, K3 |
| 480 | Album reviews. | Fully implemented and tested | E1, K3 |
| 481 | Personal playlist links. | Fully implemented and tested | E1, K3 |
| 482 | Current listening obsessions. | Fully implemented and tested | E1, K3 |
| 483 | Concert memories. | Fully implemented and tested | E1, K3 |
| 484 | A retro cassette or CD-player-inspired interface for authorized playback or links to licensed music services. | Fully implemented and tested | E1, K3 |
| 486 | Do not create an unauthorized music streaming system. | Implemented but unverified | E1 |
| 492 | Essays. | Fully implemented and tested | E1, K3 |
| 493 | Articles. | Fully implemented and tested | E1, K3 |
| 494 | Podcasts. | Fully implemented and tested | E1, K3 |
| 495 | Documentaries. | Fully implemented and tested | E1, K3 |
| 496 | Philosophy. | Fully implemented and tested | E1, K3 |
| 497 | Art. | Fully implemented and tested | E1, K3 |
| 498 | Museums. | Fully implemented and tested | E1, K3 |
| 499 | Cultural events. | Fully implemented and tested | E1, K3 |
| 500 | Research. | Fully implemented and tested | E1, K3 |
| 501 | Interesting ideas. | Fully implemented and tested | E1, K3 |
| 502 | Personal commonplace book. | Fully implemented and tested | E1, K3 |
| 504 | Connect intellectual interests to journal entries, learning objectives and creative projects. | Fully implemented and tested | E1, K3 |

### 13. Complete hobbies and personal favorites

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 510 | Activities. | Fully implemented and tested | E1, K3 |
| 511 | Projects. | Fully implemented and tested | E1, K3 |
| 512 | Resources. | Fully implemented and tested | E1, K3 |
| 513 | Photographs. | Fully implemented and tested | E1, K3 |
| 514 | Notes. | Fully implemented and tested | E1, K3 |
| 515 | Optional goals. | Fully implemented and tested | E1, K3 |
| 516 | Progress. | Fully implemented and tested | E1, K3 |
| 517 | History. | Fully implemented and tested | E1, K3 |
| 519 | Expand My Favorites Right Now into a nostalgic personal homepage that archives previous favorites over time. | Implemented but unverified | E1 |
| 523 | Songs. | Fully implemented and tested | E1, K3 |
| 524 | Books. | Fully implemented and tested | E1, K3 |
| 525 | Movies. | Fully implemented and tested | E1, K3 |
| 526 | Albums. | Fully implemented and tested | E1, K3 |
| 527 | Food. | Fully implemented and tested | E1, K3 |
| 528 | Drinks. | Fully implemented and tested | E1, K3 |
| 529 | Outfits. | Removed on request, 1 January 2027 | E1, K3 |
| 530 | Places. | Fully implemented and tested | E1, K3 |
| 531 | Quotations. | Fully implemented and tested | E1, K3 |
| 532 | Games. | Fully implemented and tested | E1, K3 |
| 533 | Current interests. | Fully implemented and tested | E1, K3 |
| 534 | Aesthetics. | Fully implemented and tested | E1, K3 |
| 535 | Things to look forward to. | Fully implemented and tested | E1, K3 |
| 537 | Allow hobbies and favorites to exist entirely for enjoyment, without requiring productivity targets. | Fully implemented and tested | E1, K3 |

### 14. Complete the personal archive

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 543 | Visual memory galleries. | Fully implemented and tested | E2, K3, K11 |
| 544 | Video attachments. | Fully implemented and tested | E2, K3, K11 |
| 545 | Voice memories. | Fully implemented and tested | E2, K3, K11 |
| 546 | Photo collections. | Fully implemented and tested | E2, K3, K11 |
| 547 | Memory tags. | Fully implemented and tested | E2, K3, K11 |
| 548 | Optional locations and people. | Fully implemented and tested | E2, K3, K11 |
| 549 | Memory filtering. | Fully implemented and tested | E2, K3, K11 |
| 550 | Random memory retrieval. | Fully implemented and tested | E2, K3, K11 |
| 551 | On This Day functionality. | Fully implemented and tested | E2, K3, K11 |
| 552 | Memory resurfacing preferences. | Fully implemented and tested | E2, K3, K11 |
| 554 | Create a genuine interactive Memory Jar that fills with little illustrated notes as memories are saved. | Fully implemented and tested | E2, K3, K11 |
| 556 | Allow the user to retrieve random memories. | Fully implemented and tested | E2, K3, K11 |
| 562 | Uploaded photographs. | Fully implemented and tested | E3, K6 |
| 563 | Polaroid layouts. | Fully implemented and tested | E3, K6 |
| 564 | Captions. | Fully implemented and tested | E3, K6 |
| 565 | Stickers. | Fully implemented and tested | E3, K6 |
| 566 | Postcards. | Fully implemented and tested | E3, K6 |
| 567 | Ticket stubs. | Fully implemented and tested | E3, K6 |
| 568 | Scanned keepsakes. | Implemented but unverified | E3 |
| 569 | Decorative paper. | Fully implemented and tested | E3, K6 |
| 570 | Dragging and resizing. | Fully implemented and tested | E3, K6 |
| 571 | Custom pages. | Fully implemented and tested | E3, K6 |
| 572 | Image and PDF export. | Fully implemented and tested | E3, K6 |
| 576 | Transform the current grouped yearly records into a beautifully designed personal yearbook. | Implemented but unverified | E2 |
| 580 | Best memories. | Fully implemented and tested | E2, K3, K11 |
| 581 | Favorite photographs. | Fully implemented and tested | E2, K3, K11 |
| 582 | Achievements. | Fully implemented and tested | E2, K3, K11 |
| 583 | Goals. | Fully implemented and tested | E2, K3, K11 |
| 584 | Trips. | Fully implemented and tested | E2, K3, K11 |
| 585 | Books. | Fully implemented and tested | E2, K3, K11 |
| 586 | Movies. | Fully implemented and tested | E2, K3, K11 |
| 587 | Favorite music. | Fully implemented and tested | E2, K3, K11 |
| 588 | Hobbies. | Fully implemented and tested | E2, K3, K11 |
| 589 | Personal discoveries. | Fully implemented and tested | E2, K3, K11 |
| 590 | Meaningful changes. | Fully implemented and tested | E2, K3, K11 |
| 591 | A letter to the next year's self. | Fully implemented and tested | E2, K3, K11 |
| 593 | Make the yearbook editable and exportable as a personal magazine or photo album. | Fully implemented and tested | E2, T2 |
| 595 | Use only real user records. | Fully implemented and tested | E2 |

### 15. Complete the photobooth

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 599 | Preserve the functioning camera and photo-strip generation. | Fully implemented and tested | E4, T2 |
| 601 | Compare the interface against the attached blue-and-cream photobooth mockup. | Blocked by an external dependency or decision | X2 |
| 605 | Four-photo sequences. | Fully implemented and tested | E4, T2 |
| 606 | Adjustable countdown. | Fully implemented and tested | E4, T2 |
| 607 | Retakes. | Fully implemented and tested | E4, K6 |
| 608 | Single-photo mode. | Fully implemented and tested | E4, K6 |
| 609 | Additional film filters. | Fully implemented and tested | E4, K6 |
| 610 | Original stickers. | Fully implemented and tested | E4, K6 |
| 611 | Customizable frames. | Fully implemented and tested | E4, K6 |
| 612 | Captions. | Fully implemented and tested | E4, K6 |
| 613 | Date stamps. | Fully implemented and tested | E4, K6 |
| 614 | High-resolution exports. | Fully implemented and tested | E4, K6 |
| 615 | Two-inch by six-inch strip layouts. | Fully implemented and tested | E4, K6 |
| 616 | Four-inch by six-inch layouts containing two strips. | Fully implemented and tested | E4, K6 |
| 617 | Print-ready PDF generation. | Fully implemented and tested | E4, K6 |
| 619 | Most importantly, implement the original animated pastel-blue and cream pixel-art printer. | Fully implemented and tested | E4, T2 |
| 621 | After a photobooth sequence, the photograph strip should gradually emerge from the printer slot. | Fully implemented and tested | E4, T2 |
| 623 | I want a delightful digital printing experience, not simply a generated image appearing on screen. | Direction, not a feature | None |
| 625 | Allow users to import existing photographs and turn them into strips. | Fully implemented and tested | E4, K6 |
| 627 | Connect strips to the Archive, Journal and Scrapbook. | Fully implemented and tested | E4, T2 |
| 629 | Provide actual printing using the device's available print dialogue, while clearly distinguishing the digital animation from physical printing. | Fully implemented and tested | E4, K16: printed pages were drawn as PDF; no paper was used |

### 16. Complete travel and experiences

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 633 | Expand basic trip records into a comprehensive travel planner. | Fully implemented and tested | E2, K3, K11 |
| 637 | Travel wishlist. | Fully implemented and tested | E2, K3, K11 |
| 638 | Upcoming trips. | Fully implemented and tested | E2, K3, K11 |
| 639 | Past trips. | Fully implemented and tested | E2, K3, K11 |
| 640 | Itinerary builder. | Fully implemented and tested | E2, K3, K11 |
| 641 | Packing checklist. | Fully implemented and tested | E2, K3, K11 |
| 642 | Reservation organization. | Fully implemented and tested | E2, K3, K11 |
| 643 | Restaurant collections. | Fully implemented and tested | E2, K3, K11 |
| 644 | Attractions. | Fully implemented and tested | E2, K3, K11 |
| 645 | Museums. | Fully implemented and tested | E2, K3, K11 |
| 646 | Saved maps and links. | Fully implemented and tested | E2, K3, K11 |
| 647 | Trip photo galleries. | Fully implemented and tested | E2, K3, K11 |
| 648 | Travel journaling. | Fully implemented and tested | E2, K3, K11 |
| 649 | Souvenir collections. | Fully implemented and tested | E2, K3, K11 |
| 650 | Trip reflections. | Fully implemented and tested | E2, K3, K11 |
| 651 | Country and city tracker. | Fully implemented and tested | E2, K3, K11 |
| 652 | Optional visited-place maps. | Fully implemented and tested | E2, T2 |
| 653 | Structured itinerary imports. | Fully implemented and tested | G1 |
| 655 | Connect all trip-related tasks, expenses, events and memories to their shared trip record. | Fully implemented and tested | E2, K3, K11 |

### 17. Complete The Gazette

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 659 | Expand the current BBC World and New Yorker headlines into a customizable personal newspaper. | Fully implemented and tested | E5, K3 |
| 663 | Additional reputable, authorized news sources. | Fully implemented and tested | E5, K3, K12 |
| 664 | User-defined RSS feeds. | Fully implemented and tested | E5 |
| 665 | Separate news categories. | Fully implemented and tested | E5, K3, K12 |
| 666 | Technology. | Fully implemented and tested | E5, K3, K12 |
| 667 | Science. | Fully implemented and tested | E5, K3, K12 |
| 668 | Business. | Fully implemented and tested | E5, K3, K12 |
| 669 | World news. | Fully implemented and tested | E5, K3, K12 |
| 670 | Local news. | Fully implemented and tested | E5, K3, K12 |
| 671 | Arts. | Fully implemented and tested | E5, K3, K12 |
| 672 | Literature. | Fully implemented and tested | E5, K3, K12 |
| 673 | Culture. | Fully implemented and tested | E5, K3, K12 |
| 674 | Cinema. | Fully implemented and tested | E5, K3, K12 |
| 675 | Design. | Fully implemented and tested | E5, K3, K12 |
| 676 | Career-related industry news. | Fully implemented and tested | E5, K3, K12 |
| 677 | Custom interest topics. | Fully implemented and tested | E5, K3, K12 |
| 678 | Topic filtering. | Fully implemented and tested | E5, K3 |
| 679 | Muting unwanted subjects. | Fully implemented and tested | E5 |
| 680 | Duplicate-story grouping. | Fully implemented and tested | E5 |
| 681 | Properly attributed summaries. | Implemented but unverified | E5 |
| 682 | Saved article collections. | Implemented but unverified | E5 |
| 683 | Personal annotations. | Fully implemented and tested | E5, K3 |
| 684 | Reading history. | Fully implemented and tested | E5, K3 |
| 685 | Last-updated timestamps. | Fully implemented and tested | E5, K3 |
| 689 | Selected headlines. | Fully implemented and tested | E5, K3 |
| 690 | Today's calendar. | Fully implemented and tested | E5, K3 |
| 691 | Main priorities. | Fully implemented and tested | E5, K3 |
| 692 | A relevant article. | Implemented but unverified | E5 |
| 693 | A cultural discovery. | Implemented but unverified | E5 |
| 694 | Optional weather. | Fully implemented and tested | E5, K12 |
| 695 | A companion message. | Implemented but unverified | E5 |
| 697 | Allow people with subscriptions, including The New Yorker, to open authorized content directly on the publisher's website. | Fully implemented and tested | E5, K3 |
| 699 | Never bypass paywalls. | Implemented but unverified | E5 |

### 18. Complete education and skills development

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 705 | Subjects. | Fully implemented and tested | B6, K3 |
| 706 | Courses. | Fully implemented and tested | B6, K3 |
| 707 | Assignments. | Fully implemented and tested | B6, K3 |
| 708 | Exams. | Fully implemented and tested | B6, K3 |
| 709 | Study schedules. | Fully implemented and tested | B6, K3 |
| 710 | Research notes. | Fully implemented and tested | B6, K3 |
| 711 | Resources. | Fully implemented and tested | B6, K3 |
| 712 | Flashcards. | Fully implemented and tested | B6, K3 |
| 713 | Vocabulary collections. | Fully implemented and tested | B6, K3 |
| 714 | Active recall. | Fully implemented and tested | B6, K3 |
| 715 | Certifications. | Fully implemented and tested | B6, K3 |
| 716 | Language learning. | Fully implemented and tested | B6, K3 |
| 717 | Skills tracking. | Fully implemented and tested | B6, K3 |
| 718 | Academic objectives. | Fully implemented and tested | B6, K3 |
| 719 | Learning progress. | Fully implemented and tested | B6, K3 |
| 721 | Connect educational records to career goals, projects, tasks and focus sessions. | Fully implemented and tested | B6, K3 |
| 723 | Support importing course plans and study documents. | Fully implemented and tested | G1, K8 |

### 19. Complete life administration

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 729 | Important dates. | Fully implemented and tested | D3, K3 |
| 730 | Contacts. | Fully implemented and tested | D3, K3 |
| 731 | Gift ideas. | Fully implemented and tested | D3, K3 |
| 732 | Birthdays. | Fully implemented and tested | D3, K3 |
| 733 | Relationship reminders. | Fully implemented and tested | D3, K3 |
| 734 | Home organization. | Fully implemented and tested | D3, K3 |
| 735 | Cleaning schedules. | Fully implemented and tested | D3, K3 |
| 736 | Shopping lists. | Fully implemented and tested | D3, K3 |
| 737 | Wardrobe. | Removed on request, 1 January 2027 | D3, K3 |
| 738 | Outfit planning. | Fully implemented and tested | D3, K3 |
| 739 | Personal inventories. | Fully implemented and tested | D3, K3 |
| 740 | Appointments. | Fully implemented and tested | D3, K3 |
| 741 | Document organization. | Fully implemented and tested | D3, K3 |
| 742 | Bookmarks. | Fully implemented and tested | D3, K3 |
| 743 | Decision journal. | Fully implemented and tested | D3, K3 |
| 744 | Bucket lists. | Fully implemented and tested | D3, K3 |
| 745 | Idea collections. | Fully implemented and tested | D3, K3 |
| 746 | Personal resources. | Fully implemented and tested | D3, K3 |
| 748 | Preserve the existing custom tracker creator and expand its available field types and views where necessary. | Fully implemented and tested | D4 |
| 750 | Users should be able to create new collections without requiring additional development. | Fully implemented and tested | D4 |

### 20. Complete the Falling Forward system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 754 | Build a comprehensive reset experience rather than a single guided-chat button. | Fully implemented and tested | B5, K1, K7 |
| 758 | Restart today. | Fully implemented and tested | B5, K1, K7 |
| 759 | Review unfinished tasks. | Fully implemented and tested | B5, K1, K7 |
| 760 | Select tasks to reschedule. | Fully implemented and tested | B5 |
| 761 | Archive irrelevant commitments. | Fully implemented and tested | B5 |
| 762 | Create a manageable day. | Fully implemented and tested | B5, K1, K7 |
| 763 | Select an essential action. | Fully implemented and tested | B5, K1, K7 |
| 764 | Select a future-oriented action. | Fully implemented and tested | B5, K1, K7 |
| 765 | Select an enjoyable or restorative action. | Fully implemented and tested | B5, K1, K7 |
| 766 | Optional reflection. | Fully implemented and tested | B5, K1, K7 |
| 767 | Rebuild a realistic routine. | Fully implemented and tested | B5, K1, K7 |
| 771 | Sunday reset. | Fully implemented and tested | B5, K1, K7 |
| 772 | Monthly reset. | Fully implemented and tested | B5, K1, K7 |
| 773 | Annual reset. | Fully implemented and tested | B5, K1, K7 |
| 774 | Study reset. | Fully implemented and tested | B5, K1, K7 |
| 775 | Career reset. | Fully implemented and tested | B5, K1, K7 |
| 776 | Financial reset. | Fully implemented and tested | B5, K1, K7 |
| 777 | Home reset. | Fully implemented and tested | B5, K1, K7 |
| 778 | Custom resets. | Fully implemented and tested | B5, K1, K7 |
| 780 | Never erase historical records or penalize people for interrupted routines. | Fully implemented and tested | B5 |
| 782 | This is central to the application's philosophy. | Direction, not a feature | None |

### 21. Complete statistics and reporting

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 786 | Expand the existing statistics beyond simple activity counts. | Fully implemented and tested | F1, K7 |
| 790 | Time allocation. | Fully implemented and tested | F1, K7 |
| 791 | Productivity patterns. | Fully implemented and tested | F1, K7 |
| 792 | Goal progress. | Fully implemented and tested | F1, B1, K7 |
| 793 | Skills development. | Fully implemented and tested | F1, B1, K7 |
| 794 | Planned versus actual duration. | Fully implemented and tested | F1, K7 |
| 795 | Habit consistency. | Fully implemented and tested | F1, K7 |
| 796 | Mood and energy. | Fully implemented and tested | F1, K7 |
| 797 | Sleep. | Fully implemented and tested | F1, K7 |
| 798 | Workouts. | Fully implemented and tested | F1, K7 |
| 799 | Meals. | Fully implemented and tested | F1, K7 |
| 800 | Spending by category. | Fully implemented and tested | F1, K7 |
| 801 | Budget comparisons. | Fully implemented and tested | D2, K2 |
| 802 | Savings. | Fully implemented and tested | F1, K7 |
| 803 | Reading. | Fully implemented and tested | F1, K7 |
| 804 | Movies. | Fully implemented and tested | F1, K7 |
| 805 | Hobbies. | Fully implemented and tested | F1, K7 |
| 806 | Travel. | Fully implemented and tested | F1, K7 |
| 807 | Memories. | Fully implemented and tested | F1, K7 |
| 808 | Annual personal growth. | Fully implemented and tested | F1, E2, T2 |
| 810 | Support appropriate daily, weekly, monthly, quarterly, yearly and all-time filters. | Fully implemented and tested | F1, K7 |
| 812 | Keep missing data distinct from zero. | Fully implemented and tested | F1 |
| 814 | Do not assign users a universal life score. | Direction, not a feature | None |

### 22. Complete universal imports and exports

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 818 | This is particularly important. | Direction, not a feature | None |
| 820 | The current implementation supports certain structured imports and private attachments. However, uploading a file as an attachment is not the same as extracting and organizing its contents. | Direction, not a feature | None |
| 824 | Excel spreadsheets. | Fully implemented and tested | G1 |
| 825 | PDFs. | Fully implemented and tested | G1, K8 |
| 826 | Word documents. | Fully implemented and tested | G1 |
| 827 | Structured text. | Fully implemented and tested | G1 |
| 828 | Images. | Fully implemented and tested | G1, K8 |
| 829 | Supported JSON exports. | Fully implemented and tested | G1 |
| 830 | Calendar files. | Fully implemented and tested | G1 |
| 831 | Specialized Goodreads mappings. | Fully implemented and tested | G1 |
| 832 | Specialized Letterboxd mappings. | Fully implemented and tested | G1 |
| 833 | Existing goals. | Fully implemented and tested | G1 |
| 834 | Five-year plans. | Fully implemented and tested | G1 |
| 835 | Meal plans. | Fully implemented and tested | G1, K8 |
| 836 | Recipes. | Fully implemented and tested | G1 |
| 837 | Workout plans. | Fully implemented and tested | G1, K8 |
| 838 | Bank statements. | Fully implemented and tested | G1 |
| 839 | Journal entries. | Fully implemented and tested | G1, K8 |
| 840 | Project documents. | Fully implemented and tested | G1, K8 |
| 841 | Travel itineraries. | Fully implemented and tested | G1 |
| 842 | Personal photographs. | Fully implemented and tested | G1, K8 |
| 843 | Custom collection data. | Fully implemented and tested | G1, K8 |
| 845 | For unstructured documents, allow optional AI-assisted extraction with explicit user approval. | Fully implemented and tested | C3, G1 |
| 849 | Destination selection. | Fully implemented and tested | G1, K8 |
| 850 | Field mapping. | Fully implemented and tested | G1, K8 |
| 851 | Editable previews. | Fully implemented and tested | G1, T2 |
| 852 | Validation. | Fully implemented and tested | A5 |
| 853 | Duplicate detection. | Fully implemented and tested | A5 |
| 854 | Import confirmation. | Fully implemented and tested | A5 |
| 855 | Import history. | Fully implemented and tested | A5, G1, K8 |
| 856 | Error reporting. | Fully implemented and tested | A5, G1, K8 |
| 857 | Import undo where practical. | Fully implemented and tested | A5 |
| 859 | For example, importing a document containing my five-year plan should offer to turn its content into editable goals and milestones, rather than only adding the PDF to a file collection. | Fully implemented and tested | G1 |
| 861 | Review the current 12 MB attachment limit and 100 MB total storage limit. | Fully implemented and tested | A6 |
| 863 | These limits may be unsuitable for a personal application intended to store years of photographs, memories and documents. | Fully implemented and tested | A6 |
| 865 | Develop a configurable, scalable storage solution with clear quotas and costs. | Fully implemented and tested | A6 |
| 867 | Support appropriate exports for individual modules, including vision boards, photobooth strips, journals, financial records, media libraries, scrapbooks and yearbooks. | Fully implemented and tested | A5, K16 |

### 23. Complete the retro internet personalization experience

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 871 | Review the actual screenshots of the application against the latest visual mockups. | Blocked by an external dependency or decision | X2 |
| 875 | 60% old internet. | Direction, not a feature | None |
| 876 | 25% cozy digital world and pixel art. | Direction, not a feature | None |
| 877 | 15% dark academia. | Direction, not a feature | None |
| 879 | Use the light blue-and-cream retro browser-inspired interface as the default. | Implemented but unverified | E6 |
| 881 | Dark academia should remain an optional theme and visual influence. | Implemented but unverified | E6 |
| 885 | Custom wallpaper uploads. | Fully implemented and tested | E6, T2 |
| 886 | Profile picture uploads. | Fully implemented and tested | E6, K11 |
| 887 | Importable user icons. | Fully implemented and tested | E6, T2 |
| 888 | Customizable homepages. | Fully implemented and tested | E6, K5 |
| 889 | Rearrangeable widgets. | Fully implemented and tested | E6, K5 |
| 890 | Resizable widgets where appropriate. | Fully implemented and tested | E6, K5 |
| 891 | Saved desktop layouts. | Fully implemented and tested | E6, K5 |
| 892 | More optional widgets. | Fully implemented and tested | E6, K5 |
| 893 | Study, work and weekend modes. | Fully implemented and tested | E6, K5 |
| 894 | Original animated pixel-art accessories. | Implemented but unverified | E6 |
| 895 | Customizable mascot rooms. | Fully implemented and tested | E6, K6 |
| 896 | Decorative plants, books and personal objects. | Fully implemented and tested | E6, K6 |
| 898 | Make the website feel like a personal internet home. | Implemented but unverified | E6 |
| 900 | Avoid turning it into a generic corporate dashboard or an exact copy of proprietary software. | Direction, not a feature | None |
| 902 | Maintain readability and accessibility. | Fully implemented and tested | E6, T2 |

### 24. Complete notifications, installation and synchronization

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 906 | The documentation confirms that several important capabilities are still pending. | Direction, not a feature | None |
| 910 | Secure public HTTPS deployment preparation. | Implemented but unverified | A4 |
| 911 | Email verification. | Fully implemented and tested | A3 |
| 912 | Password recovery. | Fully implemented and tested | A3 |
| 913 | Real-device testing. | Blocked by an external dependency or decision | X1 |
| 914 | Reliable cross-device synchronization. | Fully implemented and tested | A1, A2 |
| 915 | Offline editing. | Fully implemented and tested | A1, A2 |
| 916 | Offline write queues. | Fully implemented and tested | A1, A2 |
| 917 | Synchronization conflict handling. | Fully implemented and tested | A1, A2 |
| 918 | Background push notifications where supported. | Implemented but unverified | A7, X1 |
| 919 | Closed-app reminders where supported. | Implemented but unverified | A7, X1 |
| 920 | External calendar integrations. | Partially implemented | A8, K15: two-way with a real CalDAV server on this computer; iCloud and Fastmail were not tried, and Google needs developer access |
| 921 | Authorized health integrations. | Partially implemented | A9, K15: a phone can send readings to a private address; no phone has tried it |
| 922 | Live AI integration verification. | Blocked by an external dependency or decision | C3, X1 |
| 923 | Appropriate storage expansion. | Fully implemented and tested | A6 |
| 924 | Backup and restore testing. | Fully implemented and tested | A5 |
| 926 | Provide clear installation instructions for iPhone, Android, iPad and desktop. | Implemented but unverified | A4 |
| 928 | Where native mobile functionality is required, provide a concrete implementation plan rather than falsely claiming that the existing web application already supports it. | Implemented but unverified | A4 |
| 930 | Keep deployment and paid external services subject to explicit approval where required. | Direction, not a feature | None |

### 25. Ensure everything is actually interconnected

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 934 | Review all data relationships. | Direction, not a feature | None |
| 938 | Completing a book updates reading goals, statistics and yearbook. | Fully implemented and tested | E1 |
| 939 | Completing a project advances related goals. | Fully implemented and tested | B1, K1 |
| 940 | Career courses update the skills tracker. | Fully implemented and tested | B1 |
| 941 | Focus sessions update productivity and project progress. | Fully implemented and tested | B4, K7 |
| 942 | Trip expenses update both travel and finances. | Fully implemented and tested | E2, D2, K3, K11 |
| 943 | Photobooth strips become available to the scrapbook and journal. | Fully implemented and tested | E4, T2 |
| 944 | Workout completion updates habits, challenges and statistics. | Fully implemented and tested | D1 |
| 945 | Meal expenses connect to the budget when intentionally linked. | Fully implemented and tested | D1 |
| 946 | Vision-board elements connect to goals. | Fully implemented and tested | R1, K4 |
| 947 | Journal entries connect to memories, goals or trips. | Fully implemented and tested | R1, K4 |
| 948 | News articles connect to learning projects. | Implemented but unverified | R1 |
| 950 | Use shared records and identifiers rather than duplicating information. | Fully implemented and tested | A5 |

### 26. Protect existing data and functionality

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 956 | Review the existing architecture. | Direction, not a feature | None |
| 957 | Create appropriate versioned database migrations. | Fully implemented and tested | A5 |
| 958 | Preserve user records. | Fully implemented and tested | A5 |
| 959 | Preserve existing authentication and access restrictions. | Fully implemented and tested | A5 |
| 960 | Preserve functioning imports and exports. | Fully implemented and tested | A5 |
| 961 | Preserve the original retro visual design. | Implemented but unverified | E6 |
| 962 | Retain compatibility with existing saved data. | Fully implemented and tested | A5 |
| 963 | Keep secrets on the server. | Implemented but unverified | A4 |
| 964 | Add appropriate tests. | Fully implemented and tested | A5 |
| 966 | Do not introduce a new implementation that breaks what is already working. | Direction, not a feature | None |

### 27. Make a real implementation checklist

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 972 | My original 35-section specification. | Direction, not a feature | None |
| 973 | The current README. | Direction, not a feature | None |
| 974 | The current source code. | Direction, not a feature | None |
| 975 | The current feature checklist. | Direction, not a feature | None |
| 976 | This missing-functionality specification. | Direction, not a feature | None |
| 977 | The supplied visual references. | Blocked by an external dependency or decision | X2 |
| 981 | Fully implemented and tested. | Direction, not a feature | None |
| 982 | Implemented but unverified. | Direction, not a feature | None |
| 983 | Partially implemented. | Direction, not a feature | None |
| 984 | Missing. | Direction, not a feature | None |
| 985 | Blocked by an external dependency or decision. | Direction, not a feature | None |
| 987 | Record concrete evidence of functionality, such as the relevant screen, source file, API route or passing test. | Direction, not a feature | None |
| 989 | Do not mark features complete merely because their names appear in the documentation. | Direction, not a feature | None |

### 28. Continue implementation: do not just describe it

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 993 | After auditing the current project, proceed with implementation. | Direction, not a feature | None |
| 997 | Phase A: Foundation and reliability | Direction, not a feature | None |
| 999 | Hosting readiness. | Implemented but unverified | A4 |
| 1000 | Account recovery. | Fully implemented and tested | A3 |
| 1001 | Synchronization. | Fully implemented and tested | A2 |
| 1002 | Offline editing. | Fully implemented and tested | A2 |
| 1003 | Storage. | Fully implemented and tested | A6 |
| 1004 | Security. | Fully implemented and tested | A1 |
| 1005 | Notifications. | Fully implemented and tested | A7, K5, K11 |
| 1007 | Phase B: My future and productivity | Direction, not a feature | None |
| 1009 | Five-year goal hierarchy. | Fully implemented and tested | B1 |
| 1010 | Career roadmap. | Fully implemented and tested | B1, K1 |
| 1011 | Learning workspace. | Fully implemented and tested | B6, K3 |
| 1012 | Advanced productivity. | Fully implemented and tested | B2, B3, K1 |
| 1013 | Project management. | Fully implemented and tested | B2, K1 |
| 1014 | Falling Forward system. | Fully implemented and tested | B5, K1, K7 |
| 1016 | Phase C: Understanding myself | Direction, not a feature | None |
| 1018 | Personal encyclopedia. | Fully implemented and tested | C1, K1 |
| 1019 | Complete journal. | Fully implemented and tested | C2, K2 |
| 1020 | Intelligent companion. | Fully implemented and tested | C3, K7 |
| 1021 | Personal memory. | Fully implemented and tested | C3, K7 |
| 1022 | Permission-controlled insights. | Fully implemented and tested | C4 |
| 1024 | Phase D: Everyday life | Direction, not a feature | None |
| 1026 | Wellness. | Fully implemented and tested | D1, K2 |
| 1027 | Workouts. | Fully implemented and tested | D1, K2 |
| 1028 | Meals. | Fully implemented and tested | D1, K2 |
| 1029 | Budgeting. | Fully implemented and tested | D2 |
| 1030 | Life administration. | Fully implemented and tested | D3, K3 |
| 1031 | Universal imports. | Fully implemented and tested | G1 |
| 1033 | Phase E: My personal world | Direction, not a feature | None |
| 1035 | Media library. | Fully implemented and tested | E1, K3 |
| 1036 | Hobbies. | Fully implemented and tested | E1, K3 |
| 1037 | Favorites. | Fully implemented and tested | E1, K3 |
| 1038 | Memories. | Fully implemented and tested | E2, K3, K11 |
| 1039 | Scrapbook. | Fully implemented and tested | E3, K6 |
| 1040 | Photobooth. | Fully implemented and tested | E4, T2 |
| 1041 | Travel. | Fully implemented and tested | E2, K3, K11 |
| 1042 | Gazette. | Fully implemented and tested | E5, K3 |
| 1043 | Yearbook. | Fully implemented and tested | E2, K3, K11 |
| 1044 | Visual personalization. | Fully implemented and tested | E6, K5 |
| 1046 | Phase F: Final testing and polish | Direction, not a feature | None |
| 1048 | Functional testing. | Fully implemented and tested | T2 |
| 1049 | Regression testing. | Fully implemented and tested | T2 |
| 1050 | Security testing. | Implemented but unverified | A1, E7 |
| 1051 | Accessibility testing. | Partially implemented | T2, K10: no screen reader has been used |
| 1052 | Cross-device testing. | Blocked by an external dependency or decision | X1 |
| 1053 | Import and export testing. | Fully implemented and tested | A5, G1 |
| 1054 | Responsive layout review. | Fully implemented and tested | T2 |
| 1055 | Visual comparison with the mockups. | Blocked by an external dependency or decision | X2 |
| 1057 | Continue through these phases without stopping unnecessarily. | Direction, not a feature | None |
| 1059 | If a feature genuinely requires credentials, paid services or a decision that only I can make, explain the blocker clearly and continue with other independent features. | Direction, not a feature | None |
| 1061 | At each milestone, update the README and master checklist to reflect what actually works. | Direction, not a feature | None |
| 1063 | Do not spend the entire development session writing another specification instead of implementing functionality. | Direction, not a feature | None |
| 1067 | I am not asking for a basic planner that contains lots of categories. | Direction, not a feature | None |
| 1069 | I am asking for a complete personal life operating system. | Direction, not a feature | None |
| 1071 | It needs to help me organize my life, understand myself, become more productive, pursue my five-year goals, manage my finances, stay informed, develop my interests and preserve my memories. | Direction, not a feature | None |
| 1073 | It needs to feel like my own little corner of the old internet. | Direction, not a feature | None |
| 1075 | Beautiful, functional, personal, nostalgic, intelligent and genuinely interconnected. | Direction, not a feature | None |
| 1077 | Preserve what you have built, finish what is incomplete and implement every remaining feature of my original vision. | Direction, not a feature | None |
| 1079 | EVERFORWARD.exe | Direction, not a feature | None |
| 1081 | My life. My archive. My becoming. | Direction, not a feature | None |
| 1083 | No falling behind. Only falling forward. | Direction, not a feature | None |

Fully implemented and tested 600 · Implemented but unverified 49 · Partially implemented 5 · Missing 0 · Blocked by an external dependency or decision 9 · Direction, not a feature 58.

## Original master specification

### 1. THE PRODUCT VISION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 26 | Who am I? | Direction, not a feature | None |
| 27 | Where am I now? | Direction, not a feature | None |
| 28 | Where do I want to go? | Direction, not a feature | None |
| 29 | What can I do today to get there? | Direction, not a feature | None |
| 30 | What beautiful things have I experienced along the way? | Direction, not a feature | None |
| 32 | The application must serve three equally important purposes. | Direction, not a feature | None |
| 36 | Help me pursue ambitious goals, plan my career, develop skills, manage projects, improve my productivity, build routines and create my ideal life. | Direction, not a feature | None |
| 40 | Help me understand my personality, emotions, habits, energy, interests, values, struggles, patterns and changing priorities. | Direction, not a feature | None |
| 44 | Help me remember my experiences, favorite moments, trips, photographs, books, movies, hobbies and personal evolution. | Direction, not a feature | None |
| 46 | I personally have the ambition of working at Apple within five years. I want this application to help turn that ambition into a structured, actionable roadmap. | Implemented but unverified | B1 |
| 48 | However, I also want to share the application with my friends and potentially other people. Therefore, do not hardcode my ambitions, occupation, interests or personal circumstances into everyone's experience. | Fully implemented and tested | B1, K1 |
| 50 | Every user should be able to create a completely individual version of this digital world. | Direction, not a feature | None |

### 2. NON-NEGOTIABLE REQUIREMENTS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 54 | Build a real application, not just a landing page, static prototype or collection of non-functional screens. | Implemented but unverified | T2 |
| 55 | Make it available as a responsive website and installable application. | Implemented but unverified | A4 |
| 56 | Optimize it for iPhone, Android, iPad, tablets, laptops and desktop computers. | Partially implemented | T2, X1 |
| 57 | Include individual accounts with separate personal data. | Fully implemented and tested | A1 |
| 58 | Synchronize information across devices. | Fully implemented and tested | A1, A2 |
| 59 | Save user information reliably. | Fully implemented and tested | A1, A2 |
| 60 | Allow users to edit and delete all their own records. | Fully implemented and tested | A1, A2 |
| 61 | Make all relevant modules support imports and exports. | Implemented but unverified | A5, G1 |
| 62 | Allow personalization of the interface, goals, routines and companion. | Fully implemented and tested | E6, K5 |
| 63 | Make all modules interconnected. | Implemented but unverified | R1 |
| 64 | Never require a user to enter the same information twice. | Implemented but unverified | R1 |
| 65 | Avoid unnecessary clutter. | Direction, not a feature | None |
| 66 | Make every important interaction simple and intuitive. | Direction, not a feature | None |
| 67 | Use progressive disclosure so advanced features are available without overwhelming the homepage. | Direction, not a feature | None |
| 68 | Make the application welcoming even after long periods of inactivity. | Direction, not a feature | None |
| 69 | Do not use fake statistics, fake buttons, fake integrations or functionality that only appears to work. | Implemented but unverified | T2 |
| 70 | Do not remove any requested feature because it is difficult. Place complex features in appropriate development phases. | Direction, not a feature | None |

### 3. VISUAL REFERENCES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 74 | Review all the attached visual references before beginning the design. | Blocked by an external dependency or decision | X2 |
| 78 | The blue-and-cream retro browser-inspired homepage. | Blocked by an external dependency or decision | X2 |
| 79 | The five-year roadmap with folders, vision board and import window. | Blocked by an external dependency or decision | X2 |
| 80 | The vintage digital photobooth with a pixel-art printer ejecting a photograph strip. | Blocked by an external dependency or decision | X2 |
| 82 | The older dark academia references are secondary inspiration. | Direction, not a feature | None |
| 86 | https://klaudiakobieladigital.com/ | Direction, not a feature | None |
| 87 | https://stan.store/KlaudiaKobiela/ | Direction, not a feature | None |
| 88 | https://yanny.space/planner/ | Direction, not a feature | None |
| 89 | The attached interactive planner guide. | Blocked by an external dependency or decision | X2 |
| 93 | https://pt.pinterest.com/pin/895160863454299241/ | Direction, not a feature | None |
| 94 | https://pt.pinterest.com/pin/1086845322616526367/ | Direction, not a feature | None |
| 95 | https://pt.pinterest.com/pin/949626271451055185/ | Direction, not a feature | None |
| 96 | https://pt.pinterest.com/pin/279152876900024902/ | Direction, not a feature | None |
| 97 | https://pt.pinterest.com/pin/1101341283917965874/ | Direction, not a feature | None |
| 98 | https://www.instagram.com/reels/DhWAKJoBiA5/ | Direction, not a feature | None |
| 100 | Use these references to understand the artistic direction and requested functionality. Create an original design rather than copying existing products, interfaces or protected artwork. | Direction, not a feature | None |
| 102 | If a link is unavailable, use my attached references and this specification rather than guessing what the linked content contains. | Direction, not a feature | None |

### 4. ART DIRECTION: THE OLD INTERNET FIRST

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 106 | This is extremely important. | Direction, not a feature | None |
| 108 | I DO NOT want the entire application to look like a dark academia Notion dashboard. | Direction, not a feature | None |
| 112 | 60% nostalgic retro internet. | Direction, not a feature | None |
| 113 | 25% cozy digital world and pixel art. | Direction, not a feature | None |
| 114 | 15% dark academia and vintage editorial design. | Direction, not a feature | None |
| 116 | Imagine an adorable, highly personalized website from the early 2000s, with all the functionality and usability of a modern application. | Direction, not a feature | None |
| 120 | Early internet browsers. | Direction, not a feature | None |
| 121 | Old personal websites. | Direction, not a feature | None |
| 122 | Retro desktop environments. | Direction, not a feature | None |
| 123 | Early 2000s internet culture. | Direction, not a feature | None |
| 124 | Digital diaries and personal homepages. | Direction, not a feature | None |
| 125 | Cozy pixel-art worlds. | Direction, not a feature | None |
| 126 | Miniature virtual rooms. | Direction, not a feature | None |
| 127 | Handwritten journals. | Direction, not a feature | None |
| 128 | Analog film photography. | Direction, not a feature | None |
| 129 | Antique stationery. | Direction, not a feature | None |
| 130 | Intellectual and literary aesthetics. | Direction, not a feature | None |
| 131 | Vintage newspapers. | Direction, not a feature | None |
| 132 | Carefully selected classical art. | Direction, not a feature | None |
| 133 | Scrapbooks. | Direction, not a feature | None |
| 134 | Old computer folders, menus and little utility windows. | Direction, not a feature | None |
| 136 | The application should feel nostalgic, sophisticated, playful, comforting and individual. | Direction, not a feature | None |
| 138 | It should never feel like corporate productivity software. | Direction, not a feature | None |
| 144 | Powder blue `#AFC7D9` | Fully implemented and tested | E6: the color is in the stylesheet |
| 145 | Cream paper `#F7F1E5` | Fully implemented and tested | E6: the paper is a lighter warm ivory |
| 146 | Ink navy `#26394A` | Fully implemented and tested | E6: the color is in the stylesheet |
| 147 | Sage green `#B4BCA2` | Fully implemented and tested | E6: the color is in the stylesheet |
| 148 | Muted brick red `#A56151` | Fully implemented and tested | E6: the color is in the stylesheet |
| 149 | Butter yellow `#F2DFB2` | Fully implemented and tested | E6: the color is in the stylesheet |
| 150 | Warm oatmeal `#E5D9C5` | Implemented but unverified | E6: neighboring tones are used, not this exact value |
| 152 | Use these colors consistently across the homepage, navigation, widgets, windows, folders and interactive elements. | Direction, not a feature | None |
| 154 | Avoid excessively dark backgrounds, heavy brass ornamentation, overwhelming paper textures, unnecessary visual decoration and neon colors. | Direction, not a feature | None |
| 160 | A top application title bar. | Implemented but unverified | E6 |
| 161 | Back, forward and home navigation. | Implemented but unverified | E6 |
| 162 | An optional address-style navigation field displaying paths such as `my.life / home`, `my.life / future` and `my.life / archive`. | Implemented but unverified | E6 |
| 163 | Retro window title bars. | Implemented but unverified | E6 |
| 164 | Small original minimize and close controls where they have a real function. | Implemented but unverified | E6 |
| 165 | Folder-style navigation. | Implemented but unverified | E6 |
| 166 | Pixel icons. | Implemented but unverified | E6 |
| 167 | Thin borders. | Implemented but unverified | E6 |
| 168 | Slightly squared buttons. | Implemented but unverified | E6 |
| 169 | Subtle bevels. | Implemented but unverified | E6 |
| 170 | Checkbox lists. | Implemented but unverified | E6 |
| 171 | Classic tabs. | Implemented but unverified | E6 |
| 172 | Retro progress bars. | Implemented but unverified | E6 |
| 173 | File-style labels such as `today.txt`, where appropriate. | Implemented but unverified | E6 |
| 174 | A universal Import button. | Fully implemented and tested | E6, K5 |
| 175 | A universal New button. | Implemented but unverified | E6 |
| 176 | Search. | Fully implemented and tested | E6, K5 |
| 177 | A discreet synchronization indicator. | Implemented but unverified | E6 |
| 179 | Do not create a literal clone of Internet Explorer, Windows, macOS or another proprietary operating system. | Direction, not a feature | None |
| 185 | A readable monospaced font for retro labels and window headers. | Implemented but unverified | E6 |
| 186 | A friendly, clean sans-serif for everyday functionality. | Implemented but unverified | E6 |
| 187 | An elegant serif font for literary headings, newspapers and selected personal pages. | Implemented but unverified | E6 |
| 188 | Optional handwritten accents for notes and scrapbook captions. | Implemented but unverified | E6 |
| 190 | Do not use difficult-to-read pixel fonts for long text. | Direction, not a feature | None |
| 194 | Use original illustrations and appropriately licensed or user-provided imagery. | Direction, not a feature | None |
| 198 | Computers. | Implemented but unverified | E6 |
| 199 | Books. | Implemented but unverified | E6 |
| 200 | Cameras. | Implemented but unverified | E6 |
| 201 | Coffee cups. | Implemented but unverified | E6 |
| 202 | Flowers. | Implemented but unverified | E6 |
| 203 | Plants. | Implemented but unverified | E6 |
| 204 | Cats. | Implemented but unverified | E6 |
| 205 | Folders. | Implemented but unverified | E6 |
| 206 | Cassette tapes. | Implemented but unverified | E6 |
| 207 | Clocks. | Implemented but unverified | E6 |
| 208 | Letters. | Implemented but unverified | E6 |
| 209 | Clouds. | Implemented but unverified | E6 |
| 210 | Water glasses. | Implemented but unverified | E6 |
| 211 | Saving jars. | Implemented but unverified | E6 |
| 212 | Suitcases. | Implemented but unverified | E6 |
| 213 | Little houses. | Implemented but unverified | E6 |
| 215 | Include subtle animations such as blinking cats, swaying plants, moving clouds, typing computers and a photobooth printer. | Implemented but unverified | E6 |
| 217 | Animation and sound must be optional. | Fully implemented and tested | E6, K5 |
| 221 | The default theme should be the light retro internet theme shown in the newest mockups. | Fully implemented and tested | E6, K5 |
| 225 | Dear Internet: Powder blue, cream and nostalgic desktop visuals. | Fully implemented and tested | E6, K5 |
| 226 | The Greenhouse: Sage green, botanical illustrations and pixel flowers. | Fully implemented and tested | E6, K5 |
| 227 | Midnight Library: An optional dark academia theme. | Fully implemented and tested | E6, K5 |
| 228 | Terminal 2000: Dark retro computer and green terminal accents. | Fully implemented and tested | E6, K5 |
| 229 | The Archive: Monochrome photography and vintage newspaper aesthetics. | Fully implemented and tested | E6, K5 |
| 230 | Dream Desktop: Dusty pink, lavender and soft nostalgic interface elements. | Fully implemented and tested | E6, K5 |
| 231 | The Observatory: Midnight blue, stars and celestial illustrations. | Fully implemented and tested | E6, K5 |
| 233 | Allow users to import wallpapers, profile pictures, custom icons and personal illustrations. | Fully implemented and tested | E6, T2 |
| 235 | Users should be able to personalize their homepage, widget arrangement, accent colors and mascot. | Fully implemented and tested | E6, K5 |

### 5. ONBOARDING: GETTING TO KNOW THE USER

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 239 | Create a beautiful introductory experience, like setting up a new personal computer and opening a fresh journal. | Implemented but unverified | E6 |
| 241 | Ask questions gradually, allowing users to skip them and return later. | Fully implemented and tested | E6, K5 |
| 245 | Name and preferred name. | Fully implemented and tested | E6, K5 |
| 246 | Birthday, if desired. | Fully implemented and tested | E6, K5 |
| 247 | Current chapter of life. | Fully implemented and tested | E6, K5 |
| 248 | Occupation or studies. | Fully implemented and tested | E6, K5 |
| 249 | Career ambitions. | Fully implemented and tested | E6, C1, T2 |
| 250 | Five-year dreams. | Fully implemented and tested | E6, C1, T2 |
| 251 | Personal values. | Fully implemented and tested | E6, C1, T2 |
| 252 | Current goals. | Fully implemented and tested | E6, K5 |
| 253 | Current difficulties. | Fully implemented and tested | E6, K5 |
| 254 | Interests and hobbies. | Fully implemented and tested | E6, K5 |
| 255 | Favorite books, movies, music and aesthetics. | Fully implemented and tested | E6, E1, K5 |
| 256 | Daily routines. | Fully implemented and tested | E6, K5 |
| 257 | Habits they want to establish. | Fully implemented and tested | E6, D1, T2 |
| 258 | Preferred working hours. | Fully implemented and tested | E6, K5 |
| 259 | Productivity preferences. | Fully implemented and tested | E6, K5 |
| 260 | What motivates them. | Fully implemented and tested | E6, K5 |
| 261 | Whether they prefer gentle encouragement or direct accountability. | Fully implemented and tested | E6, K5 |
| 262 | Preferred currency, language, units and time zone. | Partially implemented | E6 |
| 263 | Which life areas they want to track. | Fully implemented and tested | E6, K5 |
| 264 | Which modules they want visible. | Fully implemented and tested | E6, K5 |
| 265 | Notification preferences. | Fully implemented and tested | E6, K5 |
| 266 | Mascot choice and name. | Fully implemented and tested | E6, K5 |
| 267 | Preferred visual theme. | Fully implemented and tested | E6, K5 |
| 269 | Include a customizable Life Wheel covering career, education, health, finances, relationships, creativity, personal growth, home, adventure and rest. | Fully implemented and tested | C1, K1 |
| 271 | Users can add, remove or rename life areas. | Fully implemented and tested | C1, K1 |
| 273 | Generate a personalized starting dashboard based on their answers, but never invent personal information or force users to complete extensive onboarding before using the app. | Implemented but unverified | E6 |

### 6. APPLICATION STRUCTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 279 | Home: Personal desktop and daily overview. | Fully implemented and tested | E6, K5 |
| 280 | Planner: Calendar, tasks, productivity, focus and projects. | Fully implemented and tested | E6, K5 |
| 281 | Future: Five-year plan, goals, career and vision boards. | Fully implemented and tested | E6, K5 |
| 282 | Journal: The self, reflections, emotions and identity. | Fully implemented and tested | E6, K5 |
| 283 | Wellness: Health-related logs, habits, workouts and meals. | Fully implemented and tested | E6, K5 |
| 284 | Budget: Finances, savings and expenses. | Fully implemented and tested | E6, K5 |
| 285 | Library: Books, movies, music, hobbies and learning. | Fully implemented and tested | E6, K5 |
| 286 | Archive: Memories, photographs, photobooth, travels and yearbooks. | Fully implemented and tested | E6, K5 |
| 287 | Gazette: Personal newspaper, articles and world news. | Fully implemented and tested | E6, K5 |
| 289 | Allow users to rename these spaces. | Fully implemented and tested | E6, K5 |
| 291 | Also include a global companion, search, notifications, settings, statistics, imports, quick capture and custom collections. | Fully implemented and tested | E6, K5, K9 |
| 293 | Desktop should have an elegant retro folder sidebar. | Implemented but unverified | E6 |
| 295 | Mobile should have compact bottom navigation and an accessible menu for the remaining modules. | Fully implemented and tested | E6, K9 |
| 297 | Tablet should support comfortable split-pane layouts. | Implemented but unverified | E6 |
| 299 | All information must be easy to find without overwhelming the screen with excessive navigation. | Direction, not a feature | None |

### 7. HOME: MY PERSONAL DIGITAL DESKTOP

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 303 | The homepage should be inspired directly by the newest homepage mockup. | Partially implemented | E6, X2 |
| 307 | Personalized greeting. | Fully implemented and tested | E6, K5 |
| 308 | Date and local time. | Fully implemented and tested | E6, K5 |
| 309 | Customizable pixel-art landscape or wallpaper. | Fully implemented and tested | E6, K5 |
| 310 | Today's three most important priorities. | Fully implemented and tested | E6, K5 |
| 311 | Today's tasks. | Fully implemented and tested | E6, K5 |
| 312 | Mini calendar. | Fully implemented and tested | E6, K5 |
| 313 | Upcoming appointments. | Fully implemented and tested | E6, K5 |
| 314 | Current mood and energy. | Fully implemented and tested | E6, K5 |
| 315 | Water tracker. | Fully implemented and tested | E6, K5 |
| 316 | Selected habits. | Fully implemented and tested | E6, K5 |
| 317 | Current reading or watching. | Fully implemented and tested | E6, K5 |
| 318 | A small five-year goal preview. | Fully implemented and tested | E6, K5 |
| 319 | A meaningful memory or note. | Fully implemented and tested | E6, K5 |
| 320 | A preview of the daily newspaper, if enabled. | Implemented but unverified | E6 |
| 321 | The mascot's miniature personal room. | Implemented but unverified | E6 |
| 323 | Use individual retro windows rather than generic dashboard cards. | Fully implemented and tested | E6, K5 |
| 327 | Add widgets. | Fully implemented and tested | E6, K5 |
| 328 | Remove widgets. | Fully implemented and tested | E6, K5 |
| 329 | Rearrange widgets. | Fully implemented and tested | E6, K5 |
| 330 | Resize widgets when appropriate. | Fully implemented and tested | E6, K5 |
| 331 | Pin favorite modules. | Fully implemented and tested | E6, T2 |
| 332 | Minimize nonessential information. | Fully implemented and tested | E6, K5 |
| 333 | Save different desktop layouts. | Fully implemented and tested | E6, K5 |
| 335 | Include optional layouts such as work, study, weekend and relaxation. | Fully implemented and tested | E6, K5 |
| 341 | Add task. | Fully implemented and tested | E6, K5 |
| 342 | Add event. | Fully implemented and tested | E6, K5 |
| 343 | Add goal. | Fully implemented and tested | R1, K4 |
| 344 | Write journal entry. | Fully implemented and tested | E6, K5 |
| 345 | Log water. | Fully implemented and tested | E6, K5 |
| 346 | Log sleep. | Fully implemented and tested | E6, K5 |
| 347 | Log workout. | Fully implemented and tested | E6, K5 |
| 348 | Log meal. | Fully implemented and tested | R1, K4 |
| 349 | Log expense. | Fully implemented and tested | E6, K5 |
| 350 | Start focus session. | Fully implemented and tested | E6, K5 |
| 351 | Add book or movie. | Fully implemented and tested | R1, K4 |
| 352 | Save memory. | Fully implemented and tested | E6, K5 |
| 353 | Upload photo. | Fully implemented and tested | R1, K4 |
| 354 | Open photobooth. | Fully implemented and tested | E6, K5 |
| 355 | Talk to companion. | Fully implemented and tested | E6, K5 |
| 357 | Do not show every action permanently. Allow the user to select favorites. | Fully implemented and tested | E6, K5 |
| 363 | Standard day. | Fully implemented and tested | B2, K5 |
| 364 | Deep work day. | Fully implemented and tested | B2, K5 |
| 365 | Busy day. | Fully implemented and tested | B2, K5 |
| 366 | Low-energy day. | Fully implemented and tested | B2, K5 |
| 367 | Rest day. | Fully implemented and tested | B2, K5 |
| 368 | Reset day. | Fully implemented and tested | B2, K5 |
| 370 | Low-energy and reset modes should suggest reducing the workload to a manageable plan without altering important commitments without permission. | Fully implemented and tested | B2 |

### 8. PLANNER AND PRODUCTIVITY

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 374 | This must be a powerful, genuinely useful productivity system. | Direction, not a feature | None |
| 380 | Daily, weekly, monthly and yearly views. | Fully implemented and tested | B2, K1 |
| 381 | Agenda view. | Fully implemented and tested | B2, K1 |
| 382 | Time blocking. | Fully implemented and tested | B2, K1 |
| 383 | Recurring events. | Fully implemented and tested | B2 |
| 384 | Appointments. | Fully implemented and tested | B2, K1 |
| 385 | Deadlines. | Fully implemented and tested | B2, K1 |
| 386 | Birthdays. | Fully implemented and tested | B2, K1 |
| 387 | Anniversaries. | Fully implemented and tested | B2, K1 |
| 388 | Event categories. | Fully implemented and tested | B2, K1 |
| 389 | Reminders. | Fully implemented and tested | B2, K1 |
| 390 | Drag-and-drop scheduling. | Fully implemented and tested | B2, K1 |
| 391 | Editing and rescheduling. | Fully implemented and tested | B2, K1 |
| 392 | Calendar import and export. | Fully implemented and tested | B2, G1 |
| 393 | Authorized external calendar integrations. | Partially implemented | A8, K15: two-way with a real CalDAV server on this computer; iCloud and Fastmail were not tried, and Google needs developer access |
| 394 | Conflict detection. | Fully implemented and tested | B2 |
| 395 | Time zone support. | Fully implemented and tested | B2 |
| 396 | Countdown widgets. | Fully implemented and tested | E6, K5 |
| 398 | Distinguish fixed commitments from flexible tasks. | Fully implemented and tested | B2 |
| 404 | Main priorities. | Fully implemented and tested | B2, K1 |
| 405 | To-do list. | Fully implemented and tested | B2, K1 |
| 406 | Hourly schedule. | Fully implemented and tested | B2, K1 |
| 407 | Brain dump. | Fully implemented and tested | B2, K1 |
| 408 | Daily intention. | Fully implemented and tested | B2, K1 |
| 409 | Appointments. | Fully implemented and tested | B2, K1 |
| 410 | Study or work blocks. | Fully implemented and tested | B2, K1 |
| 411 | Breaks. | Implemented but unverified | B2 |
| 412 | Personal time. | Implemented but unverified | B2 |
| 413 | Evening reflection. | Fully implemented and tested | B2, K1 |
| 414 | Planned versus completed tasks. | Fully implemented and tested | B2, K1 |
| 420 | Weekly intentions. | Fully implemented and tested | B2, K1 |
| 421 | Weekly goals. | Fully implemented and tested | B2, K1 |
| 422 | Monthly goals. | Fully implemented and tested | B2, K1 |
| 423 | Upcoming deadlines. | Fully implemented and tested | B2, K1 |
| 424 | Time allocation. | Fully implemented and tested | B2, K1 |
| 425 | Meal planning. | Fully implemented and tested | B2, K1 |
| 426 | Workout planning. | Fully implemented and tested | B2, K1 |
| 427 | Habit overview. | Fully implemented and tested | D1, T2 |
| 428 | Weekly review. | Fully implemented and tested | B2, K1 |
| 429 | Sunday reset. | Fully implemented and tested | B2, K1 |
| 430 | Monthly reset. | Fully implemented and tested | B2, K1 |
| 436 | Title. | Fully implemented and tested | B3, R1, K1 |
| 437 | Description. | Fully implemented and tested | B3, R1, K1 |
| 438 | Life area. | Fully implemented and tested | B3, R1, K1 |
| 439 | Linked goal. | Fully implemented and tested | B3, R1, K1 |
| 440 | Linked project. | Fully implemented and tested | B3, R1, K1 |
| 441 | Priority. | Fully implemented and tested | B3, R1, K1 |
| 442 | Due date. | Fully implemented and tested | B3, R1, K1 |
| 443 | Scheduled date. | Fully implemented and tested | B3, R1, K1 |
| 444 | Estimated duration. | Fully implemented and tested | B3, R1, K1 |
| 445 | Actual duration. | Fully implemented and tested | B3, R1, K1 |
| 446 | Energy requirement. | Fully implemented and tested | B3, R1, K1 |
| 447 | Recurrence. | Fully implemented and tested | B3, R1, K1 |
| 448 | Subtasks. | Fully implemented and tested | B3, R1, K1 |
| 449 | Attachments. | Fully implemented and tested | B3, R1, K1 |
| 450 | Notes. | Fully implemented and tested | B3, R1, K1 |
| 451 | Status. | Fully implemented and tested | B3, R1, K1 |
| 453 | Support list, calendar, board, inbox and upcoming views. | Fully implemented and tested | B3, B2, K1 |
| 455 | Allow tasks to be completed, postponed, canceled, delegated or archived. | Fully implemented and tested | B3, K1, K11 |
| 461 | Eisenhower matrix. | Fully implemented and tested | B3, K1 |
| 462 | Pomodoro. | Fully implemented and tested | B4, K7 |
| 463 | Time blocking. | Fully implemented and tested | B2, K1 |
| 464 | Deep work. | Fully implemented and tested | B3, K1 |
| 465 | Task batching. | Fully implemented and tested | B3, K1 |
| 466 | Time auditing. | Fully implemented and tested | B3, K1 |
| 467 | Ideal week planning. | Fully implemented and tested | B2, K1 |
| 468 | Getting Things Done-style processing. | Implemented but unverified | B3 |
| 469 | Breaking tasks into small actions. | Fully implemented and tested | B3, K1 |
| 470 | Two-minute tasks. | Fully implemented and tested | B5, K1, K7 |
| 472 | Users should choose the methods that suit them. | Direction, not a feature | None |
| 478 | Pomodoro timer. | Fully implemented and tested | B4, K7 |
| 479 | Stopwatch. | Fully implemented and tested | B4, T2 |
| 480 | Custom focus intervals. | Fully implemented and tested | B4, K7 |
| 481 | Break reminders. | Fully implemented and tested | B4, T2 |
| 482 | Current focus task. | Fully implemented and tested | B4, K7 |
| 483 | Optional fullscreen mode. | Fully implemented and tested | B4, T2 |
| 484 | Original animated pixel-art scenes. | Implemented but unverified | B4 |
| 485 | Mascot studying alongside the user. | Implemented but unverified | B4 |
| 486 | Optional authorized ambient sounds or user-provided audio. | Fully implemented and tested | B4, T2 |
| 487 | Session history. | Fully implemented and tested | B4, K7 |
| 488 | Time spent by task and project. | Fully implemented and tested | B4, K7 |
| 489 | Optional distraction log. | Fully implemented and tested | B4, K7 |
| 491 | The focus room could resemble a little pixel-art study room with a computer, window, books, plant and sleeping cat. | Implemented but unverified | B4 |
| 493 | Include a post-session check-in asking what the user accomplished. | Fully implemented and tested | B4, K7 |
| 499 | Focus hours. | Fully implemented and tested | F1, K7 |
| 500 | Tasks completed. | Fully implemented and tested | F1, K7 |
| 501 | Important deadlines met. | Implemented but unverified | F1 |
| 502 | Time spent across life areas. | Fully implemented and tested | F1, K7 |
| 503 | Planned versus actual time. | Fully implemented and tested | F1, K7 |
| 504 | Repeatedly postponed tasks. | Fully implemented and tested | C3, K7 |
| 505 | Progress toward goals. | Fully implemented and tested | F1, K7 |
| 506 | Most productive periods based on available data. | Fully implemented and tested | C4, P1 |
| 507 | Balance between work, hobbies and rest. | Implemented but unverified | F1 |
| 509 | Do not treat rest as wasted time or measure someone's worth through productivity. | Direction, not a feature | None |
| 513 | Create a button for moments of procrastination or overwhelm. | Fully implemented and tested | B5, K1, K7 |
| 515 | Ask whether the user is tired, distracted, uncertain, intimidated by the task or dealing with too much at once. | Fully implemented and tested | B5, K1, K7 |
| 517 | Offer one manageable next action and an optional short focus session. | Fully implemented and tested | B5, K1, K7 |

### 9. FUTURE: THE FIVE-YEAR PLAN

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 521 | This is one of the application's central features. | Direction, not a feature | None |
| 523 | Design it like the attached roadmap mockup, with a row of retro folders representing each year. | Implemented but unverified | B1 |
| 525 | Allow a rolling five-year plan with any chosen starting year. | Fully implemented and tested | B1, K1 |
| 529 | Vision. | Fully implemented and tested | B1, K1 |
| 530 | Identity. | Fully implemented and tested | B1, K1 |
| 531 | Career objectives. | Fully implemented and tested | B1, K1 |
| 532 | Educational objectives. | Fully implemented and tested | B1, K1 |
| 533 | Financial goals. | Fully implemented and tested | B1, K1 |
| 534 | Wellness goals. | Fully implemented and tested | B1, K1 |
| 535 | Relationships. | Fully implemented and tested | B1, K1 |
| 536 | Personal projects. | Fully implemented and tested | B1, K1 |
| 537 | Skills. | Fully implemented and tested | B1, K1 |
| 538 | Experiences. | Fully implemented and tested | B1, K1 |
| 539 | Travel. | Fully implemented and tested | B1, K1 |
| 540 | Milestones. | Fully implemented and tested | B1, K1 |
| 541 | Reflections. | Fully implemented and tested | B1, K1 |
| 547 | Five-year vision → yearly objectives → quarterly milestones → monthly goals → weekly actions → daily tasks. | Fully implemented and tested | B1 |
| 551 | Title. | Fully implemented and tested | B1, K1 |
| 552 | Why it matters. | Fully implemented and tested | B1, K1 |
| 553 | Life area. | Fully implemented and tested | B1, K1 |
| 554 | Deadline. | Fully implemented and tested | B1, K1 |
| 555 | Success criteria. | Fully implemented and tested | B1, K1 |
| 556 | Measurable milestones. | Fully implemented and tested | B1 |
| 557 | Progress. | Fully implemented and tested | B1 |
| 558 | Dependencies. | Fully implemented and tested | B1 |
| 559 | Linked habits. | Fully implemented and tested | B1, K1 |
| 560 | Linked projects. | Fully implemented and tested | B1, K1 |
| 561 | Resources. | Fully implemented and tested | B1, K1 |
| 562 | Next action. | Fully implemented and tested | B1, K1 |
| 563 | Reflection history. | Fully implemented and tested | B1, K1 |
| 565 | Use actual milestones and recorded measurements to calculate progress. | Fully implemented and tested | B1 |
| 567 | Allow goals to evolve rather than forcing people to follow a plan they no longer want. | Fully implemented and tested | B1, K1 |
| 571 | Create a dedicated career development workspace. | Fully implemented and tested | B1, K1 |
| 575 | Dream companies. | Fully implemented and tested | B1, K1 |
| 576 | Target roles. | Fully implemented and tested | B1, K1 |
| 577 | Career research. | Fully implemented and tested | B1, K1 |
| 578 | Skills requirements. | Fully implemented and tested | B1, K1 |
| 579 | Skills gap analysis. | Fully implemented and tested | B1, K1 |
| 580 | Learning roadmap. | Fully implemented and tested | B1, K1 |
| 581 | Technical skills. | Fully implemented and tested | B1, K1 |
| 582 | Soft skills. | Fully implemented and tested | B1, K1 |
| 583 | Courses. | Fully implemented and tested | B1, K1 |
| 584 | Certifications. | Fully implemented and tested | B1, K1 |
| 585 | Portfolio projects. | Fully implemented and tested | B1, K1 |
| 586 | CV preparation. | Fully implemented and tested | B1, K1 |
| 587 | Professional accomplishments. | Fully implemented and tested | B1, K1 |
| 588 | Networking. | Fully implemented and tested | B1, K1 |
| 589 | Mentors. | Fully implemented and tested | B1, K1 |
| 590 | Internship applications. | Fully implemented and tested | B1, K1 |
| 591 | Job applications. | Fully implemented and tested | B1, K1 |
| 592 | Interview preparation. | Fully implemented and tested | B1, K1 |
| 593 | Interview notes. | Fully implemented and tested | B1, K1 |
| 594 | Professional resources. | Fully implemented and tested | B1, K1 |
| 595 | Career-related industry news. | Fully implemented and tested | E5, K3, K12 |
| 597 | For someone whose goal is working at Apple within five years, the system should help them research roles, develop relevant skills, build portfolio evidence, gain professional experience and prepare for applications. | Implemented but unverified | B1 |
| 599 | Do not assume which role the user wants. | Fully implemented and tested | B1, K1 |
| 601 | Turn career ambitions into actual tasks, projects and focus sessions. | Fully implemented and tested | B1, K1 |
| 605 | Allow users to import existing five-year plans, spreadsheets, written goals, PDFs, documents and lists. | Fully implemented and tested | G1 |
| 607 | With permission, offer to convert imported plans into goals and milestones. | Fully implemented and tested | G1 |
| 609 | Always show an editable preview before creating records. | Fully implemented and tested | G1 |

### 10. VISION BOARDS AND MANIFESTATION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 613 | Create a fully interactive vision-board canvas inspired by digital scrapbooking. | Fully implemented and tested | E3, K6, K11 |
| 617 | Upload photographs. | Fully implemented and tested | E3, K6 |
| 618 | Import screenshots. | Fully implemented and tested | E3, K6 |
| 619 | Add image files. | Fully implemented and tested | E3 |
| 620 | Save Pinterest and website links. | Fully implemented and tested | E3, K11 |
| 621 | Drag and resize elements. | Fully implemented and tested | E3, K6 |
| 622 | Add text. | Fully implemented and tested | E3, K6 |
| 623 | Add handwritten-style notes. | Fully implemented and tested | E3, K6 |
| 624 | Add stickers. | Fully implemented and tested | E3, K6 |
| 625 | Add meaningful quotations. | Fully implemented and tested | E3, K6 |
| 626 | Link images to personal goals. | Fully implemented and tested | E3, K6 |
| 627 | Create collages. | Fully implemented and tested | E3, K6 |
| 628 | Arrange content freely. | Fully implemented and tested | E3, K6 |
| 629 | Export their boards as images or PDFs. | Fully implemented and tested | E3, K6 |
| 633 | Five-year vision. | Fully implemented and tested | E3, K6 |
| 634 | Yearly vision. | Fully implemented and tested | E3, K6 |
| 635 | Career. | Fully implemented and tested | E3, K6 |
| 636 | Dream home. | Fully implemented and tested | E3, K6 |
| 637 | Personal style. | Fully implemented and tested | E3, K6 |
| 638 | Finances. | Fully implemented and tested | E3, K6 |
| 639 | Wellness. | Fully implemented and tested | E3, K6 |
| 640 | Relationships. | Fully implemented and tested | E3, K6 |
| 641 | Travel. | Fully implemented and tested | E3, K6 |
| 642 | Creative ambitions. | Fully implemented and tested | E3, K6 |
| 643 | Dream lifestyle. | Fully implemented and tested | E3, K6 |
| 645 | Users should be able to import inspiration from their phone, computer, cloud files or authorized sources. | Partially implemented | E3, X1 |
| 651 | Affirmations. | Fully implemented and tested | B1, K1 |
| 652 | Gratitude. | Fully implemented and tested | B1, K1 |
| 653 | Future-self journaling. | Fully implemented and tested | B1, K1 |
| 654 | Scripting. | Fully implemented and tested | B1, K1 |
| 655 | Visualization prompts. | Fully implemented and tested | B1, K1 |
| 656 | Intentions. | Fully implemented and tested | B1, K1 |
| 657 | Constructive reframing. | Fully implemented and tested | B1, K1 |
| 658 | Evidence of progress. | Fully implemented and tested | B1, K1 |
| 659 | Action steps associated with each dream. | Fully implemented and tested | B1, K1 |
| 661 | Present manifestation as a motivational and reflective practice connected to practical action, not as a guarantee of external outcomes. | Direction, not a feature | None |
| 665 | Allow users to write letters to themselves and select a future date when they can open them. | Fully implemented and tested | C2, K2 |
| 667 | Include annual time capsules and reminders to revisit old dreams. | Implemented but unverified | C2 |

### 11. PROJECTS, EDUCATION AND SKILLS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 671 | Create a project management system supporting personal, professional, academic and creative projects. | Fully implemented and tested | B2, K1 |
| 675 | Overview. | Fully implemented and tested | B2, K1 |
| 676 | Purpose. | Fully implemented and tested | B2, K1 |
| 677 | Desired outcome. | Fully implemented and tested | B2, K1 |
| 678 | Tasks. | Fully implemented and tested | B2, K1 |
| 679 | Milestones. | Fully implemented and tested | B2, K1 |
| 680 | Deadline. | Fully implemented and tested | B2, K1 |
| 681 | Status. | Fully implemented and tested | B2, K1 |
| 682 | Progress. | Fully implemented and tested | B2, K1 |
| 683 | Notes. | Fully implemented and tested | B2, K1 |
| 684 | Resources. | Fully implemented and tested | B2, K1 |
| 685 | Files. | Fully implemented and tested | B2, K1 |
| 686 | Inspiration. | Fully implemented and tested | B2, K1 |
| 687 | Time spent. | Fully implemented and tested | B2, K1 |
| 688 | Final reflection. | Fully implemented and tested | B2, K1 |
| 690 | Include Kanban boards, lists and timelines. | Fully implemented and tested | B2, K1 |
| 694 | Subjects. | Fully implemented and tested | B6, K3 |
| 695 | Courses. | Fully implemented and tested | B6, K3 |
| 696 | Assignments. | Fully implemented and tested | B6, K3 |
| 697 | Exams. | Fully implemented and tested | B6, K3 |
| 698 | Study plans. | Fully implemented and tested | B6, K3 |
| 699 | Research. | Fully implemented and tested | B6, K3 |
| 700 | Notes. | Fully implemented and tested | B6, K3 |
| 701 | Language learning. | Fully implemented and tested | B6, K3 |
| 702 | Vocabulary collections. | Fully implemented and tested | B6, K3 |
| 703 | Flashcards. | Fully implemented and tested | B6, K3 |
| 704 | Active recall. | Fully implemented and tested | B6, K3 |
| 705 | Learning resources. | Fully implemented and tested | B6, K3 |
| 706 | Certificates. | Fully implemented and tested | B6, K3 |
| 707 | Skills development. | Fully implemented and tested | B6, K3 |
| 708 | Academic goals. | Fully implemented and tested | B6, K3 |
| 710 | Allow importing course plans, study materials, documents and notes. | Fully implemented and tested | G1, K8 |
| 712 | Connect learning and projects directly to career objectives, focus sessions and the planner. | Fully implemented and tested | B6, K3 |

### 12. JOURNAL: UNDERSTANDING MYSELF

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 716 | The application must not only help someone control their schedule. It must help them understand themselves. | Direction, not a feature | None |
| 720 | Create a beautiful writing experience inspired by retro online diaries. | Implemented but unverified | C2 |
| 724 | Free-form entries. | Fully implemented and tested | C2, K2 |
| 725 | Daily journaling. | Fully implemented and tested | C2, K2 |
| 726 | Morning and evening prompts. | Fully implemented and tested | C2, K2 |
| 727 | Gratitude. | Fully implemented and tested | C2, K2 |
| 728 | Dream journal. | Fully implemented and tested | C2, K2 |
| 729 | Brain dumps. | Fully implemented and tested | C2, K2 |
| 730 | Emotional reflections. | Fully implemented and tested | C2, K2 |
| 731 | Creative writing. | Fully implemented and tested | C2, K2 |
| 732 | Private letters. | Fully implemented and tested | C2, K2 |
| 733 | Voice notes when available. | Fully implemented and tested | C2, K2 |
| 734 | Photo attachments. | Fully implemented and tested | C2, K2 |
| 735 | Tags. | Fully implemented and tested | C2, K2 |
| 736 | Search. | Fully implemented and tested | C2, K2 |
| 737 | Favorites. | Fully implemented and tested | C2, K2 |
| 738 | Calendar view. | Fully implemented and tested | C2, K2 |
| 739 | Rich-text formatting. | Fully implemented and tested | C2, K2 |
| 740 | Autosave. | Fully implemented and tested | C2, K2 |
| 742 | Allow multiple entries on the same day. | Fully implemented and tested | C2, K2 |
| 744 | Allow imported diary entries, notes, PDFs and text documents. | Fully implemented and tested | G1, K8 |
| 746 | Never require a minimum length or compulsory daily entry. | Fully implemented and tested | C2, K2 |
| 752 | Mood. | Fully implemented and tested | C2, K2 |
| 753 | Energy. | Fully implemented and tested | C2, K2 |
| 754 | Stress. | Fully implemented and tested | C2, K2 |
| 755 | Motivation. | Fully implemented and tested | C2, K2 |
| 756 | Emotions. | Fully implemented and tested | C2, K2 |
| 757 | Context. | Fully implemented and tested | C2, K2 |
| 758 | What helped. | Fully implemented and tested | C2, K2 |
| 759 | What was difficult. | Fully implemented and tested | C2, K2 |
| 760 | What the user needs. | Fully implemented and tested | C2, K2 |
| 762 | Create a year-in-pixels or year-in-dots visualization. | Fully implemented and tested | C2, K2 |
| 764 | Missing days should remain blank rather than being marked as failures. | Fully implemented and tested | F1 |
| 768 | Create an evolving profile of the user. | Fully implemented and tested | C1, K1 |
| 772 | My values. | Fully implemented and tested | C1, K1 |
| 773 | My personality. | Fully implemented and tested | C1, K1 |
| 774 | My strengths. | Fully implemented and tested | C1, K1 |
| 775 | My aspirations. | Fully implemented and tested | C1, K1 |
| 776 | My interests. | Fully implemented and tested | C1, K1 |
| 777 | My beliefs. | Fully implemented and tested | C1, K1 |
| 778 | Things that energize me. | Fully implemented and tested | C1, K1 |
| 779 | Things that drain me. | Fully implemented and tested | C1, K1 |
| 780 | My boundaries. | Fully implemented and tested | C1, K1 |
| 781 | My fears and challenges. | Fully implemented and tested | C1, K1 |
| 782 | My ideal lifestyle. | Fully implemented and tested | C1, K1 |
| 783 | My passions. | Fully implemented and tested | C1, K1 |
| 784 | My personal philosophy. | Fully implemented and tested | C1, K1 |
| 785 | Things I am learning. | Fully implemented and tested | C1, K1 |
| 786 | Things I have changed my mind about. | Fully implemented and tested | C1, K1 |
| 787 | Things that make me happy. | Fully implemented and tested | C1, K1 |
| 788 | What I want to remember about myself. | Fully implemented and tested | C1, K1 |
| 790 | Preserve previous versions so users can observe their personal growth. | Fully implemented and tested | C1 |
| 796 | Morning check-in. | Fully implemented and tested | C2, K2 |
| 797 | Evening reflection. | Fully implemented and tested | C2, K2 |
| 798 | Weekly review. | Fully implemented and tested | C2, K2 |
| 799 | Monthly reset. | Fully implemented and tested | C2, K2 |
| 800 | Quarterly review. | Fully implemented and tested | C2, K2 |
| 801 | Annual review. | Fully implemented and tested | C2, K2 |
| 802 | Birthday reflection. | Fully implemented and tested | C2, K2 |
| 803 | Five-year reflection. | Fully implemented and tested | C2, K2 |
| 804 | Goal completion reflection. | Fully implemented and tested | C2, K2 |
| 805 | Project completion reflection. | Fully implemented and tested | C2, K2 |
| 807 | Include thoughtful questions about personal growth, lessons learned, difficulties, achievements and what deserves more attention. | Implemented but unverified | C2 |
| 811 | With explicit permission, analyze selected user records to identify possible patterns in mood, productivity, sleep, hobbies and habits. | Fully implemented and tested | C4 |
| 815 | You tend to report higher energy on days when you spend time outside. | Fully implemented and tested | C4, P1 |
| 816 | You frequently postpone tasks without a clearly defined next step. | Fully implemented and tested | C4, P1 |
| 817 | Reading appears to be associated with enjoyable evenings. | Implemented but unverified | C4 |
| 818 | You have made steady progress toward your career learning goal. | Fully implemented and tested | C4, P1 |
| 820 | Show which records support observations. | Fully implemented and tested | C4 |
| 822 | Distinguish facts from interpretations. | Fully implemented and tested | C4 |
| 824 | Never fabricate memories, diagnose conditions, claim to know the user's subconscious or treat correlations as proven causes. | Fully implemented and tested | C4 |
| 826 | Allow users to correct or dismiss insights. | Fully implemented and tested | C4, K7 |

### 13. WELLNESS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 830 | Create a gentle, practical and customizable wellness workspace. | Direction, not a feature | None |
| 834 | Create a satisfying pixel-art water glass, bottle or watering can. | Implemented but unverified | D1 |
| 838 | Tap to log water. | Fully implemented and tested | D1, K2 |
| 839 | Choose serving sizes. | Fully implemented and tested | D1, K2 |
| 840 | Set customizable targets. | Fully implemented and tested | D1, K2 |
| 841 | Edit entries. | Fully implemented and tested | D1, K2 |
| 842 | View historical consumption. | Fully implemented and tested | D1, K2 |
| 843 | Set optional reminders. | Fully implemented and tested | A7 |
| 845 | Start a new daily view without deleting the previous day's records. | Fully implemented and tested | D1, K2 |
| 851 | Bedtime. | Fully implemented and tested | D1, K2 |
| 852 | Wake-up time. | Fully implemented and tested | D1, K2 |
| 853 | Sleep duration. | Fully implemented and tested | D1, K2 |
| 854 | Estimated sleep quality. | Fully implemented and tested | D1, K2 |
| 855 | Morning energy. | Fully implemented and tested | D1, K2 |
| 856 | Naps. | Fully implemented and tested | D1, K2 |
| 857 | Notes. | Fully implemented and tested | D1, K2 |
| 858 | Weekly and monthly patterns. | Fully implemented and tested | D1, K2 |
| 859 | Optional authorized device imports. | Partially implemented | A9, K15: a phone can send readings to a private address; no phone has tried it |
| 865 | Custom exercise plans. | Fully implemented and tested | D1, K2 |
| 866 | Weekly workout schedule. | Fully implemented and tested | D1, K2 |
| 867 | Gym and home workouts. | Fully implemented and tested | D1, K2 |
| 868 | Strength training. | Fully implemented and tested | D1, K2 |
| 869 | Pilates. | Fully implemented and tested | D1, K2 |
| 870 | Yoga. | Fully implemented and tested | D1, K2 |
| 871 | Walking. | Fully implemented and tested | D1, K2 |
| 872 | Running. | Fully implemented and tested | D1, K2 |
| 873 | Other activities. | Fully implemented and tested | D1, K2 |
| 874 | Exercise library. | Fully implemented and tested | D1, K2 |
| 875 | Sets. | Fully implemented and tested | D1, K2 |
| 876 | Repetitions. | Fully implemented and tested | D1, K2 |
| 877 | Weights. | Fully implemented and tested | D1, K2 |
| 878 | Duration. | Fully implemented and tested | D1, K2 |
| 879 | Personal records. | Fully implemented and tested | D1 |
| 880 | Rest days. | Fully implemented and tested | D1, K2 |
| 881 | Recovery notes. | Fully implemented and tested | D1, K2 |
| 882 | Timers. | Fully implemented and tested | D1, K2 |
| 883 | Workout history. | Fully implemented and tested | D1, K2 |
| 885 | Allow importing existing workout plans. | Fully implemented and tested | G1, K8 |
| 887 | Make exercise flexible and appropriate to the user's preferences and abilities. | Direction, not a feature | None |
| 893 | Weekly meal planner. | Fully implemented and tested | D1, K2 |
| 894 | Breakfast, lunch, dinner and snacks. | Fully implemented and tested | D1, K2 |
| 895 | Meal diary. | Fully implemented and tested | D1, K2 |
| 896 | Favorite meals. | Fully implemented and tested | D1, K2 |
| 897 | Recipes. | Fully implemented and tested | D1, K2 |
| 898 | Recipe-link imports. | Fully implemented and tested | D1, K11 |
| 899 | Grocery lists. | Fully implemented and tested | D1 |
| 900 | Pantry inventory. | Fully implemented and tested | D1, K2 |
| 901 | Meal preparation schedule. | Fully implemented and tested | D1, K2 |
| 902 | Dietary preferences. | Fully implemented and tested | D1, K2 |
| 903 | Allergies. | Fully implemented and tested | D1, K2 |
| 904 | Shopping budget integration. | Fully implemented and tested | D1 |
| 906 | Focus on nourishment, convenience, enjoyment and sustainable routines. | Direction, not a feature | None |
| 908 | Do not enforce restrictive diets or weight-loss targets. | Direction, not a feature | None |
| 914 | Daily habits. | Fully implemented and tested | D1, K2 |
| 915 | Weekly habits. | Fully implemented and tested | D1, K2 |
| 916 | Custom frequencies. | Fully implemented and tested | D1, K2 |
| 917 | Binary completion. | Fully implemented and tested | D1, K2 |
| 918 | Quantity tracking. | Fully implemented and tested | D1 |
| 919 | Time-based tracking. | Fully implemented and tested | D1 |
| 920 | Morning routines. | Fully implemented and tested | D1, K2 |
| 921 | Evening routines. | Fully implemented and tested | D1, K2 |
| 922 | Flexible targets. | Fully implemented and tested | D1, K2 |
| 923 | Habit history. | Fully implemented and tested | D1, K2 |
| 924 | Rest days. | Fully implemented and tested | D1 |
| 925 | Skip days. | Fully implemented and tested | D1 |
| 926 | Heatmaps. | Fully implemented and tested | D1, K2 |
| 927 | Consistency trends. | Fully implemented and tested | D1 |
| 929 | Users should be able to create any habit. | Fully implemented and tested | D1, K2 |
| 935 | Seven-day resets. | Implemented but unverified | D1 |
| 936 | Thirty-day reading challenges. | Fully implemented and tested | D1 |
| 937 | Learning challenges. | Fully implemented and tested | D1 |
| 938 | Creative challenges. | Fully implemented and tested | D1 |
| 939 | Movement challenges. | Fully implemented and tested | D1 |
| 940 | Savings challenges. | Fully implemented and tested | D1 |
| 941 | Journaling. | Fully implemented and tested | D1 |
| 942 | Digital decluttering. | Implemented but unverified | D1 |
| 943 | Routine challenges. | Fully implemented and tested | D1 |
| 945 | Include optional gentle rewards, original pixel-art achievements and completion certificates. | Fully implemented and tested | D1, T2 |
| 947 | Do not punish people for missed days. | Direction, not a feature | None |
| 951 | Menstrual cycle. | Fully implemented and tested | D1, K2 |
| 952 | Personal health notes. | Fully implemented and tested | D1, K11 |
| 953 | Symptoms. | Fully implemented and tested | D1, K2 |
| 954 | Appointments. | Fully implemented and tested | B2, K1 |
| 955 | Self-care routines. | Fully implemented and tested | D1, K2 |
| 956 | Breathing exercises. | Fully implemented and tested | D1, K2 |
| 957 | Meditation timers. | Fully implemented and tested | D1, K2 |
| 958 | Screen-time records. | Fully implemented and tested | D1, K11 |
| 959 | Digital wellbeing. | Implemented but unverified | D1 |
| 961 | Keep sensitive information optional, private and excluded from AI analysis by default. | Fully implemented and tested | C3 |
| 963 | This is an organizer, not a medical diagnostic tool. | Direction, not a feature | None |

### 14. BUDGET: PERSONAL FINANCIAL MANAGEMENT

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 967 | Create a financial workspace inspired by vintage accounting software, saving envelopes and little illustrated money jars. | Implemented but unverified | D2 |
| 973 | Income. | Fully implemented and tested | D2 |
| 974 | Expenses. | Fully implemented and tested | D2 |
| 975 | Available budget. | Fully implemented and tested | D2, K2 |
| 976 | Savings. | Fully implemented and tested | D2, K2 |
| 977 | Upcoming bills. | Fully implemented and tested | D2, K2 |
| 978 | Subscriptions. | Fully implemented and tested | D2, K2 |
| 979 | Financial goals. | Fully implemented and tested | D2, K2 |
| 980 | Monthly and yearly summaries. | Fully implemented and tested | D2, K2 |
| 986 | Income. | Fully implemented and tested | D2 |
| 987 | Expenses. | Fully implemented and tested | D2 |
| 988 | Transfers. | Fully implemented and tested | D2 |
| 989 | Refunds. | Fully implemented and tested | D2 |
| 990 | Recurring payments. | Fully implemented and tested | D2, K2 |
| 991 | Cash and account transactions. | Fully implemented and tested | D2 |
| 993 | Include amount, date, currency, category, merchant, notes and receipt attachments. | Fully implemented and tested | D2, K2 |
| 995 | Prevent internal transfers from being counted as extra spending or income. | Fully implemented and tested | D2 |
| 1001 | Planned budget. | Fully implemented and tested | D2, K2 |
| 1002 | Actual spending. | Fully implemented and tested | D2 |
| 1003 | Remaining amounts by category. | Fully implemented and tested | D2 |
| 1004 | Fixed and variable expenses. | Fully implemented and tested | D2, K2 |
| 1005 | Spending history. | Fully implemented and tested | D2, K2 |
| 1006 | Budget templates. | Implemented but unverified | D2 |
| 1007 | Custom categories. | Fully implemented and tested | D2, K2 |
| 1008 | Rollover options. | Fully implemented and tested | D2 |
| 1009 | Monthly financial reviews. | Fully implemented and tested | D2, K2 |
| 1013 | Create pixel-art savings jars that visually fill as recorded contributions increase. | Fully implemented and tested | D2, K2 |
| 1015 | Allow goals for emergency funds, travel, education, moving abroad, technology purchases, a future home or any other personal ambition. | Fully implemented and tested | D2, K2 |
| 1019 | Subscription tracker. | Fully implemented and tested | D2, K2 |
| 1020 | Bill reminders. | Fully implemented and tested | D2, K2 |
| 1021 | Wishlist. | Fully implemented and tested | D2, K2 |
| 1022 | Planned purchases. | Fully implemented and tested | D2, K2 |
| 1023 | Debt tracking. | Fully implemented and tested | D2, K2 |
| 1024 | Repayment tracking. | Fully implemented and tested | D2, K2 |
| 1025 | Net-worth overview based on user-entered records. | Fully implemented and tested | D2 |
| 1026 | Spending reports. | Fully implemented and tested | D2, K2 |
| 1027 | CSV import and export. | Fully implemented and tested | G1 |
| 1028 | Excel budget imports. | Fully implemented and tested | G1 |
| 1029 | Supported bank statement imports. | Fully implemented and tested | G1 |
| 1030 | Receipt uploads. | Fully implemented and tested | D2, K11 |
| 1031 | Optional authorized bank integrations in later phases. | Blocked by an external dependency or decision | X1 |
| 1033 | Use transparent calculations. | Fully implemented and tested | D2 |
| 1035 | Never request bank passwords. | Implemented but unverified | D2 |
| 1037 | Do not make unqualified investment, tax or legal recommendations. | Direction, not a feature | None |

### 15. LIBRARY: BOOKS, MOVIES, MUSIC AND CULTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1041 | Create a personal collection space inspired by early internet fandom pages, digital bookshelves and media directories. | Direction, not a feature | None |
| 1047 | Currently reading. | Fully implemented and tested | E1, K3 |
| 1048 | Want to read. | Fully implemented and tested | E1, K3 |
| 1049 | Finished. | Fully implemented and tested | E1, K3 |
| 1050 | Paused. | Fully implemented and tested | E1, K3 |
| 1051 | Did not finish. | Fully implemented and tested | E1, K3 |
| 1052 | Covers. | Fully implemented and tested | E1, K3 |
| 1053 | Authors. | Fully implemented and tested | E1, K3 |
| 1054 | Genres. | Fully implemented and tested | E1, K3 |
| 1055 | Page counts. | Fully implemented and tested | E1, K3 |
| 1056 | Reading progress. | Fully implemented and tested | E1, K3 |
| 1057 | Start and completion dates. | Fully implemented and tested | E1, K3 |
| 1058 | Ratings. | Fully implemented and tested | E1, K3 |
| 1059 | Reviews. | Fully implemented and tested | E1, K3 |
| 1060 | Notes. | Fully implemented and tested | E1, K3 |
| 1061 | Favorite passages entered by the user. | Fully implemented and tested | E1, K3 |
| 1062 | Reading goals. | Fully implemented and tested | E1 |
| 1063 | Challenges. | Fully implemented and tested | E1 |
| 1064 | Reading history. | Fully implemented and tested | E1, K3 |
| 1065 | Reading statistics. | Fully implemented and tested | E1, K3 |
| 1067 | Allow visual bookshelf and list views. | Fully implemented and tested | E1, T2 |
| 1069 | Support Goodreads exports, CSV reading lists and authorized book metadata integrations. | Fully implemented and tested | G1 |
| 1075 | Watchlist. | Fully implemented and tested | E1, K3 |
| 1076 | Currently watching. | Fully implemented and tested | E1, K3 |
| 1077 | Watched movies. | Fully implemented and tested | E1, K3 |
| 1078 | TV series. | Fully implemented and tested | E1, K3 |
| 1079 | Season and episode tracking. | Fully implemented and tested | E1, K3 |
| 1080 | Posters when authorized. | Blocked by an external dependency or decision | E1, X1 |
| 1081 | Directors. | Fully implemented and tested | E1, K3 |
| 1082 | Genres. | Fully implemented and tested | E1, K3 |
| 1083 | Ratings. | Fully implemented and tested | E1, K3 |
| 1084 | Reviews. | Fully implemented and tested | E1, K3 |
| 1085 | Personal notes. | Fully implemented and tested | E1, K3 |
| 1086 | Dates watched. | Fully implemented and tested | E1, K3 |
| 1087 | Rewatch history. | Fully implemented and tested | E1, K3 |
| 1088 | Favorite films. | Fully implemented and tested | E1, K3 |
| 1089 | Film challenges. | Fully implemented and tested | E1, K3 |
| 1090 | Yearly statistics. | Fully implemented and tested | E1, K3 |
| 1092 | Support Letterboxd exports and imported watchlists. | Fully implemented and tested | G1 |
| 1098 | Favorite songs. | Fully implemented and tested | E1, K3 |
| 1099 | Favorite albums. | Fully implemented and tested | E1, K3 |
| 1100 | Artists. | Fully implemented and tested | E1, K3 |
| 1101 | Current listening obsessions. | Fully implemented and tested | E1, K3 |
| 1102 | Personal playlists. | Fully implemented and tested | E1, K3 |
| 1103 | Album reviews. | Fully implemented and tested | E1, K3 |
| 1104 | Concert memories. | Fully implemented and tested | E1, K3 |
| 1105 | A retro cassette or CD-player-inspired interface for authorized playback or links to licensed music services. | Fully implemented and tested | E1, K3 |
| 1107 | Do not create an unauthorized streaming or copyrighted music reproduction system. | Implemented but unverified | E1 |
| 1113 | Articles. | Fully implemented and tested | E1, K3 |
| 1114 | Essays. | Fully implemented and tested | E1, K3 |
| 1115 | Podcasts. | Fully implemented and tested | E1, K3 |
| 1116 | Documentaries. | Fully implemented and tested | E1, K3 |
| 1117 | Museums. | Fully implemented and tested | E1, K3 |
| 1118 | Artists. | Fully implemented and tested | E1, K3 |
| 1119 | Philosophy. | Fully implemented and tested | E1, K3 |
| 1120 | Cultural events. | Fully implemented and tested | E1, K3 |
| 1121 | Research. | Fully implemented and tested | E1, K3 |
| 1122 | Personal commonplace book. | Fully implemented and tested | E1, K3 |
| 1123 | Saved links. | Fully implemented and tested | E1, K3 |
| 1124 | Interesting ideas. | Fully implemented and tested | E1, K3 |
| 1125 | Personal knowledge archive. | Fully implemented and tested | E1, K3 |
| 1127 | Allow connections to journal entries, learning goals and creative projects. | Fully implemented and tested | E1, K3 |
| 1131 | Allow custom hobby collections for anything, including photography, painting, writing, cooking, coding, gaming, music, languages, fashion, collecting and crafts. | Fully implemented and tested | E1, K3 |
| 1135 | Activities. | Fully implemented and tested | E1, K3 |
| 1136 | Projects. | Fully implemented and tested | E1, K3 |
| 1137 | Goals. | Fully implemented and tested | E1, K3 |
| 1138 | Resources. | Fully implemented and tested | E1, K3 |
| 1139 | Photographs. | Fully implemented and tested | E1, K3 |
| 1140 | Progress logs. | Fully implemented and tested | E1, K3 |
| 1141 | Notes. | Fully implemented and tested | E1, K3 |
| 1143 | Allow hobbies to exist without productivity goals. Enjoyment is enough. | Fully implemented and tested | E1, K3 |
| 1147 | Create a nostalgic personal profile page inspired by old internet homepages. | Implemented but unverified | E1 |
| 1151 | Favorite book. | Fully implemented and tested | E1, K3 |
| 1152 | Favorite film. | Fully implemented and tested | E1, K3 |
| 1153 | Favorite song. | Fully implemented and tested | E1, K3 |
| 1154 | Favorite album. | Fully implemented and tested | E1, K3 |
| 1155 | Favorite food. | Fully implemented and tested | E1, K3 |
| 1156 | Favorite drink. | Fully implemented and tested | E1, K3 |
| 1157 | Favorite outfit. | Fully implemented and tested | E1, K3 |
| 1158 | Favorite place. | Fully implemented and tested | E1, K3 |
| 1159 | Favorite quotation. | Fully implemented and tested | E1, K3 |
| 1160 | Current obsession. | Fully implemented and tested | E1, K3 |
| 1161 | Current aesthetic. | Fully implemented and tested | E1, K3 |
| 1162 | Current hobby. | Fully implemented and tested | E1, K3 |
| 1163 | Games currently playing. | Fully implemented and tested | E1, K3 |
| 1164 | Things to look forward to. | Fully implemented and tested | E1, K3 |
| 1166 | Archive previous favorites so the user can see how their tastes change over time. | Fully implemented and tested | E1, K3 |

### 16. ARCHIVE: MY LIFE AND MEMORIES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1170 | This should be one of the most emotionally meaningful sections. | Direction, not a feature | None |
| 1174 | Best memories. | Fully implemented and tested | E2, K3, K11 |
| 1175 | Small happy moments. | Fully implemented and tested | E2, K3, K11 |
| 1176 | Achievements. | Fully implemented and tested | E2, K3, K11 |
| 1177 | Photographs. | Fully implemented and tested | E2, K3, K11 |
| 1178 | Videos. | Fully implemented and tested | E2, K3, K11 |
| 1179 | Voice notes. | Fully implemented and tested | E2, K3, K11 |
| 1180 | Tickets. | Fully implemented and tested | E2, K3, K11 |
| 1181 | Souvenirs. | Fully implemented and tested | E2, K3, K11 |
| 1182 | Places visited. | Fully implemented and tested | E2, K3, K11 |
| 1183 | Memories with friends and family. | Fully implemented and tested | E2, K3, K11 |
| 1184 | Unexpected experiences. | Fully implemented and tested | E2, K3, K11 |
| 1185 | Things they never want to forget. | Fully implemented and tested | E2, K3, K11 |
| 1187 | Every memory can have a date, caption, tags, optional location, people and linked journal entry. | Fully implemented and tested | E2, K3, K11 |
| 1191 | Create a cute pixel-art jar that fills with little notes as memories are saved. | Fully implemented and tested | E2, K3, K11 |
| 1193 | Allow the user to retrieve a random memory. | Fully implemented and tested | E2, K3, K11 |
| 1199 | Polaroid photographs. | Fully implemented and tested | E3, K6 |
| 1200 | Handwritten captions. | Fully implemented and tested | E3, K6 |
| 1201 | Stickers. | Fully implemented and tested | E3, K6 |
| 1202 | Postcards. | Fully implemented and tested | E3, K6 |
| 1203 | Tickets. | Fully implemented and tested | E3, K6 |
| 1204 | Stamps. | Fully implemented and tested | E3, K6 |
| 1205 | Decorative paper. | Fully implemented and tested | E3, K6 |
| 1206 | Collages. | Fully implemented and tested | E3, K6 |
| 1207 | Original artwork. | Implemented but unverified | E3 |
| 1209 | Support dragging, resizing and arranging photographs. | Fully implemented and tested | E3, K6 |
| 1211 | Allow importing photos directly from the camera roll or device files. | Fully implemented and tested | E3, K6 |
| 1213 | Allow exporting scrapbook pages. | Fully implemented and tested | E3, K6 |
| 1217 | Optionally resurface past memories and journal entries from previous years. | Fully implemented and tested | E2, K3, K11 |
| 1219 | Allow sensitive memories to be excluded. | Fully implemented and tested | E2, K3, K11 |
| 1223 | Generate an editable yearly recap based on the user's actual records. | Fully implemented and tested | E2, K3, K11 |
| 1227 | Best photographs. | Fully implemented and tested | E2, K3, K11 |
| 1228 | Favorite memories. | Fully implemented and tested | E2, K3, K11 |
| 1229 | Books read. | Fully implemented and tested | E2, K3, K11 |
| 1230 | Movies watched. | Fully implemented and tested | E2, K3, K11 |
| 1231 | Favorite music. | Fully implemented and tested | E2, K3, K11 |
| 1232 | Trips. | Fully implemented and tested | E2, K3, K11 |
| 1233 | Goals achieved. | Fully implemented and tested | E2, K3, K11 |
| 1234 | Projects. | Fully implemented and tested | E2, K3, K11 |
| 1235 | New skills. | Fully implemented and tested | E2, K3, K11 |
| 1236 | Favorite meals. | Fully implemented and tested | F1 |
| 1237 | New hobbies. | Fully implemented and tested | E2, K3, K11 |
| 1238 | Personal discoveries. | Fully implemented and tested | E2, K3, K11 |
| 1239 | Meaningful changes. | Fully implemented and tested | E2, K3, K11 |
| 1240 | A letter to the next year's self. | Fully implemented and tested | E2, K3, K11 |
| 1242 | Make the yearbook feel like a personal digital magazine or vintage annual. | Implemented but unverified | E2 |
| 1244 | Allow exporting it as a PDF or image album. | Fully implemented and tested | E2, T2 |

### 17. THE PHOTOBOOTH

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1248 | Use the attached updated blue-and-cream photobooth mockup as the primary design reference. | Blocked by an external dependency or decision | X2 |
| 1250 | This must be an actual photobooth, not a decorative image. | Fully implemented and tested | E4, T2 |
| 1254 | Live camera preview. | Fully implemented and tested | E4, T2 |
| 1255 | Front and rear camera support where available. | Implemented but unverified | E4 |
| 1256 | Camera permissions. | Implemented but unverified | E4 |
| 1257 | Three- or four-photo sequences. | Fully implemented and tested | E4, T2 |
| 1258 | Adjustable countdown. | Fully implemented and tested | E4, T2 |
| 1259 | Shutter animation. | Implemented but unverified | E4 |
| 1260 | Optional shutter sound. | Implemented but unverified | E4 |
| 1261 | Retakes. | Fully implemented and tested | E4, K6 |
| 1262 | Single-photo mode. | Fully implemented and tested | E4, K6 |
| 1263 | Uploading existing photos. | Fully implemented and tested | E4, K6 |
| 1264 | Black-and-white filters. | Fully implemented and tested | E4, K6 |
| 1265 | Sepia. | Fully implemented and tested | E4, K6 |
| 1266 | Vintage film. | Fully implemented and tested | E4, K6 |
| 1267 | Warm analog colors. | Fully implemented and tested | E4, K6 |
| 1268 | Soft grain. | Fully implemented and tested | E4, K6 |
| 1269 | Natural color. | Fully implemented and tested | E4, K6 |
| 1270 | Custom frames. | Fully implemented and tested | E4, K6 |
| 1271 | Stickers. | Fully implemented and tested | E4, K6 |
| 1272 | Date stamps. | Fully implemented and tested | E4, K6 |
| 1273 | Captions. | Fully implemented and tested | E4, K6 |
| 1277 | After the photograph sequence, create an original animated pastel-blue and cream pixel-art printer. | Fully implemented and tested | E4, T2 |
| 1279 | The photograph strip should gradually emerge from the printer slot, as though it is being physically printed. | Fully implemented and tested | E4, T2 |
| 1281 | Make this tactile, satisfying and delightful. | Direction, not a feature | None |
| 1285 | Classic vertical three-photo strips. | Fully implemented and tested | E4, K6 |
| 1286 | Four-photo strips. | Fully implemented and tested | E4, K6 |
| 1287 | Custom borders. | Fully implemented and tested | E4, K6 |
| 1288 | Black or cream frames. | Fully implemented and tested | E4, K6 |
| 1289 | Dates and captions. | Fully implemented and tested | E4, K6 |
| 1290 | Two-inch by six-inch strip layouts. | Fully implemented and tested | E4, K6 |
| 1291 | Four-inch by six-inch layouts containing two strips. | Fully implemented and tested | E4, K6 |
| 1295 | Saving a strip to The Archive. | Fully implemented and tested | E4, T2 |
| 1296 | Adding it to a journal entry. | Fully implemented and tested | E4, K6 |
| 1297 | Adding it to a scrapbook. | Fully implemented and tested | E4, T2 |
| 1298 | Downloading high-resolution JPG or PNG. | Fully implemented and tested | E4, K6 |
| 1299 | Exporting a print-ready PDF. | Fully implemented and tested | E4, K6 |
| 1300 | Printing through the device's available print dialog. | Fully implemented and tested | E4, K16: printed pages were drawn as PDF; no paper was used |
| 1301 | Sharing a selected strip. | Fully implemented and tested | E4, K16: with a stand-in for the share menu |
| 1302 | Deleting unwanted images. | Fully implemented and tested | E4, K16 |
| 1304 | Users should also be able to import existing photographs and turn them into a photobooth strip without using the camera. | Fully implemented and tested | E4, K6 |
| 1306 | Do not upload captured photos until the user chooses to save them. | Fully implemented and tested | E4, K6 |
| 1308 | The printer animation is digital. Actual paper printing requires a compatible connected printer. | Direction, not a feature | None |

### 18. TRAVEL AND ADVENTURES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1312 | Create a travel planner and personal travel journal. | Direction, not a feature | None |
| 1316 | Travel wishlist. | Fully implemented and tested | E2, K3, K11 |
| 1317 | Upcoming trips. | Fully implemented and tested | E2, K3, K11 |
| 1318 | Past trips. | Fully implemented and tested | E2, K3, K11 |
| 1319 | Destinations. | Fully implemented and tested | E2, K3, K11 |
| 1320 | Itineraries. | Fully implemented and tested | E2, K3, K11 |
| 1321 | Packing lists. | Fully implemented and tested | E2, K3, K11 |
| 1322 | Reservations. | Fully implemented and tested | E2, K3, K11 |
| 1323 | Travel budget. | Fully implemented and tested | E2, K3, K11 |
| 1324 | Travel expenses. | Fully implemented and tested | E2, K3, K11 |
| 1325 | Restaurants. | Fully implemented and tested | E2, K3, K11 |
| 1326 | Museums. | Fully implemented and tested | E2, K3, K11 |
| 1327 | Attractions. | Fully implemented and tested | E2, K3, K11 |
| 1328 | Saved maps and links. | Fully implemented and tested | E2, K3, K11 |
| 1329 | Travel photographs. | Fully implemented and tested | E2, K3, K11 |
| 1330 | Travel journal. | Fully implemented and tested | E2, K3, K11 |
| 1331 | Reflections. | Fully implemented and tested | E2, K3, K11 |
| 1332 | Souvenirs. | Fully implemented and tested | E2, K3, K11 |
| 1333 | Places visited. | Fully implemented and tested | E2, K3, K11 |
| 1334 | Optional map of visited destinations. | Fully implemented and tested | E2, T2 |
| 1336 | Allow importing itineraries, packing lists, reservation documents, trip plans and photographs. | Fully implemented and tested | G1, K8 |
| 1338 | Connect trips to the calendar, budget, vision boards, journal and archive. | Fully implemented and tested | E2, K3, K11 |

### 19. THE GAZETTE: MY PERSONAL NEWSPAPER

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1342 | Create a newspaper inspired by old internet portals combined with vintage editorial layouts. | Direction, not a feature | None |
| 1344 | The experience should help users stay informed without doomscrolling. | Direction, not a feature | None |
| 1348 | World news. | Fully implemented and tested | E5, K3, K12 |
| 1349 | Local news. | Fully implemented and tested | E5, K3, K12 |
| 1350 | Politics. | Fully implemented and tested | E5, K3, K12 |
| 1351 | Business. | Fully implemented and tested | E5, K3, K12 |
| 1352 | Economics. | Fully implemented and tested | E5, K3, K12 |
| 1353 | Technology. | Fully implemented and tested | E5, K3, K12 |
| 1354 | Science. | Fully implemented and tested | E5, K3, K12 |
| 1355 | Culture. | Fully implemented and tested | E5, K3, K12 |
| 1356 | Literature. | Fully implemented and tested | E5, K3, K12 |
| 1357 | Cinema. | Fully implemented and tested | E5, K3, K12 |
| 1358 | Arts. | Fully implemented and tested | E5, K3, K12 |
| 1359 | Architecture. | Fully implemented and tested | E5, K3, K12 |
| 1360 | Design. | Fully implemented and tested | E5, K3, K12 |
| 1361 | Environment. | Fully implemented and tested | E5, K3, K12 |
| 1362 | Career-related industries. | Fully implemented and tested | E5, K3, K12 |
| 1363 | User-defined interests. | Fully implemented and tested | E5, K3, K12 |
| 1367 | Retrieve headlines from authorized news APIs, RSS feeds and reputable publishers. | Fully implemented and tested | E5 |
| 1368 | Display original source, headline, publication date and link. | Fully implemented and tested | E5, K3 |
| 1369 | Group duplicate coverage where possible. | Fully implemented and tested | E5 |
| 1370 | Offer properly attributed summaries based on permitted source material. | Implemented but unverified | E5 |
| 1371 | Save articles to a reading list. | Fully implemented and tested | E5, K3 |
| 1372 | Add personal notes. | Fully implemented and tested | E5, K3 |
| 1373 | Filter topics. | Fully implemented and tested | E5, K3 |
| 1374 | Mute unwanted subjects. | Fully implemented and tested | E5 |
| 1375 | Distinguish news from opinion. | Fully implemented and tested | E5, K11 |
| 1376 | Show last-updated information. | Fully implemented and tested | E5, K3 |
| 1377 | Display honest error and offline states. | Fully implemented and tested | E5 |
| 1379 | Allow source customization and RSS import. | Fully implemented and tested | E5 |
| 1381 | Possible sources include Reuters, AP, BBC, The Guardian, The New Yorker and relevant specialist publications. | Implemented but unverified | E5 |
| 1383 | I have a New Yorker subscription, so allow links to open the original publication using the user's own authorized access. | Fully implemented and tested | E5, K3 |
| 1385 | Do not bypass paywalls or assume a personal subscription authorizes copying articles into the application. | Implemented but unverified | E5 |
| 1391 | Selected headlines. | Fully implemented and tested | E5, K3 |
| 1392 | Today's schedule. | Fully implemented and tested | E5, K3 |
| 1393 | Main priorities. | Fully implemented and tested | E5, K3 |
| 1394 | An article worth reading. | Implemented but unverified | E5 |
| 1395 | A cultural discovery. | Implemented but unverified | E5 |
| 1396 | Optional weather. | Fully implemented and tested | E5, K12 |
| 1397 | A short companion message. | Implemented but unverified | E5 |
| 1399 | Keep the amount of information manageable. | Implemented but unverified | E5 |

### 20. THE MASCOT: MY DIGITAL COMPANION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1403 | Create an original animated companion that lives in the application. | Fully implemented and tested | E6, K11 |
| 1405 | The default mascot can be a tiny pixel-art black-and-cream cat named Inkwell, as shown in the newest mockups. | Implemented but unverified | E6 |
| 1409 | Owl. | Fully implemented and tested | E6, K11 |
| 1410 | Fox. | Fully implemented and tested | E6, K11 |
| 1411 | Ghost. | Fully implemented and tested | E6, K11 |
| 1412 | Moth. | Fully implemented and tested | E6, K11 |
| 1413 | Turtle. | Fully implemented and tested | E6, K11 |
| 1414 | Tiny computer. | Fully implemented and tested | E6, K11 |
| 1415 | Botanical creature. | Fully implemented and tested | E6, K11 |
| 1417 | Allow naming and personality customization. | Fully implemented and tested | E6, K5 |
| 1421 | Gentle. | Implemented but unverified | E6 |
| 1422 | Witty. | Implemented but unverified | E6 |
| 1423 | Scholarly. | Fully implemented and tested | E6, K5 |
| 1424 | Direct. | Implemented but unverified | E6 |
| 1425 | Encouraging. | Implemented but unverified | E6 |
| 1426 | Quiet. | Implemented but unverified | E6 |
| 1432 | Sleeping. | Fully implemented and tested | E6, K11 |
| 1433 | Reading. | Fully implemented and tested | E6, K11 |
| 1434 | Studying. | Fully implemented and tested | E6, K11 |
| 1435 | Drinking tea. | Fully implemented and tested | E6, K11 |
| 1436 | Typing. | Fully implemented and tested | E6, K11 |
| 1437 | Thinking. | Fully implemented and tested | E6, K11 |
| 1438 | Celebrating. | Fully implemented and tested | E6, K11 |
| 1439 | Watering plants. | Fully implemented and tested | E6, K11 |
| 1440 | Looking out the window. | Fully implemented and tested | E6, K11 |
| 1441 | Keeping the user company. | Implemented but unverified | E6 |
| 1443 | Give the mascot a customizable miniature digital room inspired by nostalgic personal websites. | Fully implemented and tested | E6, K6 |
| 1445 | Allow users to decorate the room with original pixel-art furniture, books, plants, posters and personal objects. | Fully implemented and tested | E6, K6 |
| 1447 | Do not make the mascot appear sick, neglected or upset when users miss tasks. | Direction, not a feature | None |
| 1451 | Allow users to speak to the mascot through an AI chat interface. | Implemented but unverified | C3, X1 |
| 1455 | Daily organization. | Fully implemented and tested | C3 |
| 1456 | Goal-setting. | Fully implemented and tested | C3, K7 |
| 1457 | Productivity. | Fully implemented and tested | C3, K7 |
| 1458 | Accountability. | Fully implemented and tested | C3, K7 |
| 1459 | Five-year planning. | Fully implemented and tested | C3, K7 |
| 1460 | Project breakdown. | Fully implemented and tested | C3, K7 |
| 1461 | Overwhelm. | Fully implemented and tested | C3, K7 |
| 1462 | Habit organization. | Fully implemented and tested | C3, K7 |
| 1463 | Weekly reviews. | Fully implemented and tested | C3, K7 |
| 1464 | Journal prompts. | Fully implemented and tested | C3, K7 |
| 1465 | Career planning. | Fully implemented and tested | C3, K7 |
| 1466 | Personal insights. | Fully implemented and tested | C3, K7 |
| 1467 | Budget organization. | Fully implemented and tested | C3, K7 |
| 1468 | Book and movie discussions. | Fully implemented and tested | C3 |
| 1469 | Remembering user-approved preferences. | Fully implemented and tested | C3, K7 |
| 1471 | The companion should have access only to data that the user explicitly permits. | Fully implemented and tested | C3 |
| 1477 | I drank two glasses of water. | Fully implemented and tested | S1, K7 |
| 1478 | I spent €14.50 on lunch. | Fully implemented and tested | S1, K7 |
| 1479 | I finished chapter three of my book. | Fully implemented and tested | S1 |
| 1480 | Schedule a study session on Thursday. | Fully implemented and tested | S1 |
| 1481 | I watched a movie yesterday. | Fully implemented and tested | S1, K7 |
| 1482 | I'm overwhelmed and don't know where to begin. | Fully implemented and tested | S1, K7 |
| 1483 | Help me organize my week. | Fully implemented and tested | C3, K7 |
| 1484 | I want to work at Apple in five years. Help me create a plan. | Fully implemented and tested | C3, K7 |
| 1486 | Convert these messages into proposed structured actions. | Fully implemented and tested | C3, K7 |
| 1488 | Show an editable preview. | Fully implemented and tested | C3, K7 |
| 1490 | Require confirmation before consequential changes. | Fully implemented and tested | C3, K7 |
| 1492 | Allow undo. | Fully implemented and tested | C3, K7 |
| 1494 | Do not silently edit financial records, delete information or move important commitments. | Fully implemented and tested | C3 |
| 1498 | Create a transparent, editable memory system. | Fully implemented and tested | C3, K7 |
| 1500 | Users should be able to see what the companion remembers, correct inaccurate information, delete memories and disable memory completely. | Fully implemented and tested | C3, K7 |
| 1502 | Provide granular access controls for journaling, moods, wellness, finances and other sensitive areas. | Fully implemented and tested | C3 |
| 1504 | The companion is an AI organizer and supportive tool, not a therapist, doctor or substitute for human relationships. | Fully implemented and tested | C3 |

### 21. NOTIFICATIONS AND REMINDERS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1510 | Calendar events. | Fully implemented and tested | A7 |
| 1511 | Important deadlines. | Fully implemented and tested | A7 |
| 1512 | Daily priorities. | Fully implemented and tested | A7 |
| 1513 | Habits. | Fully implemented and tested | A7 |
| 1514 | Water. | Fully implemented and tested | A7 |
| 1515 | Sleep routines. | Fully implemented and tested | A7 |
| 1516 | Workouts. | Fully implemented and tested | A7 |
| 1517 | Meals. | Fully implemented and tested | A7 |
| 1518 | Bills. | Fully implemented and tested | A7 |
| 1519 | Savings. | Fully implemented and tested | A7 |
| 1520 | Birthdays. | Fully implemented and tested | A7, K5, K11 |
| 1521 | Weekly reviews. | Fully implemented and tested | A7 |
| 1522 | Monthly resets. | Fully implemented and tested | A7 |
| 1523 | Future letters. | Fully implemented and tested | A7, K5, K11 |
| 1524 | Upcoming trips. | Fully implemented and tested | A7, K5, K11 |
| 1525 | Companion check-ins. | Fully implemented and tested | A7 |
| 1529 | Custom times. | Fully implemented and tested | A7, K5, K11 |
| 1530 | Quiet hours. | Fully implemented and tested | A7 |
| 1531 | Snoozing. | Fully implemented and tested | A7, K11 |
| 1532 | Rescheduling. | Fully implemented and tested | A7, K5, K11 |
| 1533 | Notification categories. | Fully implemented and tested | A7, K5, K11 |
| 1534 | Temporary pause. | Fully implemented and tested | A7, K5, K11 |
| 1535 | Daily digests. | Fully implemented and tested | A7 |
| 1536 | Weekly digests. | Fully implemented and tested | A7 |
| 1537 | Full opt-out. | Fully implemented and tested | A7, K5, K11 |
| 1538 | Privacy-safe lock-screen text. | Fully implemented and tested | A7 |
| 1540 | Use actual device or browser capabilities. Where push notifications are unavailable, provide in-app reminders and explain the limitation. | Implemented but unverified | A7 |
| 1542 | Notifications should be useful, not overwhelming. | Direction, not a feature | None |

### 22. STATISTICS AND LIFE INSIGHTS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1546 | Create a central statistics space with original retro-style graphs, charts and visualizations. | Fully implemented and tested | F1, K7 |
| 1552 | Focus time. | Fully implemented and tested | F1, K7 |
| 1553 | Completed tasks. | Fully implemented and tested | F1, K7 |
| 1554 | Time by project. | Fully implemented and tested | B2, K1 |
| 1555 | Planned versus actual time. | Fully implemented and tested | F1, K7 |
| 1556 | Workload. | Implemented but unverified | F1 |
| 1557 | Weekly patterns. | Fully implemented and tested | F1, K7 |
| 1561 | Active goals. | Fully implemented and tested | B1, K1 |
| 1562 | Completed milestones. | Fully implemented and tested | F1, K7 |
| 1563 | Career progress. | Fully implemented and tested | B1, K1 |
| 1564 | Five-year roadmap. | Fully implemented and tested | B1, K1 |
| 1565 | Goal-linked activities. | Fully implemented and tested | B1, K1 |
| 1569 | Water. | Fully implemented and tested | F1, K7 |
| 1570 | Sleep. | Fully implemented and tested | F1, K7 |
| 1571 | Workout history. | Fully implemented and tested | F1, K7 |
| 1572 | Habit consistency. | Fully implemented and tested | F1, K7 |
| 1573 | Mood. | Fully implemented and tested | F1, K7 |
| 1574 | Energy. | Fully implemented and tested | F1, K7 |
| 1578 | Income. | Fully implemented and tested | F1, K7 |
| 1579 | Expenses. | Fully implemented and tested | F1, K7 |
| 1580 | Spending categories. | Fully implemented and tested | F1, K7 |
| 1581 | Budget comparisons. | Fully implemented and tested | D2, K2 |
| 1582 | Savings progress. | Fully implemented and tested | D2, K2 |
| 1586 | Books read. | Fully implemented and tested | F1, K7 |
| 1587 | Reading time. | Fully implemented and tested | F1, K7 |
| 1588 | Movies watched. | Fully implemented and tested | F1, K7 |
| 1589 | Favorite genres. | Fully implemented and tested | F1, K7 |
| 1590 | Hobbies. | Fully implemented and tested | F1, K7 |
| 1591 | New interests. | Implemented but unverified | F1 |
| 1595 | Memories. | Fully implemented and tested | F1, K7 |
| 1596 | Places visited. | Fully implemented and tested | E2, K3, K11 |
| 1597 | Experiences. | Fully implemented and tested | F1, K7 |
| 1598 | Milestones. | Fully implemented and tested | F1, K7 |
| 1599 | Year in photographs. | Fully implemented and tested | E2, K3, K11 |
| 1601 | Support daily, weekly, monthly, quarterly, annual and all-time filters. | Fully implemented and tested | F1, K7 |
| 1603 | Use actual logged information and clear calculation methods. | Fully implemented and tested | F1, K7 |
| 1605 | Missing data is not zero data. | Fully implemented and tested | F1 |
| 1607 | Do not calculate a universal life score or measure a person's worth through their output. | Direction, not a feature | None |

### 23. FALLING FORWARD: THE RESET SYSTEM

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1611 | Create a dedicated feature for when life becomes chaotic. | Fully implemented and tested | B5, K1, K7 |
| 1613 | If the user returns after several missed days, welcome them back gently. | Implemented but unverified | E6 |
| 1617 | Start fresh today. | Fully implemented and tested | B5, K1, K7 |
| 1618 | Review unfinished tasks. | Fully implemented and tested | B5, K1, K7 |
| 1619 | Reschedule selected commitments. | Fully implemented and tested | B5 |
| 1620 | Archive things that no longer matter. | Fully implemented and tested | B5 |
| 1621 | Choose one essential action. | Fully implemented and tested | B5, K1, K7 |
| 1622 | Choose one action for the future. | Fully implemented and tested | B5, K1, K7 |
| 1623 | Choose one restorative or enjoyable activity. | Fully implemented and tested | B5, K1, K7 |
| 1624 | Reflect on what happened, optionally. | Fully implemented and tested | B5, K1, K7 |
| 1625 | Rebuild a realistic plan. | Fully implemented and tested | B5, K1, K7 |
| 1629 | Sunday reset. | Fully implemented and tested | B5, K1, K7 |
| 1630 | Monthly reset. | Fully implemented and tested | B5, K1, K7 |
| 1631 | Annual reset. | Fully implemented and tested | B5, K1, K7 |
| 1632 | Study reset. | Fully implemented and tested | B5, K1, K7 |
| 1633 | Career reset. | Fully implemented and tested | B5, K1, K7 |
| 1634 | Financial reset. | Fully implemented and tested | B5, K1, K7 |
| 1635 | Home reset. | Fully implemented and tested | B5, K1, K7 |
| 1636 | Custom resets. | Fully implemented and tested | B5, K1, K7 |
| 1638 | Never erase historical records or falsely mark missed habits as completed. | Fully implemented and tested | B5 |
| 1640 | Celebrate returning rather than perfection. | Direction, not a feature | None |

### 24. LIFE ADMINISTRATION AND CUSTOM MODULES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1646 | Important dates. | Fully implemented and tested | D3, K3 |
| 1647 | Contacts. | Fully implemented and tested | D3, K3 |
| 1648 | Gift ideas. | Fully implemented and tested | D3, K3 |
| 1649 | Birthday reminders. | Fully implemented and tested | A7 |
| 1650 | Relationships. | Fully implemented and tested | D3, K3 |
| 1651 | Wishlists. | Fully implemented and tested | D3, K3 |
| 1652 | Home organization. | Fully implemented and tested | D3, K3 |
| 1653 | Cleaning schedules. | Fully implemented and tested | D3, K3 |
| 1654 | Shopping lists. | Fully implemented and tested | D3, K3 |
| 1655 | Pantry organization. | Fully implemented and tested | D1, K2 |
| 1656 | Wardrobe. | Removed on request, 1 January 2027 | D3, K3 |
| 1657 | Outfit planning. | Fully implemented and tested | D3, K3 |
| 1658 | Personal inventories. | Fully implemented and tested | D3, K3 |
| 1659 | Appointments. | Fully implemented and tested | D3, K3 |
| 1660 | Document organization. | Fully implemented and tested | D3, K3 |
| 1661 | Bookmarks. | Fully implemented and tested | D3, K3 |
| 1662 | Notes. | Fully implemented and tested | D3, K3 |
| 1663 | Decision journal. | Fully implemented and tested | D3, K3 |
| 1664 | Bucket lists. | Fully implemented and tested | D3, K3 |
| 1665 | Creative ideas. | Fully implemented and tested | D3, K3 |
| 1666 | Personal resources. | Fully implemented and tested | D3, K3 |
| 1668 | Most importantly, include a custom tracker creator. | Fully implemented and tested | D4 |
| 1672 | Text fields. | Fully implemented and tested | D4 |
| 1673 | Numbers. | Fully implemented and tested | D4 |
| 1674 | Dates. | Fully implemented and tested | D4 |
| 1675 | Checkboxes. | Fully implemented and tested | D4 |
| 1676 | Ratings. | Fully implemented and tested | D4 |
| 1677 | Selectable categories. | Fully implemented and tested | D4 |
| 1678 | Tags. | Fully implemented and tested | D4 |
| 1679 | Photographs. | Fully implemented and tested | D4, K6 |
| 1680 | Attachments. | Fully implemented and tested | D4, K6 |
| 1681 | Progress targets. | Fully implemented and tested | D4, K6 |
| 1682 | Custom views. | Fully implemented and tested | D4, K6 |
| 1683 | Reminders. | Fully implemented and tested | A7, K5, K11 |
| 1685 | The application needs to grow with its users and support interests that were not anticipated during development. | Direction, not a feature | None |
| 1687 | Do not make it an insecure password manager or encourage unnecessary storage of sensitive identity documents. | Direction, not a feature | None |

### 25. UNIVERSAL IMPORT SYSTEM

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1691 | This is non-negotiable. | Direction, not a feature | None |
| 1693 | I do not want people to have to rebuild their existing lives manually inside the application. | Direction, not a feature | None |
| 1695 | Include a universal Import button in the main toolbar and context-specific import buttons wherever appropriate. | Fully implemented and tested | G1, K8 |
| 1697 | Support file selection, drag-and-drop, copy-and-paste and mobile camera or photo-library access. | Implemented but unverified | G1 |
| 1701 | JPG. | Fully implemented and tested | G1, K16 |
| 1702 | PNG. | Fully implemented and tested | G1, K8 |
| 1703 | WebP. | Fully implemented and tested | G1, K16 |
| 1704 | HEIC. | Fully implemented and tested | G1, T2 |
| 1705 | PDFs. | Fully implemented and tested | G1, K8 |
| 1706 | Word documents. | Fully implemented and tested | G1 |
| 1707 | TXT. | Fully implemented and tested | G1 |
| 1708 | Markdown. | Fully implemented and tested | G1 |
| 1709 | CSV. | Fully implemented and tested | G1 |
| 1710 | Excel spreadsheets. | Fully implemented and tested | G1 |
| 1711 | ICS calendar files. | Fully implemented and tested | G1 |
| 1712 | Supported JSON exports. | Fully implemented and tested | G1 |
| 1713 | Audio attachments. | Fully implemented and tested | G1, K8 |
| 1714 | Video attachments. | Fully implemented and tested | G1, K8 |
| 1715 | URLs. | Fully implemented and tested | G1 |
| 1716 | Website bookmarks. | Fully implemented and tested | G1 |
| 1720 | Home and personalization: Profile photos, wallpapers, icons, backgrounds and images. | Fully implemented and tested | E6, K5 |
| 1722 | Planner: Calendar events, schedules, tasks, checklists and existing plans. | Fully implemented and tested | G1 |
| 1724 | Future: Five-year plans, goals, milestone spreadsheets, PDFs, documents and career roadmaps. | Fully implemented and tested | G1 |
| 1726 | Vision boards: Photographs, screenshots, collages, illustrations, Pinterest links and inspiration files. | Fully implemented and tested | E3, K6 |
| 1728 | Journal: Existing diary entries, notes, writing and documents. | Fully implemented and tested | G1, K8 |
| 1730 | Wellness: Workout plans, supported health exports and habit records. | Fully implemented and tested | G1 |
| 1732 | Meals: Recipes, meal plans, grocery lists and recipe documents. | Fully implemented and tested | G1 |
| 1734 | Budget: Bank statement CSVs, Excel budgets, existing transactions and receipts. | Fully implemented and tested | G1 |
| 1736 | Library: Goodreads exports, Letterboxd exports, reading lists, watchlists and personal collections. | Fully implemented and tested | G1 |
| 1738 | Archive: Photographs, videos, voice notes, scanned keepsakes and existing memories. | Fully implemented and tested | G1, K8 |
| 1740 | Photobooth: Existing pictures that can be transformed into printable photo strips. | Fully implemented and tested | E4, K6 |
| 1742 | Projects: Documents, project plans, resources, checklists and study materials. | Fully implemented and tested | G1, K8 |
| 1744 | Travel: Existing itineraries, plans, budgets, packing lists and photographs. | Fully implemented and tested | G1, K8 |
| 1746 | Gazette: RSS feeds, publication links and saved articles. | Fully implemented and tested | E5 |
| 1748 | Custom collections: User-defined spreadsheet data and attachments. | Fully implemented and tested | G1, K8 |
| 1754 | File or source selection. | Fully implemented and tested | G1, K8 |
| 1755 | Destination selection. | Fully implemented and tested | G1, K8 |
| 1756 | Parsing where the format is supported. | Fully implemented and tested | G1, K8 |
| 1757 | Data preview. | Fully implemented and tested | G1, T2 |
| 1758 | Column and field mapping. | Fully implemented and tested | G1, K8 |
| 1759 | Duplicate detection. | Fully implemented and tested | A5 |
| 1760 | Validation. | Fully implemented and tested | A5 |
| 1761 | Editing. | Fully implemented and tested | G1, K8 |
| 1762 | Confirmation. | Fully implemented and tested | A5 |
| 1763 | Import history and error reporting. | Fully implemented and tested | A5, K8 |
| 1764 | Undo where practical. | Fully implemented and tested | A5 |
| 1766 | For PDFs, images and unstructured documents, offer optional AI-assisted extraction with explicit user approval. | Fully implemented and tested | C3, G1 |
| 1768 | Do not invent missing information. | Fully implemented and tested | G1 |
| 1770 | Allow users to import files simply as attachments if structured extraction is not available. | Fully implemented and tested | G1, K8 |
| 1772 | Never silently overwrite data. | Fully implemented and tested | A5 |
| 1774 | Do not claim to support a file type until its actual import process works. | Direction, not a feature | None |
| 1776 | Only retrieve material from authorized sources. If automatic importing from an external website is unavailable, allow users to save links or upload their own authorized copies. | Implemented but unverified | G1 |
| 1780 | Allow users to export their records, collections, journals, goals, budgets, media libraries, vision boards, photobooth strips and memories into appropriate formats. | Fully implemented and tested | A5, K8 |
| 1782 | Include full-account data export and backup options. | Fully implemented and tested | A5 |

### 26. EVERYTHING MUST BE CONNECTED

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1786 | Do not build separate mini-applications with unrelated data. | Fully implemented and tested | A5 |
| 1790 | Finishing a book updates the library, reading goal, annual statistics and optional yearbook. | Fully implemented and tested | E1 |
| 1791 | Completing a career course updates the corresponding skill and career roadmap. | Fully implemented and tested | B1 |
| 1792 | Completing a focus session updates the project, associated task and productivity statistics. | Fully implemented and tested | B4, K7 |
| 1793 | Logging a trip expense updates both the trip budget and financial ledger. | Fully implemented and tested | E2, D2, K3, K11 |
| 1794 | Saving a photobooth strip makes it available in the archive and scrapbook without uploading the file twice. | Fully implemented and tested | E4, T2 |
| 1795 | Completing a workout updates the workout log and relevant challenge. | Fully implemented and tested | D1 |
| 1796 | A project milestone can create an associated planner task. | Implemented but unverified | R1 |
| 1797 | A journal entry can connect to a goal, trip, memory or project. | Fully implemented and tested | R1, K4 |
| 1798 | A vision-board image can connect to a goal. | Fully implemented and tested | R1, K4 |
| 1799 | A saved news article can connect to a learning project. | Implemented but unverified | R1 |
| 1800 | A photograph can appear in several collections while referring to the same stored asset. | Fully implemented and tested | A6 |
| 1802 | Use shared records, relationships and stable identifiers. | Fully implemented and tested | A5 |

### 27. UNIVERSAL SEARCH AND QUICK CAPTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1808 | Tasks. | Fully implemented and tested | S1, K8, K11 |
| 1809 | Calendar events. | Fully implemented and tested | S1, K8, K11 |
| 1810 | Goals. | Fully implemented and tested | S1, K8, K11 |
| 1811 | Projects. | Fully implemented and tested | S1, K8, K11 |
| 1812 | Journal entries. | Fully implemented and tested | S1, K8, K11 |
| 1813 | Notes. | Fully implemented and tested | S1, K8, K11 |
| 1814 | Books. | Fully implemented and tested | S1, K8, K11 |
| 1815 | Movies. | Fully implemented and tested | S1, K8, K11 |
| 1816 | Expenses. | Fully implemented and tested | S1, K8, K11 |
| 1817 | Recipes. | Fully implemented and tested | S1, K8, K11 |
| 1818 | Trips. | Fully implemented and tested | S1, K8, K11 |
| 1819 | Memories. | Fully implemented and tested | S1, K8, K11 |
| 1820 | Articles. | Fully implemented and tested | S1, K8, K11 |
| 1821 | Imported files. | Fully implemented and tested | S1, K8, K11 |
| 1822 | Custom collections. | Fully implemented and tested | S1, K8, K11 |
| 1824 | Support filtering by date, category, tag and content type. | Fully implemented and tested | S1, T2 |
| 1826 | Include a universal inbox for unsorted information. | Fully implemented and tested | B3, K1 |
| 1828 | Allow users to capture something immediately and organize it later. | Fully implemented and tested | B3, K1 |
| 1830 | Provide desktop keyboard shortcuts and an accessible command palette. | Fully implemented and tested | S1, T2 |
| 1832 | Include consistent tagging, favoriting, pinning and archiving across the application. | Implemented but unverified | R1 |

### 28. PERSONALIZATION AND SHARING WITH FRIENDS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1836 | Everyone should have an individual private workspace. | Fully implemented and tested | A1 |
| 1840 | Name. | Fully implemented and tested | E6, K5 |
| 1841 | Profile picture. | Fully implemented and tested | E6, K11 |
| 1842 | Personal dashboard. | Fully implemented and tested | E6, K5 |
| 1843 | Theme. | Fully implemented and tested | E6, K5 |
| 1844 | Wallpaper. | Fully implemented and tested | E6, K5 |
| 1845 | Desktop widgets. | Fully implemented and tested | E6, K5 |
| 1846 | Navigation. | Fully implemented and tested | E6, K5 |
| 1847 | Accent colors. | Fully implemented and tested | E6, K5 |
| 1848 | Mascot. | Fully implemented and tested | E6, K5 |
| 1849 | Mascot room. | Fully implemented and tested | E6, K6 |
| 1850 | Goals. | Fully implemented and tested | E6, K5 |
| 1851 | Life areas. | Fully implemented and tested | E6, K5 |
| 1852 | Habits. | Fully implemented and tested | E6, K5 |
| 1853 | Trackers. | Fully implemented and tested | E6, K5 |
| 1854 | Units. | Fully implemented and tested | E6, K5 |
| 1855 | Currency. | Fully implemented and tested | E6, K5 |
| 1856 | Notifications. | Fully implemented and tested | E6, K5 |
| 1858 | Do not make personal profiles public by default. | Fully implemented and tested | A1 |
| 1860 | Allow optional intentional sharing of selected items, such as a photobooth strip, vision board, reading list or scrapbook page. | Fully implemented and tested | E7, T2 |
| 1862 | Users must be able to share the application with their friends without sharing their private personal records. | Fully implemented and tested | A1 |

### 29. PRIVACY AND SECURITY

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1868 | Secure individual accounts. | Fully implemented and tested | A1 |
| 1869 | Authentication. | Fully implemented and tested | A1 |
| 1870 | User-level data access restrictions. | Fully implemented and tested | A1 |
| 1871 | Private workspaces. | Fully implemented and tested | A1 |
| 1872 | Secure file storage. | Fully implemented and tested | A6 |
| 1873 | Appropriate server-side authorization. | Fully implemented and tested | A1 |
| 1874 | Secure sessions. | Fully implemented and tested | A1 |
| 1875 | Privacy settings for individual modules. | Fully implemented and tested | C3, K7 |
| 1876 | Optional app locking where supported. | Fully implemented and tested | A1, T2 |
| 1877 | Data export. | Fully implemented and tested | A5 |
| 1878 | Account deletion. | Fully implemented and tested | A5 |
| 1879 | Data deletion. | Fully implemented and tested | A5 |
| 1880 | Backup and restore options. | Fully implemented and tested | A5 |
| 1882 | Treat journal entries, financial records, wellness information and personal photographs as private information. | Implemented but unverified | A1 |
| 1884 | Do not automatically send sensitive data to AI providers. | Fully implemented and tested | C3 |
| 1886 | Give users explicit control over how their information is used. | Fully implemented and tested | C3 |
| 1888 | Never expose API keys or secrets in client-side code. | Implemented but unverified | A4 |
| 1890 | Test that different user accounts cannot access each other's records. | Fully implemented and tested | A1 |

### 30. TECHNICAL ARCHITECTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1894 | Use a modern, maintainable and scalable architecture. | Direction, not a feature | None |
| 1898 | React. | Implemented but unverified | A4 |
| 1899 | TypeScript. | Direction, not a feature | None |
| 1900 | Next.js or an appropriate equivalent. | Direction, not a feature | None |
| 1901 | PostgreSQL. | Direction, not a feature | None |
| 1902 | Supabase or an equivalent managed backend. | Direction, not a feature | None |
| 1903 | Secure private file storage. | Fully implemented and tested | A6 |
| 1904 | Reusable components. | Implemented but unverified | E6 |
| 1905 | Accessible calendar tools. | Fully implemented and tested | B2, K1 |
| 1906 | Rich-text editing. | Fully implemented and tested | C2, K2 |
| 1907 | Reliable data visualizations. | Implemented but unverified | F1 |
| 1908 | Server-side API integrations. | Fully implemented and tested | E5 |
| 1909 | Progressive Web App functionality. | Implemented but unverified | A4 |
| 1911 | Adapt these decisions to the available environment. | Direction, not a feature | None |
| 1913 | Do not unnecessarily replace an existing functional stack. | Direction, not a feature | None |
| 1917 | Start with a responsive installable Progressive Web App supporting phones, tablets and computers. | Implemented but unverified | A4 |
| 1921 | Application manifest. | Implemented but unverified | A4 |
| 1922 | Original app icons. | Implemented but unverified | A4 |
| 1923 | Installation instructions. | Implemented but unverified | A4 |
| 1924 | Responsive layouts. | Fully implemented and tested | A4, K9 |
| 1925 | Offline-friendly core features. | Fully implemented and tested | A2, T2 |
| 1926 | Synchronization when connectivity returns. | Fully implemented and tested | A2 |
| 1927 | Conflict handling. | Fully implemented and tested | A2 |
| 1928 | Camera permissions. | Implemented but unverified | E4 |
| 1929 | Supported notifications. | Implemented but unverified | A7 |
| 1931 | Plan for native iOS and Android versions or wrappers where native capabilities are required. | Implemented but unverified | A4 |
| 1933 | Do not claim a web app has every native mobile capability. | Direction, not a feature | None |
| 1937 | Real persistence and synchronization are essential. | Fully implemented and tested | A2 |
| 1939 | Do not use localStorage as the sole database for an application intended to sync across multiple devices and accounts. | Fully implemented and tested | A1 |
| 1941 | Local storage may be used for appropriate caching and offline functionality. | Direction, not a feature | None |
| 1943 | Preserve drafts. | Fully implemented and tested | A2, K2 |
| 1945 | Use stable record identifiers, timestamps, database migrations and reliable data relationships. | Fully implemented and tested | A5 |
| 1947 | Never erase existing user data when implementing new features. | Fully implemented and tested | A5 |
| 1953 | Users. | Fully implemented and tested | A1 |
| 1954 | Profiles. | Fully implemented and tested | R1, K4 |
| 1955 | Preferences. | Fully implemented and tested | R1, K4 |
| 1956 | Themes. | Fully implemented and tested | R1, K4 |
| 1957 | Life areas. | Fully implemented and tested | R1, K4 |
| 1958 | Goals. | Fully implemented and tested | R1, K4 |
| 1959 | Milestones. | Fully implemented and tested | R1, K4 |
| 1960 | Projects. | Fully implemented and tested | R1, K4 |
| 1961 | Tasks. | Fully implemented and tested | R1, K4 |
| 1962 | Events. | Fully implemented and tested | R1, K4 |
| 1963 | Habits. | Fully implemented and tested | R1, K4 |
| 1964 | Habit logs. | Fully implemented and tested | R1, K4 |
| 1965 | Focus sessions. | Fully implemented and tested | R1, K4 |
| 1966 | Journal entries. | Fully implemented and tested | R1, K4 |
| 1967 | Moods. | Fully implemented and tested | R1, K4 |
| 1968 | Wellness records. | Fully implemented and tested | R1, K4 |
| 1969 | Workout plans. | Fully implemented and tested | R1, K4 |
| 1970 | Meals. | Fully implemented and tested | R1, K4 |
| 1971 | Recipes. | Fully implemented and tested | R1, K4 |
| 1972 | Financial accounts. | Fully implemented and tested | R1, K4 |
| 1973 | Transactions. | Fully implemented and tested | R1, K4 |
| 1974 | Budgets. | Fully implemented and tested | R1, K4 |
| 1975 | Savings goals. | Fully implemented and tested | R1, K4 |
| 1976 | Media collections. | Fully implemented and tested | R1, K4 |
| 1977 | Hobbies. | Fully implemented and tested | R1, K4 |
| 1978 | Memories. | Fully implemented and tested | R1, K4 |
| 1979 | Trips. | Fully implemented and tested | R1, K4 |
| 1980 | Vision boards. | Fully implemented and tested | R1, K4 |
| 1981 | Challenges. | Fully implemented and tested | R1, K4 |
| 1982 | Notifications. | Fully implemented and tested | R1, K4 |
| 1983 | Personal AI memory. | Fully implemented and tested | R1, K4 |
| 1984 | Custom collections. | Fully implemented and tested | R1, K4 |
| 1985 | Imported files. | Fully implemented and tested | R1, K4 |
| 1986 | Attachments. | Fully implemented and tested | A6 |
| 1987 | Saved articles. | Fully implemented and tested | R1, K4 |
| 1989 | Ensure appropriate ownership and access restrictions throughout. | Fully implemented and tested | A1 |
| 1993 | Treat integrations as independent, configurable services. | Implemented but unverified | A4 |
| 1997 | Authorized calendars. | Partially implemented | A8, K15: two-way with a real CalDAV server on this computer; iCloud and Fastmail were not tried, and Google needs developer access |
| 1998 | Book metadata. | Fully implemented and tested | E1, K12: Open Library was out of reach here, so Apple’s book catalog answered instead |
| 1999 | Movie metadata. | Fully implemented and tested | V7 |
| 2000 | News feeds. | Fully implemented and tested | E5 |
| 2001 | Weather. | Fully implemented and tested | E5, K12 |
| 2002 | Authorized health platforms. | Partially implemented | A9, K15: a phone can send readings to a private address; no phone has tried it |
| 2003 | AI chat. | Blocked by an external dependency or decision | C3, X1 |
| 2004 | Voice transcription. | Blocked by an external dependency or decision | X1 |
| 2005 | Financial imports. | Fully implemented and tested | G1 |
| 2006 | Cloud storage. | Implemented but unverified | A6 |
| 2008 | If an integration requires an API key, paid service or permission, explain this clearly. | Implemented but unverified | A4 |
| 2010 | Provide manual alternatives. | Implemented but unverified | G1 |
| 2012 | Never fake an integration. | Implemented but unverified | A4 |

### 31. ACCESSIBILITY AND USER EXPERIENCE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2018 | Be readable on every screen size. | Fully implemented and tested | T2, K9 |
| 2019 | Support keyboard navigation. | Fully implemented and tested | T2 |
| 2020 | Use comfortable tap targets. | Implemented but unverified | T2 |
| 2021 | Have accessible focus states. | Implemented but unverified | T2 |
| 2022 | Support screen reader labels. | Fully implemented and tested | T2, K10 |
| 2023 | Maintain appropriate color contrast. | Fully implemented and tested | T2, K10 |
| 2024 | Respect reduced-motion settings. | Implemented but unverified | E6 |
| 2025 | Allow sounds and animations to be turned off. | Fully implemented and tested | E6, K5 |
| 2026 | Provide alternatives to drag-and-drop. | Fully implemented and tested | T2, K1 |
| 2027 | Offer clear empty states. | Fully implemented and tested | T2, K5 |
| 2028 | Provide understandable errors. | Implemented but unverified | T2 |
| 2029 | Ask for confirmation before destructive actions. | Fully implemented and tested | T2, K11 |
| 2030 | Offer undo where practical. | Fully implemented and tested | T2 |
| 2032 | The nostalgic style must never make the application difficult to use. | Direction, not a feature | None |
| 2036 | Endless rows of cards. | Direction, not a feature | None |
| 2037 | Overly dense information. | Direction, not a feature | None |
| 2038 | Tiny unreadable fonts. | Direction, not a feature | None |
| 2039 | Excessive popups. | Direction, not a feature | None |
| 2040 | Decorative buttons without purpose. | Direction, not a feature | None |
| 2041 | Overlapping layouts. | Direction, not a feature | None |
| 2042 | Fake progress. | Direction, not a feature | None |
| 2043 | Punitive notifications. | Direction, not a feature | None |
| 2044 | Unnecessary dashboards. | Direction, not a feature | None |
| 2046 | The most important information should be immediately visible, while everything else remains easy to access. | Direction, not a feature | None |

### 32. DEVELOPMENT ROADMAP

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2050 | Do not attempt to superficially generate the entire product in one implementation. | Direction, not a feature | None |
| 2052 | Treat this specification as the complete product roadmap. | Direction, not a feature | None |
| 2058 | Authentication. | Fully implemented and tested | A1 |
| 2059 | User profiles. | Fully implemented and tested | E6, K5 |
| 2060 | Database. | Fully implemented and tested | A5 |
| 2061 | Onboarding. | Fully implemented and tested | E6, T2 |
| 2062 | Secure persistence. | Fully implemented and tested | A1 |
| 2063 | Application navigation. | Fully implemented and tested | E6, K5 |
| 2064 | Retro visual design system. | Fully implemented and tested | E6, K5 |
| 2065 | Responsive desktop and mobile layouts. | Fully implemented and tested | E6, K9 |
| 2066 | Homepage. | Fully implemented and tested | E6, K5 |
| 2067 | Settings. | Fully implemented and tested | E6, K5 |
| 2068 | Calendar. | Fully implemented and tested | B2, B3, K1 |
| 2069 | Tasks. | Fully implemented and tested | B2, B3, K1 |
| 2070 | Basic journal. | Fully implemented and tested | C2, K2 |
| 2071 | Habits. | Fully implemented and tested | D1 |
| 2072 | Water and sleep tracking. | Fully implemented and tested | D1 |
| 2073 | Basic goals. | Fully implemented and tested | B1 |
| 2074 | Shared attachment and import foundations. | Fully implemented and tested | A5, A6 |
| 2080 | Productivity system. | Fully implemented and tested | B2, B4, K1 |
| 2081 | Focus room. | Fully implemented and tested | B2, B4, K1 |
| 2082 | Time tracking. | Fully implemented and tested | B2, B4, K1 |
| 2083 | Project management. | Fully implemented and tested | B2, B4, K1 |
| 2084 | Five-year roadmap. | Fully implemented and tested | B1, K1 |
| 2085 | Career planner. | Fully implemented and tested | B1, K1 |
| 2086 | Goal hierarchy. | Fully implemented and tested | B1 |
| 2087 | Weekly planning. | Fully implemented and tested | B2, K1 |
| 2088 | Monthly planning. | Fully implemented and tested | B2, K1 |
| 2089 | Reset system. | Fully implemented and tested | B5 |
| 2090 | Reflections. | Fully implemented and tested | C2, K2 |
| 2091 | Vision boards. | Fully implemented and tested | E3, K6 |
| 2092 | Notifications. | Fully implemented and tested | A7, K5, K11 |
| 2093 | Productivity statistics. | Fully implemented and tested | F1, K7 |
| 2094 | Goal and project imports. | Fully implemented and tested | G1 |
| 2100 | Full wellness system. | Fully implemented and tested | D1, K2 |
| 2101 | Workout planning. | Fully implemented and tested | D1, K2 |
| 2102 | Meals. | Fully implemented and tested | D1, K2 |
| 2103 | Recipes. | Fully implemented and tested | D1, K2 |
| 2104 | Challenges. | Fully implemented and tested | D1, K2 |
| 2105 | Budgeting. | Fully implemented and tested | D2 |
| 2106 | Transactions. | Fully implemented and tested | D2 |
| 2107 | Savings. | Fully implemented and tested | D2, K2 |
| 2108 | Subscriptions. | Fully implemented and tested | D2, K2 |
| 2109 | Financial imports. | Fully implemented and tested | G1 |
| 2110 | Custom trackers. | Fully implemented and tested | D4 |
| 2116 | Books. | Fully implemented and tested | E1, K3 |
| 2117 | Movies. | Fully implemented and tested | E1, K3 |
| 2118 | Television. | Fully implemented and tested | E1, K3 |
| 2119 | Music collections. | Fully implemented and tested | E1, K3 |
| 2120 | Hobbies. | Fully implemented and tested | E1, K3 |
| 2121 | Personal favorites. | Fully implemented and tested | E1, K3 |
| 2122 | Intellectual library. | Fully implemented and tested | E1, K3 |
| 2123 | Memories. | Fully implemented and tested | E2, K3, K11 |
| 2124 | Scrapbook. | Fully implemented and tested | E3, K6 |
| 2125 | Travel. | Fully implemented and tested | E2, K3, K11 |
| 2126 | Fully functional photobooth. | Fully implemented and tested | E4, T2 |
| 2127 | Annual yearbook. | Fully implemented and tested | E2, K3, K11 |
| 2128 | Newspaper. | Fully implemented and tested | E5, K3 |
| 2129 | Media and archive imports. | Fully implemented and tested | G1, K8 |
| 2135 | Animated companion. | Fully implemented and tested | E6, K11 |
| 2136 | Customizable mascot room. | Fully implemented and tested | E6, K6 |
| 2137 | AI conversation. | Blocked by an external dependency or decision | C3, X1 |
| 2138 | Natural-language capture. | Fully implemented and tested | S1 |
| 2139 | Permission-controlled memory. | Fully implemented and tested | C3 |
| 2140 | Personal insights. | Fully implemented and tested | C4 |
| 2141 | Goal-aware recommendations. | Fully implemented and tested | B2 |
| 2142 | Adaptive planning. | Fully implemented and tested | B2 |
| 2143 | Intelligent document import. | Fully implemented and tested | C3, G1 |
| 2144 | Personalized morning and evening editions. | Fully implemented and tested | E5, K3 |
| 2148 | Cross-device testing. | Blocked by an external dependency or decision | X1 |
| 2149 | Offline and sync testing. | Fully implemented and tested | A2, T2 |
| 2150 | Authentication testing. | Fully implemented and tested | A1 |
| 2151 | Security review. | Implemented but unverified | A1, E7 |
| 2152 | Privacy review. | Implemented but unverified | A1, E7 |
| 2153 | Import and export testing. | Fully implemented and tested | A5, G1 |
| 2154 | Notification testing. | Partially implemented | A7, K5, K11: a real push has not been delivered |
| 2155 | Accessibility review. | Partially implemented | T2, K10: no screen reader has been used |
| 2156 | Performance improvements. | Fully implemented and tested | E6, K8 |
| 2157 | Responsive layout review. | Fully implemented and tested | T2 |
| 2158 | Bug fixes. | Direction, not a feature | None |
| 2159 | Final visual consistency. | Blocked by an external dependency or decision | X2 |
| 2160 | Deployment. | Blocked by an external dependency or decision | X1 |
| 2161 | Installation instructions. | Implemented but unverified | A4 |
| 2163 | Maintain a master feature checklist distinguishing completed, in progress, planned and blocked functionality. | Direction, not a feature | None |
| 2165 | Preserve all previously functioning features between phases. | Direction, not a feature | None |

### 33. QUALITY AND ACCEPTANCE CRITERIA

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2169 | A feature is not complete simply because its page exists. | Direction, not a feature | None |
| 2173 | Creating a goal, breaking it into milestones and linking it to daily tasks. | Fully implemented and tested | B1, D1 |
| 2174 | Completing tasks and updating relevant goal progress. | Fully implemented and tested | B1, D1 |
| 2175 | Saving water, sleep, habit and journal records after closing and reopening the application. | Fully implemented and tested | B1, D1 |
| 2176 | Accessing the same account on different devices. | Fully implemented and tested | A1 |
| 2177 | Preventing different accounts from accessing each other's information. | Fully implemented and tested | A1 |
| 2178 | Editing and deleting records. | Fully implemented and tested | A1 |
| 2179 | Calculating budgets and financial totals accurately. | Fully implemented and tested | D2 |
| 2180 | Supporting calendar time zones, recurrence and rescheduling. | Fully implemented and tested | B2 |
| 2181 | Importing existing photographs into a vision board. | Fully implemented and tested | E3, K6 |
| 2182 | Importing existing goals from a supported file. | Fully implemented and tested | G1, A5 |
| 2183 | Importing transactions from a CSV. | Fully implemented and tested | G1, A5 |
| 2184 | Detecting duplicate imports. | Fully implemented and tested | G1, A5 |
| 2185 | Confirming imports before creating records. | Fully implemented and tested | A5 |
| 2186 | Importing or capturing photographs to create a printable photobooth strip. | Fully implemented and tested | E4, T2 |
| 2187 | Saving the strip in the archive. | Fully implemented and tested | E4, T2 |
| 2188 | Downloading and exporting records correctly. | Fully implemented and tested | A5 |
| 2189 | Preserving historical data after missed days. | Fully implemented and tested | A5 |
| 2190 | Handling unavailable external integrations honestly. | Fully implemented and tested | E1, K12 |
| 2191 | Getting confirmation before consequential AI actions. | Fully implemented and tested | C3 |
| 2192 | Navigating successfully between every completed module. | Fully implemented and tested | T2 |
| 2193 | Displaying functioning mobile, tablet and desktop layouts. | Fully implemented and tested | T2 |
| 2194 | Changing themes without breaking readability. | Fully implemented and tested | T2 |
| 2195 | Maintaining functional features during updates. | Fully implemented and tested | A5 |
| 2197 | Do not use invented demonstration statistics as real user data. | Fully implemented and tested | E6, K5 |
| 2199 | If a sample workspace is provided, mark it clearly as fictional and make it removable. | Direction, not a feature | None |

### 34. WHAT I WANT YOU TO DO FIRST

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2205 | Review the attached visuals. | Blocked by an external dependency or decision | X2 |
| 2206 | Use the newest retro blue-and-cream mockups as the main design references. | Blocked by an external dependency or decision | X2 |
| 2207 | Understand the product's emotional and functional identity. | Direction, not a feature | None |
| 2208 | Define the complete navigation hierarchy. | Implemented but unverified | A4 |
| 2209 | Define the underlying data architecture. | Implemented but unverified | A4 |
| 2210 | Establish the design system. | Implemented but unverified | A4 |
| 2211 | Create the complete master feature checklist. | Direction, not a feature | None |
| 2212 | Identify necessary external services and estimated ongoing costs. | Implemented but unverified | A4 |
| 2213 | Determine which functionality is available immediately and which requires additional integrations. | Implemented but unverified | A4 |
| 2214 | Identify essential architectural decisions. | Direction, not a feature | None |
| 2215 | Begin implementing Phase 1. | Direction, not a feature | None |
| 2217 | Do not stop after making a plan. | Direction, not a feature | None |
| 2219 | Do not stop after making a beautiful homepage. | Direction, not a feature | None |
| 2221 | Do not reduce this into a generic productivity app. | Direction, not a feature | None |
| 2223 | Do not ask me to make every small design or technical decision. | Direction, not a feature | None |
| 2225 | Make thoughtful decisions independently, explain important assumptions and ask me only when a choice materially affects security, cost, architecture or the product's identity. | Direction, not a feature | None |

### 35. THE ULTIMATE EXPERIENCE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2229 | I want this application to feel like the home of someone's entire personal universe. | Direction, not a feature | None |
| 2231 | A nostalgic little internet world that belongs to them. | Direction, not a feature | None |
| 2233 | A place to plan a future career, become more productive, finish projects, save money, build habits, take care of themselves, learn about the world, explore hobbies, understand emotions, collect favorite books and films, take photographs and remember the little moments. | Direction, not a feature | None |
| 2235 | Something beautiful enough to inspire them. | Direction, not a feature | None |
| 2237 | Practical enough to rely on every day. | Direction, not a feature | None |
| 2239 | Intelligent enough to help them recognize their patterns. | Direction, not a feature | None |
| 2241 | Flexible enough to change as they change. | Direction, not a feature | None |
| 2243 | Personal enough to feel like home. | Direction, not a feature | None |
| 2245 | I am ambitious, and I want this application to support that ambition without making my life feel like an endless list of things I have failed to accomplish. | Direction, not a feature | None |
| 2247 | It should hold both my aspirations and the ordinary, imperfect, beautiful experience of being human. | Direction, not a feature | None |
| 2249 | Build a personal corner of the internet that makes life feel exciting again. | Direction, not a feature | None |
| 2251 | EVERFORWARD.exe | Direction, not a feature | None |
| 2253 | MY LIFE. MY ARCHIVE. MY BECOMING. | Direction, not a feature | None |
| 2255 | NO FALLING BEHIND. ONLY FALLING FORWARD. | Direction, not a feature | None |

Fully implemented and tested 1145 · Implemented but unverified 150 · Partially implemented 10 · Missing 0 · Blocked by an external dependency or decision 16 · Direction, not a feature 135.
