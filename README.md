# Glossia

[![CI](https://github.com/JKs162426/glossia-v2/actions/workflows/ci.yml/badge.svg)](https://github.com/JKs162426/glossia-v2/actions/workflows/ci.yml)

A language-learning app in 9 languages (EN, ES, FR, DE, IT, PT, RU, ZH, JA): a
guided A1–A2 learning path, flashcards with spaced repetition, saved favorites,
badges for milestones and Iris, an AI tutor powered by Google Gemini.

**Live:** <https://glossia-v2.onrender.com> — hosted on Render's free tier, so
the first load can take up to a minute while the server wakes up.

[![Glossia — learning path with A1 progress and completed lessons](docs/screenshot.jpg)](https://glossia-v2.onrender.com)

Iris, the AI tutor, answering questions about a lesson's words:

[![Glossia — chat with Iris, the AI tutor, about Chinese words](docs/screenshot-iris.jpg)](https://glossia-v2.onrender.com)

## Features

- **Learning path** — A1 (216 words) and A2 (72) units with lessons that unlock in order,
  under level tabs (A1 | A2 | B1 | B2) that show each level's progress, a lock
  on a level still locked and "Coming soon" on B1 and B2. A locked level
  previews its lessons and their words.
  Typed answers only need the right letters: case, accents, apostrophes,
  ¿ ? ¡ ! and a missing article don't count against the learner, and the lesson
  then shows how the word is written. A lesson has every word written once, two
  of them from a dictation when the browser can speak (Russian, Chinese and
  Japanese use listening and choices instead). In English and Spanish, common synonyms
  and regional words count too ("carro" for "el coche"). Every word is shown with a capital first letter
  (`client/src/lib/words.js`); it's stored and sent to the API as written in
  the curriculum.
- **Flashcards** by category, with spaced repetition (SM-2): each card comes
  back when it's due, and the dashboard says how many words to review today
- **Learn from English or Spanish** ("I speak"): the interface, lesson
  and flashcard meanings, and Iris's explanations, are in the language the
  learner picks on sign-up, on the Account page or in the sidebar. While they
  learn that same language, the other one is used.
- **Iris**, an AI tutor (Google Gemini). She explains in the learner's
  "I speak" language, in at most 80 words, at the CEFR level of the lesson
  she talks about (A1 or A2; a beginner before the first lesson). "Ask Iris
  about these words", at the end of a lesson, opens her with that lesson's
  words. Each answer can suggest one word to hear and save to the favorites.
  She replaced the translator (`/translator` now opens `/iris`). Without
  `GEMINI_API_KEY` the app still runs and her page says she isn't available.
- **Favorites**: words saved from Iris's answers (and earlier from the
  translator), to review and practice
- **Badges**: six milestones (a 7-day streak, 100 words, a lesson in under
  2 minutes, 3 languages, A1 with 90%+, a lesson late at night), earned
  automatically. A toast announces each one, the dashboard and the Account
  page show the earned ones, and `/badges` lists them all
- **Accounts** with email/password or Google sign-in. A new email/password
  account starts once its email is confirmed with a link. Logging out ends
  the session on every device, a forgotten password is reset with a link sent
  by email, and the Account page deletes the account and all its data
- **Profile avatar**: 12 drawings in Glossia's colors (a globe, a compass, a
  comet…), picked on the Account page and shown there and in the menu. "Use
  my initial" keeps the first letter of the username, the default
- **Animations with a purpose**: unlocking the next lesson, right and wrong
  answers, rewards and the streak. All of them stop with the system's
  "reduce motion" setting.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend (`client/`) | React 19, React Router, Vite, Axios, Fontsource (self-hosted Inter and Space Grotesk) |
| Backend (`server/`) | Node.js, Express 5, express-validator |
| AI | Google Gen AI SDK (`@google/genai`), Gemini (`gemini-3.7-flash` by default) |
| Database | MySQL (`mysql2`), SQL migrations; TiDB Cloud in production |
| Auth | JWT in an httpOnly cookie, bcrypt, Passport (Google OAuth 2.0) |
| Security | helmet, express-rate-limit |
| Tests | Vitest, Supertest, Testing Library (jsdom), Playwright (end-to-end), Lighthouse CI |
| Deploy | Render |

## Requirements

- **Node.js 22.13 or newer** (`engine-strict` is on, so npm refuses
  packages that need a newer Node than you have)
- **MySQL 8** or newer
- **Google Chrome**, only for the end-to-end tests

## Setup

```bash
# 1. API
cd server
cp .env.example .env       # fill in DB credentials and generate the secrets
npm install
npm run migrate            # creates/updates the schema and seeds flashcards
npm run dev                # http://localhost:3000

# 2. Client (another terminal)
cd client
npm install
npm run dev                # http://localhost:5173
```

Google sign-in is optional: set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and
register `http://localhost:3000/api/auth/google/callback` as a redirect URI.

## Environment variables

`server/.env` (production values live only in Render, never in the repo):

| Variable | Purpose |
| --- | --- |
| `PORT` | Port the API listens on (Render sets it) |
| `NODE_ENV` | `development`, `production` or `test` |
| `CLIENT_URL` | Allowed origin for CORS in development |
| `TRUST_PROXY_HOPS` | Proxies in front of the app in production — **3 on Render** |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `DB_SSL_CA` | A private CA certificate for TLS to managed MySQL (e.g. Aiven), on one line with `\n` escapes. Not used in production |
| `DB_SSL` | `true` for TLS to a server with a public certificate, checked against the system's CAs. Production uses it for TiDB Cloud |
| `JWT_SECRET` | Signs session tokens; required, 32+ chars in production |
| `JWT_EXPIRES_IN` | Session length (default `7d`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Optional Google sign-in |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP provider for emails (Brevo: `smtp-relay.brevo.com`, the SMTP login and an SMTP key). Required in production. On Render use port `2525`: the free plan blocks the usual SMTP ports (25, 465, 587) |
| `MAIL_FROM` | Sender, e.g. `Glossia <you@example.com>`; must be a sender verified in Brevo. Required in production |
| `SENTRY_DSN` | Optional. Where failures are reported for an alert: emails that couldn't be sent, and SMTP failing at startup (see [Checking email delivery](#checking-email-delivery)) |
| `GEMINI_API_KEY` | Turns Iris on. Without it the app runs and Iris says she isn't available |
| `GEMINI_MODEL` | Gemini model (default `gemini-3.7-flash`; an invalid name falls back to it) |
| `IRIS_DAILY_LIMIT` | Gemini calls per learner per day (default 30; `0` turns Iris off) |
| `IRIS_PROJECT_DAILY_LIMIT` | Gemini calls per day for the whole app (default 200). Set it to the quota shown in AI Studio |
| `IRIS_MIN_INTERVAL_SECONDS` | Seconds a learner waits between two questions (default 3) |
| `IRIS_PER_MINUTE` | Questions per learner per minute, in each server process (default 10) |

The Iris limits fall back to their default, with a warning, when a value is
missing, not a whole number or out of range.

Without `SMTP_HOST` (development, tests) emails aren't sent: the server prints
them in the terminal, reset link included.

`client/.env` (development only): `VITE_API_URL` — the API base URL.

## Tests

```bash
# Server — needs a MySQL server for the integration group
cd server
cp .env.test.example .env.test   # point DB_* at your MySQL; DB_NAME must end in _test
npm test                         # unit + integration
npm run test:unit                # no database needed
npm run test:integration         # creates glossia_test and applies all migrations first
npm run lint

# Client
cd client
npm test
npm run lint

# End-to-end — needs server/.env.test (same MySQL as above), the client's and
# the server's npm install, and Google Chrome
cd e2e
npm install
npm test                         # builds the client, starts the API on :3300, runs the flows
npm run test:headed              # same, watching the browser
npm run lint
```

- **Unit** (`server/tests/unit`, `client/src/**/*.test.{js,jsx}`): logic and
  components, no database. They cover:
  - path unlocking (A2 stays locked until A1 is done; lessons added later lock
    nobody out), no repeated word per level and the number of words in each;
  - stars, XP, the streak and the 7-day chart;
  - the Google OAuth `state` check and the JWT (HS256 only, expired or edited
    tokens rejected, httpOnly cookie);
  - typed-answer checking (articles, accents, apostrophes, case, `l'`) and synonyms, and exercise building
    (16 per lesson with every word written once, 13 per checkpoint, 4 different
    options);
  - bad requests: invalid JSON → 400 and bodies over 20 KB → 413, with no
    internal details in any error response;
  - animations: which nodes the path celebrates after a lesson (and that a
    reload doesn't replay it), the speaker icon while a word is spoken, the
    count-up and the streak "+1".
- **Integration** (`server/tests/integration`): the real API against a MySQL
  test database. Before the run, `globalSetup.js` creates the database and
  applies every migration, exactly like production. They cover:
  - register and login (httpOnly cookie, weak password → 400, taken
    username → 409, the same message for a wrong password or an unknown
    email, the 11th failed login → 429), `/me` and logout;
  - sign-up confirmation: the same answer for a new email and one with an
    account (which gets "someone tried to sign up" instead), no account until
    the link is opened, a one-use link that expires in 24 hours, each link
    keeping its own sign-up's password, two links opened at once (one
    account), a username taken meanwhile → 409, login before confirming →
    403 with a new link, and the limit per address;
  - password reset: the same answer for an account and an unknown email
    (only the account gets an email), a one-use link that expires in 30
    minutes (reused, expired, made-up or replaced → 400), only the token's
    hash stored, the password rules, every session ended, two requests with
    one link (only one wins), and the limits per IP and per address;
  - sessions: logging out ends every session (a copied cookie stops working,
    on every device), and a deleted user's token answers 401;
  - deleting the account: it asks for the password (wrong → 403, the 11th
    wrong one → 429) or, for Google accounts, a sign-in in the last 10
    minutes, and the user's data goes with it;
  - authorization: another user's favorites can't be listed or deleted (404),
    locked lessons answer 403;
  - completing a lesson saves the best score, stars and XP and unlocks the next one;
  - a learner who had passed A1 before it grew keeps A2 open and their progress;
  - Iris, with Gemini mocked (it's never called for real): 401 without a
    session; the history comes from the server, not the browser; the daily,
    app-wide and burst limits hold under concurrent requests, and once a
    limit is reached Gemini isn't called; reservations are kept after Gemini
    errors and malformed answers, and released when nothing was sent; prompt
    injection, a made-up history and HTML in answers save nothing outside
    the conversation;
  - data integrity: two completions at once pay the first-time XP once; a
    total that isn't the lesson's → 400; a
    flashcard session with words outside its deck, or repeated → 400; if a
    write fails halfway nothing is saved (the test makes one fail on
    purpose); two sign-ups or favorites at once → 409, not 500; XP lands on
    the date of the user's time zone.
- Each integration test cleans up after itself: `tests/integration/setup.js`
  deletes the users it created (emails on `tests.glossia.dev`), and their data
  goes with them through `ON DELETE CASCADE`. `helpers.js` has
  `createTestUser()`, which returns a user with a ready session cookie.
- **End-to-end** (`e2e/tests`): Playwright drives Google Chrome through the
  real app (the built client served by the API on port 3300, on the test
  database, with animations off). They cover:
  - a new learner registers, finishes the first lesson with no mistakes, sees
    the next lesson unlocked, and the dashboard shows the XP, streak and words;
  - flashcards with the keyboard (Space, ←, →), the missed words and
    "Practice missed";
  - the cards due for review: the dashboard count, the "Due for review" deck
    and a topic deck starting with its due cards;
  - logging out, every protected page redirecting to the login, and logging
    back in returns to the page that was asked for;
  - deleting the account from the Account page, and logging out on one
    device ending the session on another;
  - "Forgot password?": the reset link arrives by email (the test server
    writes emails to a file the test reads), the new password works and the
    old one doesn't;
  - Iris, with her API answers faked in the browser (the e2e server has no
    Gemini key): she takes the translator's place in the menu and says when
    she isn't available, an old translator link opens her, after a lesson she
    talks about its words and saves one to the favorites, and the chat fits
    a phone screen;
  - levels: A2 shows its words but its lessons can't be opened, not even by
    address, until the last A1 checkpoint is passed; then the path opens on A2
    and its first lesson can be played; lessons added to A1 later can be
    played and don't lock A2;
  - the dashboard and the learning path on a 390 px phone: nothing past the
    screen edges, nothing hidden behind the top bar or the bottom nav, and
    touch targets of at least 44 px; and the level tabs from 320 to 769 px, in
    English and Spanish, with no label cut off;
  - the keyboard: Tab goes through the learning path and a lesson, and every
    stop shows the focus ring;
  - accessibility: [axe](https://github.com/dequelabs/axe-core-npm) runs its
    automatic WCAG 2.2 A and AA checks on the main pages. Automatic checks
    catch part of the problems, not all: keyboard and screen reader use
    still need a person.

  Any error in the browser console fails the test. Each test deletes only the
  users it created, so the tests run in parallel. If port 3300 is busy the run
  stops instead of testing whatever is running there.
  All of them come from one IP, so Playwright starts the server with
  `TEST_API_RATE_LIMIT=3000` requests a minute instead of 300. The server
  ignores that variable unless `NODE_ENV=test`.
- With `NODE_ENV=test` the server reads **only** `server/.env.test` and refuses
  any database whose name doesn't end in `_test`, so tests can't touch real data.

### Continuous integration

Every push and pull request runs three jobs on GitHub Actions
(`.github/workflows/ci.yml`):

| Job | Runs |
| --- | --- |
| Client | lint, unit tests, `npm audit` |
| Server | lint, unit and integration tests against a MySQL 8.4 service, `npm audit` |
| End-to-end | lint, the Playwright tests in Google Chrome, on their own MySQL service, then Lighthouse |

- `npm audit` fails the job on high or critical issues in the packages that
  ship (`--omit=dev`).
- When an end-to-end test fails, the run keeps its trace for 7 days
  (`playwright-traces`): open it with `npx playwright show-trace trace.zip`.
- Lighthouse CI (`e2e/lighthouserc.json`) audits the login and register
  pages 3 times each. Accessibility below 1, best practices below 0.95 or SEO
  below 1 fail the job; performance only warns below 0.8, since the CI server
  doesn't compress files (Render does). The reports are kept for 14 days
  (`lighthouse-report`).
- `main` is protected: a commit can only land there once all three jobs pass.
- Dependabot (`.github/dependabot.yml`) opens pull requests every Monday for
  the npm packages and the GitHub Actions, only for versions released at
  least a week earlier.

## Project structure

```
client/                React app (Vite)
  src/pages/           One component per screen (Home, Learn, Lesson, …)
  src/components/      Shared UI: Sidebar, Icon (own SVG set), AuthShell…
  src/i18n/            Interface text in English and Spanish, t() and the provider
                       (api-es.js: the server's messages in Spanish)
  src/lib/             Pure logic: exercises, words, languages, icons,
                       avatars, speech, path celebrations, streak memory
  src/hooks/           useApi (GET a path, optionally kept for the visit),
                       useCountUp (animated numbers)
  src/test/setup.js    Test setup (DOM matchers)
server/
  src/app.js           Builds the Express app (exported, used by tests)
  src/server.js        Entry point: opens the port
  src/routes/ → controllers/ → models/   Request path, layer by layer
  src/services/        Pure logic: curriculum (path order, unlocking),
                       scoring (stars, XP), activity (streak, week),
                       Iris (prompt, Gemini call, answer checks)
  src/config/messages.js  Every message the API sends, by code
  src/data/            Lesson content in all 9 languages
  src/db/              Migration runner (npm run migrate)
  db/migrations/       Versioned SQL schema and seed data
  tests/               unit/ and integration/ test suites
.github/               CI workflow and Dependabot settings
CLAUDE.md              Rules for working on this repo with Claude Code
.claude/               The pull request reviewer agent and its review skill
e2e/                   End-to-end tests (Playwright)
  tests/               One file per user flow, plus mobile and accessibility
  fixtures.js          Logged-in user, cleanup, console-error check
```

## How it fits together

| Area | Where |
| --- | --- |
| Learning path content (A1/A2, every language) | `server/src/data/curriculum.js` |
| Other right answers when a word is typed | `server/src/data/synonyms.js` |
| Path order, unlocking, lesson ids | `server/src/services/curriculumService.js` |
| Stars and XP for a finished lesson | `server/src/services/scoringService.js` |
| XP level on the dashboard (100 XP per level) | `client/src/lib/xpLevel.js` |
| Streak and the 7-day XP chart | `server/src/services/activityService.js` |
| When a flashcard comes back (SM-2) | `server/src/services/spacedRepetition.js` |
| Iris: prompt, Gemini call, answer checks | `server/src/services/irisService.js` |
| Iris: conversation history (last 10 messages per language) | `server/src/models/irisModel.js` |
| Iris: quota reservations | `server/src/models/irisQuotaModel.js` |
| Exercise generation & grading | `server/src/services/exerciseService.js` (the client keeps a copy of `checkTyped` for instant feedback: keep in sync) |
| Animations | Shared keyframes and the reduce-motion rule in `client/src/index.css`, icon animations in `components/Icon.css`, the rest in each page's CSS. `lib/path.js` decides what the path celebrates. |
| Database migrations | `server/db/migrations/*.sql` (`npm run migrate`) |
| Supported languages | `server/src/config/languages.js` + `client/src/lib/languages.js` (keep in sync) |

### Data flow

1. The React app calls the API under `/api` with the session cookie.
2. Each request goes through rate limit → JWT check (`middleware/auth.js`) →
   validation (`middleware/validators.js`) → controller → model (parameterized SQL).
3. Lesson content comes from `curriculum.js`; progress is stored in MySQL
   (`lesson_progress`, `flashcard_progress`, `activity_days`). A finished
   lesson or flashcard session is saved in one transaction, so it's saved
   whole or not at all.
   - **Lessons are graded by the server.** Opening one
     (`POST /api/learn/lessons/:id/attempts`) builds its exercises and keeps
     them in `lesson_attempts`. The app gives instant feedback, then sends the
     learner's first answer to each exercise (the option picked, the text
     typed, the match tries). The server grades them and computes the score,
     stars and XP. An attempt is finished once, by its own user, within 24 h;
     sending it again returns the same result without more XP.
   - **Known limit, accepted:** the attempt includes each exercise's answer,
     so the app can give feedback instantly. A script could send those
     answers back and score 100. Hiding them wouldn't make the answer key
     secret: every word and its translation are in this public repository
     (`server/src/data/curriculum.js`) and in `GET /api/learn/lessons/:id`.
     Checking each answer through the API would also add a round trip
     before every "Correct!". Cheating only inflates the cheater's own
     progress, since nothing is shared or ranked between users. Revisit this
     if a leaderboard or anything competitive is added.
   - **Flashcards are graded by the learner** (Missed / Hard / Got it), so
     the server can't check them: XP is 1 per card reviewed, known or not, and
     the cards must belong to the deck.
   - **Spaced repetition (SM-2).** The session (`POST /api/flashcards/sessions`)
     sends each card's grade (0, 3 or 5), and the server reschedules the card
     in `flashcard_progress` (`easiness`, `interval_days`, `repetitions`,
     `next_review_date`, in the learner's calendar). A missed card comes back
     tomorrow; a known one after 1 day, then 6, then the last interval ×
     easiness. A card known before it's due keeps its date, so practicing a
     whole deck can't push cards weeks away. `GET /api/flashcards/due` lists
     today's cards from every deck and the favorites, most overdue first; that
     is the "Due for review" deck. Lessons count words but don't schedule them.
4. Days count in the learner's time zone: the client sends it in the
   `X-Time-Zone` header, XP is stored on that local date, and the streak is
   counted from it (UTC if the header is missing or invalid).
5. Badges are checked in the same transaction that saves a lesson or a
   flashcard session (`awardNewBadges` in `models/badgeModel.js`); the rules
   live in `services/badgeService.js`. `user_badges` holds one row per learner
   and badge, so a badge is announced once (`newBadges` in the response), even
   when two requests finish at once. Speed Run is timed by the database, from
   when the lesson was opened; Night Owl uses the hour in `X-Time-Zone`.
   `GET /api/users/me/badges` lists every badge with its `earnedAt`.
6. **Meanings are in the learner's base language** (`users.base_language`,
   `en` or `es`, set with `PATCH /api/users/me` `{ baseLanguage }`). The
   session check reads it, and `baseLanguageFor(target, preferred)` in
   `config/languages.js` picks the one in effect: the choice, or the other
   one while learning it. Lessons take the meaning from `curriculum.js`.
   Topic decks and the review deck store each card with an English
   reference (Spanish for the English decks), so a Spanish meaning is the
   Spanish deck's card with the same reference (`SPANISH_MEANING` in
   `models/categoryModel.js`); a content test checks every card has one.
   Favorites keep the meaning they were saved with.
   The avatar is saved the same way (`PATCH /api/users/me` `{ avatar }`, an
   id from `config/avatars.js` or `null` for the initial) and drawn as SVG by
   `client/src/lib/avatars.js`; a client test checks both lists match.
7. The dashboard reads it back in one call: `GET /api/stats/overview`, which
   runs 6 queries at once, the session check included (a test keeps it there:
   each one holds one of the pool's 10 connections).
8. Lesson loads in its own file (`React.lazy` in `App.jsx`), fetched in the
   background soon after the app starts. The list of decks is
   kept for the rest of the visit (`useApi(path, { cache: true })`); a deck's
   cards aren't, because they carry the learner's own review dates.

### Iris

1. `GET /api/iris?language=&lesson=` returns the conversation, the lesson
   Iris talks about (the one in `?lesson=`, or else the last one finished)
   and the questions left today. `POST /api/iris/messages` asks her;
   `DELETE /api/iris/messages?language=` clears a conversation. All of them
   need a session.
   **Her instructions follow that lesson's CEFR level** (`level`, from the
   curriculum, never from the browser): an A1 lesson asks for very simple
   words in the present tense, an A2 lesson allows the past and the future,
   and B1 and B2 are ready for when they have lessons. Without a lesson she
   assumes a beginner (A1-A2). The 80-word limit and the JSON answer rules
   are the same at every level.
2. **The quota is reserved before each call.** One transaction reserves a
   place in the learner's day and in the app's day, so the limits hold
   across server instances. If either is full, Gemini isn't called. A
   reservation is kept once the request may have reached Gemini (an error,
   a timeout or a rejected answer may still use quota), and released only
   when nothing was sent. The SDK makes one request per reservation: no
   retries and no automatic continuation.
3. **The day is Pacific time**, when Gemini's quota resets, not the
   learner's `X-Time-Zone`, which a learner could change to get a new day.
4. **The history is kept on the server** (`iris_messages`, last 10 messages
   per learner and language). A history sent by the browser is ignored.
5. **Untrusted text is contained by the code, not by the prompt.** Gemini
   gets text only, with no tools. The rules, the lesson (as JSON data) and
   the conversation travel in separate parts. An answer that isn't exactly
   `{ reply, word }` with valid types and lengths is rejected, never shown
   raw, and the client renders it as plain text. Saving a word is always
   the learner's click, through the favorites API.
6. Every limit answers 429 with `{ code, message, remaining }`
   (`iris_daily_limit` with `params: { limit }`, `iris_project_limit`,
   `iris_too_fast` with `Retry-After`, `iris_rate_limit`).

### Auth & security

- Sessions are a JWT in an **httpOnly, SameSite=Lax cookie** (not localStorage),
  so scripts on the page can't read it.
- Each token carries the user's `token_version`. Logging out increments it,
  so every token issued before (other devices, a copied cookie) stops working,
  and every request checks that the user still exists.
- Passwords: bcrypt (12 rounds), min 8 chars with a letter and a number.
- Password reset: `POST /api/auth/forgot-password` answers the same (and
  before looking anything up) whether or not the email has an account. The
  emailed link carries a random 256-bit token in the URL fragment (`#`), so
  it never reaches server logs or `Referer`; the database stores only its
  SHA-256. The link works once, for 30 minutes, and asking again cancels it.
  Using it bumps `token_version`, so every session ends. Limits: 5 requests
  per IP per 15 min, 3 per address per hour, 10 failed resets per 15 min.
- Sign-up confirms the email: `POST /api/auth/register` answers the same
  202 ("check your email") whether or not the email has an account, and
  everything about the email happens after the answer. A new email gets a
  link (`/verify-email#token=…`, 256 random bits, SHA-256 stored, 24 hours);
  an email with an account gets "someone tried to sign up with your email"
  instead. Only a taken username is said plainly (409), since usernames are
  public.
  - The sign-up waits in `pending_signups` with its own password hash; the
    `users` row is created when its link is opened (`POST
    /api/auth/verify-email`), which also signs the learner in. So every
    account has a confirmed email, and someone who signs up with another
    person's email can't set the password of that person's sign-up: each link
    creates the account with the password chosen in its own sign-up, and
    once the email has an account, its other links stop working.
  - Logging in with the password of a sign-up that isn't confirmed answers
    403 `email_not_confirmed`; only then does the login page offer "Send a
    new link" (`POST /api/auth/resend-confirmation`, which needs the
    password too). A wrong password gets the usual 401.
  - Limits: 10 sign-ups per IP per hour, 3 emails per address per hour
    (sign-ups and new links together), 10 failed confirmations per 15 min.
- Content-Security-Policy (helmet, `server/src/app.js`): scripts, styles and
  fonts only from the site itself, no `'unsafe-inline'`, and API calls
  (`connect-src`) only to the site itself. The fonts ship with the app (Fontsource), so
  no request goes to Google. React's `style` prop still works: it sets CSSOM
  properties, which CSP doesn't block. Every e2e test fails on a console
  error, so anything the policy blocks shows up there.
- Rate limits on login/register and on the whole API; security headers via helmet.
  Limits are counted per client IP, so in production `TRUST_PROXY_HOPS` must
  match the number of proxies in front of the app — **3 on Render**. To check
  it, the `pk` in the `RateLimit-Policy` header must equal the base64 of the
  first 12 hex chars of `sha256(your IP)`, and must not change when you send a
  fake `X-Forwarded-For`.
- Google OAuth uses the `state` parameter (kept in a short-lived cookie) and never puts tokens in URLs.
- The API refuses to start without `JWT_SECRET`, or in production without
  the SMTP settings.

### Adding a lesson

Add an entry to a unit's `lessons` in `curriculum.js`. Titles are
`{ en, es }`, and the API returns the one in the learner's base language.
English and Spanish are required on every title and every word; the other
languages are optional (with pinyin and romaji for Chinese and Japanese). The
server checks at startup (`checkContent` in `curriculumService.js`) that every
title and word has English and Spanish and that no level repeats a word in the
same language.

Put a new lesson after the unit's existing ones, never between them: ids are
positional (`a1-u1-l3`) and learners' progress is stored under them. Learners
already past that point keep everything they had open, and the new lesson
appears as `available`: open, but not the next one. Only learners who hadn't
passed anything after it have to do it to go on. A checkpoint asks 12 of its
unit's words, picked at random, and only those count as practised.

Other right answers for a typed word go in `synonyms.js`, under the word as
`curriculum.js` writes it. The server also checks them at startup
(`checkSynonyms`): each belongs to a word of a lesson and isn't another word
of the same level. They're sent with the typing exercise (`synonyms`).

A language is offered only while every word of every level has it.
`GET /api/learn/languages` lists each one with `available`, and
`GET /api/learn/path` says whether the one asked for is. A language missing
words shows "Coming soon": its lessons answer 409, picking it to learn
(`PUT /api/users/language`) answers 409 `language_coming_soon`, and its
learners keep their progress (`lesson_progress` isn't touched). In the app,
the language selector (sidebar and phone top bar) lists it as "Coming soon"
and won't pick it; it asks `GET /api/learn/languages` the first time it
opens, once per session. A learner already in that language stays there,
sees a note on Learn with their progress, and can pick another one.

Each level in `GET /api/learn/path` has a `status`: `open`, `locked` (every
lesson in it is still locked) or `coming_soon` (no lessons yet, like B1 and
B2). The lessons of a locked level also carry their `words` (term in the
language being learned, meaning in the learner's base language), so learners
can see what's ahead; the words come from `curriculum.js`, and the lessons
still answer 403 until they unlock. To start a level, add its units to its
entry in `LEVELS`.

On the Learn page each level is a tab (`client/src/pages/Learn.jsx`), built
on the WAI-ARIA tabs pattern: arrow keys move between tabs and wrap around,
Home and End jump to the first and last, and only the selected tab is in the
Tab order. The page opens on the level a checkpoint just unlocked, else on the
level with the next lesson, else on the last open one (`defaultLevelId` in
`client/src/lib/path.js`); a `coming_soon` level shows a "Coming soon" panel.
A `locked` level shows a preview instead of the path: a note saying which
level unlocks it (with a button that goes there), then each lesson with its
words and each checkpoint, under a lock and none of them a link. Terms carry
the `lang` of the language being learned, for screen readers. The preview
adds no motion of its own.

### Adding a language

1. Add it to `LANGUAGE_CODES` in `server/src/config/languages.js` and to
   `LANGUAGES` in `client/src/lib/languages.js` (label, native mark, speech
   voice).
2. Add a column to every `w(…)` entry in `curriculum.js`. For a script a
   beginner can't read yet, add a reading too and name it in `READING`
   (`curriculumService.js`), like pinyin and romaji.
3. Add its flashcards in a migration: every deck, with the same cards as the
   other languages (`009_japanese.sql` is an example). The content tests check
   the counts and the full sentences.
4. If it's easy to type on any keyboard, add it to `TYPEABLE` in
   `exerciseService.js` (and its articles to `ARTICLES`); if not, lessons use
   choices and matching only.

### Interface text (English and Spanish)

The interface is shown in the learner's "I speak" language: once signed in,
the choice in the picker (it switches as soon as it's clicked, and it's
English while learning Spanish, like the meanings); before signing in, the
browser's language, or English. `<html lang>` follows it.

The text lives in `client/src/i18n/messages/en.js` and `es.js`, one key per
message. Components read it with `useI18n()`:

- `t("nav.learn")`, and `t("base.note", { base, learning })` for placeholders
  written `{name}`. Numbers in placeholders are written the locale's way.
- Counts use plural forms, picked with `Intl.PluralRules`:
  `{ one: "{count} day", other: "{count} days" }`.
- `rich(key, { email: <strong>…</strong> })` when a placeholder is an element.
- `languageName("fr")`: "French" or "Francés", from `Intl.DisplayNames`;
  `languageName("fr", { inSentence: true })` keeps the language's own case for
  the middle of a sentence ("palabras de francés").
- Dates go through `Intl.DateTimeFormat(locale)`, so they read "3 dic 2026"
  in Spanish.

To add text, add its key to both files: a test fails when a key, a
placeholder or a plural form is missing in one of them. Without a provider
(most component tests) the interface is in English. Every page is translated.
Content titles come from the API in the learner's base language: levels, units
and lessons from `curriculum.js`, flashcard topics from `categories.name` and
`name_es`. Only the emails are still in English.

Badge names and descriptions are in the dictionaries by the server's badge id
(`badge.on-fire.name`); a test fails when the English text differs from
`server/src/services/badgeService.js`, and a badge the dictionaries don't know
keeps the server's text. Avatars are `avatar.<id>`.

**Server messages.** Every message the API sends is in
`server/src/config/messages.js`, by code, and every answer that carries one
is `{ code, message }`, plus `params` when the text has placeholders
(`{ code: "iris_message_too_long", message: "…up to 500 characters", params:
{ max: 500 } }`). Controllers answer with `apiMessage("login_failed")`, and
validators name the code: `.withMessage("email_required")`. The English text
is the message; in Spanish the client shows its own text for the code, from
`client/src/i18n/messages/api-es.js`. Pages show them with `errorText(err,
fallback)` for a failed request and `serverText(data)` for a confirmation;
`fallback` covers a request with no answer. A server test fails when the code
uses a code `messages.js` doesn't have, and a client test fails when
`api-es.js` misses a code or a placeholder.

## Deployment

Render runs one web service that serves both the built React app and the API
(same origin, so the session cookie stays first-party). Every push to `main`,
once **all** of its GitHub checks pass (Render's "After CI Checks Pass"):

1. builds the client (`vite build`) and installs the server,
2. runs `npm run migrate` (pending migrations only), then `npm start`,
3. switches traffic once `GET /api/health` responds.

Render waits for every check on the commit, not only the three CI jobs: a
failed Dependabot run blocks the deploy too, and then it has to be started
by hand (Manual Deploy → Deploy latest commit).

**Why the app isn't hosted apart from the API.** Putting the React app on
another host (Vercel was considered on 2026-12-05) would move it to another
domain, and the session cookie would become a third-party cookie: Safari,
Firefox and Brave block those, and a `SameSite=Lax` cookie isn't sent on
cross-site requests at all, so signing in would stop working. A proxy in
front (Vercel rewrites of `/api` to Render) would keep one origin, but every
API call would take one more hop and the API would still sleep. One service
keeps the cookie first-party with no CORS.

**Keeping it awake.** Render's free plan stops the service after 15 minutes
without traffic, and the next visit waits up to a minute. An uptime monitor
(e.g. UptimeRobot) that requests `GET /api/health` every 5 minutes keeps it
running; that route is answered before the rate limiter. Render's 750 free
hours a month cover one service running all month.

**Lighthouse** on production (`/login`, 2026-12-05):

| | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Phone | 98 (LCP 2.0 s) | 100 | 96 | 92 |
| Desktop | 100 (LCP 0.5 s) | 100 | 96 | 92 |

Best practices and SEO lost points for a 401 in the console (the app asked
"who am I?" with `/api/auth/me`; it now uses `/api/auth/session`, which
answers `user: null`) and a `rel=canonical` that pointed every page at the
home page (removed). CI runs Lighthouse on every pull request too.

The database is **TiDB Cloud Starter** (MySQL-compatible, AWS us-west-2, the
same region as the Render service), reached over verified TLS with
`DB_SSL=true`. It moved there from Aiven MySQL on 2026-11-30. TiDB is MySQL
8.0-compatible, with two things to keep in mind when writing migrations:

- **One change per `ALTER TABLE`** when a column is changed or added and
  indexed: TiDB refuses to do both in the same statement.
- **JSON** values keep their data but may come back with the keys in another
  order, so code must read them by key, never compare them as text.

To move the data again (or to restore a backup), `mysqldump` the source and
load the file with `mysql2` (`multipleStatements: true`); the Homebrew `mysql`
client can't log in to TiDB, because it lacks the `mysql_native_password`
plugin. Then compare the row counts of every table.

## Checking email delivery

From 2026-11-14 to 2026-11-21 no password reset email left production
(Render blocked the SMTP port), and nobody noticed: forgot-password answers
before sending, so the error was only in the log. Now a broken email setup
shows up the same day:

- **At startup** the server checks the SMTP login and connection
  (`verifyMailer`). If it fails, the log says `Email is not working: …`; the
  server keeps running.
- **Every email that fails to send** is logged once as
  `Email failed to send (<type>): <reason>`, where the type is
  `password_reset`, `password_changed`, `signup_confirmation` or
  `signup_attempt`. Email addresses, links and tokens are taken out of the
  reason first (`redact` in `services/errorReporter.js`).
- **With `SENTRY_DSN`** each of those is also sent to Sentry, tagged
  `email_type` and grouped per type, so every type is one issue. There's no
  Sentry SDK: the event holds only the type, the error's name, its
  redacted text and nodemailer's code, command and response code. Never the
  address, the link or the request.

Where to look when someone says an email didn't arrive:

1. **Sentry** → Issues: "Email failed to send", filtered by `email_type`.
   Set up the alert once, in Alerts → Create alert → Issues: when a new
   issue is created, and when an issue is seen more than 5 times in an hour,
   notify by email (or the Sentry app).
2. **Render** → glossia-v2 → Logs: search `Email failed to send` or
   `Email is not working`.
3. **Brevo** → Transactional → Logs: whether Brevo accepted, delivered,
   bounced or blocked each email. Brevo has no built-in alert for these, so
   an email that Brevo accepts and then bounces or blocks only shows up here.
   Addresses that hard bounce are blocklisted automatically; see them in
   Settings → Transactional emails → Blocked or Unsubscribed contacts.

To try the alert: on a test deploy, set a wrong `SMTP_PORT`, ask for a
password reset, and the alert should arrive within minutes; put the port
back and the failures stop.

## Author

Built by [Jesus Figueroa](https://jfigueroa.dev) · [GitHub](https://github.com/JKs162426)
