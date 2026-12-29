# EVERFORWARD.exe

A personal life operating system by Constança Cunha.

## Navigation

| Folder | Destinations by phase |
| --- | --- |
| Home | Desktop, today's tasks and priorities, calendar, habits, water, sleep, goals, settings. Later add widget layouts, daily modes, inbox, companion room, and insights. |
| Planner | Calendar and tasks. Then projects, focus, weekly and monthly planning, time audits and resets. |
| Future | Basic goals. Then five-year folders, milestones, career, skills, vision boards, manifestation and future letters. |
| Journal | Entries. Then mood, reflections, identity encyclopedia, prompts and insights. |
| Wellness | Habit and daily water/sleep logs. Then workouts, meals, recipes, challenges and additional optional logs. |
| Budget | Transactions, accounts, budgets, savings, subscriptions, receipts and financial imports. |
| Library | Books, films, TV, music catalog, interests and learning. |
| Archive | Memories, scrapbook, photobooth, travels and yearbooks. |
| Gazette | Saved articles, feeds, personal newspaper and opt-in editions. |
| Global toolbar | Search, new record, import, profile and settings. Later add reminders, search filters, companion and intentional sharing. |

## Design system

Dear Internet uses powder blue chrome, cream paper, ink navy, sage details, butter folder tabs and muted brick accents. File labels use monospace, body text uses sans-serif, and greetings use an editorial serif. Desktop windows use thin borders and a slight offset shadow. The wider desktop has a folder sidebar, a working area and a calendar column. Narrow screens stack the windows and keep navigation within reach. Use real controls, visible keyboard focus and reduced-motion support.

The written descriptions supplied the visual direction. The three mockups and planner guide were absent. The functional reference pages at Stan and Yanny were available. The listed Pinterest pins, Instagram reel, and standalone Klaudia site were inaccessible during review.

## Data architecture

React and Vite serve a responsive web client. A Node API persists accounts, sessions, profiles, typed records, and private attachments in SQLite on a persistent volume. Every server read and write scopes by the authenticated owner. Auth uses a password KDF and opaque session cookies. Attachment identifiers live separately from records. Records have stable IDs, timestamps and optimistic versions. The next relational migrations can add explicit links and typed tables for goals, milestones, projects, tasks and asset collections. A single centralized deployment lets clients reload the same private data from different devices. Horizontal scaling, queued offline edits and resumable uploads warrant separate migrations.

## Services and costs

Local development runs without a paid service. A private pilot needs an HTTPS Node host, persistent disk and independent backups. As a price reference, Fly.io lists a 512 MB shared machine in its lowest-cost regions at USD 3.69 per month and volumes at USD 0.15 per GB per month, before other usage. A managed Postgres and storage migration could use Supabase, whose hosted Free tier is USD 0 and Pro starts at USD 25 per month. No services have been provisioned. Email recovery, external calendars, push delivery, media catalogs, weather, health and OCR/AI each require their own provider and consent or credentials where applicable. Estimate usage-based AI and media costs after measuring an opt-in pilot.

- [Fly.io resource pricing](https://fly.io/docs/about/pricing/)
- [Supabase pricing](https://supabase.com/pricing)

## Release ownership

Keep the product credit as Constança Cunha. Each account owns its own workspace, and Constança’s career goal belongs only in her account. Set any future domain, hosting, storage or app-store ownership in an account she controls.

## Artwork

[Desktop wallpaper](../public/countryside.jpg) was created with the built-in ImageGen tool and encoded as JPEG for the app. The monitor icons and companion-room pixel sprite are original project assets.

<details>
<summary>Wallpaper prompt</summary>

Stylized concept web hero artwork, original nostalgic 16-bit pixel art wallpaper for a personal life planner. Wide panoramic 3:1 aspect composition. A quiet Portuguese countryside in early morning, layered sage and desaturated olive rolling grassy hills, a little cream cottage with muted terracotta roof and a cypress tree in the RIGHT third, cream wildflowers and dusty blue flowers in foreground, large pixelated fluffy cream clouds in a soft powder-blue sky. Beautiful hand-placed square pixel clusters, retro 1990s game scenery, delicate and editorial with atmospheric detail. Keep LEFT 45 percent soft and visually quiet, especially the upper left sky, for a UI overlay placed separately. Full bleed landscape. Palette powder blue #AFC7D9, cream #F7F1E5, sage #B4BCA2, muted brick #A56151, butter yellow #F2DFB2. No text, lettering, frame, interface, figures, gradients, or watermark.

</details>

## Authentication references

- [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP request-origin guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
