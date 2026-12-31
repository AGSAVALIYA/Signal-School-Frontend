# AGENTS.md — working in Signal-School-Frontend

Brief for anyone (human or AI coding agent) changing this repository. Product, API and architecture docs live in the
sibling repo **Signal-School-Backend** (`docs/`, `AGENTS.md`).

## What this is

The web app (installable PWA) for Signal School. Users are mostly **non-technical teachers on cheap Android phones with
patchy internet**, reading Marathi, Hindi, Gujarati or English. Every decision favours: few taps, big targets, plain
words, never losing data. Stack: React 19, MUI 9, React Router 8, TanStack Query 5, react-hook-form + zod, i18next,
Vite 8, Vitest, Playwright. The offline worker is our own (`src/worker/`).

## Commands

```bash
npm ci
npm run dev            # http://localhost:5173 — proxies /api and /files to the API on :3000 (start it first)
npm run check          # lint, unit tests, audit and build: run it before pushing, there is no CI
npm run lint           # ESLint 10 flat config, incl. i18next/no-literal-string and a key for every list element
npm test               # Vitest unit tests (locale parity, offline queue, components, utils)
npm run build          # production build + offline worker (src/worker/)
npx playwright test    # e2e at 360×740 and 1280×800; needs the API running with `npm run db:seed` data and LOGIN_RATE_LIMIT=1000
PWA_URL=http://localhost:4173 npx playwright test e2e/offline.spec.js   # offline start; needs `npm run build && npm run preview`
npm run screenshots    # refresh docs/screenshots (same requirement)
E2E_BASE_URL=http://localhost:18080 npx playwright test  # e2e against the Docker stack (`npm run stack -- demo` in the API repo)
docker build -t signal-school-web .                      # nginx image (docker/nginx.conf.template)
```

Demo logins (password `password123`): `owner@demo.test`, `principal@demo.test`, `clerk@demo.test`, `sunita@demo.test`
(teacher, Std 1 A), `rahul@demo.test`.

## Map

| Path                                  | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/api/`                            | `client.js` (axios, token refresh, errors → `{ code, fields }`), `hooks.js` (`useGet`, `useGetPages`, `useSend`), `queryClient.js` (network rules, `invalidate`), `session.js` (shared across tabs)                                                                                                                                                                                                                                                                                             |
| `src/app/`                            | `App.jsx`, `routes.jsx` (lazy + `perm`), `nav.js` (the pages of the menu, what "New" offers), `places.js` (what the search finds), `AppLayout.jsx` (bar above, phone bottom tabs), `SideMenu`, `MoreSheet`, `SchoolName` (change of school), `AuthContext`, `YearContext`, `YearBanner`, `ErrorBoundary`                                                                                                                                                                                                                                                                                                        |
| `src/theme/` | Material You: `look.js` (what a look is, the usual one with its shades), `colours.js` (all shades from one colour; loaded only when a look is not the usual one), `theme.jsx` (the MUI theme), `LookContext.jsx` (`useLook`), `shapes.js`, `icons.js` (`I`) |
| `src/features/<area>/`                | One folder per screen area (today, attendance, students, diary, syllabus, marks, health, classes, staff, years, holidays, school, dashboard, audit, profile, auth)                                                                                                                                                                                                                                                                                                                              |
| `src/features/cards/` | The school's own printed report cards: `designs/` (every line of the five cards and where it stands on the paper, in percent of a page), `forms.js` (what they share), `FinalReport.jsx` (the whole year on one report), `pages/` (its pages as pictures), `CardPaper` (what is printed), `CardForm`, `CardsPage` (filling in). Never renumber lines: saved answers belong to them. Its words stay Marathi in every language |
| `src/shared/`                         | `components/` (cards = the coloured cards, tiles and shapes; pieces = the white rows, blocks and sections every screen is made of; Segments = tabs and small choices in one pill; FloatingButton, Shape; ui, fields, AppDialog, LongList, SaveButton, DatePill, MonthCalendar, InstallCard, PhotoPicker, SectionSelect), `hooks/` (useNotify/useAction, useConfirm, useDraft, useUnsaved, useToday, useHint, useInstall, useTextSize…), `motion/` (pages and dialogs that open out of the tapped button), `utils/` (format, permissions)                                                       |
| `src/i18n/locales/{en,hi,mr,gu}.json` | Every visible string                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `e2e/`                                | Playwright: `smoke` (all pages × roles, journeys), `students` and `setup` (office and principal journeys), `years` (new year by itself, discard, children without a class, admission for next year), `calendar` (month of a class and a child, forgotten days, first-login link), `network` (lost answers, slow and broken connections), `offline` (installed app without internet), `a11y` (axe WCAG 2.1 AA scan of every screen), `motion` (movement, install button), `slips` (double taps, pages that are gone, a look at another child), `looks`, `screenshots` |
| `manual-qa/`                          | Hand-testing pack for non-technical testers (PDF guide, Excel test cases, upload files). Built by `scripts/manual-qa/`; names the API's QA seed data (`npm run db:seed:qa`, its `scripts/demo/qa.js`). When a screen, label or flow changes, update the test cases and rebuild                                                                                                                                                                                                                  |
| `public/`, `shared/components/Logo.jsx`| The logos of Signal Shala and of the parent organisation, Samarth Bharat Vyaspeeth, in English and Marathi, from their original artwork. Never write a file name of a logo in a page: use `SchoolLogo`, `ParentLogo`, `SchoolMark` or `Letterhead` |
| `scripts/guide/`                      | The guide for explaining the system, `docs/Signal-School-Guide.pdf`: content in `pages.mjs`, pictures by `screenshots.mjs` (needs a fresh `npm run db:seed -- --school-day`), printed by `build.mjs`, which refuses a page that overflows. When a flow changes, change its page                                                                                                                                                                                                                 |

## Invariants — do not break

0. **Schools use this with real data, and every push to `main` reaches them as an update.** Phones may still hold attendance taken offline, drafts
   and settings saved by the version before: read the old form too, or move it, and never clear it.
1. **No literal UI text.** Use `t('area.key')`; add the key to **all four** locale files with the same `{{placeholders}}`
   (plurals: `_one`/`_other`). `npm test` fails otherwise. Use the words teachers use; keep the same word for the same
   thing across a language (e.g. Hindi "उपस्थिति", "सहेजें"; Marathi "हजेरी", "जतन करा"; Gujarati "હાજરી", "સાચવો").
2. **MUI 9 APIs:** layout props go in `sx` (`<Stack sx={{ gap: 1, alignItems: 'center' }}>`, `<Typography sx={{ color: 'text.secondary' }}>`);
   `Grid size={{ xs: 12, md: 6 }}`; inputs use `slotProps={{ input, htmlInput, inputLabel }}`. Old props are silently ignored.
3. **Phones first:** must work at 360 px with no sideways page scroll (e2e checks it), touch targets ≥ 44 px, and at 130% text size.
   Wide tables either get a stacked phone layout (see Marks) or scroll inside a `role="region"` with `tabIndex={0}`.
   **Accessible:** `a11y.spec.js` must stay at zero violations — label progress bars and icon buttons, keep contrast ≥ 4.5:1,
   never put non-`li` children in a `<List>` (use `component="div"`/`"nav"` for lists of buttons).
4. **Server is the authority.** `can(access, perm)` with `access` from `useAuth()` only hides UI; never ask for the role's name, as a trust changes roles and adds its own; keep `shared/utils/permissions.js` in sync with the API's matrix.
5. **Errors:** show `t('errors.' + err.code)` (via `useAction`/`useNotify`/`ErrorState`), keep the user's input, map field errors with `applyServerErrors`.
6. **Data:** fetch with `useGet(url, params)`; mutate with `useSend(fn, { invalidate: ['/prefix'] })`. Query keys include school and year.
   Lists that can grow use `useGetPages` with `<ShowMore>` and show how many there are (`meta.total`): the API returns at
   most 100 rows, so a list read with `useGet` ends there without a word.
7. **Past years are read-only:** hide write actions when `useYear().readOnly`. Everyone works in the current year, so there is
   no year picker: another year is opened under Academic years or a child's Past years tab, and `YearBanner` leads back.
   The server decides from the dates which year is current; the app has no button to start or close one. What a screen does
   between two years comes from `useYear().phase` (`before`, `running`, `over`) and `<YearPhase />`. A form for the next year
   sends its requests with `{ year }` (see `AdmissionYear.jsx`) instead of opening that year.
8. **Offline attendance** goes through `features/attendance/offlineQueue.js`: temporary errors keep the item, refusals are
   shown, each user sees and sends only their own items, and logout clears that user's. Marks tapped but not saved are kept
   for the tab with `shared/utils/kept.js` (ids and values only, never names). What today's numbers are on this phone (a sheet that
   still waits, a copy from yesterday) is worked out in `features/attendance/schoolDay.js`.
9. **Children's data:** never log it, never send it to third parties. The app writes to nobody: it is for teachers, not for messages to
   families. Their numbers are shown on the child's page only (Details).
10. **Typed work is never lost.** Edit server data through `useDraft`, call `useUnsaved(changed)` on screens with a form or
    grid, and put forms in `AppDialog` (`unsaved` when something was typed), not MUI's `Dialog`: a tap beside it, the
    phone's back button or a background refresh would throw the text away. Its "Cancel" is `<DialogCancel />`.
    A create that cannot be undone sends the same `Idempotency-Key` while its form holds the same text (`keyring()` in `api/once.js`).
    Numbers are typed in text boxes and read with `typedNumber()`: Indian digits and a comma count, letters are refused.
11. **Material 3 Expressive, colours from one colour.** A look is `{ color, tone, strong }`, chosen for the school (School settings →
    Colours) or by a person (Me → My colours). Every shade is worked out from it, so screens never hold hex values: use the
    palette (`primary.main`, `success.main`…) or `theme.md.*` (`primaryContainer`, `surfaceHigh`…). `look.test.js` checks the
    contrast of all colours, `e2e/looks.spec.js` the screens. Icons: `I.attendance` from `src/theme/icons.jsx`, by meaning. No dark look:
    phones are used outdoors.
12. **Build screens from `shared/components/`:** `Greeting` with its `Action` pills on top of a start page, `Figures` of `Figure` for
    numbers that matter (each opens the screen behind it), `Section` with joined `Rows` of `Row`, `Blocks` of `Block` for bigger
    things, `Facts` for label and value, `SignalBar` for a day's attendance, `BottomBar` for the buttons of a long form.
    - **A list is a table on a computer** (`DataTable`; `useDesktop()` decides) and rows on a phone. Every table has a coloured header and
      a line between all rows **and** all columns; `TableBox` is the frame of tables written with MUI (marks, register).
    - **Joined pieces are round where the group ends and nearly square where two meet**, with 3 px between them: `Segments`, `Rows`,
      `Blocks`, menus and dropdowns do this by themselves.
    - **Fields:** the name above, bold, with a red star when needed; no line around the box. On white (dialogs, tables, blocks) the box is
      a step darker through `--field`. A button beside a field gets `sx={BESIDE}`. A filter beside a search is a `className="pill"`.
    - **One strong thing per screen:** the filled `Action` of the greeting or the `HeroButton` of a `Hero`; other buttons are `tonal` or `text`.
    - **Shapes and colours say something.** A `Badge` holds a number, a tick, a step or an icon. The large shapes (`BigShapes`) belong to the
      greeting and the login alone, behind their own letters. Cards take the school's colour and its companion (`tertiary`). Green
      is done, amber waits (and comes first), red only for absent and mistakes.
    - **Whole words:** "16 of 17 came", not "16 · P". Facts are joined with a comma. No ALL CAPS. A repeated fact (the class in
      a list of one class) is left out. Colour always has a word or a number beside it.
    - A tap on a row opens it; pencil and bin stand at the end of a row. What deletes or ends something is at the bottom of its
      own page. A longer explanation goes behind the "?" (`help`), or shows the first few times only (`useHint`).
    - **Pointing and pressing:** everything that can be tapped gets `layer` (theme.jsx; MUI's buttons have it): a thin veil of its own letters'
      colour, so it shows on every background. Never set a hover colour by hand. A button keeps its shape when pressed (`press`): it
      gives way a little and a circle spreads from the finger. Corners that change use `SPRING.corner`, which does not bounce.
    - Headings and big numbers are in `ROUNDED` (`src/theme/rounded.woff2`, 11 KB, Latin letters only).
13. **Movement** (`shared/motion/`) uses the springs in `springs.js`, animates only `transform` and `opacity` (and the corners of a
    surface that grows out of a button, worked out so that they never look stretched), never delays or
    swallows a tap, never loops (loading excepted), and is off with "remove animations". Pages opened by a tap, `AppDialog`, menus and
    `Segments` move by themselves; a new screen needs no code for it. Measure on a slowed-down phone before adding more.

## Adding a screen (checklist)

- [ ] `src/features/<area>/<Page>.jsx`, route in `app/routes.jsx` with `perm`, menu entry in `app/nav.js` if needed (with its
      `nav.hints.<key>`), and its tabs, settings and actions in `app/places.js`, so that the search finds them.
- [ ] `PageHeader`, then the pieces of `shared/components/pieces.jsx` (invariant 12) and `ui.jsx` (`PersonRow`, `EmptyState`, `Query`).
- [ ] Strings in en/hi/mr/gu.
- [ ] Add the path for the relevant roles to `PAGES` in `e2e/smoke.spec.js` and `e2e/a11y.spec.js`; add a journey test if it has a task flow.
- [ ] `npm run check`, and e2e on phone and desktop size against a freshly seeded API.
- [ ] `CHANGELOG.md` entry; update screenshots if the screen is in the README.

## Gotchas

- "Today" on a screen comes from `useToday()`: phones stay open over midnight, and the day changes with them.
- e2e tests that answer requests themselves (`page.route`) need `test.use({ serviceWorkers: 'block' })`, or the service
  worker answers first.
- `useDraft(source)` follows the server until the user edits, then keeps the edits through any refetch; call `commit(saved)`
  after a save. Give the component a `key` when the draft is for another class, date or subject.
- The service worker caches some GET endpoints per user, school and year (see `vite.config.js`); logout deletes that cache.
- `navigator.onLine` is only a hint: phones report "online" without working internet. Requests are always tried and fail
  with `NETWORK`; don't disable a button because the phone says it is offline.
- Component tests wrap in `LookProvider`: the pieces read `theme.md`.
- The look and its shades are kept on the phone (`localStorage['ss.look']`) and replaced after login by the person's own look or
  the school's from `/me`. After a change to `colours.js`, `look.test.js` prints the new `DEFAULT_COLOURS`.
- In `sx` a number for `borderRadius` is multiplied by 16: write px.
- Lists opened all day (attendance sheet, students, subjects) are plain elements styled by `LongList`, with `t` passed to the
  rows: MUI components in 50 rows took half a second on a cheap phone. Other lists use MUI as usual.
- New versions of the app take over by themselves when nobody is in the middle of something (`UpdatePrompt.jsx`); unsaved
  work is known through `useUnsaved` and `AppDialog`, one more reason to use them.
- Lists with one input per child (attendance, marks, rollover) use memoised rows with stable callbacks
  (`useCallback`, functional `setState`); keep it that way or a tap re-renders the whole class.
- Only English is bundled; other locales load on demand (`src/i18n/index.js`).
- List avatars use `thumbUrl` (160 px) with `loading: 'lazy'`; `photoUrl` is the full photo, only for profile pages.
- `Intl.Segmenter` is used for initials (Indic grapheme clusters); there is a code-point fallback.
- Playwright uses the preinstalled Chromium at `/opt/pw-browsers/chromium` when present (see `playwright.config.js`).
