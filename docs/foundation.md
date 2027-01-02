# EVERFORWARD.exe foundation notes

Product by Constança Cunha. How the app is built, what it costs to run, and what is waiting for a decision.

## What needs you

Everything here can wait. The app runs on this computer without any of it.

| Decision | Why it’s needed | Without it |
| --- | --- | --- |
| **A host and an address** | Phones and friends need one public HTTPS address, with a disk that is kept and backed up. | The app works only on this computer. Push notices and phone cameras need HTTPS too. |
| **A mail provider** | Verification and password recovery. | A forgotten password can’t be reset. |
| **An OpenAI key and a spending limit** | AI replies, AI reading of documents and handwriting, and writing out voice notes. | The guided companion and the built-in document formats still work. |
| **How music should play** | Apple allows its previews only to promote its store, not as entertainment. That matters once other people use the app. | Previews keep working. The alternatives are linked Spotify players and your own audio files. |
| **A free TMDB key** | Film posters and fuller details. | Facts and trailers come from Wikidata. Posters can be uploaded. |
| **Whether the app will ever earn money** | TMDB and the weather service are free only for non-commercial use. | Nothing changes while it stays private. |
| **Google or Microsoft developer access** | Editing Google or Outlook calendars from here. | iCloud, Fastmail and other CalDAV calendars can already sync both ways. The rest can be followed. |
| **A bank data provider** | Automatic transactions. These are regulated and usually need a company and a contract. | Statement files can be imported. |
| **A few real devices** | Installing, notices, cameras, printing and touch have only been emulated. | They stay unverified. |
| **The mockups and screen recording** | The design followed the written descriptions. No images or recording were attached to any brief. | No side-by-side comparison. |

## Outside services

Nothing here has been bought or signed up for. Prices were checked on 30 December 2026 and change often, so confirm them first. Keys go in the server’s environment settings, never in the code or the browser.

### Working now, with no account

| Service | Purpose | Cost | Without it | Checked |
| --- | --- | --- | --- | --- |
| **Film facts**: Wikidata | Year, director, genre and more. | Free | Type them in | With the live service |
| **Trailers**: Wikidata and YouTube’s privacy-enhanced player | Plays an official trailer in the cinema. | Free | Paste a YouTube link | A real trailer played |
| **Music previews**: Apple’s search service | Track lists and 30-second previews. | Free. [Apple’s terms](https://performance-partners.apple.com/search-api) allow previews only to promote its store. | Your own audio files, or a link | A real preview played |
| **Spotify player** | Plays a linked album. How much plays depends on the listener’s account. | The player is free | Open the link | Not tried with an account |
| **News**: publishers’ RSS feeds | Headlines for the Gazette. | Free. Subscriptions stay with the publisher. | Add your own feeds, or save links | With live feeds |
| **Books and albums**: Open Library and MusicBrainz, then Apple’s search service | Titles, authors and covers. | Free, on Apple’s terms above | Type them in | Apple’s part, with the live service |
| **Weather**: Open-Meteo | The forecast in the Gazette. | Free for [non-commercial use](https://open-meteo.com/en/terms), up to 10,000 requests a day | Leave the city empty | With the live service |

### Needs an account or a key

| Service | Purpose | What to set up | Cost | Free option | Without it | Checked |
| --- | --- | --- | --- | --- | --- | --- |
| **AI conversation** | Written replies from the companion. | OpenAI key and model: `EVERFORWARD_OPENAI_API_KEY`, `EVERFORWARD_OPENAI_MODEL` | [By use](https://developers.openai.com/api/docs/pricing). Set a limit with OpenAI too. | None built in | The rule-based companion | Against a stand-in only |
| **AI document and handwriting reading** | Turns difficult pages into rows you check. | The same key | By use | On-device reading of printed text | Import, attach or type | Against a stand-in only |
| **Voice transcription** | Writes out a voice note. | The same key, and `EVERFORWARD_OPENAI_TRANSCRIBE_MODEL` | By use | Browser dictation, where it exists | Keep the recording, or type | Against a stand-in only |
| **Film posters** | Posters and fuller details. | TMDB key: `EVERFORWARD_TMDB_KEY` | [Free with credit for non-commercial use](https://developer.themoviedb.org/docs/faq). Commercial use needs an agreement. | Yes | Upload a picture | Not tried with a real key |
| **Email verification and password recovery** | Confirms addresses and resets forgotten passwords. | Any SMTP provider: `EVERFORWARD_SMTP_URL`, `EVERFORWARD_MAIL_FROM`, and usually a domain | From nothing | [Brevo](https://www.brevo.com/free-smtp-server) lists 300 a day, [Resend](https://resend.com/pricing.md) 100 | None: a forgotten password can’t be reset | With a local mail server only |
| **Two-way calendar**: iCloud, Fastmail or any CalDAV service | Keeps one calendar the same here and there. | An app password from that service, entered in Planner → Calendars | Free with those accounts | Yes | Following and publishing calendar addresses | With Radicale on this computer, not with iCloud or Fastmail |
| **Google and Outlook calendar editing** | Changing those events from here. | Developer access. This part isn’t written. | Not priced | Following and publishing | Import and export ICS | Not built |
| **Health readings** | Sleep, water and workouts sent by a phone automation. | A readings address from Settings → Privacy and data, and a server the phone can reach | Free | Yes | Apple Health export file, or log by hand | With test requests only, not a phone |
| **Hosting** | One address for every device. | A host with HTTPS and a lasting disk: `EVERFORWARD_ORIGIN` and the settings in the [README](../README.md#hosting) | See below | This computer | Use it locally | Not deployed. The Dockerfile’s steps were run by hand; no container was built. |

## Costs

No service has been bought or set up. As a reference, a small Fly.io machine with 512 MB of memory costs roughly USD 4 a month, plus USD 0.15 for each GB of disk. Published figures differ a little, so check [current prices](https://fly.io/pricing) before choosing.

Photos decide the cost. Each account can store 5 GB by default, so ten full accounts would need 50 GB, about USD 7.50 a month at that price, plus backups. Change the limit with `EVERFORWARD_STORAGE_LIMIT_MB`. AI is billed by use and capped by `EVERFORWARD_AI_DAILY_LIMIT`.

## How it is built

- **Client.** React and Vite, installable, with a service worker for the interface. Folders load when opened.
- **Server.** One Node process with Express. It checks the owner on every read and write.
- **Data.** SQLite. Every record has a stable id, an owner, timestamps and a version, and links to others by id. Its own fields are described once in [src/catalogue.js](../src/catalogue.js), and the server drops anything not described there. Earlier versions are kept, and an edit made from an old copy is refused.
- **Files.** Stored in a private folder, once each, and shared between records by id.
- **Offline.** If you turn it on, a device keeps a copy of the records and a queue of edits. A conflict is shown for you to resolve.
- **Outside requests.** The server makes them, only to public addresses, with size and time limits.
- **Rooms.** Each room is a 480 by 270 painting scaled to the screen, with separate objects and buttons placed on it in the same units. The records come from the same store as the lists.
- **Backups.** Off by default. When a folder is set, the server uses SQLite’s own backup, checks the copy, and then clears days beyond the limit.

This differs from the TypeScript, PostgreSQL and Supabase suggestion in the brief, which allowed adapting to the environment. One process and one file are cheap to run and easy to back up. They suit one person and a circle of friends. Many users at once, or more than one server, would need a move to PostgreSQL and shared file storage.

## Security and privacy review

This was an internal review, on 30 December 2026. It isn’t an independent audit, so have someone else look before many people use the app.

| Checked | Result |
| --- | --- |
| **Shared pages** | The address holds 256 random bits, and only its digest is stored. Pages carry no scripts, ask search engines not to list them, and check on every visit that a record still exists and isn’t private. A collage link shows a saved picture, so making the collage private later doesn’t close it. Stop sharing it instead. |
| **Scans** | Printed text is read on the device, with files the app serves itself. Only that reader may run WebAssembly. Pictures go to an AI provider only after you agree for that document. |
| **Backups** | Copies are readable by anyone who can open the folder, so put it on an encrypted disk. |
| **Browser protections** | Scripts may come only from the app itself. Players from YouTube and Spotify run in their own frames. Framing is refused, and HTTPS is enforced once the server runs with secure cookies. |
| **Limits behind a proxy** | Sign-in limits use the visitor’s address. Set `EVERFORWARD_PROXIES` to the real number of proxies. A number that is too high would let a visitor invent an address. |
| **Voice notes** | One recording is sent only after you agree to it. Its text and sound aren’t logged. |
| **Calendar password** | Encrypted with a key kept in its own file beside the database, readable only by the server’s user. Someone who can read both files could open it, so use an app password, which can be revoked. It is sent only to that calendar’s own servers over HTTPS, never logged, and never exported. |
| **Phone readings** | The address holds 256 random bits, and only its digest is stored. It can add readings and nothing else, and can be replaced or turned off. |
| **iPhone app** | The way in needs a certificate that only the installed app holds, and the app accepts only this computer’s certificate. Checked: a device without it gets nothing, and a request from another site is refused. The app’s copy of the key can be read by someone who can take the app off the phone, and signing in is still needed after that. `npm run phone` is the only thing that listens on the Wi-Fi, and only while it runs. |
| **Lookups** | The server sends the words you typed, without your name or account. |

## Native apps

A small iPhone app exists in [ios/](../ios/). It shows the web app from your own Mac, and adds saving files, printing and the camera. It isn’t ready for the App Store, and it can’t read health data in the background, show home-screen widgets or schedule notices. If those matter, this is the order to do it in:

1. Host the web app and use it on real phones first.
2. Point the iPhone app at the hosted server, and wrap the same interface for Android.
3. Add native plugins one at a time: local notifications, Face ID or fingerprint lock, then read-only HealthKit and Health Connect for sleep, workouts and water, using the import preview that already exists.
4. Add widgets for today’s priorities and water, written in Swift and Kotlin.
5. Prepare the stores: an Apple Developer account (yearly fee), a Google Play account (one-time fee), privacy labels, a privacy policy, and account deletion inside the app, which already exists.

A Mac with Xcode is needed for step 2. Apart from the small app, none of this has been started.

## Design system

Dear Internet, the default theme, uses powder blue, warm ivory paper, ink navy, sage, butter yellow and muted brick. File labels are monospaced, everyday text is a clean sans serif, and headings are serif. Windows have thin borders and a small offset shadow, and a window control is shown only when it does something. Narrow screens stack the windows. Animation and sound can be turned off, and the device’s reduced-motion setting is respected.

Of the references, the Stan and Yanny pages could be opened. The Pinterest pins, the Instagram reel and the Klaudia site could not.

## Ownership

The product credit is Constança Cunha’s. The Apple ambition isn’t written into the app: the career template takes whatever target a person enters. Any domain, hosting or store account should be opened in Constança’s name.

## Artwork

[Desktop wallpaper](../public/countryside.jpg) was created with the built-in ImageGen tool and encoded as JPEG for the app. The monitor icons are original project assets.

The rooms, furniture, objects and mascots in `public/rooms` are original too. They are drawn by the code in [art/](../art/) and written by `npm run art`, so any of them can be changed and drawn again. No image generator was used for them, because the one available here costs credits. Book, album and film covers come from their catalogs or your uploads.

<details>
<summary>Wallpaper prompt</summary>

Stylized concept web hero artwork, original nostalgic 16-bit pixel art wallpaper for a personal life planner. Wide panoramic 3:1 aspect composition. A quiet Portuguese countryside in early morning, layered sage and desaturated olive rolling grassy hills, a little cream cottage with muted terracotta roof and a cypress tree in the RIGHT third, cream wildflowers and dusty blue flowers in foreground, large pixelated fluffy cream clouds in a soft powder-blue sky. Beautiful hand-placed square pixel clusters, retro 1990s game scenery, delicate and editorial with atmospheric detail. Keep LEFT 45 percent soft and visually quiet, especially the upper left sky, for a UI overlay placed separately. Full bleed landscape. Palette powder blue #AFC7D9, cream #F7F1E5, sage #B4BCA2, muted brick #A56151, butter yellow #F2DFB2. No text, lettering, frame, interface, figures, gradients, or watermark.

</details>

## Authentication references

- [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP request-origin guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
