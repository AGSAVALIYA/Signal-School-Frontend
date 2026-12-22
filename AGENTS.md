# AGENTS.md — working in Signal-School-Frontend

Brief for anyone (human or AI coding agent) changing this repository. Product, API and architecture docs live in the
sibling repo **Signal-School-Backend** (`docs/`, `AGENTS.md`).

## What this is

The web app (installable PWA) for Signal School. Users are mostly **non-technical teachers on cheap Android phones with
patchy internet**, reading Marathi, Hindi, Gujarati or English. Every decision favours: few taps, big targets, plain
words, never losing data. Stack: React 19, MUI 9, React Router 7, TanStack Query 5, react-hook-form + zod, i18next,
Vite 8 + vite-plugin-pwa, Vitest, Playwright.

## Commands

```bash
npm ci
npm run dev            # http://localhost:5173 — proxies /api and /files to the API on :3000 (start it first)
npm run lint           # ESLint 9 flat config, incl. i18next/no-literal-string
npm test               # Vitest unit tests (locale parity, offline queue, components, utils)
npm run build          # production build + service worker
npx playwright test    # e2e at 360×740 and 1280×800; needs the API running with `npm run db:seed` data and LOGIN_RATE_LIMIT=1000
PWA_URL=http://localhost:4173 npx playwright test e2e/offline.spec.js   # offline start; needs `npm run build && npm run preview`
npm run screenshots    # refresh docs/screenshots (same requirement)
npm run icons          # regenerate src/theme/icons/<look>.js after editing scripts/icons.mjs
E2E_BASE_URL=http://localhost:18080 npx playwright test  # e2e against the Docker stack (`npm run stack -- demo` in the API repo)
docker build -t signal-school-web .                      # nginx image (docker/nginx.conf.template)
```

Demo logins (password `password123`): `owner@demo.test`, `principal@demo.test`, `clerk@demo.test`, `sunita@demo.test`
(teacher, Std 1 A), `rahul@demo.test`.

## Map

| Path                                  | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/api/`                            | `client.js` (axios, token refresh, errors → `{ code, fields }`), `hooks.js` (`useGet`, `useGetPages`, `useSend`), `queryClient.js` (network rules, `invalidate`), `session.js` (shared across tabs)                                                                                                                                                                                                                                                                                             |
| `src/app/`                            | `App.jsx`, `routes.jsx` (lazy + `perm`), `AppLayout.jsx` (`NAV`, side menu, phone bottom tabs; "More" sheet for the office), `AuthContext`, `YearContext`, `YearBanner`, `ErrorBoundary`                                                                                                                                                                                                                                                                                                        |
| `src/theme/`                          | School looks: `looks.js` (tokens per look), `build.jsx` (MUI theme from a look), `LookContext.jsx` (`useLook`, `useIcons`), `fonts.js`, `icons/<look>.js` (generated)                                                                                                                                                                                                                                                                                                                           |
| `src/features/<area>/`                | One folder per screen area (today, attendance, students, diary, syllabus, marks, health, classes, staff, years, holidays, school, dashboard, audit, profile, auth)                                                                                                                                                                                                                                                                                                                              |
| `src/shared/`                         | `components/` (register = the lines, sections and the blue block every screen is made of; ui, fields, AppDialog, LongList, SaveButton, DatePill, MonthCalendar, InstallCard, PhotoPicker, SectionSelect, ContactButtons), `hooks/` (useNotify/useAction, useConfirm, useDraft, useUnsaved, useToday, useHint, useInstall, useTextSize…), `motion/` (pages and dialogs that open out of the tapped button), `utils/` (format, permissions)                                                       |
| `src/i18n/locales/{en,hi,mr,gu}.json` | Every visible string                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `e2e/`                                | Playwright: `smoke` (all pages × roles, journeys), `students` and `setup` (office and principal journeys), `years` (new year by itself, discard, children without a class, admission for next year), `calendar` (month of a class and a child, forgotten days, first-login link), `network` (lost answers, slow and broken connections), `offline` (installed app without internet), `a11y` (axe WCAG 2.1 AA scan of every screen), `motion` (movement, install button), `looks`, `screenshots` |
| `manual-qa/`                          | Hand-testing pack for non-technical testers (PDF guide, Excel test cases, upload files). Built by `scripts/manual-qa/`; names the API's QA seed data (`npm run db:seed:qa`, its `scripts/demo/qa.js`). When a screen, label or flow changes, update the test cases and rebuild                                                                                                                                                                                                                  |

## Invariants — do not break

1. **No literal UI text.** Use `t('area.key')`; add the key to **all four** locale files with the same `{{placeholders}}`
   (plurals: `_one`/`_other`). `npm test` fails otherwise. Use the words teachers use; keep the same word for the same
   thing across a language (e.g. Hindi "उपस्थिति", "सहेजें"; Marathi "हजेरी", "जतन करा"; Gujarati "હાજરી", "સાચવો").
2. **MUI 9 APIs:** layout props go in `sx` (`<Stack sx={{ gap: 1, alignItems: 'center' }}>`, `<Typography sx={{ color: 'text.secondary' }}>`);
   `Grid size={{ xs: 12, md: 6 }}`; inputs use `slotProps={{ input, htmlInput, inputLabel }}`. Old props are silently ignored.
3. **Phones first:** must work at 360 px with no sideways page scroll (e2e checks it), touch targets ≥ 44 px, and at 130% text size.
   Wide tables either get a stacked phone layout (see Marks) or scroll inside a `role="region"` with `tabIndex={0}`.
   **Accessible:** `a11y.spec.js` must stay at zero violations — label progress bars and icon buttons, keep contrast ≥ 4.5:1,
   never put non-`li` children in a `<List>` (use `component="div"`/`"nav"` for lists of buttons).
4. **Server is the authority.** `can(role, perm)` only hides UI; keep `shared/utils/permissions.js` in sync with the API's matrix.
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
   for the tab in `sheetDraft.js` (ids and P/A/L only).
9. **Children's data:** never log it, never send it to third parties; WhatsApp/call links only open the user's own apps.
10. **Typed work is never lost.** Edit server data through `useDraft`, call `useUnsaved(changed)` on screens with a form or
    grid, and put forms in `AppDialog` (`unsaved` when something was typed), not MUI's `Dialog`: a tap beside it, the
    phone's back button or a background refresh would throw the text away.
11. **Looks (themes):** never import from `@mui/icons-material` in screens; use `const I = useIcons(); <I.attendance />`
    (meanings listed in `scripts/icons.mjs`; add one there for every look, then `npm run icons`). Colours come from the
    palette (`primary.main`, `success.main`…), never hex values in screens. A new look goes in `looks.js` (and its id in
    the API's `src/modules/schools/themes.js`), must pass `looks.test.js` (contrast) and `e2e/looks.spec.js`. No dark looks.
12. **Screens look like the school's paper register.** Build them from `shared/components/register.jsx`: `Section` with `Rows` of
    `Row` (thin lines from edge to edge), `Facts` for label and value, `Figure` for a number that matters, `SignalBar` for a
    day's attendance, `BottomBar` for the buttons of a long form. No cards, chips, shadows or small number tiles (ESLint
    refuses `Card`, `Chip`, `Paper`).
    - **One strong thing per screen:** the blue `Now` block, or one filled button, for what to do now. The rest is a row,
      outlined or plain text. What waits is amber and comes first; `error` red only for absent and mistakes.
    - **Whole words:** "16 of 17 came", not "16 · P". Facts are joined with a comma, never with "·" or "|". No ALL CAPS.
      A repeated fact (the class in a list of one class) is left out. Colour always has a word or a number beside it.
    - A tap on a row opens it; pencil and bin stand at the end of a row. What deletes or ends something is at the bottom of its
      own page. No text that explains what the screen shows already: a longer explanation goes behind the "?" (`help`), or
      shows the first few times only (`useHint`).
13. **Movement** (`shared/motion/`) animates only `transform` and `opacity`, takes at most 0.3 s, never delays or swallows a
    tap, never loops, and is off with "remove animations". Pages opened by a tap and `AppDialog` get it by themselves. Don't
    add an animation library, staggered lists or animated numbers that count up.

## Adding a screen (checklist)

- [ ] `src/features/<area>/<Page>.jsx`, route in `app/routes.jsx` with `perm`, menu entry in `NAV` if needed.
- [ ] `PageHeader`, then the pieces of `shared/components/register.jsx` (invariant 12) and `ui.jsx` (`PersonRow`, `EmptyState`, `Query`).
- [ ] Strings in en/hi/mr/gu.
- [ ] Add the path for the relevant roles to `PAGES` in `e2e/smoke.spec.js` and `e2e/a11y.spec.js`; add a journey test if it has a task flow.
- [ ] `npm run lint && npm test && npm run build`, and e2e against a seeded API.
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
- `useIcons()` works outside a `LookProvider` (blank icons), so component tests need no theme wrapper.
- The look is cached per device (`localStorage['ss.look']`) and replaced by the school's look from `/me` after login.
- Lists opened all day (attendance sheet, students, subjects) are plain elements styled by `LongList`, with `t` passed to the
  rows: MUI components in 50 rows took half a second on a cheap phone. Other lists use MUI as usual.
- New versions of the app take over by themselves when nobody is in the middle of something (`UpdatePrompt.jsx`); unsaved
  work is known through `useUnsaved` and `AppDialog`, one more reason to use them.
- Lists with one input per child (attendance, marks, rollover) use memoised rows with stable callbacks
  (`useCallback`, functional `setState`); keep it that way or a tap re-renders the whole class.
- Only English is bundled; other locales load on demand (`src/i18n/index.js`). To read another language's text in code
  (e.g. a WhatsApp message in the guardian's language) call `loadLanguage(lng)` first.
- List avatars use `thumbUrl` (160 px) with `loading: 'lazy'`; `photoUrl` is the full photo, only for profile pages.
- `Intl.Segmenter` is used for initials (Indic grapheme clusters); there is a code-point fallback.
- Playwright uses the preinstalled Chromium at `/opt/pw-browsers/chromium` when present (see `playwright.config.js`).
