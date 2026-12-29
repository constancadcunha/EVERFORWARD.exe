# EVERFORWARD.exe

**My life. My archive. My becoming.**

**No falling behind. Only falling forward.**

A private personal life operating system by **Constança Cunha**. The app combines a planner, a five-year roadmap, a journal, wellness and budget trackers, a media library, a personal archive, and a newspaper in a retro browser-inspired workspace.

## Get started

Requires Node.js 24.7 or later and npm. From the project folder:

```sh
npm ci
npm run dev
```

Open [the local workspace](http://127.0.0.1:5173). Choose **Make it yours** to create a private workspace with your email, a password of at least 12 characters, and a preferred name. You can finish or skip the setup step and change your preferences later. Each account starts empty and sees its own records. The product credit stays Constança Cunha across workspaces.

For the built, installable version, stop the development server and run:

```sh
npm run build
npm start
```

Open the same address. On iPhone or iPad, open the deployed HTTPS address in Safari and use **Share → Add to Home Screen**. On desktop or Android, use the browser’s install menu where supported. The installable app opens in a standalone window. After a successful online visit, it can reopen its interface offline. Reading and saving private records still requires a connection to the server.

## How to use every workspace

### Home and navigation

- **Home** shows a greeting, your local date and time, and seven optional widgets. Choose your three priorities, check off tasks, log water or sleep, check your habits, see upcoming events, peek at a goal, start a journal entry, or open the companion room. Click a date in the calendar to see its agenda.
- The toolbar has **Back**, **Forward**, **Home**, a location bar, **Search**, **Import**, the reminder bell, and **New**. On narrow screens use the bottom navigation and **More** to open the other folders. The window controls collapse individual widgets.
- **New** opens record forms from anywhere, with the current folder’s types listed first. Click a saved record to edit it or use its **Delete** action where available. **Search** finds saved records by title, notes, type, or date. Press **Ctrl+K** or **Cmd+K** to open it.
- In **Settings**, edit your preferred name, current chapter, ambition, time zone, currency, daily water target, and companion name. **Rename folders** changes navigation labels and **Desktop widgets** controls which Home panels appear. You can also disable small animations. The interface respects the device’s reduced-motion preference.
- Seven themes are included. Choose **Dear Internet** for the default retro browser look, **Midnight Library** for dark academia, or **The Greenhouse**, **Terminal 2000**, **The Archive**, **Dream Desktop**, or **The Observatory**.

### Planner

- **Tasks** have editable dates, notes, completion, and a priority flag. Link a task to a goal, project, or trip as relevant. Mark it complete from the list or from Home.
- **Events** can be all-day or timed, have a duration, and repeat daily, weekly, monthly, or yearly. Optionally enter an end date for the repeat. The editor flags time overlaps for the date you’re editing. Click a calendar date to select it, then use **Day**, **Week**, **Month**, or **Year** to filter the record list. Editing a repeating event edits the series.
- **Projects** have status, notes, and optional goal links. Expand a project to see linked records, task completion, and recorded focus minutes. You can add a linked task from the project.
- **Planning notes** offer daily, weekly, and monthly starting points for the selected date. Each is an editable text record.
- **Focus room** is in the calendar panel. Pick a 5-, 15-, 25-, 45-, or 60-minute interval, describe the task, and optionally choose a project. Start, pause, or resume the countdown. Save the elapsed time and what you accomplished. Keep the focus room open to retain a running timer.
- **Reminders** have a date, time, title, and optional notes. The bell shows due reminders, where you can edit them or mark them done. Enable browser alerts from the bell dialog if supported. The workspace checks for reminders while open. Alerts use generic notification text. Background delivery while the app is closed is pending.
- The calendar panel’s **Export calendar** downloads an ICS file. **Import** previews supported ICS events before saving them. Details are under [Import, export, and restore](#import-export-and-restore).

### Future

- **Five-year roadmap** displays five year folders. Move the range backward or forward, select a year, and use **Add goal**. Goals can have a roadmap year, target date, and notes for why they matter or what success looks like. Goals outside the visible range appear under **Other goals**.
- **Milestones and next tasks** shows work linked to that year’s goals. Milestones drive a goal’s progress when present. Otherwise, progress uses completion of linked tasks.
- **Start a career roadmap** creates five editable yearly goals and one milestone per year. Enter a target such as **Work at Apple** and choose a first year. The template covers role research, skill building, experience, portfolio and networking, and applications. Creating the same target and year range again skips matching entries.
- **Vision board** supports notes, links, private photos, multiple named boards, and optional goal links. Add a note or upload a PNG, JPEG, or WebP image. Give a card a new board name to create another selectable board. Drag the handle to move it, use arrow keys while the handle has focus, or use the plus and minus controls to resize it. **Print board** opens the browser’s print dialog, where you can print or save a PDF where supported.

### Journal

- **Journal entry** supports a title, date, and private text, with an optional goal link.
- **Reflections** includes **Weekly review** and **Monthly review** starting points. **Intentions** prompts you to write what matters and one action you can take, with an optional goal link.
- Edits in record forms use a tab-local draft. Reopen the same form after a reload in that tab to recover the draft when the record version still matches. Saving, deleting the record, or signing out clears the applicable local draft. Saved records live on the server and can be reopened in another signed-in browser.

### Wellness

- **Water and sleep** are dated logs. Water totals add the glasses you record against your personal target. Sleep accepts hours and notes. Use quick logging from Home or open the full logs in Wellness to review or edit records.
- **Habits** have a daily check-in. Select the checkbox beside a habit to log it. Select it again to undo today’s check-in. A habit has one check-in per date.
- **Mood check-ins** log mood and energy on 1–5 scales with optional notes. **Workouts** hold training dates, planned or completed status, duration, optional project links, and exercise details in notes. **Meals** hold dates, meal types, planned or logged status, and ingredients or instructions in notes. **Challenges** track status, dates, notes, and optional goal links.
- **Custom trackers** lets you define up to 16 fields per tracker. Field types include text, number, date, checkbox, rating, choice, and tags. Create the tracker, then choose **Log entry**. Entries appear in a table you can reopen and edit. Deleting a tracker keeps its existing entries in the account export.

### Budget

- Pick a **month** and **currency**. Add positive transactions for income and negative transactions for expenses. Each transaction can have a date, category, notes, and an optional trip link. The ledger displays income, expenses, and net for the selected month and currency. Currency is stored on the record. Changing the workspace default leaves past amounts in their saved currencies.
- **Add limit** sets a monthly spending target for a category and currency. For example, enter Food with a limit of 50 EUR, then categorize a transaction of −12.50 EUR as Food. The app shows €12.50 spent out of €50.00.
- **Savings goals** show the saved amount against a target in the chosen currency. Edit the goal to update the balance. Bank connection, automatic transfers, recurring bills, and currency conversion are outside the current ledger.

### Library

- **Books** and **Movies** have separate lists and filters. Save titles, author or director, genre, status, date, rating, notes, and optional links. Add items to your reading or watch list, then mark them **Read** or **Watched**. **Quick completion** records today’s date.
- **Favorites right now**, **Hobbies**, and **Other media** give you separate places for interests and items outside books and films. Completion feeds Stats, and dated finished books and films appear in the Yearbook.

### Archive

- **Memories** hold dated moments, text, collections, and optional links. **Trips** hold a destination, departure date, status, and notes for itineraries or packing. Link events, tasks, expenses, or memories to a trip from their forms, then expand the trip to see its linked records.
- **Photobooth** accepts up to three existing images or camera captures. From **Archive → Photobooth → Open photobooth**, use **Choose photos** or **Open live camera**. Camera access needs browser permission and a secure context such as HTTPS or localhost. The live camera has a three-second countdown. Pick a caption and original color, black and white, or warm film. Select **Develop strip**, then save it to the Archive, download the PNG, or print it.
- **Yearbook** groups dated memories, photo strips, visited trips, and finished media by year. **Files** provides private attachment downloads.

### Gazette

- **Gazette** loads headline links from the public BBC World and The New Yorker feeds. Use **Refresh edition** to request the latest cached edition, or **Save article** to keep a clipping in your workspace. You can also add a link manually.
- Headlines open at their publishers. Use your existing New Yorker sign-in there to read subscriber articles under your subscription. The workspace does not store publisher credentials or import full articles.

### Stats and companion

- **Stats** uses your saved activity. Choose the last 7, 30, or 365 days, or all time. It shows completed tasks and milestones, books read, movies watched, glasses logged and recent hydration by day, mean hours slept, days with habit check-ins, completed workouts, saved memories, logged meals, and focus minutes. The range uses the record date, falling back to creation date where a date is missing. A dash means no relevant records were available.
- **Companion** is the mascot room on Home. Try **Help me reset**, **I have low energy**, **Help me reflect**, or **Help with a goal**. The guided chat suggests a small next step and can open a task, reflection, or intention form for you to review and save. Closing the room clears its conversation. See [Optional AI replies](#optional-ai-replies) for model-powered conversation.

## Import, export, and restore

| Tool | How it works |
| --- | --- |
| **Import → Structured records** | Choose a destination and upload or drop a CSV, JSON, TXT, Markdown, or supported ICS file. You can also paste structured data or one title per line. Choose **Preview records**, check the field mapping, edit the preview’s titles and dates, then confirm. The server validates the batch and skips matching records. The limit is 300 records per batch and 900,000 source characters. |
| **Import → Private attachment** | Choose a destination and save the original file. Each attachment can be up to 12 MB, with 100 MB total storage per workspace. Vision-board photos and photobooth strips also use private storage and have separate upload flows. |
| **Calendar ICS** | Supports basic single events and simple daily, weekly, monthly, or yearly repeats. It accepts floating local times, matching named time zones, and single UTC events converted to the workspace time zone. Unsupported recurrence rules, exceptions, and repeating events in different time zones are reported as skipped. |
| **Settings → Export backup** | Downloads a JSON snapshot containing profile preferences, records, and attachments. Keep the file somewhere private because it contains your workspace data. |
| **Settings → Restore backup** | Choose an EVERFORWARD.exe export, review the record and attachment counts, and confirm the merge. Existing record IDs retain their current values. Missing records and their files are added, with supported links preserved. Profile preferences in the snapshot are kept as reference and do not replace the target account’s settings. |
| **Print and download** | Export events as ICS, print or save a vision board as PDF through the browser, and download a photobooth strip as PNG or print it. |

For a budget import, use a CSV with a header row and signed amounts. This sample is illustrative:

```csv
title,date,amount,category,notes
Lunch,2027-01-03,-12.50,Food,Example expense
Freelance payment,2027-01-04,125.00,Income,Example income
```

Choose **Transaction** as the destination, confirm the column mapping, and review the dates. Structured transaction imports use the workspace’s default currency. Books can map columns such as title, author, and shelf status. Films can map title, date, review notes, and URLs as supported by the preview fields.

## Accounts, privacy, and synchronization

- The React client uses a Node/Express API and SQLite. The server saves accounts, sessions, profiles, typed records, and private attachments. Records belong to an account and have stable IDs, timestamps, and versions. Passwords are hashed with Argon2id for new accounts. The server uses HTTP-only session cookies and checks ownership for private records and attachments.
- Signing in to the same server from a second browser loads the same saved workspace. The client refreshes saved data on focus, on reconnect, and periodically while the workspace is open. If a record has changed since you opened it, the API rejects a stale edit. Refresh before editing it again.
- The service worker caches the app interface and public assets. Private records and files are fetched from the server. Tab-local drafts are separate from saved and synchronized records.
- **Settings → Sign out** ends the current session. **Settings → Delete account** requires your password and permanently removes that account’s records, attachments, and sessions from the active database.
- The database defaults to `data/everforward.sqlite`. Persist and back up the database using SQLite’s backup facilities or a consistent volume snapshot. For a live database, copying only the main file can miss changes in the write-ahead log.

## Optional AI replies

Guided chat works with no external account. For model-powered replies, set both server variables `EVERFORWARD_OPENAI_API_KEY` and `EVERFORWARD_OPENAI_MODEL`, then restart the server. Use a model your API project can access. API usage is billed separately. Keep the key on the server.

After setup, open the mascot room and turn on **Use AI for this conversation**. Sending shares the typed message and recent conversation turns with OpenAI. The app uses `store: false`, does not save model conversations in the workspace, and never attaches your records, files, or profile fields to these requests. Provider data policies still apply. The model can suggest actions. It cannot change your workspace on its own.

The live model path requires credentials and is **unverified on this local setup**. The guided path was verified. [OpenAI API quickstart](https://developers.openai.com/api/docs/quickstart) · [OpenAI API data controls](https://developers.openai.com/api/docs/guides/your-data)

## Hosting and configuration

The preview runs on the current computer. For private access from a phone, iPad, or another computer, deploy one shared server with HTTPS and a persistent backed-up volume under an account you control. All devices must use that server’s URL. A phone’s own `localhost` does not point to this computer.

| Variable | Purpose |
| --- | --- |
| `HOST` | Bind address. Defaults to `127.0.0.1`. |
| `PORT` | Server port. Defaults to `5173`. |
| `EVERFORWARD_DB` | SQLite file path. Defaults to `data/everforward.sqlite`. |
| `NODE_ENV=production` | Enables secure cookies. Set it for an HTTPS deployment. For the built local HTTP preview, run `npm start` without it. |
| `EVERFORWARD_HTTPS=1` | Also enables secure cookies when using HTTPS. |
| `EVERFORWARD_ORIGIN` | The exact public HTTPS origin, with scheme and host, no trailing slash. Required when the address seen by the app differs from the public address. Set it explicitly for shared deployments. |
| `EVERFORWARD_OPENAI_API_KEY` | Optional server-only key for AI replies. |
| `EVERFORWARD_OPENAI_MODEL` | Optional model identifier for AI replies. Both variables are needed. |
| `EVERFORWARD_AI_DAILY_LIMIT` | Optional server-wide daily request cap. Defaults to 100. There is also a per-account cap of 20. |

## Development map

| Path | Responsibility |
| --- | --- |
| [server.mjs](server.mjs) | Express routes, input validation, sessions, SQLite schema and migration, record ownership, import and restore, file storage, RSS and optional AI proxy. |
| [src/main.jsx](src/main.jsx) | App shell, navigation, Home dashboard, Planner and Wellness wiring, dialogs, record writes, and workspace refresh. |
| [src/workspaces.jsx](src/workspaces.jsx) | Future and vision board, Budget, Library, Archive and Photobooth, Gazette, Stats, Companion, reminders, focus room, and custom trackers. |
| [src/forms.jsx](src/forms.jsx) | Authentication, onboarding, settings, record editor and drafts, universal import, and backup restore. |
| [src/components.jsx](src/components.jsx) | Shared windows, dialogs, calendar, record lists, search, and mascot sprite. |
| [src/model.js](src/model.js) and [src/calendar-import.js](src/calendar-import.js) | Workspace and record definitions, themes, API client, date and currency helpers, recurrence, and ICS exchange. |
| [src/style.css](src/style.css) and [public/](public/) | Responsive layout, print styles, themes, original desktop artwork and icons, install manifest, and offline shell. |
| [test/workspace.test.mjs](test/workspace.test.mjs) | Automated API and calendar tests using an isolated temporary database. |

Run `npm test` for ownership, persistence, stale edits, linked records, trackers, approved imports, attachment access, backup restore, and calendar recurrence. Run `npm run build` to validate the production bundle. The main flows were also checked in Chrome at desktop, tablet, and phone widths, including a simulated live camera, a journal draft after reload, and the offline shell. Physical devices and a deployed HTTPS environment remain to be tested.

## What’s still pending

Public hosting, email verification and password recovery, offline editing and sync, closed-app push alerts, native apps, external calendar and health synchronization, advanced recurrence, finance automation, and the remaining personalization and reporting features are tracked in the full checklist.

- [Master feature checklist and acceptance checks](docs/checklist.md)
- [Foundation, navigation, artwork, and service estimates](docs/foundation.md)
