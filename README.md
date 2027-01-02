# EVERFORWARD.exe

**My life. My archive. My becoming.**
**No falling behind. Only falling forward.**

A private personal life operating system by **Constança Cunha**. It holds a planner, a five-year plan, a journal, wellness and money records, a library, a study desk, life admin, an archive with a photobooth, a small newspaper and a companion, in drawn rooms with soft, rounded windows and small touches of the early internet.

Pictures and 17 short recordings, from planning a day to printing a photo strip, are in [docs/showcase](docs/showcase/). They use a fictional account, and were made before the windows were rounded.

## Get started

You need Node.js 24.7 or later and npm. From the project folder:

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) and choose **Make it yours**. You need an email, a password of at least 12 characters and a name. Everything else in the five setup steps is optional. Each account starts empty and can only see its own records.

To look first, choose **Look around a fictional example**. It’s labeled throughout, runs only in your browser and saves nothing.

While changing the code, use `npm run dev` instead.

### Put it on your devices

To use it everywhere, the app needs to be hosted at an HTTPS address first. See [Hosting](#hosting). An iPhone or iPad can also have [an app of its own](#on-an-iphone-or-ipad-from-your-mac), with nothing hosted.

| Device | How to install |
| --- | --- |
| iPhone and iPad | Open the address in Safari, tap **Share**, then **Add to Home Screen**. Open it from there to be able to turn on notices. |
| Android | Open it in Chrome, open the menu, then **Install app** or **Add to Home screen**. |
| Windows, Linux, Mac with Chrome or Edge | Choose the install icon in the address bar. |
| Mac with Safari | **File → Add to Dock**. |

### On an iPhone or iPad, from your Mac

This installs an app that carries the whole workspace: the pages, the pictures and your records. It works anywhere, with the Mac shut down and without internet. You need Xcode, signed in with an Apple ID, and a cable.

```sh
npm start               # the workspace on the Mac
npm run phone           # lets the phone reach it, in a second Terminal window
npm run phone:install   # in a third, with the iPhone or iPad connected and unlocked
```

Open the app and sign in with the email and password you use on the Mac. This first time the Mac has to be on, so everything can be copied. Allow **Local Network** when the phone asks. You can also create an account on the phone and connect it to the Mac later.

**How the two stay the same.** When `npm start` and `npm run phone` are running and the phone is on the same Wi-Fi, changes, removals, photos and files go both ways by themselves: when you open the app, a few seconds after you write something, and once a minute while it is open. **Settings → Privacy and data → This phone and your computer** says when they last agreed.

- If you changed different parts of one thing on each side, both changes are kept.
- If you changed the same part on both, the newer version is used. The other one is kept in that panel, and you can choose it instead.
- An edit on one side wins over a removal on the other. If very many records are gone on one side, nothing is removed until you answer.
- Older versions of goals and tasks come along the first time. After that each side keeps its own history of edits.

**What still needs the Mac.** Shared links, a connected calendar account, the calendar and readings addresses, notices while the app is closed, and the optional AI services. Looking up books, films, music, news and weather needs only internet.

**Every seven days.** With a free Apple ID, Apple lets the app open for a week. Run `npm run phone:install` again to renew it. Your records stay on the phone when you install over the old app. Deleting the app deletes the phone’s copy.

**Privacy.** The connection is encrypted, and only an app installed from your Mac is let in. Other devices on the Wi-Fi are refused before they reach the sign-in page. The keys are made on your Mac and kept in `ios/private` and `ios/App/private`, which git ignores. If you lose the phone, disconnect it on the Mac in **Settings → Privacy and data → Phones with a copy**. If you use another Mac or rename this one, install the app again.

## A tour

Each page shows its main thing first. Everything else is folded, on a tab or under **More**, and opens where it is.

**Anywhere.** **New** adds any kind of record, with everyday ones first. **Search** (⌘K or Ctrl+K) finds records by words, type, tag, category or date, and also runs commands such as “plan my day” or “open projects”. The bell shows notices. Gentle nudges for habits, water, sleep, meals, movement, savings and reviews are off until you choose them in **Settings → Notices**. Click a record to edit it, see its earlier versions or delete it. Most saves and deletes can be undone from the message that follows. Deleting a record that holds files can’t be undone, and the app says so first.

**Two looks.** **Painted rooms** is the one you start with: a drawn room for every folder, with rounded windows, glossy buttons and pixel lettering on the title bars. **Old computer** is the other: grey windows, every folder as a window of icons, a Start menu, and records in a cassette deck that turns only while sound is playing. Switch in **Settings → Look**, which also has the seven themes and, for the old computer, five desktop backgrounds. Both show the same records.

**Every page holds still.** The places of a folder stand in one bar that is the same on every page. Under it is one window, and its size doesn’t depend on what is in it. Pressing the page you are already on changes nothing and loses nothing. In the Planner, **The Desk** takes you back to the room. Movement is short and only answers a hand: a tick squashes, a heart fills, a window tilts while you carry it. To delete something you hold the button until it fills, or press Enter once from the keyboard. Settings can turn the animations off, and the app also follows the setting on your device.

**Typing and writing by hand.** Both happen on the same page. The first two buttons above it choose between **Type** and **Pen**, next to the colors, fonts and sizes. An iPad begins with the pen. A phone and a computer begin with typing. What you choose stays until you open the app again.

With **Type**, the words you select can have a style, one of four fonts, one of four sizes, a color and a highlight. With **Pen**, there is a highlighter, an eraser, three widths, undo and redo, and the line follows how hard you press. If you draw first and then type, the words begin under the drawing. **New colour** makes any color you like and keeps it for both, in every page and letter.

On an iPad, touching the page with a pen always writes. Once a pen has been used, fingers only scroll, so a resting palm leaves no marks. **Write with a finger**, in the pen’s menu, lets a finger write again, and then two fingers scroll. Reflections, study notes, ideas, memories and a few others have **Write by hand** in their form. Handwriting is part of the full backup, prints under the words of its page and can be saved as a picture. It can’t be searched, so give the page a title or a tag. Handwriting keeps its place on the sheet, so on a much narrower screen typed lines wrap differently beside it. This was checked with simulated pen and finger input, not yet on a real iPad or with a real Pencil.

**Lists, dates and times.** Every list, calendar, clock, color and suggestion opens in the app’s own look, on every screen. You can still type a date or a time into its box.

**The journal.** One page is enough, and so is one sentence. A day can hold several pages, and a page can belong to an earlier day. Words are kept on the device while you type and then saved to your workspace, so a lost connection or a closed tab doesn’t lose them. If the same page was changed in two places, you can keep both. The moods in the calendar are the check-ins from Wellness: a day with several shows their average, and each one is still there. A review written in the Journal, the Planner or Stats is the same record in all three. The menu beside **My journal** has notebooks, the scrapbook, importing, exporting and the lock.

A sealed letter is hidden in lists, search and notices until its day, and the companion never receives letters. The journal can also ask for your password before it opens. Both are for the eyes of people near you. Neither is encryption.

**Painted rooms.** The light in a room follows the time of day. Its pages open inside it, with a way back to the room. Everything you can click in a room is also listed underneath it. On a touch screen, tap once to see what an object is and again to open it. **Decorate** opens a small toolbox beside the room, which stays in sight and changes as you choose: light, weather, walls, furniture, photos and stickers. Drag a thing to move it, pull its corner to resize it, and turn it from the handle above. Nothing is kept until you press **Keep**.

**Windows.** Everything you add, change, log or import opens in the same kind of window, in the middle of the screen. It has a title, a close button, **Cancel** and one button that saves, and Escape closes it. If you wrote something, it asks before letting go of it. Closing it leaves you where you were.

**Three ways to work.** Switch between them at any time. They show the same records.

| Workspace | What it’s for |
| --- | --- |
| **Room** | Every folder opens on what’s inside it, as icons or as a painted room. |
| **Practical** | Plain pages, closer together. |
| **Focus** | Only the page you’re on. |

**On a phone.** Phones have their own layout. Five keys stay at the bottom: **Home**, **Planner**, **New**, **Journal** and **Rooms**. **New** opens eight quick things to write down, with what the present page is for above them, and **Rooms** lists every section. Touch the name of a page, at the top, to see the other pages of its section, and **⋯** for search, notices, settings and the way you like to work. The Planner, Journal and Wellness rooms and the focus room are painted upright for a phone, with the names of things written on them. **As a list** shows the same things as plain lines. Every page is as wide as the screen, so you only scroll up and down. Forms and menus open in the middle of the screen, above the keyboard, and a long form takes the whole screen with **Cancel** and **Save** always in reach. A running focus timer, a workout and a calm session take the whole screen until you finish or leave. If the connection goes, a line at the top says so and counts the edits that are waiting.

![The phone: Home, the Wellness room, a month, and a calm session](docs/pocket/phone.jpg)

**On an iPad.** Upright, a room stands above a list of what is in it, and the folders fold to icons. On its side, the folders open beside the page. The journal keeps its pages and the one you’re writing next to each other both ways.

![The iPad held upright](docs/pocket/ipad.jpg)

**More or less at once.** A window you open stays open the next time. To have everything open from the start, turn on **Start with every window open** in **Settings → Look**. That page can also open each section where you left it, and hide the bar at the bottom. These choices belong to the device, so a phone and a computer can differ.

| Folder | What you can do there |
| --- | --- |
| **Home** | A desktop in the countryside that fits your screen, with five arrangements to switch between: **My Desktop**, **Morning**, **Focused Work**, **Evening** and **Personal**. Each is built around one main window, with smaller ones beside it, and keeps its own arrangement. Drag, resize, minimize or maximize any of them. **Quick Launch** at the top holds your shortcuts: drag them into order, collapse the bar, and find the rest under **More**. Under **Customize** you’ll find the widget library (with a horoscope for your sign, for fun), your shortcuts (rename them, pin any page, or lay them out as icons), the wallpaper and light (for every desktop or just one), and your desktops: rename them, make new ones, reset one, or let the hour choose. Windows that don’t fit wait in a drawer. On a phone it’s one column: today first, in panels that fold. |
| **Planner** | Opens on **Today**: what matters, what’s happening and what to do next, in an open book that fits one screen. The same six places are on every page, **Today**, **Calendar**, **Tasks**, **Projects**, **Focus** and **Review**, with a button back to **The Desk**. Write everything on your mind into **Tasks → Inbox** and sort it later, one thing at a time if you like. **Help me plan my day** asks five short questions, leaves room, and saves nothing until you say so. **I’m overwhelmed** offers one small thing and a lighter day. Projects are folders, or a plain list when there are many, and can belong to a goal, so finishing a step moves the goal too. The board, the priority matrix and batches are under **Tasks → Other views**. Routines, the ideal week, patterns, planning notes and **Falling Forward** are under **Review**. |
| **Focus room** | A countdown or a stopwatch that continues while you use other pages, with optional full screen, break reminders and background sound made on your device. |
| **Future** | A road of five years, each a chapter with its own sentence, pictures, goals and milestones. A goal hierarchy from years to days, a career desk, a corkboard for your vision, collages and intentions. Drop or paste a picture to pin it. |
| **Journal** | A diary of two pages: your entries on the left, the page you are writing on the right. It saves as you go, and you can type or write by hand. Photos, tickets, voice notes, stickers, notebooks and tags are there when you want them. Also a calendar, a year in pixels, letters that open on a date you choose, reflections one question at a time, and a notebook of intentions. |
| **Wellness** | Four places: the room, **Today**, **Trackers** and **Insights**. Trackers is a folder with every one of them as a small program, and the menu beside the page’s name goes straight from one to another. Inside: habits you stamp, a glass that fills, a night sky for sleep, a mirror for your mood, workouts, meals with recipes and groceries, breathing and meditation, challenges, a private period calendar, health notes, and trackers you design yourself. |
| **Budget** | The month at a glance, a plan with envelopes that can carry over, a ledger you can read as paper or edit as a spreadsheet, statements and receipts read from files, accounts, transfers and debts, bills and subscriptions with their own calendar, savings jars, wishes, and monthly and yearly reports. One button hides every amount. Nothing connects to a bank, and currencies are kept apart. |
| **Library** | Three rooms with your own collection on the shelves. Pull out a **book** and it opens on your reading record. Choose a **record** and it slides from its sleeve onto the turntable, which turns only while sound is playing (a cassette deck on the old computer). Choose a **film** and its trailer plays on the television. Also series, culture, hobbies and a homepage of your favorites. |
| **Archive** | Photo albums with pages that turn, a memory jar with notes that unfold, scrapbook pages, the photobooth, trips on a map with a stamp for each country visited, and a yearbook you can edit and save as a PDF or pictures. |
| **Study** and **Life admin** | Courses, exams and flashcards. People, dates, gifts, home, documents, decisions, a bucket list and bookmarks. |
| **Gazette** | Morning and evening editions from the publishers and RSS feeds you choose. Articles open on the publisher’s site, with your own subscription. |
| **Who I Am** | A personal encyclopedia that keeps earlier versions, a Life Wheel, and patterns with the records behind them. |
| **Stats** | Charts for any period, this year beside last year, and a weekly, monthly or yearly review where you write beside what you recorded. A gap means nothing was recorded, which isn’t the same as zero. |

**Falling Forward**, in the sidebar, is for beginning again. It lets you choose what to move, archive or keep, and never erases what came before.

**Settings** also holds themes, wallpaper, your own desktop icon, and the region that dates, numbers and money follow. The words on the screen are in English only.

### The companion

Your companion keeps you company in the corner of every page. Click it to talk, minimize the conversation to keep it for later, or send it home. Now and then it leaves a short note on Home; you can turn that off in its window. Its animal, name, manner and what it wears are in **Settings → Companion**.

The companion answers from rules that run in your browser. It reads only the topics you allow in **Settings → Companion**, and nothing is allowed until you choose it. It can also talk about your books, films and budget from what you’ve saved. It can suggest tasks, events and logs, which you edit and confirm before anything is saved. You can also write to it plainly:

- “I drank two glasses of water”
- “I spent €14.50 on lunch”
- “I finished chapter three of my book”
- “Schedule a study session on Thursday”
- “Remind me to call Ana tomorrow at 5pm”
- “I slept 7 hours”

Replies written by AI are a separate choice, made in each conversation, and need a key on the server. The companion is a planning tool, not a therapist, doctor or financial adviser.

## Bringing things in and taking them out

**Import** shows you every row before it’s saved, skips exact duplicates and says which rows repeat, so you can rename one if both are real. It can be undone from the import history while the records are unchanged. An import holds up to 2,000 records.

| Bring in | Notes |
| --- | --- |
| Excel, CSV, JSON | Match columns to any record type or to your own trackers. |
| PDF, Word, text, Markdown, or pasted text | Read as a plan, tasks, journal, recipe, meals, workout, itinerary, flashcards, course, project, links or a list. |
| Scanned PDFs, photos of pages and screenshots | Printed English and Portuguese are read on your device, up to 20 pages. The scan stays beside the text so you can correct it, and doubtful words are listed. Handwriting needs the AI option, which sends the pictures only after you agree. |
| A recipe’s web address | Read in Wellness → Meals, when the page describes its recipe in the standard format. |
| Goodreads and Letterboxd exports | Recognized from their columns. |
| Bank statements | Choose the columns and check the signs. No bank sign-in is involved. |
| Calendars | An ICS file, or a private ICS address to follow in Planner → Calendar → Options → Calendars I follow. iCloud, Fastmail and other CalDAV calendars can stay in step both ways, with an app password. |
| Apple Health `export.zip` | Sleep, workouts and water. The file is read on your device and only the rows you confirm are saved. A phone can also send readings by itself: see **Settings → Privacy and data**. |
| Photos, video, audio and other files | Kept as private files. HEIC photos from an iPhone are converted on your device. |

Beside the link of an article, bookmark or resource, **Fill in from the page** adds the title and description the page gives itself. It never copies the page’s text.

**Keep a calendar in step.** Go to **Planner → Calendar**, open **Options → Calendars I follow** and choose **Connect a calendar**. Pick the service, and enter your name and an app password made in that service’s settings. Then pick the calendar. Events from the last month onward are shared both ways, including changes and single deletions you make here.

- If both sides changed the same thing, or an event was deleted in the other calendar, the app asks you which to keep.
- If you delete more than five events here at once, it asks before deleting them there.
- Notes stay here unless you choose to share them. Meetings with guests, and unusual repeats, stay only in the other calendar.
- Google and Outlook calendars can be followed, but not edited from here.

This was tested with Radicale, a real calendar server. iCloud and Fastmail haven’t been tried yet.

**Let a phone send health readings.** In **Settings → Privacy and data**, choose **Create a readings address** and follow the iPhone steps there. The phone must be able to reach the server. Readings never replace something you wrote yourself. No real phone has been tried yet.

Take out: a **full backup** (records, history, settings and files) or a **JSON export** in **Settings → Privacy and data**, tables as CSV, a calendar as ICS, boards and pages as PNG, JPG or PDF, photo strips as PNG, JPG or a print-ready PDF, and the yearbook as a PDF or pictures.

### Sharing a page

Nothing is shared unless you make a link for it. **Share a link** works for a photo strip, vision board, collage, scrapbook page or recipe, and **Share a list** for a shelf in the Library. Anyone with the link can open the page without an account. They see titles, creators and pictures, plus the ingredients and steps of a recipe, and never your notes, ratings, tags or dates.

Links stop after 30 days unless you choose otherwise. To stop one sooner, open **Settings → Privacy and data → Pages I’m sharing**. A shared collage is a picture of the page as it looked when you made the link. Private records can’t be shared, and links aren’t part of a backup.

## Privacy

- Every record and file is checked against the signed-in account on the server.
- Passwords are stored as Argon2id hashes. Keys and secrets stay on the server.
- Nothing is sent to an AI provider unless you turn it on for a conversation or a document, or ask for one recording to be written out.
- Notices sent to a closed app say only that something is waiting.
- Looking up a book, film, song, trailer, place or the weather sends only its title, creator or place name to that catalog.
- Trailers, song previews and Spotify players load from YouTube, Apple and Spotify when you play them, so those companies see your device’s address.
- Dictation uses your browser’s own speech recognition, and some browsers send the sound to their maker.
- **Lock screen** hides an unattended workspace behind your password. It doesn’t encrypt what the browser stores, so lock the device too.
- Offline editing is off until you turn it on for a device in **Sync settings**, because it keeps a copy of your records there.
- This isn’t a password manager. Don’t store passwords or identity documents in it.

## Hosting

One server and one database serve every device. You need a host that runs Node, HTTPS, a disk that survives restarts, and backups. Nothing has been deployed or bought. Costs and the decisions left to you are in the [foundation notes](docs/foundation.md#what-needs-you).

| Variable | What it does |
| --- | --- |
| `PORT`, `HOST` | Where the server listens. Defaults to `5173` and `127.0.0.1`. |
| `EVERFORWARD_ORIGIN` | The public address, such as `https://example.com`, without a final slash. Set it whenever the app is hosted. |
| `EVERFORWARD_HTTPS=1` or `NODE_ENV=production` | Secure cookies. Needed on HTTPS. Leave both off for the local address. |
| `EVERFORWARD_PROXIES` | How many proxies stand in front of the server, usually `1` on a host. Without it, sign-in limits count every visitor as one. Leave it at 0 when there is no proxy. |
| `EVERFORWARD_DB` | The database file. Defaults to `data/everforward.sqlite`. |
| `EVERFORWARD_FILES` | The folder for photos and files. Defaults to a folder beside the database. |
| `EVERFORWARD_BACKUPS`, `EVERFORWARD_BACKUP_DAYS` | A folder for a daily backup, and how many days to keep (14 by default). Off until you name a folder. |
| `EVERFORWARD_FILE_LIMIT_MB` | Largest single file. Defaults to 100. |
| `EVERFORWARD_STORAGE_LIMIT_MB` | Storage for each account. Defaults to 5120 (5 GB). |
| `EVERFORWARD_SMTP_URL`, `EVERFORWARD_MAIL_FROM` | Email for verification and password recovery. Without them, a forgotten password can’t be reset. |
| `EVERFORWARD_TMDB_KEY` | Optional film posters and fuller details. Without it, films still get their facts and trailers from Wikidata. |
| `EVERFORWARD_OPENAI_API_KEY`, `EVERFORWARD_OPENAI_MODEL` | AI replies, AI document reading and handwriting. Both are needed, and usage is billed by OpenAI. |
| `EVERFORWARD_OPENAI_TRANSCRIBE_MODEL` | Writes out voice notes. Needs the same key, and each recording counts as one AI request. |
| `EVERFORWARD_OPENAI_BASE_URL` | A different address for the same API. |
| `EVERFORWARD_AI_DAILY_LIMIT` | AI requests a day for the whole server. Defaults to 100. |

`EVERFORWARD_SYNC_SECONDS` sets how often the server looks for calendar changes, every 60 seconds unless you say otherwise.

`EVERFORWARD_ALLOW_PRIVATE_FETCH` exists for the automated tests. Never set it on a real server, because it turns off the protection against reading addresses inside your network.

A [Dockerfile](Dockerfile) is included. It keeps everything private in `/data`, so attach a disk there. Its steps were run by hand and the result works, but the container hasn’t been built, because Docker isn’t installed on the computer this was made on. `/api/health` tells a host whether the server is up.

**Backups.** Set `EVERFORWARD_BACKUPS` to a folder on another disk. The server then keeps one copy of the database a day, in a folder named after the date, and one shared `files` folder. A connected calendar needs its password again after a restore, unless you also keep the `.key` file from beside the database. Copies aren’t encrypted, and a deleted account stays in them until they expire.

To restore, stop the server, put `everforward.sqlite` from the day you want in place of the database, remove any `-wal` and `-shm` files beside the old one, and copy the contents of `files` into the files folder. Then start the server. Keep the old files until you’ve checked the result.

To back up by hand, take the database and the files folder together. The database uses a write-ahead log, so copy it with SQLite’s backup command or a disk snapshot, not by copying the one file while the server runs. An update upgrades an older database when the server starts, so make a backup first.

## For developers

| Path | What it holds |
| --- | --- |
| [server.mjs](server.mjs), [server/](server/) | Routes, sessions, migrations, files, backups, outside requests and push. |
| [src/catalogue.js](src/catalogue.js) | The fields of every record type, shared by the server and the forms. |
| [src/engine.js](src/engine.js) | Calculations: money, habits, goals, planning, notices and patterns. |
| [src/main.jsx](src/main.jsx) | The desktop shell. Each folder has its own file beside it. |
| [src/home.jsx](src/home.jsx), [src/desk-window.jsx](src/desk-window.jsx), [src/desktop-tools.jsx](src/desktop-tools.jsx), [src/desktop.js](src/desktop.js), [src/horoscope.js](src/horoscope.js), [src/desktop.css](src/desktop.css) | Home: what its windows show, the horoscope, how they move, Quick Launch and the widget library, where everything stands, and how it looks. |
| [src/planner.jsx](src/planner.jsx), [src/page.jsx](src/page.jsx), [src/today.jsx](src/today.jsx), [src/calendar.jsx](src/calendar.jsx), [src/agenda.jsx](src/agenda.jsx), [src/horizon.jsx](src/horizon.jsx), [src/tasklist.jsx](src/tasklist.jsx), [src/tray.jsx](src/tray.jsx), [src/projects.jsx](src/projects.jsx), [src/guided.jsx](src/guided.jsx), [src/routines.jsx](src/routines.jsx), [src/planner.css](src/planner.css) | The Planner: its frame, Today, the calendars and agenda, the task list, the inbox, projects, the guided steps, routines, and how it looks. |
| [src/journal.jsx](src/journal.jsx), [src/diary.jsx](src/diary.jsx), [src/notebook.jsx](src/notebook.jsx), [src/letters.jsx](src/letters.jsx), [src/reflections.jsx](src/reflections.jsx), [src/intentions.jsx](src/intentions.jsx), [src/moods.jsx](src/moods.jsx), [src/pieces.jsx](src/pieces.jsx), [src/mochi.jsx](src/mochi.jsx), [src/journal.css](src/journal.css) | The Journal: its frame and calendar, the page you write on, the list with its menus, letters, reflections, intentions, moods, what is stuck on a page, the companion’s help, and how it looks. |
| [src/saving.jsx](src/saving.jsx), [src/pages.js](src/pages.js), [src/reflect.js](src/reflect.js) | How a page is kept while you write, what a page is made of, and the questions. |
| [src/money.jsx](src/money.jsx), [src/ledger.jsx](src/ledger.jsx), [src/accounts.jsx](src/accounts.jsx), [src/bills.jsx](src/bills.jsx), [src/jars.jsx](src/jars.jsx), [src/almanac.jsx](src/almanac.jsx), [src/stills.jsx](src/stills.jsx), [src/report-page.js](src/report-page.js), [src/moneykit.jsx](src/moneykit.jsx), [src/moneyforms.jsx](src/moneyforms.jsx), [src/importmoney.jsx](src/importmoney.jsx), [src/statements.js](src/statements.js), [src/counting.css](src/counting.css) | The Budget: the overview and the plan, the ledger and spreadsheet, accounts and debts, bills, savings and wishes, reports and the page to print, what they share, their forms, how a statement is checked and read, and how it looks. |
| [src/cycle.jsx](src/cycle.jsx), [src/cycle.css](src/cycle.css) | The period calendar. |
| [src/scene.jsx](src/scene.jsx), [src/rooms.jsx](src/rooms.jsx), [src/decorate.jsx](src/decorate.jsx) | What every room shares, the rooms themselves, and the toolbox for decorating them. |
| [src/float.js](src/float.js), [src/controls.css](src/controls.css) | How every menu finds its place on the screen, and how lists, boxes, sliders and scrollbars look. |
| [src/worlds.js](src/worlds.js), [src/worlds.css](src/worlds.css) | Which room each page belongs to, and what it is made of: paper for most, and cork, chalkboard or kraft for a few. |
| [src/slips.jsx](src/slips.jsx), [src/slips.css](src/slips.css) | The small paper things: tickets, tags, folders, envelopes, cuttings and clothes. |
| [src/record-room.jsx](src/record-room.jsx), [src/cinema.jsx](src/cinema.jsx), [src/reading-room.jsx](src/reading-room.jsx) | The three collection rooms. [src/media.jsx](src/media.jsx) holds the players. |
| [src/shell.css](src/shell.css) | How the desktop and its windows fit the screen. |
| [src/handheld.jsx](src/handheld.jsx), [src/handheld.css](src/handheld.css) | The phone’s own bar, keys and upright rooms. |
| [src/dialogs.css](src/dialogs.css), [src/icons.js](src/icons.js) | The one window that forms open in, and which picture belongs to which page and record. The pictures are drawn in [art/icons.mjs](art/icons.mjs). |
| [src/wellbeing.js](src/wellbeing.js), [src/wellkit.jsx](src/wellkit.jsx) | What Wellness counts, and the small parts its pages share. |
| [src/tokens.css](src/tokens.css), [src/system.css](src/system.css), [src/styles.css](src/styles.css) | The design system. The first has the measures: letters, spaces, corners, heights. The second has the parts every page is built from: buttons, rows of choices, menus, fields, windows, the bar with the places. The third says in which order the styles apply, so the parts always look the same. |
| [src/soft.css](src/soft.css), [src/os.css](src/os.css) | The painted look, its rounded shapes and small details, and the old computer. |
| [src/strokes.js](src/strokes.js), [src/ink.jsx](src/ink.jsx) | Handwriting: how strokes are kept, and the page you write on. |
| [ios/](ios/) | The iPhone app. [ios/engine/](ios/engine/) packs this same server into it, with small stand-ins for the parts of Node it uses. [ios/App/](ios/App/) runs that, serves the pages and holds the database. [ios/connect.mjs](ios/connect.mjs) is the encrypted way to the Mac. |
| [server/twin.mjs](server/twin.mjs), [server/phone.mjs](server/phone.mjs), [src/twin.jsx](src/twin.jsx) | Keeping the phone and the Mac the same: what the Mac answers, what the phone compares, and the screens for it. |
| [art/](art/) | The code that draws the rooms, objects and desktop icons. `npm run art` writes them to `public/rooms`. |
| [src/demo.js](src/demo.js) | The fictional example. |
| [src/documents.js](src/documents.js), [src/ocr.js](src/ocr.js), [src/health.js](src/health.js) | Reading imported files and scans. |
| [server/caldav.mjs](server/caldav.mjs), [src/calendar-sync.js](src/calendar-sync.js) | The two-way calendar. |
| [server/readings.mjs](server/readings.mjs) | Health readings sent by a phone. |
| [src/connections.jsx](src/connections.jsx) | The screens for both, and links that fill themselves in. |
| [test/](test/) | Tests that run the real server on a temporary database. |
| [checks/](checks/) | Tests that use the whole app in Chrome, WebKit or Firefox, also on a temporary database. |

```sh
npm test
npm run build
npm run check          # the whole app in Chrome, which must be installed; about five minutes
npm run check:safari   # the same in WebKit, Safari’s engine; first run npx playwright-core install webkit
npm run check:firefox  # the same in Firefox; first run npx playwright-core install firefox
npm run check:outside  # real book, film, music, weather and news services; needs the internet
```

What works, what is partial and what is missing: [checklist](docs/checklist.md), [pictures of Home](docs/home-desktop), [pictures and recordings of the Planner](docs/planner), [the Journal before and after](docs/journal), [pictures of the rounded windows](docs/softer-windows), [the old computer](docs/old-computer), [the calmer layout before and after](docs/calmer-layout), [row-by-row audit](docs/implementation-audit.md), [foundation notes](docs/foundation.md).

## Borrowed work

The small symbols on buttons come from [Pixelarticons](https://github.com/halfmage/pixelarticons) by Gerrit Halfmann, under MIT. The pixel typeface is [DotGothic16](https://github.com/fontworks-fonts/DotGothic16) by Fontworks, under the SIL Open Font License, with the ç redrawn and a new name, as its license asks. The license is in [src/fonts](src/fonts/LICENSE.txt). HEIC photos are read with [heic-to](https://github.com/hoppergee/heic-to), under the LGPL-3.0 license. It is loaded as a separate file, only when a HEIC photo is opened. Scans are read with [Tesseract.js](https://github.com/naptha/tesseract.js) under Apache-2.0, with language data under MIT. The map outline comes from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain. The browser checks use [Playwright](https://playwright.dev/) under Apache-2.0 and [axe-core](https://github.com/dequelabs/axe-core) under MPL-2.0. Neither is part of the running app.
