# EVERFORWARD.exe implementation audit

Product by Constança Cunha. This is the detailed audit against the supplied 35-section master specification and 28-section continuation brief. Source line numbers refer to the attached text files. It is an inventory of existing behavior and remaining work, not an implementation plan.

The current README describes the working flows. The [master checklist](checklist.md) summarizes current scope and tests. The [foundation notes](foundation.md) document architecture, art direction, and service dependencies. The written attachments include references to visual mockups, but no mockup files were present with either brief.

An automated test counts only for the behavior it exercises. “Implemented but unverified” means a concrete code path exists and this individual requirement lacks a dedicated acceptance check. “Missing” means no dedicated implementation was established for that requirement. A partial row can include an implemented subset. Excerpts used as framing in the briefs are included for context and generally receive a partial or missing status when they have no standalone behavior.

## Evidence index

- **A1** [Account routes and migrations](../server.mjs) and [ownership tests](../test/workspace.test.mjs).
- **A2** [Opt-in offline snapshot and queue](../src/offline.js), [owner-scoped sync API](../server.mjs), and [sync tests](../test/workspace.test.mjs).
- **A3** [SMTP verification and recovery](../account-email.mjs), [account UI](../src/forms.jsx), and [local SMTP tests](../test/workspace.test.mjs).
- **A4** [HTTPS configuration and setup](../README.md#hosting-and-configuration), [manifest](../public/manifest.webmanifest), and [service worker](../public/sw.js).
- **A5** [Imports, backup, file routes, and undo guards](../server.mjs), [import UI](../src/forms.jsx), and [ICS parsing](../src/calendar-import.js).
- **B1** [Five-year roadmap and career template](../src/workspaces.jsx), [goal tree and skills desk](../src/life-systems.jsx), and [hierarchy and history tests](../test/workspace.test.mjs).
- **B2** [Planner views and focus room](../src/main.jsx), [Kanban, task matrix, and time audit](../src/life-systems.jsx), [calendar behavior](../src/model.js), and [shared entry editor](../src/forms.jsx).
- **B3** [Guided first step and Falling Forward](../src/life-systems.jsx) and [atomic reset route](../server.mjs).
- **C1** [Personal encyclopedia and Life Wheel](../src/life-systems.jsx), [revision capture](../server.mjs), and [revision tests](../test/workspace.test.mjs).
- **C2** [Journal records, reflections, dates, and drafts](../src/forms.jsx) and [Journal entry points](../src/main.jsx).
- **C3** [Companion, history controls and record selection](../src/workspaces.jsx), [capture parser](../src/capture.js), and [permission-scoped AI route](../server.mjs).
- **C4** [Basic statistics from actual records](../src/workspaces.jsx).
- **D1** [Wellness screens and custom tracker records](../src/main.jsx), [tracker editor](../src/workspaces.jsx), and [record shapes](../server.mjs).
- **D2** [Monthly ledger, limits, and savings](../src/workspaces.jsx), and [budget isolation and uniqueness tests](../test/workspace.test.mjs).
- **E1** [Library lists and favorites](../src/workspaces.jsx), and [structured import field mapping](../src/forms.jsx).
- **E2** [Vision board, Archive, trips, yearbook, and photobooth](../src/workspaces.jsx) with [private asset access](../server.mjs).
- **E3** [Gazette and clippings](../src/workspaces.jsx), with [fixed publisher feeds](../server.mjs).
- **E4** [Retro design, themes, and mobile layout](../src/style.css), [widget settings](../src/forms.jsx), and [desktop and navigation](../src/main.jsx).
- **F1** [Automated acceptance tests](../test/workspace.test.mjs), [manual browser checks](checklist.md), and [setup and known limits](../README.md).
- **X1** [Provider and deployment dependencies](foundation.md#services-and-costs). Live credentials, approved hosting, native access, or vendor permissions are needed where noted.
- **X2** [Visual reference review](foundation.md#design-system). The written briefs were supplied; the referenced mockup image files were unavailable.

## Continuation brief

### 1. Complete the five-year plan and career roadmap

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 21 | Expand the existing roadmap into a genuinely actionable life-planning system. | Missing | — |
| 25 | Five-year, annual, quarterly, monthly, weekly and daily goal hierarchy. | Implemented but unverified | B1 |
| 26 | Goal dependencies and success criteria. | Fully implemented and tested | B1 |
| 27 | Goal revision history. | Fully implemented and tested | B1 |
| 28 | Detailed milestones. | Partially implemented | B1 |
| 29 | Career skills gap analysis. | Implemented but unverified | B1 |
| 30 | Customizable skills tracker. | Implemented but unverified | B1 |
| 31 | Target roles and dream companies. | Implemented but unverified | B1 |
| 32 | Career research collections. | Partially implemented | B1 |
| 33 | Courses and certifications. | Partially implemented | B1 |
| 34 | Portfolio project management. | Partially implemented | B1 |
| 35 | Professional accomplishment archive. | Partially implemented | B1 |
| 36 | CV preparation. | Partially implemented | B1 |
| 37 | Internship and job application tracking. | Partially implemented | B1 |
| 38 | Networking and mentor tracking. | Partially implemented | B1 |
| 39 | Interview preparation and interview notes. | Partially implemented | B1 |
| 40 | Career-specific learning roadmaps. | Partially implemented | B1 |
| 41 | Goal-aware next-action suggestions. | Implemented but unverified | B1 |
| 43 | My personal ambition is to work at Apple within five years. I want to be able to enter this ambition and develop a detailed, realistic plan connecting it to my yearly objectives, skills, portfolio, projects and everyday activities. | Missing | — |
| 45 | However, this must remain customizable for every user. | Missing | — |
| 47 | Do not hardcode a specific professional role or assume that everyone shares my ambitions. | Missing | — |

### 2. Complete the productivity and planning system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 51 | The current task management, calendar and focus timer are a foundation, not the finished productivity system. | Missing | — |
| 55 | Subtasks. | Implemented but unverified | B2 |
| 56 | Recurring tasks. | Implemented but unverified | B2 |
| 57 | Task priorities and statuses. | Implemented but unverified | B2 |
| 58 | Estimated and actual task duration. | Implemented but unverified | B2 |
| 59 | Energy requirements. | Implemented but unverified | B2 |
| 60 | Task dependencies. | Implemented but unverified | B2 |
| 61 | Structured daily, weekly and monthly planning. | Partially implemented | B2 |
| 62 | Advanced time blocking. | Partially implemented | B2 |
| 63 | Drag-and-drop scheduling with accessible alternatives. | Partially implemented | B2 |
| 64 | Eisenhower matrix. | Implemented but unverified | B2 |
| 65 | Ideal week planner. | Partially implemented | B2 |
| 66 | Time auditing. | Implemented but unverified | B2 |
| 67 | Task batching. | Partially implemented | B2 |
| 68 | Procrastination support. | Partially implemented | B3 |
| 69 | Universal task and idea inbox. | Partially implemented | B2 |
| 70 | Kanban boards. | Implemented but unverified | B2 |
| 71 | Project timelines. | Partially implemented | B2 |
| 72 | Customizable focus intervals. | Implemented but unverified | B2 |
| 73 | Focus sessions that continue when navigating between application pages. | Partially implemented | B2 |
| 74 | Optional distraction logs. | Implemented but unverified | B2 |
| 75 | Focus-session summaries. | Implemented but unverified | B2 |
| 76 | Productivity graphs and historical patterns. | Partially implemented | B2 |
| 77 | Planned versus actual time comparisons. | Partially implemented | B2 |
| 78 | Calendar synchronization with authorized external services. | Missing | — |
| 79 | Conflict detection and resolution. | Partially implemented | B2 |
| 81 | Create a genuine Help Me Get Started feature. | Partially implemented | B3 |
| 83 | When someone feels overwhelmed, help them identify the obstacle, break their task into smaller actions and begin one manageable focus session. | Missing | — |
| 85 | I want this application to help me decide what to do, not simply show me a list of things I have to do. | Missing | — |

### 3. Implement the complete personal encyclopedia

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 89 | This is one of the most important missing systems. | Missing | — |
| 91 | Create a dedicated Who I Am space that allows users to understand and document themselves over time. | Missing | — |
| 95 | Personal values. | Implemented but unverified | C1 |
| 96 | Personality. | Implemented but unverified | C1 |
| 97 | Preferences. | Implemented but unverified | C1 |
| 98 | Strengths. | Implemented but unverified | C1 |
| 99 | Challenges. | Implemented but unverified | C1 |
| 100 | Ambitions. | Implemented but unverified | C1 |
| 101 | Beliefs. | Implemented but unverified | C1 |
| 102 | Boundaries. | Implemented but unverified | C1 |
| 103 | Passions. | Implemented but unverified | C1 |
| 104 | Current life chapter. | Implemented but unverified | C1 |
| 105 | Ideal lifestyle. | Implemented but unverified | C1 |
| 106 | Personal philosophy. | Implemented but unverified | C1 |
| 107 | Things that energize me. | Implemented but unverified | C1 |
| 108 | Things that drain me. | Implemented but unverified | C1 |
| 109 | Things that make me happy. | Implemented but unverified | C1 |
| 110 | Things I am learning. | Implemented but unverified | C1 |
| 111 | Things I have changed my mind about. | Implemented but unverified | C1 |
| 112 | Lessons from previous experiences. | Implemented but unverified | C1 |
| 113 | Things I want to remember about myself. | Implemented but unverified | C1 |
| 115 | Preserve previous versions so users can observe their personal evolution. | Fully implemented and tested | C1 |
| 117 | Include a customizable Life Wheel covering career, education, finances, relationships, creativity, wellness, personal growth, rest, home and adventure. | Implemented but unverified | C1 |
| 119 | Allow users to create their own life areas. | Implemented but unverified | C1 |

### 4. Complete the journal and reflection systems

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 123 | Expand the current basic journal beyond plain text records. | Missing | — |
| 127 | Rich-text journal editing. | Missing | — |
| 128 | Embedded photographs. | Missing | — |
| 129 | Voice notes. | Missing | — |
| 130 | Attachments. | Missing | — |
| 131 | Tags and favorites. | Missing | — |
| 132 | Morning journaling. | Missing | — |
| 133 | Evening journaling. | Missing | — |
| 134 | Gratitude journal. | Missing | — |
| 135 | Dream journal. | Missing | — |
| 136 | Emotional reflections. | Partially implemented | C2 |
| 137 | Brain dumps. | Partially implemented | C2 |
| 138 | Private letters. | Partially implemented | C2 |
| 139 | Future-self journaling. | Partially implemented | C2 |
| 140 | Letters scheduled to open on future dates. | Missing | — |
| 141 | Annual time capsules. | Missing | — |
| 142 | Searchable journal history. | Partially implemented | C2 |
| 143 | Calendar-based journal browsing. | Missing | — |
| 144 | Year-in-pixels mood tracking. | Missing | — |
| 145 | Quarterly reflections. | Partially implemented | C2 |
| 146 | Annual reflections. | Partially implemented | C2 |
| 147 | Birthday reflections. | Missing | — |
| 148 | Goal and project completion reflections. | Missing | — |
| 150 | Allow importing historical journal entries and documents. | Partially implemented | A5 |
| 152 | Keep journaling optional and free-form. Do not force users to complete prompts or write a minimum amount. | Missing | — |

### 5. Implement the genuinely intelligent companion

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 156 | The current mascot is not yet the intelligent, personalized companion I originally requested. | Missing | — |
| 158 | Current limitations include temporary conversations, no persistent personal memory, no awareness of saved workspace records and an unverified external AI connection. | Missing | — |
| 160 | Expand this into a proper companion system. | Missing | — |
| 166 | Persistent conversation history, with user-controlled retention. | Implemented but unverified | C3 |
| 167 | Transparent, editable AI memory. | Implemented but unverified | C3 |
| 168 | User-approved personal facts and preferences. | Implemented but unverified | C3 |
| 169 | Awareness of selected goals. | Implemented but unverified | C3 |
| 170 | Awareness of selected tasks and schedules. | Implemented but unverified | C3 |
| 171 | Awareness of routines. | Missing | — |
| 172 | Optional awareness of journal entries and wellness records. | Implemented but unverified | C3 |
| 173 | Granular permissions controlling which information the companion can access. | Missing | — |
| 174 | The ability to inspect, correct and delete remembered information. | Implemented but unverified | C3 |
| 176 | The companion should only access records with explicit permission. | Missing | — |
| 182 | Help plan the day. | Missing | — |
| 183 | Suggest realistic schedules. | Missing | — |
| 184 | Identify relevant next steps. | Missing | — |
| 185 | Discuss career ambitions. | Missing | — |
| 186 | Help with overwhelming tasks. | Partially implemented | B3 |
| 187 | Break projects into smaller actions. | Missing | — |
| 188 | Review goal progress. | Partially implemented | C4 |
| 189 | Help rebuild routines. | Missing | — |
| 190 | Offer personalized accountability. | Partially implemented | C3 |
| 191 | Suggest reflection prompts. | Partially implemented | C2 |
| 192 | Explain patterns using actual records. | Missing | — |
| 193 | Create proposed tasks, events, goals and logs. | Partially implemented | C3 |
| 194 | Retrieve relevant saved information. | Missing | — |
| 195 | Prepare weekly and monthly reviews. | Missing | — |
| 201 | I drank two glasses of water. | Partially implemented | C3 |
| 202 | I spent €14.50 on lunch. | Partially implemented | C3 |
| 203 | I finished reading a book. | Partially implemented | C3 |
| 204 | I watched a movie yesterday. | Partially implemented | C3 |
| 205 | Schedule two hours for studying on Thursday. | Partially implemented | C3 |
| 206 | I feel overwhelmed and need help organizing my week. | Missing | — |
| 207 | What should I do today to get closer to my five-year goal? | Missing | — |
| 209 | Convert these into proposed structured actions. | Missing | — |
| 211 | Show an editable preview, require appropriate confirmation and provide undo. | Implemented but unverified | C3 |
| 213 | Do not allow the AI to silently delete records, change financial data or rearrange consequential commitments. | Missing | — |
| 219 | Multiple original mascot choices. | Partially implemented | C3 |
| 220 | Custom names. | Partially implemented | C3 |
| 221 | Different personality styles. | Missing | — |
| 222 | More animations. | Partially implemented | E4 |
| 223 | Reading. | Missing | — |
| 224 | Studying. | Missing | — |
| 225 | Sleeping. | Missing | — |
| 226 | Typing. | Missing | — |
| 227 | Celebrating. | Missing | — |
| 228 | Drinking tea. | Missing | — |
| 229 | Watering plants. | Missing | — |
| 230 | Keeping the user company during focus sessions. | Partially implemented | C3 |
| 232 | Create a customizable miniature digital room with furniture, plants, books, posters and decorations. | Missing | — |
| 234 | Never punish users through the mascot for missing habits or not opening the application. | Missing | — |
| 236 | The companion should support personal organization and reflection without claiming to be a therapist, doctor or substitute for human relationships. | Partially implemented | C3 |

### 6. Implement personal insights that help me understand my life

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 240 | The current statistics are mostly counts and totals. | Missing | — |
| 242 | I want meaningful, personalized insights based on actual user records. | Partially implemented | C4 |
| 246 | Productivity patterns. | Partially implemented | C4 |
| 247 | Focus sessions. | Missing | — |
| 248 | Task postponement. | Missing | — |
| 249 | Mood. | Missing | — |
| 250 | Sleep. | Missing | — |
| 251 | Energy. | Missing | — |
| 252 | Habits. | Missing | — |
| 253 | Hobbies. | Missing | — |
| 254 | Goal progress. | Partially implemented | C4 |
| 255 | Time allocation. | Partially implemented | C4 |
| 256 | Work and rest balance. | Partially implemented | C4 |
| 260 | Tasks without a clearly defined next step are frequently postponed. | Missing | — |
| 261 | You tend to report higher energy after certain activities. | Missing | — |
| 262 | You have consistently made progress toward a particular career skill. | Missing | — |
| 263 | Your weekends appear more enjoyable when you make time for hobbies. | Missing | — |
| 265 | Show the records supporting observations. | Missing | — |
| 267 | Clearly distinguish data from interpretations. | Missing | — |
| 269 | Never fabricate observations, diagnose conditions or treat correlations as proven causes. | Missing | — |
| 271 | Allow users to dismiss and correct insights. | Missing | — |

### 7. Complete the vision board and manifestation workspace

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 275 | Preserve the existing functional vision board and expand it. | Partially implemented | E2 |
| 279 | Original stickers. | Missing | — |
| 280 | Decorative elements. | Missing | — |
| 281 | Custom frames. | Partially implemented | E2 |
| 282 | Free-form collage creation. | Missing | — |
| 283 | More flexible image arrangement. | Missing | — |
| 284 | Handwritten notes. | Missing | — |
| 285 | Background customization. | Missing | — |
| 286 | Collage templates. | Missing | — |
| 287 | Direct image export. | Partially implemented | E2 |
| 288 | Goal-linked visual elements. | Implemented but unverified | E2 |
| 289 | Dedicated annual and five-year board templates. | Partially implemented | E2 |
| 293 | Affirmation collections. | Missing | — |
| 294 | Gratitude. | Missing | — |
| 295 | Future-self scripting. | Missing | — |
| 296 | Visualization prompts. | Missing | — |
| 297 | Personal intentions. | Missing | — |
| 298 | Evidence of progress. | Missing | — |
| 299 | Constructive reframing. | Missing | — |
| 300 | Practical next steps connected to manifestations. | Missing | — |
| 302 | Manifestation should remain a motivational and reflective practice associated with action. | Missing | — |

### 8. Complete the wellness system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 306 | Expand the basic logs into genuinely structured wellness tools. | Missing | — |
| 310 | Custom serving sizes. | Partially implemented | D1 |
| 311 | Milliliters and other appropriate units. | Partially implemented | D1 |
| 312 | Individual water entries. | Partially implemented | D1 |
| 313 | Historical graphs. | Missing | — |
| 314 | Configurable reminders. | Missing | — |
| 318 | Bedtime. | Missing | — |
| 319 | Wake-up time. | Missing | — |
| 320 | Sleep duration. | Partially implemented | C4 |
| 321 | Sleep quality. | Missing | — |
| 322 | Naps. | Missing | — |
| 323 | Morning energy. | Missing | — |
| 324 | Historical patterns. | Partially implemented | C4 |
| 325 | Authorized device integration where supported. | Blocked by an external dependency or decision | X1 |
| 329 | Custom frequencies. | Partially implemented | D1 |
| 330 | Weekly habits. | Missing | — |
| 331 | Quantity-based habits. | Partially implemented | D1 |
| 332 | Duration-based habits. | Partially implemented | D1 |
| 333 | Flexible targets. | Missing | — |
| 334 | Rest days. | Missing | — |
| 335 | Skip days. | Missing | — |
| 336 | Habit heatmaps. | Partially implemented | D1 |
| 337 | Custom routines. | Missing | — |
| 338 | Meaningful consistency statistics. | Missing | — |
| 342 | Optional menstrual cycle tracking. | Missing | — |
| 343 | Personal health notes. | Partially implemented | D1 |
| 344 | Self-care routines. | Missing | — |
| 345 | Meditation timers. | Missing | — |
| 346 | Breathing exercises. | Missing | — |
| 347 | Digital wellbeing. | Missing | — |
| 348 | Screen-time records. | Missing | — |
| 349 | Appointment reminders. | Missing | — |
| 351 | Keep all sensitive data private and optional. | Missing | — |
| 353 | Do not invent health data, provide unsafe recommendations or turn wellness into a punitive scoring system. | Missing | — |

### 9. Complete the workout planner

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 357 | Do not store all exercise information inside a single generic notes field. | Missing | — |
| 361 | Workout routines. | Partially implemented | D1 |
| 362 | Weekly training plans. | Missing | — |
| 363 | Exercise library. | Missing | — |
| 364 | Individual exercises. | Missing | — |
| 365 | Sets. | Missing | — |
| 366 | Repetitions. | Missing | — |
| 367 | Weights. | Missing | — |
| 368 | Duration. | Missing | — |
| 369 | Personal records. | Missing | — |
| 370 | Exercise history. | Missing | — |
| 371 | Rest timers. | Missing | — |
| 372 | Workout timers. | Partially implemented | D1 |
| 373 | Recovery days. | Missing | — |
| 374 | Workout progress comparisons. | Missing | — |
| 375 | Custom exercise creation. | Missing | — |
| 376 | Importing existing workout plans. | Missing | — |
| 378 | Connect workouts with the planner, wellness statistics, habits and challenges. | Missing | — |

### 10. Complete meal planning

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 384 | Visual weekly meal calendar. | Missing | — |
| 385 | Breakfast, lunch, dinner and snacks. | Missing | — |
| 386 | Recipe collection. | Missing | — |
| 387 | Recipe ingredients. | Missing | — |
| 388 | Preparation instructions. | Missing | — |
| 389 | Serving information. | Missing | — |
| 390 | Favorite meals. | Missing | — |
| 391 | Recipe imports. | Missing | — |
| 392 | Grocery list generation. | Missing | — |
| 393 | Pantry inventory. | Missing | — |
| 394 | Meal preparation schedules. | Partially implemented | D1 |
| 395 | Dietary preferences. | Missing | — |
| 396 | Allergy information. | Missing | — |
| 397 | Meal-related notes. | Missing | — |
| 398 | Connection to shopping budgets. | Missing | — |
| 400 | Focus on nourishment, convenience, enjoyment and sustainable routines. | Missing | — |
| 402 | Do not make restrictive calorie tracking or weight-loss goals mandatory. | Missing | — |

### 11. Complete budgeting and financial management

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 406 | Preserve the existing ledger and expand it. | Missing | — |
| 410 | Individual financial accounts. | Missing | — |
| 411 | Correct internal transfer handling. | Partially implemented | D2 |
| 412 | Recurring income. | Missing | — |
| 413 | Recurring expenses. | Missing | — |
| 414 | Subscription tracking. | Missing | — |
| 415 | Bill tracking. | Missing | — |
| 416 | Payment reminders. | Missing | — |
| 417 | Fixed and variable expense categories. | Missing | — |
| 418 | Budget rollover. | Missing | — |
| 419 | Savings contribution history. | Partially implemented | D2 |
| 420 | Visual savings jars. | Partially implemented | D2 |
| 421 | Wishlist and planned purchases. | Missing | — |
| 422 | Debt tracking. | Missing | — |
| 423 | Repayment tracking. | Missing | — |
| 424 | Net-worth overview based on user-entered records. | Missing | — |
| 425 | Receipt management. | Partially implemented | D2 |
| 426 | Annual financial summaries. | Partially implemented | D2 |
| 427 | More detailed spending graphs. | Partially implemented | D2 |
| 428 | Financial reflections. | Partially implemented | D2 |
| 429 | Import templates for supported bank statements. | Partially implemented | D2 |
| 430 | Excel budget imports. | Missing | — |
| 431 | Optional authorized banking integrations in later phases. | Blocked by an external dependency or decision | X1 |
| 433 | Maintain accurate financial calculations and distinguish spending from transfers. | Missing | — |
| 435 | Do not request bank passwords or offer unqualified investment, tax or legal recommendations. | Blocked by an external dependency or decision | X1 |

### 12. Complete books, film, television, music and culture

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 439 | The Library should become a visual, nostalgic personal media collection. | Missing | — |
| 445 | Visual bookshelves. | Missing | — |
| 446 | Authorized book cover retrieval. | Missing | — |
| 447 | Automatic metadata lookup where supported. | Missing | — |
| 448 | Page-based reading progress. | Missing | — |
| 449 | Reading sessions. | Missing | — |
| 450 | Reading goals. | Missing | — |
| 451 | Reading challenges. | Missing | — |
| 452 | Reading history and statistics. | Partially implemented | C4 |
| 453 | Favorite passage collections. | Missing | — |
| 454 | Goodreads-specific import mapping. | Partially implemented | E1 |
| 460 | Authorized movie posters. | Missing | — |
| 461 | Metadata lookup. | Missing | — |
| 462 | Watchlists. | Partially implemented | E1 |
| 463 | Ratings and reviews. | Partially implemented | E1 |
| 464 | Rewatch history. | Missing | — |
| 465 | Film challenges. | Missing | — |
| 466 | Favorite genres. | Partially implemented | E1 |
| 467 | Director collections. | Missing | — |
| 468 | Separate television series tracking. | Missing | — |
| 469 | Season and episode tracking. | Missing | — |
| 470 | Media statistics. | Partially implemented | E1 |
| 471 | Letterboxd-specific import mapping. | Partially implemented | E1 |
| 477 | Favorite songs. | Missing | — |
| 478 | Favorite artists. | Missing | — |
| 479 | Album collections. | Missing | — |
| 480 | Album reviews. | Missing | — |
| 481 | Personal playlist links. | Partially implemented | E1 |
| 482 | Current listening obsessions. | Missing | — |
| 483 | Concert memories. | Missing | — |
| 484 | A retro cassette or CD-player-inspired interface for authorized playback or links to licensed music services. | Partially implemented | E1 |
| 486 | Do not create an unauthorized music streaming system. | Missing | — |
| 492 | Essays. | Missing | — |
| 493 | Articles. | Missing | — |
| 494 | Podcasts. | Missing | — |
| 495 | Documentaries. | Missing | — |
| 496 | Philosophy. | Missing | — |
| 497 | Art. | Missing | — |
| 498 | Museums. | Missing | — |
| 499 | Cultural events. | Missing | — |
| 500 | Research. | Missing | — |
| 501 | Interesting ideas. | Missing | — |
| 502 | Personal commonplace book. | Missing | — |
| 504 | Connect intellectual interests to journal entries, learning objectives and creative projects. | Missing | — |

### 13. Complete hobbies and personal favorites

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 510 | Activities. | Missing | — |
| 511 | Projects. | Missing | — |
| 512 | Resources. | Missing | — |
| 513 | Photographs. | Missing | — |
| 514 | Notes. | Missing | — |
| 515 | Optional goals. | Missing | — |
| 516 | Progress. | Missing | — |
| 517 | History. | Missing | — |
| 519 | Expand My Favorites Right Now into a nostalgic personal homepage that archives previous favorites over time. | Missing | — |
| 523 | Songs. | Missing | — |
| 524 | Books. | Missing | — |
| 525 | Movies. | Missing | — |
| 526 | Albums. | Missing | — |
| 527 | Food. | Missing | — |
| 528 | Drinks. | Missing | — |
| 529 | Outfits. | Missing | — |
| 530 | Places. | Missing | — |
| 531 | Quotations. | Missing | — |
| 532 | Games. | Missing | — |
| 533 | Current interests. | Missing | — |
| 534 | Aesthetics. | Missing | — |
| 535 | Things to look forward to. | Missing | — |
| 537 | Allow hobbies and favorites to exist entirely for enjoyment, without requiring productivity targets. | Partially implemented | E1 |

### 14. Complete the personal archive

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 543 | Visual memory galleries. | Missing | — |
| 544 | Video attachments. | Missing | — |
| 545 | Voice memories. | Missing | — |
| 546 | Photo collections. | Missing | — |
| 547 | Memory tags. | Missing | — |
| 548 | Optional locations and people. | Missing | — |
| 549 | Memory filtering. | Missing | — |
| 550 | Random memory retrieval. | Missing | — |
| 551 | On This Day functionality. | Missing | — |
| 552 | Memory resurfacing preferences. | Missing | — |
| 554 | Create a genuine interactive Memory Jar that fills with little illustrated notes as memories are saved. | Missing | — |
| 556 | Allow the user to retrieve random memories. | Missing | — |
| 562 | Uploaded photographs. | Missing | — |
| 563 | Polaroid layouts. | Missing | — |
| 564 | Captions. | Implemented but unverified | E2 |
| 565 | Stickers. | Missing | — |
| 566 | Postcards. | Missing | — |
| 567 | Ticket stubs. | Missing | — |
| 568 | Scanned keepsakes. | Missing | — |
| 569 | Decorative paper. | Missing | — |
| 570 | Dragging and resizing. | Partially implemented | E2 |
| 571 | Custom pages. | Missing | — |
| 572 | Image and PDF export. | Partially implemented | A5 |
| 576 | Transform the current grouped yearly records into a beautifully designed personal yearbook. | Missing | — |
| 580 | Best memories. | Missing | — |
| 581 | Favorite photographs. | Missing | — |
| 582 | Achievements. | Missing | — |
| 583 | Goals. | Missing | — |
| 584 | Trips. | Missing | — |
| 585 | Books. | Missing | — |
| 586 | Movies. | Missing | — |
| 587 | Favorite music. | Missing | — |
| 588 | Hobbies. | Missing | — |
| 589 | Personal discoveries. | Missing | — |
| 590 | Meaningful changes. | Missing | — |
| 591 | A letter to the next year's self. | Missing | — |
| 593 | Make the yearbook editable and exportable as a personal magazine or photo album. | Partially implemented | E2 |
| 595 | Use only real user records. | Missing | — |

### 15. Complete the photobooth

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 599 | Preserve the functioning camera and photo-strip generation. | Missing | — |
| 601 | Compare the interface against the attached blue-and-cream photobooth mockup. | Blocked by an external dependency or decision | X2 |
| 605 | Four-photo sequences. | Partially implemented | E2 |
| 606 | Adjustable countdown. | Partially implemented | E2 |
| 607 | Retakes. | Implemented but unverified | E2 |
| 608 | Single-photo mode. | Partially implemented | E2 |
| 609 | Additional film filters. | Partially implemented | E2 |
| 610 | Original stickers. | Missing | — |
| 611 | Customizable frames. | Missing | — |
| 612 | Captions. | Implemented but unverified | E2 |
| 613 | Date stamps. | Implemented but unverified | E2 |
| 614 | High-resolution exports. | Partially implemented | E2 |
| 615 | Two-inch by six-inch strip layouts. | Partially implemented | E2 |
| 616 | Four-inch by six-inch layouts containing two strips. | Missing | — |
| 617 | Print-ready PDF generation. | Partially implemented | A5 |
| 619 | Most importantly, implement the original animated pastel-blue and cream pixel-art printer. | Missing | — |
| 621 | After a photobooth sequence, the photograph strip should gradually emerge from the printer slot. | Partially implemented | E2 |
| 623 | I want a delightful digital printing experience, not simply a generated image appearing on screen. | Missing | — |
| 625 | Allow users to import existing photographs and turn them into strips. | Implemented but unverified | E2 |
| 627 | Connect strips to the Archive, Journal and Scrapbook. | Partially implemented | E2 |
| 629 | Provide actual printing using the device's available print dialogue, while clearly distinguishing the digital animation from physical printing. | Partially implemented | E4 |

### 16. Complete travel and experiences

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 633 | Expand basic trip records into a comprehensive travel planner. | Missing | — |
| 637 | Travel wishlist. | Missing | — |
| 638 | Upcoming trips. | Missing | — |
| 639 | Past trips. | Missing | — |
| 640 | Itinerary builder. | Missing | — |
| 641 | Packing checklist. | Missing | — |
| 642 | Reservation organization. | Missing | — |
| 643 | Restaurant collections. | Missing | — |
| 644 | Attractions. | Missing | — |
| 645 | Museums. | Missing | — |
| 646 | Saved maps and links. | Missing | — |
| 647 | Trip photo galleries. | Missing | — |
| 648 | Travel journaling. | Missing | — |
| 649 | Souvenir collections. | Missing | — |
| 650 | Trip reflections. | Missing | — |
| 651 | Country and city tracker. | Missing | — |
| 652 | Optional visited-place maps. | Missing | — |
| 653 | Structured itinerary imports. | Missing | — |
| 655 | Connect all trip-related tasks, expenses, events and memories to their shared trip record. | Partially implemented | E2 |

### 17. Complete The Gazette

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 659 | Expand the current BBC World and New Yorker headlines into a customizable personal newspaper. | Partially implemented | E3 |
| 663 | Additional reputable, authorized news sources. | Partially implemented | E3 |
| 664 | User-defined RSS feeds. | Missing | — |
| 665 | Separate news categories. | Missing | — |
| 666 | Technology. | Missing | — |
| 667 | Science. | Missing | — |
| 668 | Business. | Missing | — |
| 669 | World news. | Missing | — |
| 670 | Local news. | Missing | — |
| 671 | Arts. | Missing | — |
| 672 | Literature. | Missing | — |
| 673 | Culture. | Missing | — |
| 674 | Cinema. | Missing | — |
| 675 | Design. | Missing | — |
| 676 | Career-related industry news. | Missing | — |
| 677 | Custom interest topics. | Missing | — |
| 678 | Topic filtering. | Missing | — |
| 679 | Muting unwanted subjects. | Missing | — |
| 680 | Duplicate-story grouping. | Partially implemented | E3 |
| 681 | Properly attributed summaries. | Missing | — |
| 682 | Saved article collections. | Partially implemented | E3 |
| 683 | Personal annotations. | Missing | — |
| 684 | Reading history. | Missing | — |
| 685 | Last-updated timestamps. | Missing | — |
| 689 | Selected headlines. | Partially implemented | E3 |
| 690 | Today's calendar. | Missing | — |
| 691 | Main priorities. | Missing | — |
| 692 | A relevant article. | Missing | — |
| 693 | A cultural discovery. | Missing | — |
| 694 | Optional weather. | Blocked by an external dependency or decision | X1 |
| 695 | A companion message. | Missing | — |
| 697 | Allow people with subscriptions, including The New Yorker, to open authorized content directly on the publisher's website. | Partially implemented | E3 |
| 699 | Never bypass paywalls. | Partially implemented | E3 |

### 18. Complete education and skills development

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 705 | Subjects. | Missing | — |
| 706 | Courses. | Missing | — |
| 707 | Assignments. | Missing | — |
| 708 | Exams. | Missing | — |
| 709 | Study schedules. | Missing | — |
| 710 | Research notes. | Missing | — |
| 711 | Resources. | Missing | — |
| 712 | Flashcards. | Missing | — |
| 713 | Vocabulary collections. | Missing | — |
| 714 | Active recall. | Missing | — |
| 715 | Certifications. | Missing | — |
| 716 | Language learning. | Missing | — |
| 717 | Skills tracking. | Missing | — |
| 718 | Academic objectives. | Missing | — |
| 719 | Learning progress. | Missing | — |
| 721 | Connect educational records to career goals, projects, tasks and focus sessions. | Missing | — |
| 723 | Support importing course plans and study documents. | Missing | — |

### 19. Complete life administration

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 729 | Important dates. | Missing | — |
| 730 | Contacts. | Missing | — |
| 731 | Gift ideas. | Missing | — |
| 732 | Birthdays. | Missing | — |
| 733 | Relationship reminders. | Missing | — |
| 734 | Home organization. | Missing | — |
| 735 | Cleaning schedules. | Missing | — |
| 736 | Shopping lists. | Missing | — |
| 737 | Wardrobe. | Missing | — |
| 738 | Outfit planning. | Missing | — |
| 739 | Personal inventories. | Missing | — |
| 740 | Appointments. | Missing | — |
| 741 | Document organization. | Missing | — |
| 742 | Bookmarks. | Missing | — |
| 743 | Decision journal. | Missing | — |
| 744 | Bucket lists. | Missing | — |
| 745 | Idea collections. | Missing | — |
| 746 | Personal resources. | Missing | — |
| 748 | Preserve the existing custom tracker creator and expand its available field types and views where necessary. | Partially implemented | D1 |
| 750 | Users should be able to create new collections without requiring additional development. | Missing | — |

### 20. Complete the Falling Forward system

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 754 | Build a comprehensive reset experience rather than a single guided-chat button. | Missing | — |
| 758 | Restart today. | Implemented but unverified | B3 |
| 759 | Review unfinished tasks. | Implemented but unverified | B3 |
| 760 | Select tasks to reschedule. | Implemented but unverified | B3 |
| 761 | Archive irrelevant commitments. | Implemented but unverified | B3 |
| 762 | Create a manageable day. | Partially implemented | B3 |
| 763 | Select an essential action. | Implemented but unverified | B3 |
| 764 | Select a future-oriented action. | Implemented but unverified | B3 |
| 765 | Select an enjoyable or restorative action. | Implemented but unverified | B3 |
| 766 | Optional reflection. | Implemented but unverified | B3 |
| 767 | Rebuild a realistic routine. | Partially implemented | B3 |
| 771 | Sunday reset. | Implemented but unverified | B3 |
| 772 | Monthly reset. | Implemented but unverified | B3 |
| 773 | Annual reset. | Implemented but unverified | B3 |
| 774 | Study reset. | Implemented but unverified | B3 |
| 775 | Career reset. | Implemented but unverified | B3 |
| 776 | Financial reset. | Implemented but unverified | B3 |
| 777 | Home reset. | Implemented but unverified | B3 |
| 778 | Custom resets. | Implemented but unverified | B3 |
| 780 | Never erase historical records or penalize people for interrupted routines. | Partially implemented | E2 |
| 782 | This is central to the application's philosophy. | Missing | — |

### 21. Complete statistics and reporting

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 786 | Expand the existing statistics beyond simple activity counts. | Missing | — |
| 790 | Time allocation. | Partially implemented | C4 |
| 791 | Productivity patterns. | Partially implemented | C4 |
| 792 | Goal progress. | Partially implemented | C4 |
| 793 | Skills development. | Missing | — |
| 794 | Planned versus actual duration. | Partially implemented | B2 |
| 795 | Habit consistency. | Partially implemented | D1 |
| 796 | Mood and energy. | Partially implemented | C4 |
| 797 | Sleep. | Missing | — |
| 798 | Workouts. | Missing | — |
| 799 | Meals. | Missing | — |
| 800 | Spending by category. | Partially implemented | D2 |
| 801 | Budget comparisons. | Partially implemented | D2 |
| 802 | Savings. | Missing | — |
| 803 | Reading. | Missing | — |
| 804 | Movies. | Missing | — |
| 805 | Hobbies. | Missing | — |
| 806 | Travel. | Missing | — |
| 807 | Memories. | Missing | — |
| 808 | Annual personal growth. | Missing | — |
| 810 | Support appropriate daily, weekly, monthly, quarterly, yearly and all-time filters. | Partially implemented | C4 |
| 812 | Keep missing data distinct from zero. | Partially implemented | C4 |
| 814 | Do not assign users a universal life score. | Partially implemented | C4 |

### 22. Complete universal imports and exports

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 818 | This is particularly important. | Missing | — |
| 820 | The current implementation supports certain structured imports and private attachments. However, uploading a file as an attachment is not the same as extracting and organizing its contents. | Missing | — |
| 824 | Excel spreadsheets. | Partially implemented | A5 |
| 825 | PDFs. | Partially implemented | A5 |
| 826 | Word documents. | Partially implemented | A5 |
| 827 | Structured text. | Partially implemented | A5 |
| 828 | Images. | Missing | — |
| 829 | Supported JSON exports. | Implemented but unverified | A5 |
| 830 | Calendar files. | Partially implemented | A5 |
| 831 | Specialized Goodreads mappings. | Partially implemented | E1 |
| 832 | Specialized Letterboxd mappings. | Partially implemented | E1 |
| 833 | Existing goals. | Missing | — |
| 834 | Five-year plans. | Partially implemented | B1 |
| 835 | Meal plans. | Partially implemented | D1 |
| 836 | Recipes. | Missing | — |
| 837 | Workout plans. | Missing | — |
| 838 | Bank statements. | Partially implemented | D2 |
| 839 | Journal entries. | Missing | — |
| 840 | Project documents. | Missing | — |
| 841 | Travel itineraries. | Missing | — |
| 842 | Personal photographs. | Missing | — |
| 843 | Custom collection data. | Partially implemented | D1 |
| 845 | For unstructured documents, allow optional AI-assisted extraction with explicit user approval. | Partially implemented | A5 |
| 849 | Destination selection. | Fully implemented and tested | A5 |
| 850 | Field mapping. | Fully implemented and tested | A5 |
| 851 | Editable previews. | Implemented but unverified | A5 |
| 852 | Validation. | Missing | — |
| 853 | Duplicate detection. | Fully implemented and tested | A5 |
| 854 | Import confirmation. | Fully implemented and tested | A5 |
| 855 | Import history. | Implemented but unverified | A5 |
| 856 | Error reporting. | Implemented but unverified | A5 |
| 857 | Import undo where practical. | Implemented but unverified | A5 |
| 859 | For example, importing a document containing my five-year plan should offer to turn its content into editable goals and milestones, rather than only adding the PDF to a file collection. | Partially implemented | A5 |
| 861 | Review the current 12 MB attachment limit and 100 MB total storage limit. | Partially implemented | A5 |
| 863 | These limits may be unsuitable for a personal application intended to store years of photographs, memories and documents. | Missing | — |
| 865 | Develop a configurable, scalable storage solution with clear quotas and costs. | Partially implemented | A5 |
| 867 | Support appropriate exports for individual modules, including vision boards, photobooth strips, journals, financial records, media libraries, scrapbooks and yearbooks. | Partially implemented | E2 |

### 23. Complete the retro internet personalization experience

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 871 | Review the actual screenshots of the application against the latest visual mockups. | Blocked by an external dependency or decision | X2 |
| 875 | 60% old internet. | Missing | — |
| 876 | 25% cozy digital world and pixel art. | Missing | — |
| 877 | 15% dark academia. | Missing | — |
| 879 | Use the light blue-and-cream retro browser-inspired interface as the default. | Implemented but unverified | E4 |
| 881 | Dark academia should remain an optional theme and visual influence. | Implemented but unverified | E4 |
| 885 | Custom wallpaper uploads. | Missing | — |
| 886 | Profile picture uploads. | Missing | — |
| 887 | Importable user icons. | Missing | — |
| 888 | Customizable homepages. | Partially implemented | E4 |
| 889 | Rearrangeable widgets. | Partially implemented | E4 |
| 890 | Resizable widgets where appropriate. | Partially implemented | E4 |
| 891 | Saved desktop layouts. | Partially implemented | E4 |
| 892 | More optional widgets. | Missing | — |
| 893 | Study, work and weekend modes. | Missing | — |
| 894 | Original animated pixel-art accessories. | Missing | — |
| 895 | Customizable mascot rooms. | Partially implemented | E4 |
| 896 | Decorative plants, books and personal objects. | Missing | — |
| 898 | Make the website feel like a personal internet home. | Missing | — |
| 900 | Avoid turning it into a generic corporate dashboard or an exact copy of proprietary software. | Missing | — |
| 902 | Maintain readability and accessibility. | Partially implemented | F1 |

### 24. Complete notifications, installation and synchronization

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 906 | The documentation confirms that several important capabilities are still pending. | Missing | — |
| 910 | Secure public HTTPS deployment preparation. | Blocked by an external dependency or decision | X1 |
| 911 | Email verification. | Fully implemented and tested | A3 |
| 912 | Password recovery. | Fully implemented and tested | A3 |
| 913 | Real-device testing. | Blocked by an external dependency or decision | X1 |
| 914 | Reliable cross-device synchronization. | Partially implemented | A2 |
| 915 | Offline editing. | Fully implemented and tested | A2 |
| 916 | Offline write queues. | Fully implemented and tested | A2 |
| 917 | Synchronization conflict handling. | Fully implemented and tested | A2 |
| 918 | Background push notifications where supported. | Partially implemented | A4 |
| 919 | Closed-app reminders where supported. | Partially implemented | A4 |
| 920 | External calendar integrations. | Blocked by an external dependency or decision | X1 |
| 921 | Authorized health integrations. | Blocked by an external dependency or decision | X1 |
| 922 | Live AI integration verification. | Blocked by an external dependency or decision | X1 |
| 923 | Appropriate storage expansion. | Partially implemented | A4 |
| 924 | Backup and restore testing. | Fully implemented and tested | A5 |
| 926 | Provide clear installation instructions for iPhone, Android, iPad and desktop. | Partially implemented | A4 |
| 928 | Where native mobile functionality is required, provide a concrete implementation plan rather than falsely claiming that the existing web application already supports it. | Partially implemented | A4 |
| 930 | Keep deployment and paid external services subject to explicit approval where required. | Missing | — |

### 25. Ensure everything is actually interconnected

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 934 | Review all data relationships. | Missing | — |
| 938 | Completing a book updates reading goals, statistics and yearbook. | Missing | — |
| 939 | Completing a project advances related goals. | Missing | — |
| 940 | Career courses update the skills tracker. | Partially implemented | B1 |
| 941 | Focus sessions update productivity and project progress. | Missing | — |
| 942 | Trip expenses update both travel and finances. | Partially implemented | E2 |
| 943 | Photobooth strips become available to the scrapbook and journal. | Partially implemented | E2 |
| 944 | Workout completion updates habits, challenges and statistics. | Partially implemented | D1 |
| 945 | Meal expenses connect to the budget when intentionally linked. | Missing | — |
| 946 | Vision-board elements connect to goals. | Missing | — |
| 947 | Journal entries connect to memories, goals or trips. | Missing | — |
| 948 | News articles connect to learning projects. | Missing | — |
| 950 | Use shared records and identifiers rather than duplicating information. | Partially implemented | A1 |

### 26. Protect existing data and functionality

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 956 | Review the existing architecture. | Missing | — |
| 957 | Create appropriate versioned database migrations. | Missing | — |
| 958 | Preserve user records. | Missing | — |
| 959 | Preserve existing authentication and access restrictions. | Missing | — |
| 960 | Preserve functioning imports and exports. | Missing | — |
| 961 | Preserve the original retro visual design. | Implemented but unverified | E4 |
| 962 | Retain compatibility with existing saved data. | Missing | — |
| 963 | Keep secrets on the server. | Missing | — |
| 964 | Add appropriate tests. | Fully implemented and tested | F1 |
| 966 | Do not introduce a new implementation that breaks what is already working. | Missing | — |

### 27. Make a real implementation checklist

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 972 | My original 35-section specification. | Missing | — |
| 973 | The current README. | Missing | — |
| 974 | The current source code. | Missing | — |
| 975 | The current feature checklist. | Missing | — |
| 976 | This missing-functionality specification. | Missing | — |
| 977 | The supplied visual references. | Blocked by an external dependency or decision | X2 |
| 981 | Fully implemented and tested. | Missing | — |
| 982 | Implemented but unverified. | Missing | — |
| 983 | Partially implemented. | Missing | — |
| 984 | Missing. | Missing | — |
| 985 | Blocked by an external dependency or decision. | Missing | — |
| 987 | Record concrete evidence of functionality, such as the relevant screen, source file, API route or passing test. | Missing | — |
| 989 | Do not mark features complete merely because their names appear in the documentation. | Missing | — |

### 28. Continue implementation — do not just describe it

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 993 | After auditing the current project, proceed with implementation. | Missing | — |
| 997 | Phase A: Foundation and reliability | Missing | — |
| 999 | Hosting readiness. | Missing | — |
| 1000 | Account recovery. | Fully implemented and tested | A3 |
| 1001 | Synchronization. | Missing | — |
| 1002 | Offline editing. | Fully implemented and tested | A2 |
| 1003 | Storage. | Missing | — |
| 1004 | Security. | Missing | — |
| 1005 | Notifications. | Missing | — |
| 1007 | Phase B: My future and productivity | Missing | — |
| 1009 | Five-year goal hierarchy. | Partially implemented | B1 |
| 1010 | Career roadmap. | Partially implemented | B1 |
| 1011 | Learning workspace. | Missing | — |
| 1012 | Advanced productivity. | Missing | — |
| 1013 | Project management. | Missing | — |
| 1014 | Falling Forward system. | Partially implemented | B3 |
| 1016 | Phase C: Understanding myself | Missing | — |
| 1018 | Personal encyclopedia. | Missing | — |
| 1019 | Complete journal. | Missing | — |
| 1020 | Intelligent companion. | Missing | — |
| 1021 | Personal memory. | Missing | — |
| 1022 | Permission-controlled insights. | Missing | — |
| 1024 | Phase D: Everyday life | Missing | — |
| 1026 | Wellness. | Missing | — |
| 1027 | Workouts. | Missing | — |
| 1028 | Meals. | Missing | — |
| 1029 | Budgeting. | Missing | — |
| 1030 | Life administration. | Missing | — |
| 1031 | Universal imports. | Missing | — |
| 1033 | Phase E: My personal world | Missing | — |
| 1035 | Media library. | Missing | — |
| 1036 | Hobbies. | Missing | — |
| 1037 | Favorites. | Missing | — |
| 1038 | Memories. | Missing | — |
| 1039 | Scrapbook. | Partially implemented | E2 |
| 1040 | Photobooth. | Partially implemented | E2 |
| 1041 | Travel. | Missing | — |
| 1042 | Gazette. | Partially implemented | E3 |
| 1043 | Yearbook. | Missing | — |
| 1044 | Visual personalization. | Missing | — |
| 1046 | Phase F: Final testing and polish | Missing | — |
| 1048 | Functional testing. | Fully implemented and tested | F1 |
| 1049 | Regression testing. | Fully implemented and tested | F1 |
| 1050 | Security testing. | Partially implemented | F1 |
| 1051 | Accessibility testing. | Partially implemented | F1 |
| 1052 | Cross-device testing. | Partially implemented | F1 |
| 1053 | Import and export testing. | Fully implemented and tested | F1 |
| 1054 | Responsive layout review. | Partially implemented | F1 |
| 1055 | Visual comparison with the mockups. | Blocked by an external dependency or decision | X2 |
| 1057 | Continue through these phases without stopping unnecessarily. | Missing | — |
| 1059 | If a feature genuinely requires credentials, paid services or a decision that only I can make, explain the blocker clearly and continue with other independent features. | Missing | — |
| 1061 | At each milestone, update the README and master checklist to reflect what actually works. | Missing | — |
| 1063 | Do not spend the entire development session writing another specification instead of implementing functionality. | Missing | — |
| 1067 | I am not asking for a basic planner that contains lots of categories. | Missing | — |
| 1069 | I am asking for a complete personal life operating system. | Missing | — |
| 1071 | It needs to help me organize my life, understand myself, become more productive, pursue my five-year goals, manage my finances, stay informed, develop my interests and preserve my memories. | Missing | — |
| 1073 | It needs to feel like my own little corner of the old internet. | Missing | — |
| 1075 | Beautiful, functional, personal, nostalgic, intelligent and genuinely interconnected. | Missing | — |
| 1077 | Preserve what you have built, finish what is incomplete and implement every remaining feature of my original vision. | Missing | — |
| 1079 | EVERFORWARD.exe | Missing | — |
| 1081 | My life. My archive. My becoming. | Missing | — |
| 1083 | No falling behind. Only falling forward. | Missing | — |

Missing 448 · Implemented but unverified 76 · Fully implemented and tested 19 · Partially implemented 165 · Blocked by an external dependency or decision 13.

## Original master specification

### 1. THE PRODUCT VISION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 26 | Who am I? | Missing | — |
| 27 | Where am I now? | Missing | — |
| 28 | Where do I want to go? | Missing | — |
| 29 | What can I do today to get there? | Missing | — |
| 30 | What beautiful things have I experienced along the way? | Missing | — |
| 32 | The application must serve three equally important purposes. | Missing | — |
| 36 | Help me pursue ambitious goals, plan my career, develop skills, manage projects, improve my productivity, build routines and create my ideal life. | Missing | — |
| 40 | Help me understand my personality, emotions, habits, energy, interests, values, struggles, patterns and changing priorities. | Missing | — |
| 44 | Help me remember my experiences, favorite moments, trips, photographs, books, movies, hobbies and personal evolution. | Fully implemented and tested | C1 |
| 46 | I personally have the ambition of working at Apple within five years. I want this application to help turn that ambition into a structured, actionable roadmap. | Partially implemented | B1 |
| 48 | However, I also want to share the application with my friends and potentially other people. Therefore, do not hardcode my ambitions, occupation, interests or personal circumstances into everyone's experience. | Missing | — |
| 50 | Every user should be able to create a completely individual version of this digital world. | Missing | — |

### 2. NON-NEGOTIABLE REQUIREMENTS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 54 | Build a real application, not just a landing page, static prototype or collection of non-functional screens. | Missing | — |
| 55 | Make it available as a responsive website and installable application. | Missing | — |
| 56 | Optimize it for iPhone, Android, iPad, tablets, laptops and desktop computers. | Missing | — |
| 57 | Include individual accounts with separate personal data. | Missing | — |
| 58 | Synchronize information across devices. | Partially implemented | A2 |
| 59 | Save user information reliably. | Missing | — |
| 60 | Allow users to edit and delete all their own records. | Missing | — |
| 61 | Make all relevant modules support imports and exports. | Missing | — |
| 62 | Allow personalization of the interface, goals, routines and companion. | Missing | — |
| 63 | Make all modules interconnected. | Missing | — |
| 64 | Never require a user to enter the same information twice. | Missing | — |
| 65 | Avoid unnecessary clutter. | Missing | — |
| 66 | Make every important interaction simple and intuitive. | Missing | — |
| 67 | Use progressive disclosure so advanced features are available without overwhelming the homepage. | Missing | — |
| 68 | Make the application welcoming even after long periods of inactivity. | Missing | — |
| 69 | Do not use fake statistics, fake buttons, fake integrations or functionality that only appears to work. | Missing | — |
| 70 | Do not remove any requested feature because it is difficult. Place complex features in appropriate development phases. | Missing | — |

### 3. VISUAL REFERENCES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 74 | Review all the attached visual references before beginning the design. | Blocked by an external dependency or decision | X2 |
| 78 | The blue-and-cream retro browser-inspired homepage. | Partially implemented | E4 |
| 79 | The five-year roadmap with folders, vision board and import window. | Partially implemented | E2 |
| 80 | The vintage digital photobooth with a pixel-art printer ejecting a photograph strip. | Partially implemented | E2 |
| 82 | The older dark academia references are secondary inspiration. | Missing | — |
| 86 | https://klaudiakobieladigital.com/ | Missing | — |
| 87 | https://stan.store/KlaudiaKobiela/ | Missing | — |
| 88 | https://yanny.space/planner/ | Missing | — |
| 89 | The attached interactive planner guide. | Blocked by an external dependency or decision | X2 |
| 93 | https://pt.pinterest.com/pin/895160863454299241/ | Missing | — |
| 94 | https://pt.pinterest.com/pin/1086845322616526367/ | Missing | — |
| 95 | https://pt.pinterest.com/pin/949626271451055185/ | Missing | — |
| 96 | https://pt.pinterest.com/pin/279152876900024902/ | Missing | — |
| 97 | https://pt.pinterest.com/pin/1101341283917965874/ | Missing | — |
| 98 | https://www.instagram.com/reels/DhWAKJoBiA5/ | Missing | — |
| 100 | Use these references to understand the artistic direction and requested functionality. Create an original design rather than copying existing products, interfaces or protected artwork. | Missing | — |
| 102 | If a link is unavailable, use my attached references and this specification rather than guessing what the linked content contains. | Missing | — |

### 4. ART DIRECTION — THE OLD INTERNET FIRST

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 106 | This is extremely important. | Missing | — |
| 108 | I DO NOT want the entire application to look like a dark academia Notion dashboard. | Missing | — |
| 112 | 60% nostalgic retro internet. | Missing | — |
| 113 | 25% cozy digital world and pixel art. | Missing | — |
| 114 | 15% dark academia and vintage editorial design. | Missing | — |
| 116 | Imagine an adorable, highly personalized website from the early 2000s, with all the functionality and usability of a modern application. | Missing | — |
| 120 | Early internet browsers. | Missing | — |
| 121 | Old personal websites. | Missing | — |
| 122 | Retro desktop environments. | Missing | — |
| 123 | Early 2000s internet culture. | Missing | — |
| 124 | Digital diaries and personal homepages. | Missing | — |
| 125 | Cozy pixel-art worlds. | Missing | — |
| 126 | Miniature virtual rooms. | Missing | — |
| 127 | Handwritten journals. | Missing | — |
| 128 | Analog film photography. | Missing | — |
| 129 | Antique stationery. | Missing | — |
| 130 | Intellectual and literary aesthetics. | Missing | — |
| 131 | Vintage newspapers. | Missing | — |
| 132 | Carefully selected classical art. | Missing | — |
| 133 | Scrapbooks. | Partially implemented | E2 |
| 134 | Old computer folders, menus and little utility windows. | Missing | — |
| 136 | The application should feel nostalgic, sophisticated, playful, comforting and individual. | Missing | — |
| 138 | It should never feel like corporate productivity software. | Missing | — |
| 144 | Powder blue `#AFC7D9` | Missing | — |
| 145 | Cream paper `#F7F1E5` | Missing | — |
| 146 | Ink navy `#26394A` | Missing | — |
| 147 | Sage green `#B4BCA2` | Missing | — |
| 148 | Muted brick red `#A56151` | Missing | — |
| 149 | Butter yellow `#F2DFB2` | Missing | — |
| 150 | Warm oatmeal `#E5D9C5` | Missing | — |
| 152 | Use these colors consistently across the homepage, navigation, widgets, windows, folders and interactive elements. | Missing | — |
| 154 | Avoid excessively dark backgrounds, heavy brass ornamentation, overwhelming paper textures, unnecessary visual decoration and neon colors. | Missing | — |
| 160 | A top application title bar. | Missing | — |
| 161 | Back, forward and home navigation. | Missing | — |
| 162 | An optional address-style navigation field displaying paths such as `my.life / home`, `my.life / future` and `my.life / archive`. | Missing | — |
| 163 | Retro window title bars. | Missing | — |
| 164 | Small original minimize and close controls where they have a real function. | Missing | — |
| 165 | Folder-style navigation. | Missing | — |
| 166 | Pixel icons. | Missing | — |
| 167 | Thin borders. | Missing | — |
| 168 | Slightly squared buttons. | Missing | — |
| 169 | Subtle bevels. | Missing | — |
| 170 | Checkbox lists. | Missing | — |
| 171 | Classic tabs. | Missing | — |
| 172 | Retro progress bars. | Missing | — |
| 173 | File-style labels such as `today.txt`, where appropriate. | Missing | — |
| 174 | A universal Import button. | Partially implemented | A5 |
| 175 | A universal New button. | Missing | — |
| 176 | Search. | Missing | — |
| 177 | A discreet synchronization indicator. | Missing | — |
| 179 | Do not create a literal clone of Internet Explorer, Windows, macOS or another proprietary operating system. | Missing | — |
| 185 | A readable monospaced font for retro labels and window headers. | Missing | — |
| 186 | A friendly, clean sans-serif for everyday functionality. | Missing | — |
| 187 | An elegant serif font for literary headings, newspapers and selected personal pages. | Missing | — |
| 188 | Optional handwritten accents for notes and scrapbook captions. | Partially implemented | E2 |
| 190 | Do not use difficult-to-read pixel fonts for long text. | Missing | — |
| 194 | Use original illustrations and appropriately licensed or user-provided imagery. | Missing | — |
| 198 | Computers. | Missing | — |
| 199 | Books. | Missing | — |
| 200 | Cameras. | Missing | — |
| 201 | Coffee cups. | Missing | — |
| 202 | Flowers. | Missing | — |
| 203 | Plants. | Missing | — |
| 204 | Cats. | Missing | — |
| 205 | Folders. | Missing | — |
| 206 | Cassette tapes. | Missing | — |
| 207 | Clocks. | Missing | — |
| 208 | Letters. | Missing | — |
| 209 | Clouds. | Missing | — |
| 210 | Water glasses. | Missing | — |
| 211 | Saving jars. | Missing | — |
| 212 | Suitcases. | Missing | — |
| 213 | Little houses. | Missing | — |
| 215 | Include subtle animations such as blinking cats, swaying plants, moving clouds, typing computers and a photobooth printer. | Partially implemented | E2 |
| 217 | Animation and sound must be optional. | Partially implemented | E4 |
| 221 | The default theme should be the light retro internet theme shown in the newest mockups. | Missing | — |
| 225 | Dear Internet: Powder blue, cream and nostalgic desktop visuals. | Missing | — |
| 226 | The Greenhouse: Sage green, botanical illustrations and pixel flowers. | Missing | — |
| 227 | Midnight Library: An optional dark academia theme. | Missing | — |
| 228 | Terminal 2000: Dark retro computer and green terminal accents. | Missing | — |
| 229 | The Archive: Monochrome photography and vintage newspaper aesthetics. | Missing | — |
| 230 | Dream Desktop: Dusty pink, lavender and soft nostalgic interface elements. | Missing | — |
| 231 | The Observatory: Midnight blue, stars and celestial illustrations. | Missing | — |
| 233 | Allow users to import wallpapers, profile pictures, custom icons and personal illustrations. | Partially implemented | E4 |
| 235 | Users should be able to personalize their homepage, widget arrangement, accent colors and mascot. | Missing | — |

### 5. ONBOARDING — GETTING TO KNOW THE USER

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 239 | Create a beautiful introductory experience, like setting up a new personal computer and opening a fresh journal. | Missing | — |
| 241 | Ask questions gradually, allowing users to skip them and return later. | Missing | — |
| 245 | Name and preferred name. | Missing | — |
| 246 | Birthday, if desired. | Missing | — |
| 247 | Current chapter of life. | Missing | — |
| 248 | Occupation or studies. | Missing | — |
| 249 | Career ambitions. | Missing | — |
| 250 | Five-year dreams. | Partially implemented | B1 |
| 251 | Personal values. | Implemented but unverified | C1 |
| 252 | Current goals. | Missing | — |
| 253 | Current difficulties. | Missing | — |
| 254 | Interests and hobbies. | Missing | — |
| 255 | Favorite books, movies, music and aesthetics. | Missing | — |
| 256 | Daily routines. | Missing | — |
| 257 | Habits they want to establish. | Missing | — |
| 258 | Preferred working hours. | Missing | — |
| 259 | Productivity preferences. | Missing | — |
| 260 | What motivates them. | Missing | — |
| 261 | Whether they prefer gentle encouragement or direct accountability. | Missing | — |
| 262 | Preferred currency, language, units and time zone. | Partially implemented | D2 |
| 263 | Which life areas they want to track. | Missing | — |
| 264 | Which modules they want visible. | Missing | — |
| 265 | Notification preferences. | Missing | — |
| 266 | Mascot choice and name. | Missing | — |
| 267 | Preferred visual theme. | Missing | — |
| 269 | Include a customizable Life Wheel covering career, education, health, finances, relationships, creativity, personal growth, home, adventure and rest. | Implemented but unverified | C1 |
| 271 | Users can add, remove or rename life areas. | Missing | — |
| 273 | Generate a personalized starting dashboard based on their answers, but never invent personal information or force users to complete extensive onboarding before using the app. | Missing | — |

### 6. APPLICATION STRUCTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 279 | Home — Personal desktop and daily overview. | Missing | — |
| 280 | Planner — Calendar, tasks, productivity, focus and projects. | Missing | — |
| 281 | Future — Five-year plan, goals, career and vision boards. | Partially implemented | B1 |
| 282 | Journal — The self, reflections, emotions and identity. | Missing | — |
| 283 | Wellness — Health-related logs, habits, workouts and meals. | Missing | — |
| 284 | Budget — Finances, savings and expenses. | Missing | — |
| 285 | Library — Books, movies, music, hobbies and learning. | Partially implemented | E1 |
| 286 | Archive — Memories, photographs, photobooth, travels and yearbooks. | Partially implemented | E2 |
| 287 | Gazette — Personal newspaper, articles and world news. | Partially implemented | E3 |
| 289 | Allow users to rename these spaces. | Missing | — |
| 291 | Also include a global companion, search, notifications, settings, statistics, imports, quick capture and custom collections. | Missing | — |
| 293 | Desktop should have an elegant retro folder sidebar. | Missing | — |
| 295 | Mobile should have compact bottom navigation and an accessible menu for the remaining modules. | Missing | — |
| 297 | Tablet should support comfortable split-pane layouts. | Missing | — |
| 299 | All information must be easy to find without overwhelming the screen with excessive navigation. | Missing | — |

### 7. HOME — MY PERSONAL DIGITAL DESKTOP

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 303 | The homepage should be inspired directly by the newest homepage mockup. | Missing | — |
| 307 | Personalized greeting. | Missing | — |
| 308 | Date and local time. | Missing | — |
| 309 | Customizable pixel-art landscape or wallpaper. | Missing | — |
| 310 | Today's three most important priorities. | Missing | — |
| 311 | Today's tasks. | Missing | — |
| 312 | Mini calendar. | Missing | — |
| 313 | Upcoming appointments. | Missing | — |
| 314 | Current mood and energy. | Partially implemented | C4 |
| 315 | Water tracker. | Missing | — |
| 316 | Selected habits. | Missing | — |
| 317 | Current reading or watching. | Missing | — |
| 318 | A small five-year goal preview. | Missing | — |
| 319 | A meaningful memory or note. | Missing | — |
| 320 | A preview of the daily newspaper, if enabled. | Missing | — |
| 321 | The mascot's miniature personal room. | Missing | — |
| 323 | Use individual retro windows rather than generic dashboard cards. | Missing | — |
| 327 | Add widgets. | Missing | — |
| 328 | Remove widgets. | Missing | — |
| 329 | Rearrange widgets. | Missing | — |
| 330 | Resize widgets when appropriate. | Missing | — |
| 331 | Pin favorite modules. | Missing | — |
| 332 | Minimize nonessential information. | Missing | — |
| 333 | Save different desktop layouts. | Missing | — |
| 335 | Include optional layouts such as work, study, weekend and relaxation. | Missing | — |
| 341 | Add task. | Missing | — |
| 342 | Add event. | Missing | — |
| 343 | Add goal. | Missing | — |
| 344 | Write journal entry. | Partially implemented | C2 |
| 345 | Log water. | Missing | — |
| 346 | Log sleep. | Missing | — |
| 347 | Log workout. | Missing | — |
| 348 | Log meal. | Missing | — |
| 349 | Log expense. | Missing | — |
| 350 | Start focus session. | Missing | — |
| 351 | Add book or movie. | Missing | — |
| 352 | Save memory. | Missing | — |
| 353 | Upload photo. | Missing | — |
| 354 | Open photobooth. | Partially implemented | E2 |
| 355 | Talk to companion. | Missing | — |
| 357 | Do not show every action permanently. Allow the user to select favorites. | Missing | — |
| 363 | Standard day. | Missing | — |
| 364 | Deep work day. | Missing | — |
| 365 | Busy day. | Missing | — |
| 366 | Low-energy day. | Missing | — |
| 367 | Rest day. | Missing | — |
| 368 | Reset day. | Missing | — |
| 370 | Low-energy and reset modes should suggest reducing the workload to a manageable plan without altering important commitments without permission. | Missing | — |

### 8. PLANNER AND PRODUCTIVITY

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 374 | This must be a powerful, genuinely useful productivity system. | Missing | — |
| 380 | Daily, weekly, monthly and yearly views. | Missing | — |
| 381 | Agenda view. | Missing | — |
| 382 | Time blocking. | Partially implemented | B2 |
| 383 | Recurring events. | Missing | — |
| 384 | Appointments. | Missing | — |
| 385 | Deadlines. | Missing | — |
| 386 | Birthdays. | Missing | — |
| 387 | Anniversaries. | Missing | — |
| 388 | Event categories. | Missing | — |
| 389 | Reminders. | Missing | — |
| 390 | Drag-and-drop scheduling. | Partially implemented | B2 |
| 391 | Editing and rescheduling. | Missing | — |
| 392 | Calendar import and export. | Missing | — |
| 393 | Authorized external calendar integrations. | Blocked by an external dependency or decision | X1 |
| 394 | Conflict detection. | Missing | — |
| 395 | Time zone support. | Missing | — |
| 396 | Countdown widgets. | Missing | — |
| 398 | Distinguish fixed commitments from flexible tasks. | Missing | — |
| 404 | Main priorities. | Missing | — |
| 405 | To-do list. | Missing | — |
| 406 | Hourly schedule. | Missing | — |
| 407 | Brain dump. | Partially implemented | C2 |
| 408 | Daily intention. | Missing | — |
| 409 | Appointments. | Missing | — |
| 410 | Study or work blocks. | Missing | — |
| 411 | Breaks. | Missing | — |
| 412 | Personal time. | Missing | — |
| 413 | Evening reflection. | Missing | — |
| 414 | Planned versus completed tasks. | Missing | — |
| 420 | Weekly intentions. | Missing | — |
| 421 | Weekly goals. | Missing | — |
| 422 | Monthly goals. | Missing | — |
| 423 | Upcoming deadlines. | Missing | — |
| 424 | Time allocation. | Partially implemented | C4 |
| 425 | Meal planning. | Missing | — |
| 426 | Workout planning. | Missing | — |
| 427 | Habit overview. | Missing | — |
| 428 | Weekly review. | Missing | — |
| 429 | Sunday reset. | Implemented but unverified | B3 |
| 430 | Monthly reset. | Implemented but unverified | B3 |
| 436 | Title. | Missing | — |
| 437 | Description. | Missing | — |
| 438 | Life area. | Missing | — |
| 439 | Linked goal. | Missing | — |
| 440 | Linked project. | Missing | — |
| 441 | Priority. | Missing | — |
| 442 | Due date. | Missing | — |
| 443 | Scheduled date. | Missing | — |
| 444 | Estimated duration. | Missing | — |
| 445 | Actual duration. | Missing | — |
| 446 | Energy requirement. | Missing | — |
| 447 | Recurrence. | Missing | — |
| 448 | Subtasks. | Implemented but unverified | B2 |
| 449 | Attachments. | Missing | — |
| 450 | Notes. | Missing | — |
| 451 | Status. | Missing | — |
| 453 | Support list, calendar, board, inbox and upcoming views. | Missing | — |
| 455 | Allow tasks to be completed, postponed, canceled, delegated or archived. | Missing | — |
| 461 | Eisenhower matrix. | Implemented but unverified | B2 |
| 462 | Pomodoro. | Missing | — |
| 463 | Time blocking. | Partially implemented | B2 |
| 464 | Deep work. | Missing | — |
| 465 | Task batching. | Partially implemented | B2 |
| 466 | Time auditing. | Implemented but unverified | B2 |
| 467 | Ideal week planning. | Partially implemented | B2 |
| 468 | Getting Things Done-style processing. | Missing | — |
| 469 | Breaking tasks into small actions. | Missing | — |
| 470 | Two-minute tasks. | Missing | — |
| 472 | Users should choose the methods that suit them. | Missing | — |
| 478 | Pomodoro timer. | Missing | — |
| 479 | Stopwatch. | Missing | — |
| 480 | Custom focus intervals. | Missing | — |
| 481 | Break reminders. | Missing | — |
| 482 | Current focus task. | Missing | — |
| 483 | Optional fullscreen mode. | Missing | — |
| 484 | Original animated pixel-art scenes. | Missing | — |
| 485 | Mascot studying alongside the user. | Missing | — |
| 486 | Optional authorized ambient sounds or user-provided audio. | Missing | — |
| 487 | Session history. | Missing | — |
| 488 | Time spent by task and project. | Missing | — |
| 489 | Optional distraction log. | Missing | — |
| 491 | The focus room could resemble a little pixel-art study room with a computer, window, books, plant and sleeping cat. | Missing | — |
| 493 | Include a post-session check-in asking what the user accomplished. | Missing | — |
| 499 | Focus hours. | Missing | — |
| 500 | Tasks completed. | Missing | — |
| 501 | Important deadlines met. | Missing | — |
| 502 | Time spent across life areas. | Missing | — |
| 503 | Planned versus actual time. | Partially implemented | B2 |
| 504 | Repeatedly postponed tasks. | Missing | — |
| 505 | Progress toward goals. | Missing | — |
| 506 | Most productive periods based on available data. | Missing | — |
| 507 | Balance between work, hobbies and rest. | Partially implemented | E1 |
| 509 | Do not treat rest as wasted time or measure someone's worth through productivity. | Missing | — |
| 513 | Create a button for moments of procrastination or overwhelm. | Missing | — |
| 515 | Ask whether the user is tired, distracted, uncertain, intimidated by the task or dealing with too much at once. | Missing | — |
| 517 | Offer one manageable next action and an optional short focus session. | Missing | — |

### 9. FUTURE — THE FIVE-YEAR PLAN

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 521 | This is one of the application's central features. | Missing | — |
| 523 | Design it like the attached roadmap mockup, with a row of retro folders representing each year. | Missing | — |
| 525 | Allow a rolling five-year plan with any chosen starting year. | Partially implemented | B1 |
| 529 | Vision. | Missing | — |
| 530 | Identity. | Missing | — |
| 531 | Career objectives. | Missing | — |
| 532 | Educational objectives. | Missing | — |
| 533 | Financial goals. | Missing | — |
| 534 | Wellness goals. | Missing | — |
| 535 | Relationships. | Missing | — |
| 536 | Personal projects. | Missing | — |
| 537 | Skills. | Missing | — |
| 538 | Experiences. | Missing | — |
| 539 | Travel. | Missing | — |
| 540 | Milestones. | Missing | — |
| 541 | Reflections. | Missing | — |
| 547 | Five-year vision → yearly objectives → quarterly milestones → monthly goals → weekly actions → daily tasks. | Missing | — |
| 551 | Title. | Missing | — |
| 552 | Why it matters. | Missing | — |
| 553 | Life area. | Missing | — |
| 554 | Deadline. | Missing | — |
| 555 | Success criteria. | Missing | — |
| 556 | Measurable milestones. | Missing | — |
| 557 | Progress. | Missing | — |
| 558 | Dependencies. | Missing | — |
| 559 | Linked habits. | Missing | — |
| 560 | Linked projects. | Missing | — |
| 561 | Resources. | Missing | — |
| 562 | Next action. | Missing | — |
| 563 | Reflection history. | Missing | — |
| 565 | Use actual milestones and recorded measurements to calculate progress. | Missing | — |
| 567 | Allow goals to evolve rather than forcing people to follow a plan they no longer want. | Missing | — |
| 571 | Create a dedicated career development workspace. | Missing | — |
| 575 | Dream companies. | Missing | — |
| 576 | Target roles. | Missing | — |
| 577 | Career research. | Partially implemented | B1 |
| 578 | Skills requirements. | Missing | — |
| 579 | Skills gap analysis. | Partially implemented | B1 |
| 580 | Learning roadmap. | Missing | — |
| 581 | Technical skills. | Missing | — |
| 582 | Soft skills. | Missing | — |
| 583 | Courses. | Missing | — |
| 584 | Certifications. | Missing | — |
| 585 | Portfolio projects. | Missing | — |
| 586 | CV preparation. | Partially implemented | B1 |
| 587 | Professional accomplishments. | Missing | — |
| 588 | Networking. | Missing | — |
| 589 | Mentors. | Missing | — |
| 590 | Internship applications. | Missing | — |
| 591 | Job applications. | Missing | — |
| 592 | Interview preparation. | Partially implemented | B1 |
| 593 | Interview notes. | Missing | — |
| 594 | Professional resources. | Missing | — |
| 595 | Career-related industry news. | Missing | — |
| 597 | For someone whose goal is working at Apple within five years, the system should help them research roles, develop relevant skills, build portfolio evidence, gain professional experience and prepare for applications. | Partially implemented | B1 |
| 599 | Do not assume which role the user wants. | Missing | — |
| 601 | Turn career ambitions into actual tasks, projects and focus sessions. | Missing | — |
| 605 | Allow users to import existing five-year plans, spreadsheets, written goals, PDFs, documents and lists. | Partially implemented | A5 |
| 607 | With permission, offer to convert imported plans into goals and milestones. | Missing | — |
| 609 | Always show an editable preview before creating records. | Missing | — |

### 10. VISION BOARDS AND MANIFESTATION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 613 | Create a fully interactive vision-board canvas inspired by digital scrapbooking. | Partially implemented | E2 |
| 617 | Upload photographs. | Missing | — |
| 618 | Import screenshots. | Missing | — |
| 619 | Add image files. | Missing | — |
| 620 | Save Pinterest and website links. | Missing | — |
| 621 | Drag and resize elements. | Missing | — |
| 622 | Add text. | Missing | — |
| 623 | Add handwritten-style notes. | Missing | — |
| 624 | Add stickers. | Missing | — |
| 625 | Add meaningful quotations. | Missing | — |
| 626 | Link images to personal goals. | Missing | — |
| 627 | Create collages. | Missing | — |
| 628 | Arrange content freely. | Missing | — |
| 629 | Export their boards as images or PDFs. | Partially implemented | A5 |
| 633 | Five-year vision. | Missing | — |
| 634 | Yearly vision. | Missing | — |
| 635 | Career. | Missing | — |
| 636 | Dream home. | Missing | — |
| 637 | Personal style. | Missing | — |
| 638 | Finances. | Missing | — |
| 639 | Wellness. | Missing | — |
| 640 | Relationships. | Missing | — |
| 641 | Travel. | Missing | — |
| 642 | Creative ambitions. | Missing | — |
| 643 | Dream lifestyle. | Missing | — |
| 645 | Users should be able to import inspiration from their phone, computer, cloud files or authorized sources. | Missing | — |
| 651 | Affirmations. | Missing | — |
| 652 | Gratitude. | Missing | — |
| 653 | Future-self journaling. | Partially implemented | C2 |
| 654 | Scripting. | Missing | — |
| 655 | Visualization prompts. | Missing | — |
| 656 | Intentions. | Missing | — |
| 657 | Constructive reframing. | Missing | — |
| 658 | Evidence of progress. | Missing | — |
| 659 | Action steps associated with each dream. | Missing | — |
| 661 | Present manifestation as a motivational and reflective practice connected to practical action, not as a guarantee of external outcomes. | Missing | — |
| 665 | Allow users to write letters to themselves and select a future date when they can open them. | Missing | — |
| 667 | Include annual time capsules and reminders to revisit old dreams. | Missing | — |

### 11. PROJECTS, EDUCATION AND SKILLS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 671 | Create a project management system supporting personal, professional, academic and creative projects. | Missing | — |
| 675 | Overview. | Missing | — |
| 676 | Purpose. | Missing | — |
| 677 | Desired outcome. | Missing | — |
| 678 | Tasks. | Missing | — |
| 679 | Milestones. | Missing | — |
| 680 | Deadline. | Missing | — |
| 681 | Status. | Missing | — |
| 682 | Progress. | Missing | — |
| 683 | Notes. | Missing | — |
| 684 | Resources. | Missing | — |
| 685 | Files. | Missing | — |
| 686 | Inspiration. | Missing | — |
| 687 | Time spent. | Missing | — |
| 688 | Final reflection. | Missing | — |
| 690 | Include Kanban boards, lists and timelines. | Missing | — |
| 694 | Subjects. | Missing | — |
| 695 | Courses. | Missing | — |
| 696 | Assignments. | Missing | — |
| 697 | Exams. | Missing | — |
| 698 | Study plans. | Missing | — |
| 699 | Research. | Missing | — |
| 700 | Notes. | Missing | — |
| 701 | Language learning. | Missing | — |
| 702 | Vocabulary collections. | Missing | — |
| 703 | Flashcards. | Missing | — |
| 704 | Active recall. | Missing | — |
| 705 | Learning resources. | Missing | — |
| 706 | Certificates. | Missing | — |
| 707 | Skills development. | Missing | — |
| 708 | Academic goals. | Missing | — |
| 710 | Allow importing course plans, study materials, documents and notes. | Missing | — |
| 712 | Connect learning and projects directly to career objectives, focus sessions and the planner. | Missing | — |

### 12. JOURNAL — UNDERSTANDING MYSELF

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 716 | The application must not only help someone control their schedule. It must help them understand themselves. | Missing | — |
| 720 | Create a beautiful writing experience inspired by retro online diaries. | Missing | — |
| 724 | Free-form entries. | Missing | — |
| 725 | Daily journaling. | Missing | — |
| 726 | Morning and evening prompts. | Missing | — |
| 727 | Gratitude. | Missing | — |
| 728 | Dream journal. | Missing | — |
| 729 | Brain dumps. | Partially implemented | C2 |
| 730 | Emotional reflections. | Partially implemented | C2 |
| 731 | Creative writing. | Missing | — |
| 732 | Private letters. | Partially implemented | C2 |
| 733 | Voice notes when available. | Missing | — |
| 734 | Photo attachments. | Missing | — |
| 735 | Tags. | Missing | — |
| 736 | Search. | Missing | — |
| 737 | Favorites. | Missing | — |
| 738 | Calendar view. | Missing | — |
| 739 | Rich-text formatting. | Missing | — |
| 740 | Autosave. | Missing | — |
| 742 | Allow multiple entries on the same day. | Missing | — |
| 744 | Allow imported diary entries, notes, PDFs and text documents. | Partially implemented | A5 |
| 746 | Never require a minimum length or compulsory daily entry. | Missing | — |
| 752 | Mood. | Missing | — |
| 753 | Energy. | Missing | — |
| 754 | Stress. | Missing | — |
| 755 | Motivation. | Missing | — |
| 756 | Emotions. | Missing | — |
| 757 | Context. | Missing | — |
| 758 | What helped. | Missing | — |
| 759 | What was difficult. | Missing | — |
| 760 | What the user needs. | Missing | — |
| 762 | Create a year-in-pixels or year-in-dots visualization. | Missing | — |
| 764 | Missing days should remain blank rather than being marked as failures. | Missing | — |
| 768 | Create an evolving profile of the user. | Missing | — |
| 772 | My values. | Missing | — |
| 773 | My personality. | Missing | — |
| 774 | My strengths. | Missing | — |
| 775 | My aspirations. | Missing | — |
| 776 | My interests. | Missing | — |
| 777 | My beliefs. | Missing | — |
| 778 | Things that energize me. | Implemented but unverified | C1 |
| 779 | Things that drain me. | Implemented but unverified | C1 |
| 780 | My boundaries. | Missing | — |
| 781 | My fears and challenges. | Missing | — |
| 782 | My ideal lifestyle. | Missing | — |
| 783 | My passions. | Missing | — |
| 784 | My personal philosophy. | Missing | — |
| 785 | Things I am learning. | Implemented but unverified | C1 |
| 786 | Things I have changed my mind about. | Implemented but unverified | C1 |
| 787 | Things that make me happy. | Implemented but unverified | C1 |
| 788 | What I want to remember about myself. | Missing | — |
| 790 | Preserve previous versions so users can observe their personal growth. | Fully implemented and tested | C1 |
| 796 | Morning check-in. | Missing | — |
| 797 | Evening reflection. | Missing | — |
| 798 | Weekly review. | Missing | — |
| 799 | Monthly reset. | Implemented but unverified | B3 |
| 800 | Quarterly review. | Missing | — |
| 801 | Annual review. | Missing | — |
| 802 | Birthday reflection. | Missing | — |
| 803 | Five-year reflection. | Missing | — |
| 804 | Goal completion reflection. | Missing | — |
| 805 | Project completion reflection. | Missing | — |
| 807 | Include thoughtful questions about personal growth, lessons learned, difficulties, achievements and what deserves more attention. | Missing | — |
| 811 | With explicit permission, analyze selected user records to identify possible patterns in mood, productivity, sleep, hobbies and habits. | Partially implemented | E1 |
| 815 | You tend to report higher energy on days when you spend time outside. | Missing | — |
| 816 | You frequently postpone tasks without a clearly defined next step. | Missing | — |
| 817 | Reading appears to be associated with enjoyable evenings. | Missing | — |
| 818 | You have made steady progress toward your career learning goal. | Missing | — |
| 820 | Show which records support observations. | Missing | — |
| 822 | Distinguish facts from interpretations. | Missing | — |
| 824 | Never fabricate memories, diagnose conditions, claim to know the user's subconscious or treat correlations as proven causes. | Missing | — |
| 826 | Allow users to correct or dismiss insights. | Missing | — |

### 13. WELLNESS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 830 | Create a gentle, practical and customizable wellness workspace. | Missing | — |
| 834 | Create a satisfying pixel-art water glass, bottle or watering can. | Missing | — |
| 838 | Tap to log water. | Missing | — |
| 839 | Choose serving sizes. | Missing | — |
| 840 | Set customizable targets. | Missing | — |
| 841 | Edit entries. | Missing | — |
| 842 | View historical consumption. | Missing | — |
| 843 | Set optional reminders. | Missing | — |
| 845 | Start a new daily view without deleting the previous day's records. | Missing | — |
| 851 | Bedtime. | Missing | — |
| 852 | Wake-up time. | Missing | — |
| 853 | Sleep duration. | Partially implemented | C4 |
| 854 | Estimated sleep quality. | Missing | — |
| 855 | Morning energy. | Missing | — |
| 856 | Naps. | Missing | — |
| 857 | Notes. | Missing | — |
| 858 | Weekly and monthly patterns. | Missing | — |
| 859 | Optional authorized device imports. | Missing | — |
| 865 | Custom exercise plans. | Missing | — |
| 866 | Weekly workout schedule. | Missing | — |
| 867 | Gym and home workouts. | Missing | — |
| 868 | Strength training. | Missing | — |
| 869 | Pilates. | Missing | — |
| 870 | Yoga. | Missing | — |
| 871 | Walking. | Missing | — |
| 872 | Running. | Missing | — |
| 873 | Other activities. | Missing | — |
| 874 | Exercise library. | Missing | — |
| 875 | Sets. | Missing | — |
| 876 | Repetitions. | Missing | — |
| 877 | Weights. | Missing | — |
| 878 | Duration. | Missing | — |
| 879 | Personal records. | Missing | — |
| 880 | Rest days. | Missing | — |
| 881 | Recovery notes. | Missing | — |
| 882 | Timers. | Missing | — |
| 883 | Workout history. | Missing | — |
| 885 | Allow importing existing workout plans. | Missing | — |
| 887 | Make exercise flexible and appropriate to the user's preferences and abilities. | Missing | — |
| 893 | Weekly meal planner. | Missing | — |
| 894 | Breakfast, lunch, dinner and snacks. | Missing | — |
| 895 | Meal diary. | Missing | — |
| 896 | Favorite meals. | Missing | — |
| 897 | Recipes. | Missing | — |
| 898 | Recipe-link imports. | Missing | — |
| 899 | Grocery lists. | Missing | — |
| 900 | Pantry inventory. | Missing | — |
| 901 | Meal preparation schedule. | Partially implemented | D1 |
| 902 | Dietary preferences. | Missing | — |
| 903 | Allergies. | Missing | — |
| 904 | Shopping budget integration. | Missing | — |
| 906 | Focus on nourishment, convenience, enjoyment and sustainable routines. | Missing | — |
| 908 | Do not enforce restrictive diets or weight-loss targets. | Missing | — |
| 914 | Daily habits. | Missing | — |
| 915 | Weekly habits. | Missing | — |
| 916 | Custom frequencies. | Partially implemented | D1 |
| 917 | Binary completion. | Missing | — |
| 918 | Quantity tracking. | Missing | — |
| 919 | Time-based tracking. | Missing | — |
| 920 | Morning routines. | Missing | — |
| 921 | Evening routines. | Missing | — |
| 922 | Flexible targets. | Missing | — |
| 923 | Habit history. | Missing | — |
| 924 | Rest days. | Missing | — |
| 925 | Skip days. | Missing | — |
| 926 | Heatmaps. | Missing | — |
| 927 | Consistency trends. | Missing | — |
| 929 | Users should be able to create any habit. | Missing | — |
| 935 | Seven-day resets. | Missing | — |
| 936 | Thirty-day reading challenges. | Missing | — |
| 937 | Learning challenges. | Missing | — |
| 938 | Creative challenges. | Missing | — |
| 939 | Movement challenges. | Missing | — |
| 940 | Savings challenges. | Missing | — |
| 941 | Journaling. | Missing | — |
| 942 | Digital decluttering. | Missing | — |
| 943 | Routine challenges. | Missing | — |
| 945 | Include optional gentle rewards, original pixel-art achievements and completion certificates. | Missing | — |
| 947 | Do not punish people for missed days. | Partially implemented | B3 |
| 951 | Menstrual cycle. | Missing | — |
| 952 | Personal health notes. | Partially implemented | D1 |
| 953 | Symptoms. | Missing | — |
| 954 | Appointments. | Missing | — |
| 955 | Self-care routines. | Missing | — |
| 956 | Breathing exercises. | Missing | — |
| 957 | Meditation timers. | Missing | — |
| 958 | Screen-time records. | Missing | — |
| 959 | Digital wellbeing. | Missing | — |
| 961 | Keep sensitive information optional, private and excluded from AI analysis by default. | Missing | — |
| 963 | This is an organizer, not a medical diagnostic tool. | Missing | — |

### 14. BUDGET — PERSONAL FINANCIAL MANAGEMENT

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 967 | Create a financial workspace inspired by vintage accounting software, saving envelopes and little illustrated money jars. | Missing | — |
| 973 | Income. | Missing | — |
| 974 | Expenses. | Missing | — |
| 975 | Available budget. | Missing | — |
| 976 | Savings. | Missing | — |
| 977 | Upcoming bills. | Missing | — |
| 978 | Subscriptions. | Missing | — |
| 979 | Financial goals. | Missing | — |
| 980 | Monthly and yearly summaries. | Missing | — |
| 986 | Income. | Missing | — |
| 987 | Expenses. | Missing | — |
| 988 | Transfers. | Missing | — |
| 989 | Refunds. | Missing | — |
| 990 | Recurring payments. | Missing | — |
| 991 | Cash and account transactions. | Missing | — |
| 993 | Include amount, date, currency, category, merchant, notes and receipt attachments. | Partially implemented | D2 |
| 995 | Prevent internal transfers from being counted as extra spending or income. | Missing | — |
| 1001 | Planned budget. | Missing | — |
| 1002 | Actual spending. | Missing | — |
| 1003 | Remaining amounts by category. | Missing | — |
| 1004 | Fixed and variable expenses. | Missing | — |
| 1005 | Spending history. | Missing | — |
| 1006 | Budget templates. | Missing | — |
| 1007 | Custom categories. | Missing | — |
| 1008 | Rollover options. | Missing | — |
| 1009 | Monthly financial reviews. | Missing | — |
| 1013 | Create pixel-art savings jars that visually fill as recorded contributions increase. | Missing | — |
| 1015 | Allow goals for emergency funds, travel, education, moving abroad, technology purchases, a future home or any other personal ambition. | Missing | — |
| 1019 | Subscription tracker. | Missing | — |
| 1020 | Bill reminders. | Missing | — |
| 1021 | Wishlist. | Missing | — |
| 1022 | Planned purchases. | Missing | — |
| 1023 | Debt tracking. | Missing | — |
| 1024 | Repayment tracking. | Missing | — |
| 1025 | Net-worth overview based on user-entered records. | Missing | — |
| 1026 | Spending reports. | Missing | — |
| 1027 | CSV import and export. | Missing | — |
| 1028 | Excel budget imports. | Missing | — |
| 1029 | Supported bank statement imports. | Missing | — |
| 1030 | Receipt uploads. | Missing | — |
| 1031 | Optional authorized bank integrations in later phases. | Missing | — |
| 1033 | Use transparent calculations. | Missing | — |
| 1035 | Never request bank passwords. | Blocked by an external dependency or decision | X1 |
| 1037 | Do not make unqualified investment, tax or legal recommendations. | Missing | — |

### 15. LIBRARY — BOOKS, MOVIES, MUSIC AND CULTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1041 | Create a personal collection space inspired by early internet fandom pages, digital bookshelves and media directories. | Missing | — |
| 1047 | Currently reading. | Missing | — |
| 1048 | Want to read. | Missing | — |
| 1049 | Finished. | Missing | — |
| 1050 | Paused. | Missing | — |
| 1051 | Did not finish. | Missing | — |
| 1052 | Covers. | Missing | — |
| 1053 | Authors. | Missing | — |
| 1054 | Genres. | Missing | — |
| 1055 | Page counts. | Missing | — |
| 1056 | Reading progress. | Missing | — |
| 1057 | Start and completion dates. | Missing | — |
| 1058 | Ratings. | Missing | — |
| 1059 | Reviews. | Missing | — |
| 1060 | Notes. | Missing | — |
| 1061 | Favorite passages entered by the user. | Missing | — |
| 1062 | Reading goals. | Missing | — |
| 1063 | Challenges. | Implemented but unverified | C1 |
| 1064 | Reading history. | Missing | — |
| 1065 | Reading statistics. | Missing | — |
| 1067 | Allow visual bookshelf and list views. | Missing | — |
| 1069 | Support Goodreads exports, CSV reading lists and authorized book metadata integrations. | Partially implemented | E1 |
| 1075 | Watchlist. | Missing | — |
| 1076 | Currently watching. | Missing | — |
| 1077 | Watched movies. | Missing | — |
| 1078 | TV series. | Missing | — |
| 1079 | Season and episode tracking. | Missing | — |
| 1080 | Posters when authorized. | Missing | — |
| 1081 | Directors. | Missing | — |
| 1082 | Genres. | Missing | — |
| 1083 | Ratings. | Missing | — |
| 1084 | Reviews. | Missing | — |
| 1085 | Personal notes. | Missing | — |
| 1086 | Dates watched. | Missing | — |
| 1087 | Rewatch history. | Missing | — |
| 1088 | Favorite films. | Missing | — |
| 1089 | Film challenges. | Missing | — |
| 1090 | Yearly statistics. | Missing | — |
| 1092 | Support Letterboxd exports and imported watchlists. | Partially implemented | E1 |
| 1098 | Favorite songs. | Missing | — |
| 1099 | Favorite albums. | Missing | — |
| 1100 | Artists. | Missing | — |
| 1101 | Current listening obsessions. | Missing | — |
| 1102 | Personal playlists. | Missing | — |
| 1103 | Album reviews. | Missing | — |
| 1104 | Concert memories. | Missing | — |
| 1105 | A retro cassette or CD-player-inspired interface for authorized playback or links to licensed music services. | Partially implemented | E1 |
| 1107 | Do not create an unauthorized streaming or copyrighted music reproduction system. | Missing | — |
| 1113 | Articles. | Missing | — |
| 1114 | Essays. | Missing | — |
| 1115 | Podcasts. | Missing | — |
| 1116 | Documentaries. | Missing | — |
| 1117 | Museums. | Missing | — |
| 1118 | Artists. | Missing | — |
| 1119 | Philosophy. | Missing | — |
| 1120 | Cultural events. | Missing | — |
| 1121 | Research. | Missing | — |
| 1122 | Personal commonplace book. | Missing | — |
| 1123 | Saved links. | Missing | — |
| 1124 | Interesting ideas. | Missing | — |
| 1125 | Personal knowledge archive. | Missing | — |
| 1127 | Allow connections to journal entries, learning goals and creative projects. | Missing | — |
| 1131 | Allow custom hobby collections for anything, including photography, painting, writing, cooking, coding, gaming, music, languages, fashion, collecting and crafts. | Missing | — |
| 1135 | Activities. | Missing | — |
| 1136 | Projects. | Missing | — |
| 1137 | Goals. | Missing | — |
| 1138 | Resources. | Missing | — |
| 1139 | Photographs. | Missing | — |
| 1140 | Progress logs. | Missing | — |
| 1141 | Notes. | Missing | — |
| 1143 | Allow hobbies to exist without productivity goals. Enjoyment is enough. | Missing | — |
| 1147 | Create a nostalgic personal profile page inspired by old internet homepages. | Missing | — |
| 1151 | Favorite book. | Missing | — |
| 1152 | Favorite film. | Missing | — |
| 1153 | Favorite song. | Missing | — |
| 1154 | Favorite album. | Missing | — |
| 1155 | Favorite food. | Missing | — |
| 1156 | Favorite drink. | Missing | — |
| 1157 | Favorite outfit. | Missing | — |
| 1158 | Favorite place. | Missing | — |
| 1159 | Favorite quotation. | Missing | — |
| 1160 | Current obsession. | Missing | — |
| 1161 | Current aesthetic. | Missing | — |
| 1162 | Current hobby. | Missing | — |
| 1163 | Games currently playing. | Missing | — |
| 1164 | Things to look forward to. | Missing | — |
| 1166 | Archive previous favorites so the user can see how their tastes change over time. | Missing | — |

### 16. ARCHIVE — MY LIFE AND MEMORIES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1170 | This should be one of the most emotionally meaningful sections. | Missing | — |
| 1174 | Best memories. | Missing | — |
| 1175 | Small happy moments. | Missing | — |
| 1176 | Achievements. | Missing | — |
| 1177 | Photographs. | Missing | — |
| 1178 | Videos. | Missing | — |
| 1179 | Voice notes. | Missing | — |
| 1180 | Tickets. | Missing | — |
| 1181 | Souvenirs. | Missing | — |
| 1182 | Places visited. | Missing | — |
| 1183 | Memories with friends and family. | Missing | — |
| 1184 | Unexpected experiences. | Missing | — |
| 1185 | Things they never want to forget. | Missing | — |
| 1187 | Every memory can have a date, caption, tags, optional location, people and linked journal entry. | Partially implemented | C2 |
| 1191 | Create a cute pixel-art jar that fills with little notes as memories are saved. | Missing | — |
| 1193 | Allow the user to retrieve a random memory. | Missing | — |
| 1199 | Polaroid photographs. | Missing | — |
| 1200 | Handwritten captions. | Missing | — |
| 1201 | Stickers. | Missing | — |
| 1202 | Postcards. | Missing | — |
| 1203 | Tickets. | Missing | — |
| 1204 | Stamps. | Missing | — |
| 1205 | Decorative paper. | Missing | — |
| 1206 | Collages. | Missing | — |
| 1207 | Original artwork. | Missing | — |
| 1209 | Support dragging, resizing and arranging photographs. | Missing | — |
| 1211 | Allow importing photos directly from the camera roll or device files. | Missing | — |
| 1213 | Allow exporting scrapbook pages. | Partially implemented | E2 |
| 1217 | Optionally resurface past memories and journal entries from previous years. | Missing | — |
| 1219 | Allow sensitive memories to be excluded. | Missing | — |
| 1223 | Generate an editable yearly recap based on the user's actual records. | Missing | — |
| 1227 | Best photographs. | Missing | — |
| 1228 | Favorite memories. | Missing | — |
| 1229 | Books read. | Partially implemented | E1 |
| 1230 | Movies watched. | Partially implemented | E1 |
| 1231 | Favorite music. | Missing | — |
| 1232 | Trips. | Missing | — |
| 1233 | Goals achieved. | Missing | — |
| 1234 | Projects. | Missing | — |
| 1235 | New skills. | Missing | — |
| 1236 | Favorite meals. | Missing | — |
| 1237 | New hobbies. | Missing | — |
| 1238 | Personal discoveries. | Missing | — |
| 1239 | Meaningful changes. | Missing | — |
| 1240 | A letter to the next year's self. | Missing | — |
| 1242 | Make the yearbook feel like a personal digital magazine or vintage annual. | Missing | — |
| 1244 | Allow exporting it as a PDF or image album. | Partially implemented | A5 |

### 17. THE PHOTOBOOTH

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1248 | Use the attached updated blue-and-cream photobooth mockup as the primary design reference. | Partially implemented | E2 |
| 1250 | This must be an actual photobooth, not a decorative image. | Partially implemented | E2 |
| 1254 | Live camera preview. | Missing | — |
| 1255 | Front and rear camera support where available. | Missing | — |
| 1256 | Camera permissions. | Partially implemented | A4 |
| 1257 | Three- or four-photo sequences. | Partially implemented | E2 |
| 1258 | Adjustable countdown. | Partially implemented | E2 |
| 1259 | Shutter animation. | Partially implemented | E4 |
| 1260 | Optional shutter sound. | Missing | — |
| 1261 | Retakes. | Implemented but unverified | E2 |
| 1262 | Single-photo mode. | Partially implemented | E2 |
| 1263 | Uploading existing photos. | Missing | — |
| 1264 | Black-and-white filters. | Missing | — |
| 1265 | Sepia. | Missing | — |
| 1266 | Vintage film. | Missing | — |
| 1267 | Warm analog colors. | Missing | — |
| 1268 | Soft grain. | Missing | — |
| 1269 | Natural color. | Missing | — |
| 1270 | Custom frames. | Partially implemented | E2 |
| 1271 | Stickers. | Missing | — |
| 1272 | Date stamps. | Implemented but unverified | E2 |
| 1273 | Captions. | Implemented but unverified | E2 |
| 1277 | After the photograph sequence, create an original animated pastel-blue and cream pixel-art printer. | Missing | — |
| 1279 | The photograph strip should gradually emerge from the printer slot, as though it is being physically printed. | Missing | — |
| 1281 | Make this tactile, satisfying and delightful. | Missing | — |
| 1285 | Classic vertical three-photo strips. | Missing | — |
| 1286 | Four-photo strips. | Partially implemented | E2 |
| 1287 | Custom borders. | Missing | — |
| 1288 | Black or cream frames. | Missing | — |
| 1289 | Dates and captions. | Missing | — |
| 1290 | Two-inch by six-inch strip layouts. | Partially implemented | E2 |
| 1291 | Four-inch by six-inch layouts containing two strips. | Missing | — |
| 1295 | Saving a strip to The Archive. | Missing | — |
| 1296 | Adding it to a journal entry. | Partially implemented | C2 |
| 1297 | Adding it to a scrapbook. | Partially implemented | E2 |
| 1298 | Downloading high-resolution JPG or PNG. | Missing | — |
| 1299 | Exporting a print-ready PDF. | Partially implemented | A5 |
| 1300 | Printing through the device's available print dialog. | Missing | — |
| 1301 | Sharing a selected strip. | Missing | — |
| 1302 | Deleting unwanted images. | Missing | — |
| 1304 | Users should also be able to import existing photographs and turn them into a photobooth strip without using the camera. | Partially implemented | E2 |
| 1306 | Do not upload captured photos until the user chooses to save them. | Missing | — |
| 1308 | The printer animation is digital. Actual paper printing requires a compatible connected printer. | Partially implemented | E4 |

### 18. TRAVEL AND ADVENTURES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1312 | Create a travel planner and personal travel journal. | Missing | — |
| 1316 | Travel wishlist. | Missing | — |
| 1317 | Upcoming trips. | Missing | — |
| 1318 | Past trips. | Missing | — |
| 1319 | Destinations. | Missing | — |
| 1320 | Itineraries. | Missing | — |
| 1321 | Packing lists. | Missing | — |
| 1322 | Reservations. | Missing | — |
| 1323 | Travel budget. | Missing | — |
| 1324 | Travel expenses. | Missing | — |
| 1325 | Restaurants. | Missing | — |
| 1326 | Museums. | Missing | — |
| 1327 | Attractions. | Missing | — |
| 1328 | Saved maps and links. | Missing | — |
| 1329 | Travel photographs. | Missing | — |
| 1330 | Travel journal. | Missing | — |
| 1331 | Reflections. | Missing | — |
| 1332 | Souvenirs. | Missing | — |
| 1333 | Places visited. | Missing | — |
| 1334 | Optional map of visited destinations. | Missing | — |
| 1336 | Allow importing itineraries, packing lists, reservation documents, trip plans and photographs. | Missing | — |
| 1338 | Connect trips to the calendar, budget, vision boards, journal and archive. | Partially implemented | E2 |

### 19. THE GAZETTE — MY PERSONAL NEWSPAPER

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1342 | Create a newspaper inspired by old internet portals combined with vintage editorial layouts. | Missing | — |
| 1344 | The experience should help users stay informed without doomscrolling. | Missing | — |
| 1348 | World news. | Missing | — |
| 1349 | Local news. | Missing | — |
| 1350 | Politics. | Missing | — |
| 1351 | Business. | Missing | — |
| 1352 | Economics. | Missing | — |
| 1353 | Technology. | Missing | — |
| 1354 | Science. | Missing | — |
| 1355 | Culture. | Missing | — |
| 1356 | Literature. | Missing | — |
| 1357 | Cinema. | Missing | — |
| 1358 | Arts. | Missing | — |
| 1359 | Architecture. | Missing | — |
| 1360 | Design. | Missing | — |
| 1361 | Environment. | Missing | — |
| 1362 | Career-related industries. | Missing | — |
| 1363 | User-defined interests. | Missing | — |
| 1367 | Retrieve headlines from authorized news APIs, RSS feeds and reputable publishers. | Partially implemented | E3 |
| 1368 | Display original source, headline, publication date and link. | Partially implemented | E3 |
| 1369 | Group duplicate coverage where possible. | Missing | — |
| 1370 | Offer properly attributed summaries based on permitted source material. | Missing | — |
| 1371 | Save articles to a reading list. | Missing | — |
| 1372 | Add personal notes. | Missing | — |
| 1373 | Filter topics. | Missing | — |
| 1374 | Mute unwanted subjects. | Missing | — |
| 1375 | Distinguish news from opinion. | Missing | — |
| 1376 | Show last-updated information. | Missing | — |
| 1377 | Display honest error and offline states. | Missing | — |
| 1379 | Allow source customization and RSS import. | Missing | — |
| 1381 | Possible sources include Reuters, AP, BBC, The Guardian, The New Yorker and relevant specialist publications. | Missing | — |
| 1383 | I have a New Yorker subscription, so allow links to open the original publication using the user's own authorized access. | Missing | — |
| 1385 | Do not bypass paywalls or assume a personal subscription authorizes copying articles into the application. | Partially implemented | E3 |
| 1391 | Selected headlines. | Partially implemented | E3 |
| 1392 | Today's schedule. | Missing | — |
| 1393 | Main priorities. | Missing | — |
| 1394 | An article worth reading. | Missing | — |
| 1395 | A cultural discovery. | Missing | — |
| 1396 | Optional weather. | Blocked by an external dependency or decision | X1 |
| 1397 | A short companion message. | Missing | — |
| 1399 | Keep the amount of information manageable. | Missing | — |

### 20. THE MASCOT — MY DIGITAL COMPANION

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1403 | Create an original animated companion that lives in the application. | Missing | — |
| 1405 | The default mascot can be a tiny pixel-art black-and-cream cat named Inkwell, as shown in the newest mockups. | Missing | — |
| 1409 | Owl. | Missing | — |
| 1410 | Fox. | Missing | — |
| 1411 | Ghost. | Missing | — |
| 1412 | Moth. | Missing | — |
| 1413 | Turtle. | Missing | — |
| 1414 | Tiny computer. | Missing | — |
| 1415 | Botanical creature. | Missing | — |
| 1417 | Allow naming and personality customization. | Missing | — |
| 1421 | Gentle. | Missing | — |
| 1422 | Witty. | Missing | — |
| 1423 | Scholarly. | Missing | — |
| 1424 | Direct. | Missing | — |
| 1425 | Encouraging. | Missing | — |
| 1426 | Quiet. | Missing | — |
| 1432 | Sleeping. | Missing | — |
| 1433 | Reading. | Missing | — |
| 1434 | Studying. | Missing | — |
| 1435 | Drinking tea. | Missing | — |
| 1436 | Typing. | Missing | — |
| 1437 | Thinking. | Missing | — |
| 1438 | Celebrating. | Missing | — |
| 1439 | Watering plants. | Missing | — |
| 1440 | Looking out the window. | Missing | — |
| 1441 | Keeping the user company. | Partially implemented | C3 |
| 1443 | Give the mascot a customizable miniature digital room inspired by nostalgic personal websites. | Missing | — |
| 1445 | Allow users to decorate the room with original pixel-art furniture, books, plants, posters and personal objects. | Missing | — |
| 1447 | Do not make the mascot appear sick, neglected or upset when users miss tasks. | Missing | — |
| 1451 | Allow users to speak to the mascot through an AI chat interface. | Missing | — |
| 1455 | Daily organization. | Missing | — |
| 1456 | Goal-setting. | Missing | — |
| 1457 | Productivity. | Missing | — |
| 1458 | Accountability. | Missing | — |
| 1459 | Five-year planning. | Partially implemented | B1 |
| 1460 | Project breakdown. | Missing | — |
| 1461 | Overwhelm. | Missing | — |
| 1462 | Habit organization. | Missing | — |
| 1463 | Weekly reviews. | Missing | — |
| 1464 | Journal prompts. | Missing | — |
| 1465 | Career planning. | Missing | — |
| 1466 | Personal insights. | Missing | — |
| 1467 | Budget organization. | Missing | — |
| 1468 | Book and movie discussions. | Missing | — |
| 1469 | Remembering user-approved preferences. | Missing | — |
| 1471 | The companion should have access only to data that the user explicitly permits. | Missing | — |
| 1477 | I drank two glasses of water. | Partially implemented | C3 |
| 1478 | I spent €14.50 on lunch. | Partially implemented | C3 |
| 1479 | I finished chapter three of my book. | Missing | — |
| 1480 | Schedule a study session on Thursday. | Missing | — |
| 1481 | I watched a movie yesterday. | Partially implemented | C3 |
| 1482 | I'm overwhelmed and don't know where to begin. | Missing | — |
| 1483 | Help me organize my week. | Missing | — |
| 1484 | I want to work at Apple in five years. Help me create a plan. | Missing | — |
| 1486 | Convert these messages into proposed structured actions. | Missing | — |
| 1488 | Show an editable preview. | Missing | — |
| 1490 | Require confirmation before consequential changes. | Missing | — |
| 1492 | Allow undo. | Missing | — |
| 1494 | Do not silently edit financial records, delete information or move important commitments. | Missing | — |
| 1498 | Create a transparent, editable memory system. | Missing | — |
| 1500 | Users should be able to see what the companion remembers, correct inaccurate information, delete memories and disable memory completely. | Missing | — |
| 1502 | Provide granular access controls for journaling, moods, wellness, finances and other sensitive areas. | Missing | — |
| 1504 | The companion is an AI organizer and supportive tool, not a therapist, doctor or substitute for human relationships. | Missing | — |

### 21. NOTIFICATIONS AND REMINDERS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1510 | Calendar events. | Missing | — |
| 1511 | Important deadlines. | Missing | — |
| 1512 | Daily priorities. | Missing | — |
| 1513 | Habits. | Missing | — |
| 1514 | Water. | Missing | — |
| 1515 | Sleep routines. | Missing | — |
| 1516 | Workouts. | Missing | — |
| 1517 | Meals. | Missing | — |
| 1518 | Bills. | Missing | — |
| 1519 | Savings. | Missing | — |
| 1520 | Birthdays. | Missing | — |
| 1521 | Weekly reviews. | Missing | — |
| 1522 | Monthly resets. | Missing | — |
| 1523 | Future letters. | Missing | — |
| 1524 | Upcoming trips. | Missing | — |
| 1525 | Companion check-ins. | Missing | — |
| 1529 | Custom times. | Missing | — |
| 1530 | Quiet hours. | Implemented but unverified | A4 |
| 1531 | Snoozing. | Missing | — |
| 1532 | Rescheduling. | Missing | — |
| 1533 | Notification categories. | Missing | — |
| 1534 | Temporary pause. | Missing | — |
| 1535 | Daily digests. | Missing | — |
| 1536 | Weekly digests. | Missing | — |
| 1537 | Full opt-out. | Missing | — |
| 1538 | Privacy-safe lock-screen text. | Partially implemented | E4 |
| 1540 | Use actual device or browser capabilities. Where push notifications are unavailable, provide in-app reminders and explain the limitation. | Missing | — |
| 1542 | Notifications should be useful, not overwhelming. | Missing | — |

### 22. STATISTICS AND LIFE INSIGHTS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1546 | Create a central statistics space with original retro-style graphs, charts and visualizations. | Missing | — |
| 1552 | Focus time. | Missing | — |
| 1553 | Completed tasks. | Missing | — |
| 1554 | Time by project. | Missing | — |
| 1555 | Planned versus actual time. | Partially implemented | B2 |
| 1556 | Workload. | Missing | — |
| 1557 | Weekly patterns. | Missing | — |
| 1561 | Active goals. | Missing | — |
| 1562 | Completed milestones. | Missing | — |
| 1563 | Career progress. | Missing | — |
| 1564 | Five-year roadmap. | Missing | — |
| 1565 | Goal-linked activities. | Missing | — |
| 1569 | Water. | Missing | — |
| 1570 | Sleep. | Missing | — |
| 1571 | Workout history. | Missing | — |
| 1572 | Habit consistency. | Partially implemented | D1 |
| 1573 | Mood. | Missing | — |
| 1574 | Energy. | Missing | — |
| 1578 | Income. | Missing | — |
| 1579 | Expenses. | Missing | — |
| 1580 | Spending categories. | Missing | — |
| 1581 | Budget comparisons. | Partially implemented | D2 |
| 1582 | Savings progress. | Missing | — |
| 1586 | Books read. | Partially implemented | E1 |
| 1587 | Reading time. | Missing | — |
| 1588 | Movies watched. | Partially implemented | E1 |
| 1589 | Favorite genres. | Partially implemented | E1 |
| 1590 | Hobbies. | Missing | — |
| 1591 | New interests. | Missing | — |
| 1595 | Memories. | Missing | — |
| 1596 | Places visited. | Missing | — |
| 1597 | Experiences. | Missing | — |
| 1598 | Milestones. | Missing | — |
| 1599 | Year in photographs. | Missing | — |
| 1601 | Support daily, weekly, monthly, quarterly, annual and all-time filters. | Partially implemented | C4 |
| 1603 | Use actual logged information and clear calculation methods. | Missing | — |
| 1605 | Missing data is not zero data. | Missing | — |
| 1607 | Do not calculate a universal life score or measure a person's worth through their output. | Partially implemented | C4 |

### 23. FALLING FORWARD — THE RESET SYSTEM

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1611 | Create a dedicated feature for when life becomes chaotic. | Missing | — |
| 1613 | If the user returns after several missed days, welcome them back gently. | Partially implemented | B3 |
| 1617 | Start fresh today. | Missing | — |
| 1618 | Review unfinished tasks. | Implemented but unverified | B3 |
| 1619 | Reschedule selected commitments. | Missing | — |
| 1620 | Archive things that no longer matter. | Missing | — |
| 1621 | Choose one essential action. | Missing | — |
| 1622 | Choose one action for the future. | Missing | — |
| 1623 | Choose one restorative or enjoyable activity. | Missing | — |
| 1624 | Reflect on what happened, optionally. | Missing | — |
| 1625 | Rebuild a realistic plan. | Missing | — |
| 1629 | Sunday reset. | Implemented but unverified | B3 |
| 1630 | Monthly reset. | Implemented but unverified | B3 |
| 1631 | Annual reset. | Implemented but unverified | B3 |
| 1632 | Study reset. | Implemented but unverified | B3 |
| 1633 | Career reset. | Implemented but unverified | B3 |
| 1634 | Financial reset. | Implemented but unverified | B3 |
| 1635 | Home reset. | Implemented but unverified | B3 |
| 1636 | Custom resets. | Implemented but unverified | B3 |
| 1638 | Never erase historical records or falsely mark missed habits as completed. | Partially implemented | E2 |
| 1640 | Celebrate returning rather than perfection. | Missing | — |

### 24. LIFE ADMINISTRATION AND CUSTOM MODULES

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1646 | Important dates. | Missing | — |
| 1647 | Contacts. | Missing | — |
| 1648 | Gift ideas. | Missing | — |
| 1649 | Birthday reminders. | Missing | — |
| 1650 | Relationships. | Missing | — |
| 1651 | Wishlists. | Missing | — |
| 1652 | Home organization. | Missing | — |
| 1653 | Cleaning schedules. | Missing | — |
| 1654 | Shopping lists. | Missing | — |
| 1655 | Pantry organization. | Missing | — |
| 1656 | Wardrobe. | Missing | — |
| 1657 | Outfit planning. | Missing | — |
| 1658 | Personal inventories. | Missing | — |
| 1659 | Appointments. | Missing | — |
| 1660 | Document organization. | Missing | — |
| 1661 | Bookmarks. | Missing | — |
| 1662 | Notes. | Missing | — |
| 1663 | Decision journal. | Missing | — |
| 1664 | Bucket lists. | Missing | — |
| 1665 | Creative ideas. | Missing | — |
| 1666 | Personal resources. | Missing | — |
| 1668 | Most importantly, include a custom tracker creator. | Partially implemented | D1 |
| 1672 | Text fields. | Missing | — |
| 1673 | Numbers. | Missing | — |
| 1674 | Dates. | Missing | — |
| 1675 | Checkboxes. | Missing | — |
| 1676 | Ratings. | Missing | — |
| 1677 | Selectable categories. | Missing | — |
| 1678 | Tags. | Missing | — |
| 1679 | Photographs. | Missing | — |
| 1680 | Attachments. | Missing | — |
| 1681 | Progress targets. | Missing | — |
| 1682 | Custom views. | Missing | — |
| 1683 | Reminders. | Missing | — |
| 1685 | The application needs to grow with its users and support interests that were not anticipated during development. | Missing | — |
| 1687 | Do not make it an insecure password manager or encourage unnecessary storage of sensitive identity documents. | Missing | — |

### 25. UNIVERSAL IMPORT SYSTEM

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1691 | This is non-negotiable. | Missing | — |
| 1693 | I do not want people to have to rebuild their existing lives manually inside the application. | Missing | — |
| 1695 | Include a universal Import button in the main toolbar and context-specific import buttons wherever appropriate. | Partially implemented | A5 |
| 1697 | Support file selection, drag-and-drop, copy-and-paste and mobile camera or photo-library access. | Missing | — |
| 1701 | JPG. | Missing | — |
| 1702 | PNG. | Missing | — |
| 1703 | WebP. | Missing | — |
| 1704 | HEIC. | Missing | — |
| 1705 | PDFs. | Partially implemented | A5 |
| 1706 | Word documents. | Partially implemented | A5 |
| 1707 | TXT. | Implemented but unverified | A5 |
| 1708 | Markdown. | Implemented but unverified | A5 |
| 1709 | CSV. | Implemented but unverified | A5 |
| 1710 | Excel spreadsheets. | Partially implemented | A5 |
| 1711 | ICS calendar files. | Partially implemented | A5 |
| 1712 | Supported JSON exports. | Implemented but unverified | A5 |
| 1713 | Audio attachments. | Missing | — |
| 1714 | Video attachments. | Missing | — |
| 1715 | URLs. | Missing | — |
| 1716 | Website bookmarks. | Missing | — |
| 1720 | Home and personalization: Profile photos, wallpapers, icons, backgrounds and images. | Missing | — |
| 1722 | Planner: Calendar events, schedules, tasks, checklists and existing plans. | Missing | — |
| 1724 | Future: Five-year plans, goals, milestone spreadsheets, PDFs, documents and career roadmaps. | Partially implemented | A5 |
| 1726 | Vision boards: Photographs, screenshots, collages, illustrations, Pinterest links and inspiration files. | Partially implemented | E2 |
| 1728 | Journal: Existing diary entries, notes, writing and documents. | Missing | — |
| 1730 | Wellness: Workout plans, supported health exports and habit records. | Missing | — |
| 1732 | Meals: Recipes, meal plans, grocery lists and recipe documents. | Partially implemented | D1 |
| 1734 | Budget: Bank statement CSVs, Excel budgets, existing transactions and receipts. | Missing | — |
| 1736 | Library: Goodreads exports, Letterboxd exports, reading lists, watchlists and personal collections. | Partially implemented | E1 |
| 1738 | Archive: Photographs, videos, voice notes, scanned keepsakes and existing memories. | Missing | — |
| 1740 | Photobooth: Existing pictures that can be transformed into printable photo strips. | Partially implemented | E2 |
| 1742 | Projects: Documents, project plans, resources, checklists and study materials. | Missing | — |
| 1744 | Travel: Existing itineraries, plans, budgets, packing lists and photographs. | Missing | — |
| 1746 | Gazette: RSS feeds, publication links and saved articles. | Partially implemented | E3 |
| 1748 | Custom collections: User-defined spreadsheet data and attachments. | Missing | — |
| 1754 | File or source selection. | Missing | — |
| 1755 | Destination selection. | Fully implemented and tested | A5 |
| 1756 | Parsing where the format is supported. | Missing | — |
| 1757 | Data preview. | Missing | — |
| 1758 | Column and field mapping. | Missing | — |
| 1759 | Duplicate detection. | Fully implemented and tested | A5 |
| 1760 | Validation. | Missing | — |
| 1761 | Editing. | Missing | — |
| 1762 | Confirmation. | Missing | — |
| 1763 | Import history and error reporting. | Missing | — |
| 1764 | Undo where practical. | Missing | — |
| 1766 | For PDFs, images and unstructured documents, offer optional AI-assisted extraction with explicit user approval. | Partially implemented | A5 |
| 1768 | Do not invent missing information. | Missing | — |
| 1770 | Allow users to import files simply as attachments if structured extraction is not available. | Missing | — |
| 1772 | Never silently overwrite data. | Missing | — |
| 1774 | Do not claim to support a file type until its actual import process works. | Partially implemented | A5 |
| 1776 | Only retrieve material from authorized sources. If automatic importing from an external website is unavailable, allow users to save links or upload their own authorized copies. | Missing | — |
| 1780 | Allow users to export their records, collections, journals, goals, budgets, media libraries, vision boards, photobooth strips and memories into appropriate formats. | Partially implemented | E2 |
| 1782 | Include full-account data export and backup options. | Partially implemented | A5 |

### 26. EVERYTHING MUST BE CONNECTED

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1786 | Do not build separate mini-applications with unrelated data. | Missing | — |
| 1790 | Finishing a book updates the library, reading goal, annual statistics and optional yearbook. | Missing | — |
| 1791 | Completing a career course updates the corresponding skill and career roadmap. | Partially implemented | B1 |
| 1792 | Completing a focus session updates the project, associated task and productivity statistics. | Missing | — |
| 1793 | Logging a trip expense updates both the trip budget and financial ledger. | Missing | — |
| 1794 | Saving a photobooth strip makes it available in the archive and scrapbook without uploading the file twice. | Partially implemented | E2 |
| 1795 | Completing a workout updates the workout log and relevant challenge. | Missing | — |
| 1796 | A project milestone can create an associated planner task. | Missing | — |
| 1797 | A journal entry can connect to a goal, trip, memory or project. | Partially implemented | C2 |
| 1798 | A vision-board image can connect to a goal. | Missing | — |
| 1799 | A saved news article can connect to a learning project. | Missing | — |
| 1800 | A photograph can appear in several collections while referring to the same stored asset. | Missing | — |
| 1802 | Use shared records, relationships and stable identifiers. | Missing | — |

### 27. UNIVERSAL SEARCH AND QUICK CAPTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1808 | Tasks. | Missing | — |
| 1809 | Calendar events. | Missing | — |
| 1810 | Goals. | Missing | — |
| 1811 | Projects. | Missing | — |
| 1812 | Journal entries. | Missing | — |
| 1813 | Notes. | Missing | — |
| 1814 | Books. | Missing | — |
| 1815 | Movies. | Missing | — |
| 1816 | Expenses. | Missing | — |
| 1817 | Recipes. | Missing | — |
| 1818 | Trips. | Missing | — |
| 1819 | Memories. | Missing | — |
| 1820 | Articles. | Missing | — |
| 1821 | Imported files. | Missing | — |
| 1822 | Custom collections. | Missing | — |
| 1824 | Support filtering by date, category, tag and content type. | Missing | — |
| 1826 | Include a universal inbox for unsorted information. | Missing | — |
| 1828 | Allow users to capture something immediately and organize it later. | Missing | — |
| 1830 | Provide desktop keyboard shortcuts and an accessible command palette. | Missing | — |
| 1832 | Include consistent tagging, favoriting, pinning and archiving across the application. | Missing | — |

### 28. PERSONALIZATION AND SHARING WITH FRIENDS

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1836 | Everyone should have an individual private workspace. | Missing | — |
| 1840 | Name. | Missing | — |
| 1841 | Profile picture. | Missing | — |
| 1842 | Personal dashboard. | Missing | — |
| 1843 | Theme. | Missing | — |
| 1844 | Wallpaper. | Missing | — |
| 1845 | Desktop widgets. | Missing | — |
| 1846 | Navigation. | Missing | — |
| 1847 | Accent colors. | Missing | — |
| 1848 | Mascot. | Missing | — |
| 1849 | Mascot room. | Missing | — |
| 1850 | Goals. | Missing | — |
| 1851 | Life areas. | Missing | — |
| 1852 | Habits. | Missing | — |
| 1853 | Trackers. | Missing | — |
| 1854 | Units. | Missing | — |
| 1855 | Currency. | Partially implemented | D2 |
| 1856 | Notifications. | Missing | — |
| 1858 | Do not make personal profiles public by default. | Missing | — |
| 1860 | Allow optional intentional sharing of selected items, such as a photobooth strip, vision board, reading list or scrapbook page. | Partially implemented | E2 |
| 1862 | Users must be able to share the application with their friends without sharing their private personal records. | Missing | — |

### 29. PRIVACY AND SECURITY

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1868 | Secure individual accounts. | Fully implemented and tested | A1 |
| 1869 | Authentication. | Fully implemented and tested | A1 |
| 1870 | User-level data access restrictions. | Fully implemented and tested | A1 |
| 1871 | Private workspaces. | Fully implemented and tested | A1 |
| 1872 | Secure file storage. | Partially implemented | A1 |
| 1873 | Appropriate server-side authorization. | Fully implemented and tested | A1 |
| 1874 | Secure sessions. | Fully implemented and tested | A1 |
| 1875 | Privacy settings for individual modules. | Missing | — |
| 1876 | Optional app locking where supported. | Missing | — |
| 1877 | Data export. | Missing | — |
| 1878 | Account deletion. | Partially implemented | A1 |
| 1879 | Data deletion. | Partially implemented | A1 |
| 1880 | Backup and restore options. | Partially implemented | A5 |
| 1882 | Treat journal entries, financial records, wellness information and personal photographs as private information. | Missing | — |
| 1884 | Do not automatically send sensitive data to AI providers. | Missing | — |
| 1886 | Give users explicit control over how their information is used. | Missing | — |
| 1888 | Never expose API keys or secrets in client-side code. | Missing | — |
| 1890 | Test that different user accounts cannot access each other's records. | Partially implemented | F1 |

### 30. TECHNICAL ARCHITECTURE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1894 | Use a modern, maintainable and scalable architecture. | Missing | — |
| 1898 | React. | Missing | — |
| 1899 | TypeScript. | Missing | — |
| 1900 | Next.js or an appropriate equivalent. | Missing | — |
| 1901 | PostgreSQL. | Missing | — |
| 1902 | Supabase or an equivalent managed backend. | Missing | — |
| 1903 | Secure private file storage. | Missing | — |
| 1904 | Reusable components. | Missing | — |
| 1905 | Accessible calendar tools. | Missing | — |
| 1906 | Rich-text editing. | Missing | — |
| 1907 | Reliable data visualizations. | Missing | — |
| 1908 | Server-side API integrations. | Missing | — |
| 1909 | Progressive Web App functionality. | Missing | — |
| 1911 | Adapt these decisions to the available environment. | Missing | — |
| 1913 | Do not unnecessarily replace an existing functional stack. | Missing | — |
| 1917 | Start with a responsive installable Progressive Web App supporting phones, tablets and computers. | Missing | — |
| 1921 | Application manifest. | Implemented but unverified | A4 |
| 1922 | Original app icons. | Implemented but unverified | A4 |
| 1923 | Installation instructions. | Partially implemented | A4 |
| 1924 | Responsive layouts. | Partially implemented | A4 |
| 1925 | Offline-friendly core features. | Partially implemented | A2 |
| 1926 | Synchronization when connectivity returns. | Missing | — |
| 1927 | Conflict handling. | Missing | — |
| 1928 | Camera permissions. | Partially implemented | A4 |
| 1929 | Supported notifications. | Implemented but unverified | A4 |
| 1931 | Plan for native iOS and Android versions or wrappers where native capabilities are required. | Partially implemented | A4 |
| 1933 | Do not claim a web app has every native mobile capability. | Partially implemented | A4 |
| 1937 | Real persistence and synchronization are essential. | Missing | — |
| 1939 | Do not use localStorage as the sole database for an application intended to sync across multiple devices and accounts. | Missing | — |
| 1941 | Local storage may be used for appropriate caching and offline functionality. | Missing | — |
| 1943 | Preserve drafts. | Missing | — |
| 1945 | Use stable record identifiers, timestamps, database migrations and reliable data relationships. | Partially implemented | A1 |
| 1947 | Never erase existing user data when implementing new features. | Missing | — |
| 1953 | Users. | Missing | — |
| 1954 | Profiles. | Missing | — |
| 1955 | Preferences. | Implemented but unverified | C1 |
| 1956 | Themes. | Missing | — |
| 1957 | Life areas. | Missing | — |
| 1958 | Goals. | Missing | — |
| 1959 | Milestones. | Missing | — |
| 1960 | Projects. | Missing | — |
| 1961 | Tasks. | Missing | — |
| 1962 | Events. | Missing | — |
| 1963 | Habits. | Missing | — |
| 1964 | Habit logs. | Missing | — |
| 1965 | Focus sessions. | Missing | — |
| 1966 | Journal entries. | Missing | — |
| 1967 | Moods. | Missing | — |
| 1968 | Wellness records. | Missing | — |
| 1969 | Workout plans. | Missing | — |
| 1970 | Meals. | Missing | — |
| 1971 | Recipes. | Missing | — |
| 1972 | Financial accounts. | Missing | — |
| 1973 | Transactions. | Missing | — |
| 1974 | Budgets. | Missing | — |
| 1975 | Savings goals. | Missing | — |
| 1976 | Media collections. | Missing | — |
| 1977 | Hobbies. | Missing | — |
| 1978 | Memories. | Missing | — |
| 1979 | Trips. | Missing | — |
| 1980 | Vision boards. | Partially implemented | E2 |
| 1981 | Challenges. | Implemented but unverified | C1 |
| 1982 | Notifications. | Missing | — |
| 1983 | Personal AI memory. | Missing | — |
| 1984 | Custom collections. | Missing | — |
| 1985 | Imported files. | Missing | — |
| 1986 | Attachments. | Missing | — |
| 1987 | Saved articles. | Missing | — |
| 1989 | Ensure appropriate ownership and access restrictions throughout. | Missing | — |
| 1993 | Treat integrations as independent, configurable services. | Missing | — |
| 1997 | Authorized calendars. | Missing | — |
| 1998 | Book metadata. | Missing | — |
| 1999 | Movie metadata. | Missing | — |
| 2000 | News feeds. | Missing | — |
| 2001 | Weather. | Missing | — |
| 2002 | Authorized health platforms. | Missing | — |
| 2003 | AI chat. | Missing | — |
| 2004 | Voice transcription. | Missing | — |
| 2005 | Financial imports. | Missing | — |
| 2006 | Cloud storage. | Missing | — |
| 2008 | If an integration requires an API key, paid service or permission, explain this clearly. | Missing | — |
| 2010 | Provide manual alternatives. | Missing | — |
| 2012 | Never fake an integration. | Missing | — |

### 31. ACCESSIBILITY AND USER EXPERIENCE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2018 | Be readable on every screen size. | Missing | — |
| 2019 | Support keyboard navigation. | Partially implemented | F1 |
| 2020 | Use comfortable tap targets. | Partially implemented | F1 |
| 2021 | Have accessible focus states. | Implemented but unverified | E4 |
| 2022 | Support screen reader labels. | Missing | — |
| 2023 | Maintain appropriate color contrast. | Missing | — |
| 2024 | Respect reduced-motion settings. | Implemented but unverified | E4 |
| 2025 | Allow sounds and animations to be turned off. | Partially implemented | E4 |
| 2026 | Provide alternatives to drag-and-drop. | Missing | — |
| 2027 | Offer clear empty states. | Missing | — |
| 2028 | Provide understandable errors. | Missing | — |
| 2029 | Ask for confirmation before destructive actions. | Missing | — |
| 2030 | Offer undo where practical. | Missing | — |
| 2032 | The nostalgic style must never make the application difficult to use. | Missing | — |
| 2036 | Endless rows of cards. | Missing | — |
| 2037 | Overly dense information. | Missing | — |
| 2038 | Tiny unreadable fonts. | Missing | — |
| 2039 | Excessive popups. | Missing | — |
| 2040 | Decorative buttons without purpose. | Missing | — |
| 2041 | Overlapping layouts. | Missing | — |
| 2042 | Fake progress. | Missing | — |
| 2043 | Punitive notifications. | Missing | — |
| 2044 | Unnecessary dashboards. | Missing | — |
| 2046 | The most important information should be immediately visible, while everything else remains easy to access. | Missing | — |

### 32. DEVELOPMENT ROADMAP

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2050 | Do not attempt to superficially generate the entire product in one implementation. | Missing | — |
| 2052 | Treat this specification as the complete product roadmap. | Missing | — |
| 2058 | Authentication. | Fully implemented and tested | A1 |
| 2059 | User profiles. | Missing | — |
| 2060 | Database. | Missing | — |
| 2061 | Onboarding. | Missing | — |
| 2062 | Secure persistence. | Partially implemented | A1 |
| 2063 | Application navigation. | Missing | — |
| 2064 | Retro visual design system. | Missing | — |
| 2065 | Responsive desktop and mobile layouts. | Missing | — |
| 2066 | Homepage. | Missing | — |
| 2067 | Settings. | Missing | — |
| 2068 | Calendar. | Missing | — |
| 2069 | Tasks. | Missing | — |
| 2070 | Basic journal. | Missing | — |
| 2071 | Habits. | Missing | — |
| 2072 | Water and sleep tracking. | Missing | — |
| 2073 | Basic goals. | Missing | — |
| 2074 | Shared attachment and import foundations. | Missing | — |
| 2080 | Productivity system. | Missing | — |
| 2081 | Focus room. | Missing | — |
| 2082 | Time tracking. | Missing | — |
| 2083 | Project management. | Missing | — |
| 2084 | Five-year roadmap. | Missing | — |
| 2085 | Career planner. | Missing | — |
| 2086 | Goal hierarchy. | Partially implemented | B1 |
| 2087 | Weekly planning. | Missing | — |
| 2088 | Monthly planning. | Missing | — |
| 2089 | Reset system. | Missing | — |
| 2090 | Reflections. | Missing | — |
| 2091 | Vision boards. | Partially implemented | E2 |
| 2092 | Notifications. | Missing | — |
| 2093 | Productivity statistics. | Missing | — |
| 2094 | Goal and project imports. | Missing | — |
| 2100 | Full wellness system. | Missing | — |
| 2101 | Workout planning. | Missing | — |
| 2102 | Meals. | Missing | — |
| 2103 | Recipes. | Missing | — |
| 2104 | Challenges. | Implemented but unverified | C1 |
| 2105 | Budgeting. | Missing | — |
| 2106 | Transactions. | Missing | — |
| 2107 | Savings. | Missing | — |
| 2108 | Subscriptions. | Missing | — |
| 2109 | Financial imports. | Missing | — |
| 2110 | Custom trackers. | Missing | — |
| 2116 | Books. | Missing | — |
| 2117 | Movies. | Missing | — |
| 2118 | Television. | Missing | — |
| 2119 | Music collections. | Missing | — |
| 2120 | Hobbies. | Missing | — |
| 2121 | Personal favorites. | Missing | — |
| 2122 | Intellectual library. | Missing | — |
| 2123 | Memories. | Missing | — |
| 2124 | Scrapbook. | Partially implemented | E2 |
| 2125 | Travel. | Missing | — |
| 2126 | Fully functional photobooth. | Partially implemented | E2 |
| 2127 | Annual yearbook. | Partially implemented | E2 |
| 2128 | Newspaper. | Missing | — |
| 2129 | Media and archive imports. | Missing | — |
| 2135 | Animated companion. | Missing | — |
| 2136 | Customizable mascot room. | Partially implemented | E4 |
| 2137 | AI conversation. | Missing | — |
| 2138 | Natural-language capture. | Partially implemented | C3 |
| 2139 | Permission-controlled memory. | Missing | — |
| 2140 | Personal insights. | Missing | — |
| 2141 | Goal-aware recommendations. | Missing | — |
| 2142 | Adaptive planning. | Missing | — |
| 2143 | Intelligent document import. | Missing | — |
| 2144 | Personalized morning and evening editions. | Missing | — |
| 2148 | Cross-device testing. | Partially implemented | F1 |
| 2149 | Offline and sync testing. | Missing | — |
| 2150 | Authentication testing. | Missing | — |
| 2151 | Security review. | Missing | — |
| 2152 | Privacy review. | Missing | — |
| 2153 | Import and export testing. | Fully implemented and tested | F1 |
| 2154 | Notification testing. | Missing | — |
| 2155 | Accessibility review. | Missing | — |
| 2156 | Performance improvements. | Missing | — |
| 2157 | Responsive layout review. | Partially implemented | F1 |
| 2158 | Bug fixes. | Missing | — |
| 2159 | Final visual consistency. | Missing | — |
| 2160 | Deployment. | Missing | — |
| 2161 | Installation instructions. | Partially implemented | A4 |
| 2163 | Maintain a master feature checklist distinguishing completed, in progress, planned and blocked functionality. | Missing | — |
| 2165 | Preserve all previously functioning features between phases. | Missing | — |

### 33. QUALITY AND ACCEPTANCE CRITERIA

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2169 | A feature is not complete simply because its page exists. | Missing | — |
| 2173 | Creating a goal, breaking it into milestones and linking it to daily tasks. | Missing | — |
| 2174 | Completing tasks and updating relevant goal progress. | Partially implemented | C4 |
| 2175 | Saving water, sleep, habit and journal records after closing and reopening the application. | Missing | — |
| 2176 | Accessing the same account on different devices. | Missing | — |
| 2177 | Preventing different accounts from accessing each other's information. | Missing | — |
| 2178 | Editing and deleting records. | Missing | — |
| 2179 | Calculating budgets and financial totals accurately. | Missing | — |
| 2180 | Supporting calendar time zones, recurrence and rescheduling. | Missing | — |
| 2181 | Importing existing photographs into a vision board. | Partially implemented | E2 |
| 2182 | Importing existing goals from a supported file. | Missing | — |
| 2183 | Importing transactions from a CSV. | Missing | — |
| 2184 | Detecting duplicate imports. | Missing | — |
| 2185 | Confirming imports before creating records. | Missing | — |
| 2186 | Importing or capturing photographs to create a printable photobooth strip. | Partially implemented | E2 |
| 2187 | Saving the strip in the archive. | Missing | — |
| 2188 | Downloading and exporting records correctly. | Missing | — |
| 2189 | Preserving historical data after missed days. | Partially implemented | B3 |
| 2190 | Handling unavailable external integrations honestly. | Missing | — |
| 2191 | Getting confirmation before consequential AI actions. | Missing | — |
| 2192 | Navigating successfully between every completed module. | Missing | — |
| 2193 | Displaying functioning mobile, tablet and desktop layouts. | Missing | — |
| 2194 | Changing themes without breaking readability. | Missing | — |
| 2195 | Maintaining functional features during updates. | Missing | — |
| 2197 | Do not use invented demonstration statistics as real user data. | Missing | — |
| 2199 | If a sample workspace is provided, mark it clearly as fictional and make it removable. | Missing | — |

### 34. WHAT I WANT YOU TO DO FIRST

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2205 | Review the attached visuals. | Missing | — |
| 2206 | Use the newest retro blue-and-cream mockups as the main design references. | Missing | — |
| 2207 | Understand the product's emotional and functional identity. | Missing | — |
| 2208 | Define the complete navigation hierarchy. | Partially implemented | E4 |
| 2209 | Define the underlying data architecture. | Missing | — |
| 2210 | Establish the design system. | Missing | — |
| 2211 | Create the complete master feature checklist. | Missing | — |
| 2212 | Identify necessary external services and estimated ongoing costs. | Missing | — |
| 2213 | Determine which functionality is available immediately and which requires additional integrations. | Missing | — |
| 2214 | Identify essential architectural decisions. | Missing | — |
| 2215 | Begin implementing Phase 1. | Missing | — |
| 2217 | Do not stop after making a plan. | Missing | — |
| 2219 | Do not stop after making a beautiful homepage. | Missing | — |
| 2221 | Do not reduce this into a generic productivity app. | Missing | — |
| 2223 | Do not ask me to make every small design or technical decision. | Missing | — |
| 2225 | Make thoughtful decisions independently, explain important assumptions and ask me only when a choice materially affects security, cost, architecture or the product's identity. | Missing | — |

### 35. THE ULTIMATE EXPERIENCE

| Line | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2229 | I want this application to feel like the home of someone's entire personal universe. | Missing | — |
| 2231 | A nostalgic little internet world that belongs to them. | Missing | — |
| 2233 | A place to plan a future career, become more productive, finish projects, save money, build habits, take care of themselves, learn about the world, explore hobbies, understand emotions, collect favorite books and films, take photographs and remember the little moments. | Missing | — |
| 2235 | Something beautiful enough to inspire them. | Missing | — |
| 2237 | Practical enough to rely on every day. | Missing | — |
| 2239 | Intelligent enough to help them recognize their patterns. | Missing | — |
| 2241 | Flexible enough to change as they change. | Missing | — |
| 2243 | Personal enough to feel like home. | Missing | — |
| 2245 | I am ambitious, and I want this application to support that ambition without making my life feel like an endless list of things I have failed to accomplish. | Missing | — |
| 2247 | It should hold both my aspirations and the ordinary, imperfect, beautiful experience of being human. | Missing | — |
| 2249 | Build a personal corner of the internet that makes life feel exciting again. | Missing | — |
| 2251 | EVERFORWARD.exe | Missing | — |
| 2253 | MY LIFE. MY ARCHIVE. MY BECOMING. | Missing | — |
| 2255 | NO FALLING BEHIND. ONLY FALLING FORWARD. | Missing | — |

Missing 1253 · Fully implemented and tested 12 · Partially implemented 147 · Blocked by an external dependency or decision 5 · Implemented but unverified 39.
