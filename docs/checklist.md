# EVERFORWARD.exe checklist

Product by Constança Cunha. Updated 31 December 2026. For the earlier briefs, see the [row-by-row audit](implementation-audit.md).

**Working** means the feature exists and its main path was tried, by an automated test or in a browser. It doesn’t mean every detail was tried.

## Working

| Phase | Features |
| --- | --- |
| **A. Foundation** | Accounts, sessions, account deletion, email verification and password recovery (tested with a local mail server), private files with configurable limits, versioned migrations, daily server backups, full backup and restore, offline reading and editing with conflict handling, notices with quiet hours, snoozing and summaries, optional nudges for habits, water, sleep, meals, movement, savings and reviews, lock screen, shared pages that can be turned off. |
| **B. Future and productivity** | Goal hierarchy with dependencies and history, career desk, study desk, tasks with subtasks and repeats, day, week, month, year and agenda views, drag and keyboard scheduling, day planning, projects, focus countdown and stopwatch with break reminders, Help me get started, Falling Forward. |
| **C. Understanding myself** | Personal encyclopedia with earlier versions, Life Wheel, rich journal, letters to the future, year in pixels, guided companion with editable memory and permissions, which can also talk about your books, films and budget, patterns with their evidence. |
| **D. Everyday life** | Habits, water, sleep, mood, workouts, meals, recipes, groceries, challenges with certificates, calm, health notes, accounts, budgets, bills, savings, debts, life admin, custom trackers, imports with preview, history and undo. |
| **E. Personal world** | Library, hobbies, favorites over time, memories, memory jar, scrapbook, vision boards, photobooth with the pixel printer, trips with a map, morning and evening Gazette, yearbook, pinned records and folders, your own icon, HEIC photos, seven themes, wallpaper, accent color, widgets and saved desktops, companion room. |
| **F. Rooms** | Illustrated rooms for every folder except Home, which keeps its landscape. Records, films and books on shelves you can pull from, a turntable, trailers on a television, an open book, savings jars and a glass that fill from real records, a memory jar, a passport, a printing photobooth, room decorating, designed empty rooms, and a labeled fictional example. |

## Added by the experience upgrade

- [x] Pages open inside their room, as the object you picked up, with light that follows the hour. A compact mode keeps everything plainer.
- [x] A notebook that saves as you write, a road of five years, a corkboard, an open agenda, a night sky for sleep, a mood mirror, a ledger that is also a spreadsheet, albums with turning pages, a filing cabinet and an address book.
- [x] Home as a countryside desktop with five views that never change your saved one.
- [x] The companion on every page, with six things to wear.
- [x] Weekly, monthly and yearly reviews beside your records.
- [x] Blank objects instead of thin messages on empty pages.
- [x] Pictures dropped or pasted on the corkboard and into the albums, imports that know which page you came from, and repeated rows pointed out before saving.
- [x] A reached milestone can be kept as a memory.
- [x] A record goes back to its sleeve before the next one plays.
- [x] The smaller pages are things too: bucket-list tickets, decisions with a then and a now, clothes on a rail, a fridge door, filed papers, inventory tags, an early-web links page, exercise books for courses, a shelf of volumes about you, a commonplace book, sticky reminders, an ideal week in pencil, passbooks, bills in envelopes and newspaper cuttings. An idea can become a project in one press.
- [x] A calendar that stays in step both ways. It asks when both sides changed the same thing, and leaves meetings with guests alone.
- [x] A private address your phone can send health readings to.
- [x] **Fill in from the page** beside the link of an article, bookmark or resource, using the title and description the page gives.
- [x] If one page can’t be loaded, it says so and the rest of the desk keeps working.

## Added by the calmer layout

Before-and-after pictures of every section: [laptop 1](calmer-layout/laptop-1.jpg), [laptop 2](calmer-layout/laptop-2.jpg), [laptop 3](calmer-layout/laptop-3.jpg), [phone](calmer-layout/phone.jpg). They use the fictional example.

- [x] The window fills the screen and only the page scrolls. On a 1366 by 768 laptop, half of the pages with records in them now fit on one screen or less. The longest, the agenda, is just under three. Before, the longest was more than nine.
- [x] One main thing on each page. The rest is folded, on a tab or under **More**, opens where it is and stays as you left it. A setting opens everything from the start.
- [x] Three workspaces, **Room**, **Practical** and **Focus**, with the same records.
- [x] A quieter Home: a row for the things you add most, and four widgets to begin with. A desktop you had already arranged is left alone.
- [x] Sidebar shelves, and pages gathered into groups. Search also opens any page by its name.
- [x] Forms ask for the essentials first. **More details** holds the rest.
- [x] New first pages: how today is going in Wellness, and every transaction in Budget. Stats is six pages instead of one long one.
- [x] Falling Forward goes one step at a time, and can stop early.
- [x] On a phone, lists come up from the bottom and the page list is one button. An upright tablet has its own narrow sidebar.
- [x] The companion never covers a control for good, and comes back when asked.
- [x] A separate layout for phones. No page scrolls sideways, from a small phone to a large one, upright or on its side. Rooms fit the screen with their covers listed below, and months, weeks, meals and years show one part at a time.
- [x] An [iPhone app](../README.md#on-an-iphone-or-ipad-from-your-mac) that opens the workspace on your Mac over an encrypted connection only that phone can use.

## Added by the old computer

Pictures: [desktop](old-computer/desktop.jpg), [phone](old-computer/phone.jpg). They use the fictional example.

- [x] A second look: grey windows, blue and pink title bars, flat outlined icons, folders you open, a Start menu, a pixel typeface and a cassette deck. It covers every page, in all seven themes, with five desktop backgrounds.
- [x] It’s a choice in **Settings → Look**. The painted rooms are what you start with.
- [x] Handwriting on journal pages, and in letters, reflections, study notes, ideas, memories and a few others: pen, highlighter, eraser, colors, widths, undo, and lines that follow how hard you press. A palm leaves no marks once a pen has been used.

## Added by the softer windows

Pictures: [desktop](softer-windows/desktop.jpg), [phone](softer-windows/phone.jpg). They use the fictional example.

- [x] The painted rooms with the corners taken off: rounded windows, buttons, fields, tabs and cards, soft shadows, and fewer boxes inside boxes. The rooms, colors and serif headings are unchanged.
- [x] Small touches of the early internet: glossy buttons, pixel lettering on title bars, progress bars in little blocks, sparkles, and shortcuts that stand in the meadow.
- [x] The earlier app icon is back.

## Partly there

- [ ] **Apple Pencil and iPad.** The pen was checked with simulated pen input in Chrome, WebKit and Firefox, at iPad sizes. The iPad app was also tried in Apple’s simulator, where lines drawn by touch were kept after closing it. No real iPad or Pencil has been tried.

- [ ] **The iPhone app.** It is installed on one real iPhone and loads the workspace there. With a free Apple ID it has to be installed again every seven days, and it needs the Mac awake on the same Wi-Fi. It has no notices while closed and doesn’t work offline.

- [ ] **Music.** The turntable plays 30-second previews from Apple. Your own audio files play in full. Whole albums otherwise need a linked service: a Spotify album page opened here, and playing it wasn’t tried. Apple’s terms allow previews only to promote its store, so [decide on this](foundation.md#what-needs-you) before other people use the app.
- [ ] **Film posters.** Facts and trailers work without a key. Posters need a TMDB key or your own picture. Some films have no trailer on Wikidata, and then you can paste a link.
- [ ] **Artwork.** The rooms and icons are drawn by code. They are original and share one style, but only you can say whether they reach the level of the homepage painting.
- [ ] **Reading handwriting from pictures.** It needs the AI option, which hasn’t been tried with a real key.
- [ ] **Languages.** Dates, numbers, money and temperature can follow another region. The words on the screen are in English only.
- [ ] **Accessibility.** Labels, contrast and target sizes pass an automatic scan in all seven themes, and every room works by keyboard. No one has tried the app with a screen reader. The small year-in-pixels squares stay under 24 pixels, and the month calendar beside them is the larger version.
- [ ] **Outside calendars.** One calendar can stay in step both ways, over the open CalDAV standard. It was tested with Radicale, a real calendar server, on this computer. iCloud and Fastmail use the same standard and weren’t tried. Google doesn’t accept app passwords for this, so editing its events needs developer access. You can still follow any private calendar address and publish yours.
- [ ] **Health data.** An Apple Health export can be imported, and a phone can send sleep, water and workouts to a private address by itself. No real phone has sent anything yet, and it has to be able to reach the server.
- [ ] **Dictation.** The microphone button appears only in browsers with speech recognition. It hasn’t been tried with a real voice.
- [ ] **Book lookup.** Open Library is blocked on the network used for these checks, so that part is still untried. When it doesn’t answer, Apple’s book catalog does, and that works. It gives no page count, and the year is left blank because Apple lists the year of the ebook edition. Albums have the same second source.
- [ ] **Hosting files.** The Dockerfile’s steps were run by hand with the same version of Node, and the result started and answered. The container itself hasn’t been built, because Docker isn’t installed here.

## Missing

- [ ] Apps for the App Store or Google Play. The [plan](foundation.md#native-apps) is written.

## Waiting for something outside the project

These are explained in [What needs you](foundation.md#what-needs-you).

- [ ] Hosting at a public HTTPS address, and testing the hosted app on real phones and tablets.
- [ ] Delivery of a real push notification.
- [ ] Email through a real mail provider.
- [ ] AI replies and AI document reading with a real key. They were tested against a stand-in, and so was writing out voice notes.
- [ ] Film posters, which need a TMDB key.
- [ ] Editing Google calendars, and connections to banks.
- [ ] Comparison with the mockup images and the screen recording, which weren’t included with any brief.

## What was checked

### By automated tests

`npm test` runs 67 tests, and all pass. They start the real server on a temporary database and cover account separation, stale edits, migrations from the first release, backup and restore, storage limits, offline sync, imports and undo, money calculations, repeats and time zones, planning, patterns, notices, permissions for the companion, checks on AI suggestions, shared pages, nudges, feeds, the rooms and their artwork, the fictional example, scans, a daily backup restored on a second server, protection against reading private network addresses, two-way calendars, phone readings, who the phone’s connection lets in, every kind of pattern at and just below its threshold, and twelve people writing at once.

### What was checked in a browser

Scripted runs in Chrome on one Mac, at 1360, 820 and 390 pixels wide:

- [x] Every folder and tab opens without an error or sideways scrolling.
- [x] Sign-up, setup, creating, deleting and undoing.
- [x] A focus session survives a reload, for the countdown and the stopwatch.
- [x] Offline: the app opens, an edit is kept through a reload, and it syncs on reconnect.
- [x] Photobooth with a simulated camera: four photos, the printer animation, saved to the Archive and a scrapbook page.
- [x] Importing tasks, a plan, a recipe, flashcards, links and a small Apple Health file.
- [x] Search filters and commands, the lock screen, year and agenda views, the library list, a certificate, wallpaper and accent color, and the yearbook as a PDF.
- [x] Setup answers become records, and a pinned record and pinned folders appear.
- [x] A shared list and a shared collage open without an account, and the collage closes when sharing stops.
- [x] A real HEIC photo is read and used as an icon.
- [x] Nudges, break reminders, the map, the Evening Edition and habits in the week view.
- [x] A record slides out, reaches the turntable and spins only while the sound advances. A real preview played.
- [x] A film opens, its disc goes in and a real trailer starts. A book opens on its reading record.
- [x] A printed screenshot and a scanned PDF are read, in English and Portuguese, without contacting anyone.
- [x] The fictional example sends nothing to the server, and signing up from it gives an empty workspace.
- [x] Decorations stay after a reload. The passport stamps only countries on past trips.
- [x] The skip link, and arrow keys in the calendar grids.
- [x] Automated accessibility scans.

Those early scripts weren’t kept. The checks below are part of the project, so anyone with Chrome can repeat them.

### By repeatable browser checks

The browser checks hold 126 tests, which use the whole app against a real server and a temporary database. They need about ten minutes in each browser. Run on 31 December 2026:

- **Chrome** (`npm run check`), with the softer windows: 122 of 126 passed in the full run, on a busy computer. The other four passed when their files were run again on a quiet one.
- **WebKit, the engine inside Safari** (`npm run check:safari`): 124 pass and 2 are skipped, because WebKit has no pretend camera and can’t draw the printed page. This was before the softer windows, and hasn’t been run since. Two of the 124 failed in the full run and passed on their own once they were corrected.
- **Firefox** (`npm run check:firefox`): 124 pass and 2 are skipped, because only Chrome can draw the printed page here, and Firefox can’t pretend to be a phone on its side. This was also before the softer windows.

The rooms are checked in both looks.

Each file in [checks/](../checks/) covers one part of the app:

- [x] Tasks, days, projects, goals, career, resets and Who I Am.
- [x] Journal, letters, water, habits, sleep, movement, meals, calm, challenges and money.
- [x] Library, hobbies, favorites, memories, travel, study, life admin and the Gazette.
- [x] Every field of every record type, filled in, saved and opened again.
- [x] Setup, settings, widgets, saved desktops, themes, region and notices.
- [x] Collages, page templates, the photobooth, the companion’s room and custom trackers.
- [x] Focus room, Help me get started, the companion, patterns and statistics.
- [x] Imports from text and files, exports, backup and restore, search, sharing, the lock, and 9,000 records in one workspace.
- [x] Every door of every room by keyboard, on a desk and a phone, own audio and e-books, and wall colors.
- [x] Accessibility rules in seven themes, and where the focus goes.
- [x] The world around the pages: rooms, notebook, roadmap, corkboard, sleep, moods, ledger, albums, reviews, outfits and empty pages.
- [x] Connecting a calendar, choosing between two versions, phone readings and links that fill themselves in.
- [x] A file from each module, printed pages, sharing and deleting a photo strip, and PNG, JPG and WebP pictures.
- [x] Every page on five phone sizes: nothing scrolls sideways, is cut off or makes an iPhone zoom in. This includes everything open, all three workspaces, an empty workspace, and very long names and large amounts.
- [x] The calm layout: every page on a small laptop and a phone, with and without records, folded things, the three workspaces, quick adding, finding pages by name and accessibility.
- [x] The two looks: the painted rooms first, changing the look and the background, the Start menu, and every folder by keyboard, on a desk and a phone.
- [x] Handwriting: a pen, a palm, the eraser, undo, a highlighter, a long page, typed words beside it, letters, and a finger on a phone.
- [x] Yearbook, vision board, canceled and delegated tasks, snoozing, private notes, receipts, undo, recipe links and every companion.

`npm run check:outside` asks the real public services a few general questions. Books, films, series, albums, the weather and 18 of the 19 news sources answered on the last run. Nature didn’t that time, and had answered earlier.

### The seventeen workflows

Each workflow in the newest brief was carried out by a script and recorded. They are listed with links in the [audit](implementation-audit.md#the-seventeen-workflows).

### Problems these checks found, now fixed

- A printed vision board came out as two almost empty sheets, a photo strip wasted a second sheet, and the yearbook printed in pale gray with a stray link on its cover.
- In Firefox, a pause while typing in the journal could save a hidden non-breaking space, so searching for that phrase missed the page. New and edited pages are now saved with ordinary spaces.
- In Safari’s engine, closing a book or a window lost the keyboard’s place, because Safari doesn’t focus a button that is clicked.
- A page whose file couldn’t be downloaded would have emptied the whole screen.
- Two quick mood changes could save two check-ins.
- Ticking a milestone on the roadmap did nothing.
- Words recovered after a closed tab weren’t saved until you typed again.
- The captions on the roadmap were unreadable in dark themes.
- The first page moved into place even with animations off.
- The notebook’s buttons ran off the side of a phone.
- On a phone, rooms, the month, the week, meals and the year in pixels had to be scrolled sideways. They now have their own phone layouts.
- Long names and large amounts ran off the accounts, projects and favorites pages on a phone.
- The companion could cover an amount or a button on a phone.
- Two things added to a journal page in the same moment could overwrite one another.
- A recipe read from a web page could never be saved.
- A workout plan pasted as text arrived without a title, so it couldn’t be saved.
- Photos chosen from the computer for the photobooth could be lost.
- Several photos added to a collage at once landed on top of each other.
- Looking up a series existed on the server, but no screen offered it.
- The retro players spun when touched, even with nothing playing. They no longer do.
- Opening a list from a room changed your preferred view for good.
- Escape did nothing in a room after focus was lost, and closing a window didn’t return you to where you were.
- Deleting a record with files didn’t say that the files can’t be brought back.

Not checked: Safari on a real iPhone, iPad or Mac, real cameras, paper printing, screen readers, and more than one person using the same server under load.
