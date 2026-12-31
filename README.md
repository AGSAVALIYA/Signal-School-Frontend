# Signal School — web app (v1)

React 19 + MUI 9 + Vite PWA for teachers and school offices of schools that teach under-privileged children. Works on
cheap phones, takes attendance offline, and speaks English / हिंदी / मराठी / ગુજરાતી. The API is in
**Signal-School-Backend**, which also holds the full documentation (`docs/`: user stories, user guide, architecture,
API, security, testing strategy, deployment).

| Attendance — one tap per child                                                                                 | Teacher home in Marathi                                                                                | Login with language choice                                                               |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/phone-take-attendance.png" width="240" alt="Attendance sheet with P, A, L buttons"> | <img src="docs/screenshots/phone-teacher-today-marathi.png" width="240" alt="Teacher home in Marathi"> | <img src="docs/screenshots/phone-login.png" width="240" alt="Login with four languages"> |

| Principal's day                                                                                                                    | Child's profile                                                                                                                         | Today's attendance (phone)                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/desktop-dashboard.png" width="360" alt="Today: a greeting that says what is missing, the school in six numbers, and a table of the classes"> | <img src="docs/screenshots/desktop-student-profile.png" width="360" alt="A child's page: this month's calendar beside the year's attendance and marks"> | <img src="docs/screenshots/phone-attendance-today.png" width="200" alt="Attendance of every class on a phone, one line each"> |

| The month of a class: how many came, holidays, forgotten days                                                                                | Prepare the new school year                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/phone-class-calendar.png" width="240" alt="Calendar of a class with the number of children who came on each day"> | <img src="docs/screenshots/desktop-new-year-wizard.png" width="360" alt="New academic year in four steps"> |

| Children as a table | Attendance register of a month | Results of a class | Search finds everything |
| --- | --- | --- | --- |
| <img src="docs/screenshots/desktop-students.png" width="230" alt="Table of the children with photo, GR number, class, roll number and parent"> | <img src="docs/screenshots/desktop-register.png" width="230" alt="Attendance register: children by days with totals"> | <img src="docs/screenshots/desktop-results.png" width="230" alt="Results of a class: every child with every subject, total, percent and attendance"> | <img src="docs/screenshots/desktop-search.png" width="230" alt="Search with a child, its health tab and pages"> |

### One design, everybody's colours

The app follows **Material 3 Expressive**: a greeting with the one thing to do now, big friendly words, joined rounded pieces, lists
that are real tables on a computer, and dialogs and pages that grow out of the button that was tapped. The school chooses **one colour** under School settings → Colours, with a tap, a
slider, or taken from its logo; the app works out every other shade so that all texts stay readable. Each person can have
their own under **Me → My colours**, and switch on **Easier to read** for darker letters and thicker lines. There is no dark
look (phones are used outdoors, and printouts must match the screen).

<img src="docs/screenshots/looks.png" alt="The teacher home screen in six colours: deep blue, teal, green, orange, purple, and easier to read">

**The whole system explained**, for teachers, office and principals, with flows and an index: [`docs/Signal-School-Guide.pdf`](docs/Signal-School-Guide.pdf).

More in [`docs/screenshots/`](docs/screenshots) (refresh with `npm run screenshots` against `npm run db:seed -- --school-day`). New here, human or AI agent?
Read [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Run

```bash
cp .env.example .env      # VITE_API_URL is optional; dev proxies /api and /files to localhost:3000
npm ci
npm run dev               # http://localhost:5173 (start Signal-School-Backend first)
```

On a phone it installs like an app with one tap (**Install** on the start page or under **Me**): own icon, full screen, works
without internet, and new versions arrive by themselves. There is no Play Store app and none is needed.

Demo logins come from the backend seed (`npm run db:seed`, a two-school Signal Shala with three years of data):
`owner@demo.test`, `principal@demo.test`, `clerk@demo.test`, `sunita@demo.test` (teacher) / `password123`.

## Checks

```bash
npm run check             # lint, unit tests, audit and build in one go; there is no CI server, so run it before pushing
npm run lint              # ESLint 9 (flat config) incl. "no untranslated text in JSX"
npm test                  # Vitest: locale parity, look contrast, offline queue, components, utils
npm run build
npx playwright test       # end-to-end at phone (360 px) and desktop width; needs the API running with seed data
npm run screenshots       # refresh docs/screenshots
node scripts/guide/build.mjs   # print docs/Signal-School-Guide.pdf again (pictures: scripts/guide/screenshots.mjs)
```

Manual testing by non-technical testers: [`manual-qa/`](manual-qa/README.md) has a PDF guide, the test cases in Excel
and files to upload. Run the API on its QA data (`npm run db:seed:qa`) for it.

## Deploy with Docker

`Dockerfile` builds the app and serves it with nginx (running as an unprivileged user on port 8080), which also
forwards `/api` and `/files` to the API (`API_UPSTREAM`, default `http://api:3000`), gzips, sets security headers and
caches hashed assets for a year. Rebuilds after a code change reuse the dependency layer and npm's download cache. The
whole school (database, API, this app) starts with `npm run stack` in **Signal-School-Backend**, which clones
this repository; see its `docs/deployment.md`. Behind Cloudflare Tunnel (or another proxy) set `REAL_IP_HEADER` (e.g.
`CF-Connecting-IP`) and `REAL_IP_FROM` so rate limits see each visitor's IP; see `docker/nginx.conf.template`.

```bash
docker build -t signal-school-web .
docker run -p 8080:8080 --add-host=host.docker.internal:host-gateway -e API_UPSTREAM=http://host.docker.internal:3000 signal-school-web
```

## Deploy (Vercel)

`vercel.json` sets the Vite build (`npm run build` → `dist/`), single-page-app routing and security headers. Set
`VITE_API_URL` (e.g. `https://api.example.org`) in the Vercel project's environment variables, and add the deployed web
origin to the API's `CORS_ORIGINS`. Any static host works the same way; see the API repo's `docs/deployment.md` for nginx.

## Structure

```
src/
  api/        client.js (axios, token refresh, error normalisation) · hooks.js (useGet / useSend) · session.js (shared across tabs)
  app/        AuthContext, YearContext, AppLayout (bar above, phone bottom tabs), SideMenu, MoreSheet, SchoolName, nav.js (the menu),
              places.js + search/ (what the search finds and how), routes.jsx (lazy, permission-filtered), ErrorBoundary
  theme/      look.js (what a look is) · colours.js (all shades from one colour) · theme.jsx (MUI theme) · LookContext (useLook) · shapes.js · icons.jsx
  i18n/       index.js + locales/{en,hi,mr,gu}.json   ← every visible string lives here
  shared/     components/ (cards, pieces, DataTable, Segments, ui, fields, PhotoPicker, SectionSelect…) · motion/ · hooks/ · utils/ (format, permissions)
  features/   one folder per area: today, attendance (+ calendar of a class, offline queue), students (+ leaving certificate), diary, syllabus,
              marks, health, classes, staff, years (new-year wizard, children without a class), holidays, school, dashboard, audit, profile, auth
e2e/          Playwright smoke tests and journeys
```

## Conventions

- **Data:** `useGet(url, params)` / `useSend(fn, { invalidate })`. Query keys include school + academic year, so switching either refetches automatically.
- **Academic year:** everyone works in the current one, so there is no picker. Another year is opened under Academic years or on
  a child's "Past years" tab: `useYear().setYear()` sets `X-Academic-Year` for this tab and visit, `YearBanner` says so and leads
  back. Past years render read-only (`useYear().readOnly`). The dates decide which year is current: a prepared year starts by
  itself, and the app has no button for it.
- **Permissions:** `can(role, 'perm')` in `shared/utils/permissions.js` mirrors the backend matrix (server stays the authority).
- **Text:** no literal UI strings. Add the key to `en.json` and the other three locales; `npm test` fails if any locale misses a key/placeholder or code uses an unknown key. Plurals use `_one` / `_other`. Use the words teachers use, not technical ones.
- **Layout:** MUI 9 — layout props go in `sx` (`<Stack sx={{ gap: 1 }}>`), Grid uses `size={{ xs: 12, md: 6 }}`, inputs use `slotProps`. Everything must work at 360 px wide with 44 px touch targets; wide tables scroll inside their card.
- **Errors:** the API returns `{ error: { code, fields } }`; codes map to `errors.*` / `fieldErrors.*` translations. Screens are wrapped in an error boundary.
- **Forms with server data:** `useDraft(source)` gives an editable copy that resets when the data refreshes.
- **Offline:** attendance saves to IndexedDB when offline (`features/attendance/offlineQueue.js`) and syncs on reconnect; temporary errors keep the item, refusals are shown to the user; logout clears it.
- **Design:** screens are built from `shared/components/` (`cards.jsx`, `pieces.jsx`, `DataTable` for lists on a computer), tabs and small choices from `Segments`; icons via `I` in `theme/icons.jsx`, colours via the palette; see AGENTS.md.
- **Printing:** register (landscape), report card and leaving certificate (`print-portrait`) use browser print, which renders Indic scripts correctly. The school's own card (`features/cards`) is printed to the edge of the page (`@page card`).

## Adding a feature

1. Create `src/features/<area>/<Page>.jsx`.
2. Register it in `app/routes.jsx` (with `perm`) and, if it needs a menu entry, in `NAV` in `app/nav.js`; list its tabs and settings in `app/places.js`, so that the search finds them.
3. Add strings to all four locale files.
4. Add the route for the relevant roles to `e2e/smoke.spec.js`.
