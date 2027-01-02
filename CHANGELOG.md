# Changelog

All notable changes to the Signal School web app. Format: [Keep a Changelog](https://keepachangelog.com/);
versions: [Semantic Versioning](https://semver.org/).

## Unreleased

- **Report cards for every class**: the school's own cards for Nursery and Junior KG, Std 1–4 and Std 5–7 as well, exactly as designed.
- **Final report** (अंतिम) beside the four terms: the whole year of a child on one report, with all comments in one table at the top, averages per section, attendance, marks, behaviour and remarks; printed for a child or a class.

- **Marking a topic as done asks for photos**: one to three, from the camera or the phone, for one or all classes at once. They are sent while the rest is filled in. A tap on a
  topic that is done shows them. "Mark all as taught" is gone, as every activity has photos of its own.
- **My work** (Me): everything a teacher did, with photos.
- Marathi: the two tabs of a staff member that were both called "काम" are now "काम" and "नोंदी".
- **Points of the monthly review** can be added, renamed, moved, removed and brought back by the trust owner (Teachers' work → a teacher → Change points).
- **Monthly review** in the report of a teacher: seven points with stars and a remark each, on screen, in the PDF and in Excel.
- **Teachers' work** (owner, principal): a report for each teacher with numbers, photos, stars and remarks that teachers never see; as PDF with all photos, and Excel.

- **Staff attendance**: when teachers and staff came and went, from the attendance machine. By day, week, month or person, with all punches in between, to print and as
  Excel (nginx also lets in machines that have no path in their address); adding the machine with the settings to type on it, and choosing once who is who. For owner and principal; a tick in **Roles**.

- Marks → Report card lists every class. One without the school's own card says so and leads to its card with marks, instead of missing in the list.

### Names, papers and comments

- **Details of a child** are changed on the page itself, all of them, also the empty ones; no window any more. A number that another child has says whose it is.
- **Name in other languages** for children, suggested on the phone; every list, the search and the printed card use it.
- **Documents**: photos and PDFs of a child's papers.
- **Attendance register, all classes**: under the lines of the school stands the whole register of each class, on the screen and on paper (a page for each class).
- **Comments** beside अ, ब, क on the printed card, made smaller until they fit.
- A page that loads for long says so and offers to try again. The report card no longer shows the box for the term before it knows which card it is.

### Aadhaar numbers

- All 12 digits instead of the last 4: checked while typing, shown as XXXX XXXX 1234, and whole for a minute on **Show** (office, principal, owner; a tick in **Roles**).

### Roles, and files for health check-ups

- **Name in other languages** of a role: one button, filled with suggestions, saved only on Save. **Project Head** and other roles for all schools; owners choose what
  their own role is called.
- **Teachers & staff → Roles and permissions** (trust owner): ticks for what principal, office and teacher may do, and roles of your own.
- Every screen shows what this person may do, not what the role usually may. A change arrives also on phones where the app stays open.
- **Add photo or PDF** in a health check-up: camera, gallery or a PDF, also later.

### The school's own report card (गुणपत्रिका)

- **Marks → Report card** for Senior KG and Std 8–10: अ, ब, क for every line and term, with one tap for all empty lines or the same as last term, and on to the next child.
- **Printed exactly as the school designed it**: its six pages are pictures, and name, photo, attendance, weight, height and grades are written over them, for one child or the
  whole class. The card with the marks stays beside it.

### Books

- **Every topic of the syllabus opens the textbook at its page.** A small book beside the topic; Back leads to the topic again.
- **A reader like a book of paper**: the page follows the finger and folds over, two pages beside each other on a computer. Also a tap at the edge, the arrow
  keys, a slider, or the number of the page, as it is printed in the book. Contents by month and topic, all pages small, zoom with two fingers.
- **Only what is read is loaded**: the pages around the open one, small on a phone, with more detail when somebody zooms. **Make available offline** gets the whole
  book. Pages are painted, not shown as pictures, and copies on the phone are locked.
- **Principals add a book from its PDF**, also one of hundreds of MB: the browser makes a picture of each page and sends it, and goes on after a lost connection.
- **Login names** for staff without a phone or email, and **non-teaching staff** in the list without a login.

### Syllabus by month

- **The syllabus follows the plan of the school: topics for every month.** At the top is the year, one box per month: green when all is taught, orange when
  topics are still open. Below are the topics of the month; a tap marks one as taught, another tap takes it back. The tick shows at once, also on slow internet.
- **Several classes in one room**: a topic that is planned for all of them stands there once. One tap counts for all, small buttons for single classes.
- **The principal sees every class in one table**: this month, what is open from earlier months, and the year.
- **The plan of a subject is changed by month**, for all classes that share it in one go.
- A new class can take over the subjects and the plan of another class, also in the new-year wizard. Today and the numbers of the school show this month.

### New logo, and the parent organisation

- **The new Signal Shala logo everywhere**: login, the bar at the top, report cards, leaving certificate, home screen and browser tab. In Marathi with
  Marathi letters. It is a drawing, so it stays sharp at any size. The two old logos are gone.
- **Samarth Bharat Vyaspeeth** stands beside it at the login, at the top of report cards and certificates, under Me and above All schools.
- A school without an own logo has the Signal Shala logo on report cards and certificates; before, there was none.

### Results of a class, and a year change without loose ends

- **Marks → Results**: every child with every subject, total, percent and attendance. Orange shows which marks are missing and leads to them. The principal
  sees all classes in one table, with the teacher to ask. To print on one page, or as Excel.
- **All report cards of a class in one go**, a page for each child, for a term or the **whole year** with both semesters side by side. Cards have a total.
- **Roll numbers for a whole class** with one button: for new children only, or everybody anew by name, girls first or boys first. A new year numbers its
  classes by itself.
- **The new-year wizard shows attendance and result** under every name, and says first when marks are still missing.
- **A guide to explain the whole system**: `docs/Signal-School-Guide.pdf`, 32 pages with an index, flows and pictures, from the school day of a child to the
  change of the academic year.

### Greeting, tables, search

- **Today greets**: a large card says who, the date and how things stand, and has the one thing to do now as a button. The principal
  sees the school in six coloured numbers below it; each opens the page behind it.
- **Lists are real tables on a computer** (children, staff, classes, attendance, activity log, follow-ups, holidays): a header that
  stays in sight, lines between all rows and all columns, a click anywhere on a row opens it. Children can be ordered by name, register number
  or class. Phones keep their rows.
- **"New"** at the top of the menu adds a child, a teacher, a holiday, a class … from every page. The menu can be made small. Somebody
  with several schools changes between them in the bar above. "More" on a phone says what is inside each page.
- **Search finds everything, from everywhere** (Ctrl K, or the magnifying glass on a phone): children, also those who left, teachers,
  classes, subjects, topics, holidays, pages, tabs inside pages and single settings, and goes to the very place. "asha health"
  opens Asha's health tab.
- **Attendance register for a day, a week, a month or any dates**, of one class or all, to see, print or download as Excel. The print
  of a month fits on one page: the last column was cut off and the last child stood on a second page.
- **Fields have their name above them** and no line around them; dropdowns are joined pieces with a tick at the chosen one. On a phone a dialog rests
  at the lower edge, under the thumb.
- **Pointing and pressing**: what can be tapped is tinted under the mouse on every background. A button keeps its shape when pressed (it
  used to turn square for a moment) and a circle spreads from the finger. What grows out of a button keeps its round corners.
- The login has a picture of what the app is for beside the form on a computer.
- An update of the app loads 340 KB on a phone instead of 500: the libraries are a file of their own, which stays the same.

### Lighter and newer

- The newest version of every library (React Router 8, i18next 27, ESLint 10, …), Node 26 and nginx 1.30 for the image.
- **The offline worker is our own** (`src/worker/`, 200 lines) instead of a generated one. Phones with the version before change over
  by themselves. Icons are a small file of the app. A build takes 1 second instead of 4, and installs a quarter of the packages.
- Buttons say the words that stand on them also to those who listen; on a computer the attendance buttons show only the word.

### Found by using the app as owner, principal, clerk and teacher

- **Nothing typed is lost by a slip.** "Cancel" asks like the back button does. A look at a child who may be the same keeps the
  form for the next "Add student". Marks and attendance that were not saved come back after a reload.
- **Attendance without internet also for a class that was not opened today**: with the children of its last sheet. Today and
  Attendance count what still waits on the phone, and never show yesterday's numbers as today's.
- **Says what is wrong where it is wrong**: a taken roll number with the name of the child, impossible dates, a year that overlaps
  the next one, a month outside the school year, a page that no longer exists (with a way back instead of "Try again").
- Numbers may be typed in Indian digits or with a comma. A letter in a marks box is refused instead of dropped.
- **Setting up a school**: "Choose the class teachers" is a step of its own, each step leads to the right class, and Today says
  later when a class has no class teacher or subjects. The box for the next class stays in sight.
- The school's own logo stands at the top left. A person or school saved again after a lost answer is there once.
- The activity log says dates, numbers and reasons in the reader's language.
- "Is this child already here?" no longer lists everybody with the same surname.
- A double tap on "Mark as taught" marks one topic. The colour slider follows quick arrow keys. After logging out, the next
  person begins at the first screen. The long note about missing internet is for teachers only.
- Bigger things to tap: calendar days, phone numbers, marks, the × of a subject; the camera no longer covers the child's face.
- Prints: the register keeps its lines and grey holidays; report cards name a parent or the approximate birth year when that is all
  the school knows.

### Material 3 Expressive, in everybody's own colours

- **New design for every screen**: bigger and rounder letters, white rows joined into groups on a softly tinted page. The
  login looks the same on a phone and on a computer.
- **Coloured cards that say how it stands**: a class whose attendance is missing in the school's colour with the number of children
  in a shape, green with a tick and "16 of 17 came" once it is taken; children and diary as two coloured tiles; the principal's
  day, the next topic, the steps of a new school and a child's attendance of the year in the same way. Shapes turn into their
  place, lines and bars fill up, and a card changes its corners under the finger. Lists, blocks and pills are round on their outside only; what touches a neighbour is straight.
- **Own colours instead of six fixed looks.** The school picks one colour (a tap, a slider, or taken from its logo or a photo)
  and how strong it shows; the app works out all other shades and keeps every text readable. Everybody can have their own under
  **Me → My colours**. "Easier to read" gives darker letters and thicker lines. A new colour spreads out from the finger.
- **Movement with springs**: a dialog grows out of the button that opened it and shrinks back into it, menus unfold, the coloured
  part of a tab slides to the next one, shapes turn while loading. Off with "remove animations".
- **Tabs and small choices are one pill** with a 48 px high target for each part, usable with the arrow keys.
- **Tables have lines between the columns** as well as between the rows, and the names stay in sight while scrolling sideways.
- Topics taught are one smooth line per subject, in the same shape as the line of a day's attendance; green when all are taught.
- "Add student" shrinks to its picture while the list is read.
- The number of meals is gone; Today shows how many children came and how many are absent.
- `npm run check` runs lint, tests, audit and build. The GitHub Actions workflow is removed.
- axios updated (two published security problems).

### For teachers: the child's studies first

- **WhatsApp, ready-made messages and call buttons are gone**, and with them the "Language for messages" of a child. A parent's
  number stands under Details on the child's page.
- **A child's page opens with "Studies"**: this month's calendar beside the school year so far, with the attendance, one line per
  subject with the result of every term, and the report card. Then Diary, Health, Details and Past years.
- Logins of new staff are handed over with "Copy message"; the link in it still fills in number and password.

### The school year runs by itself, and calendars everywhere

- **Nobody has to switch the academic year.** The principal prepares the new one any time in spring; it starts by itself on its
  first day and the old one closes. "Make current" and "Close" are gone. Today reminds the principal from 45 days before the end;
  between two years the app says so and asks nobody for attendance.
- **The wizard has 4 steps instead of 5**: subjects, chapters and teachers are taken over unless switched off. A prepared year can
  be discarded and prepared again.
- **Children without a class** in the new year are counted on Today and placed one by one; most move up by themselves.
- **Admission for next year**: as soon as it is prepared, the forms ask for which year the child (or the Excel file) is.
- **Marks of last year** can be entered for 30 days after the new year began; a line on Marks leads there.
- **The month of a class**: the date on the attendance sheet opens a calendar that shows how many came, forgotten days and
  holidays. One tap opens a day. Today and Attendance say which days were forgotten and by whom.
- **A child's calendar** says more about a tapped day and leads to that day's attendance.
- **First login with one tap**: the link in the office's message fills in number and password; the new password is typed once.
- **Teachers have all they need in five tabs** (Marks instead of More); their picture opens Me.
- Fixed: dates of another year could be chosen where nothing can be saved; the app kept yesterday's date when it stayed open
  over midnight; after the new year began, an open app went on showing the old one.

### Every screen rebuilt: like the school's paper register

- **Lines instead of boxes.** Lists, details and figures stand on a white page with thin lines from edge to edge, like in a
  register. No cards, pills or small number tiles; whole words ("16 of 17 came", "Not taken yet, Sunita Patil") instead of
  abbreviations and dots.
- **One blue block says what to do now**: the class whose attendance is missing, the next topic of a subject, the next step of
  setting up a school. What waits is amber and comes first.
- **Attendance as a traffic light**: a green, orange and red line per class with the number beside it. The principal's list
  names the teacher to ask.
- **Today** is the start page for everyone (it was called Dashboard for the office): meals to serve and children absent in big
  numbers, then one line per class.
- **A child's page** starts with this month's calendar. Who the guardian is comes from a list and is shown in every language.
  Fewer taps to a report card.
- **Students**: a teacher sees the own class first. **Syllabus**: own subjects first, other classes on request, "Mark as
  taught" for the next topic without searching it.
- **Classes**: a simple list; a class opens its own page for its teacher and subjects. What comes after the last class level is
  chosen in the same box as for the others.
- All six looks follow the same style.
- Fixed: after deleting something the app could stay on the page of what is gone.
- Fixed: a language chosen on a weak connection was forgotten at the next start, the app started without internet in the
  language used before, and changing the password switched back to it.
- A new school without an academic year is told what to do first instead of seeing an error on every page.

### Calmer look, livelier movement

- **The default look is deep blue** on a plain light background. Red now means only "absent" or a mistake; the logo and the
  traffic-light stripe keep the school's colours. The other five looks stay.
- **Less on every screen**: no picture beside every title and number, no gradients, one filled button per screen, smaller
  number tiles, explanations behind the "?".
- **Attendance**: the date is one small button beside the class name, the explanation shows only the first three times, the
  numbers of present, absent and leave stay in sight while scrolling, and twice as many children fit on the first screen.
  The save button turns into a green tick with the result.
- **Movement**: a button opens into its page or dialog and Back folds it up again, P / A / L bounce under the finger, tabs
  fade. Everything takes less than 0.3 s, never holds up a tap, and is off on phones set to "remove animations".
- **Faster on cheap phones** (measured with a processor six times slower): going back to the list of children 0.73 → 0.28 s,
  opening the list 0.51 → 0.22 s, opening an attendance sheet 0.40 → 0.18 s.
- **Install with one tap**: a card on the start page and under Me puts the app on the phone (iPhones get the two steps in
  words). No Play Store needed.
- **Updates arrive by themselves** when the app is opened or after a break, never in the middle of unsaved work.
- **No academic year box in the top bar**: nobody needs it in daily work, and a wrong tap put the whole app into last year.
  The principal opens another year with "Open this year" under Academic years, everyone else on a child's Past years tab. A
  yellow line says which year is open and leads back; starting the app anew always starts in the current year.
- **Students** on a phone: search and class first, the other filters behind one button. **Marks**: the remark box opens on
  demand, so twice as many children fit. **Syllabus**: one line per subject, classes side by side on a computer.

### Reliability on bad networks and shared phones

- Attendance, marks, notes and forms that were typed but not saved are never thrown away: not by a refresh in the
  background, a failed request, a tap beside a dialog, the phone's back button or another date or year. Leaving asks first.
- Attendance saved without internet is shown again when the sheet is reopened (it came back as "everyone present"), and a
  sheet saved again while the first is being sent is no longer dropped.
- A dropped connection or starting the app offline no longer logs people out; screens that cannot load say so and offer to
  try again instead of waiting for ever.
- Logging out ends the session at once; closing the app right after the tap, or a phone with damaged storage, kept the
  person logged in.
- On a shared phone every teacher sees and sends only their own waiting attendance; stored answers are kept apart per
  user, school and year.
- Adding a child or importing a file again after the connection broke cannot create a child twice.

### Easier screens

- **First login** asks only for the new password, not for the temporary one again; every password box can be shown.
- **Import**: the file is checked at once, problems come first and name the box, long files show their progress, rows that
  failed stay listed, and a corrected file can be chosen whole again: children already in the class are left out.
- **Child's page**: one class note per day that can be continued, months chosen with arrows, height and weight checked for
  typing mistakes, leaving asks for a reason (printed on the certificate), re-admission keeps the old record, and a child
  who leaves at the end of the year shows until when.
- **Marks**: Enter goes to the next child, too high marks are shown at the box, and changing class asks before typed marks
  are lost.
- **Dashboard** starts with today: classes done, absent children, meals; numbers open the page behind them; a new school
  sees which setup step comes next.
- **Health follow-ups** (new page): every child who needs to see a doctor again, oldest first, with call and WhatsApp.
- **Holidays**: a vacation is entered with its first and last day and deleted as one entry.
- **Classes**: several subjects at once ("Marathi, Hindi, Maths"), names corrected in place, a class with children says
  why it cannot be deleted. **Activities**: members are found by search and class without losing earlier ticks.
- **Staff**: search, "Send on WhatsApp" for new passwords, the password box stays until it was shared, mistakes are shown at
  the box they belong to.
- **New academic year**: works class by class on a phone, single children only when needed, and says what is still missing.
- **All schools** (owner): cards with "Work in this school"; schools can be closed and opened again.
- **Syllabus**: filter by class; only the chapter being taught is unfolded; teachers see buttons only for their own subjects.
- Lists load page by page and say how many there are (the student list stopped at 100 children without a word).
- Photos can be taken with the camera or chosen from the gallery.

### Tests

- `e2e/students`, `e2e/setup`, `e2e/network` and `e2e/offline`; CI runs every browser test on phone and desktop size
  against the API's branch of the same name.

### Added

- **School looks (themes)**, chosen by the principal under School settings → Look and applied to everyone in the
  school: _Signal Shala_ (default, the school website's red and traffic-light colours, DM Sans / Radio Canada Big),
  _Blackboard_, _Notebook_, _Marigold_, _Calm teal_ (the previous look) and _Easy to read_ (high contrast, larger
  letters). Each has its own colours, fonts, shapes, surfaces and icon set; there is no dark look. "Try it" previews a
  look on the principal's screen only until it is saved. Contrast is checked by unit tests and every look passes the
  axe scan (`e2e/looks.spec.js`).
- "Class diary" right after saving attendance (same date); the note reaches every child who was not absent.
- Bottom tabs on phones for every role (the four daily screens plus "More" with large tiles); the side menu on wider
  screens is grouped into daily work, school setup and other.
- `manual-qa/`: a testing guide (PDF), 119 test cases for teachers, office, principal, owner, looks and phones (Excel
  with status, comments, a bug sheet and a summary) and files to upload, all matching the API's QA data
  (`npm run db:seed:qa`). Built from `scripts/manual-qa/`.

### Changed

- Redesigned for teachers: a greeting card with today's to-do on the teacher home, class cards with clear done /
  not-done state, stat cards with icons, children shown with their faces and call / WhatsApp buttons in one row,
  classes as cards instead of a table on the attendance overview, absent rows tinted on the attendance sheet with the
  counts staying visible while scrolling, a profile card on the child's page, settings cards on Me, a branded login
  screen, list skeletons while loading, an "add student" button within thumb reach on phones, and empty states that
  say what to do next.
- Icons, fonts and colours come from the look (`useIcons()`, palette), never hard-coded in screens.
- Attendance: P / A / L buttons per child instead of tap-to-cycle; counts as coloured chips (#3).
- Student list, attendance sheet and staff list show small photo thumbnails (`thumbUrl`, lazy-loaded) instead of
  downloading every full photo.
- Faster on cheap phones (measured with the CPU slowed 4×): one attendance tap 141 → 16 ms, one keystroke in marks
  188 → 17 ms, one change in the new-year wizard with 1,200 children 5.5 s → 0.14 s (memoised rows).
- First visit: 313 → 268 KB of script (gzip), because other languages and the form libraries load only when needed, and
  90 KB fewer fonts, because the language buttons use the phone's own letters. The offline cache is 1.6 MB instead of
  2.0 MB.
- Student list and activity log keep the current rows on screen while more rows, a search or the next page load.
- Student list: ticking "Search all years" also shows children who left or finished school (it was limited to those
  studying, so a former student could not be found); one "Add student" button on phones when the list is empty.
- Attendance sheet for the office clerk is view-only with an explanation, instead of a Save button that was refused.
- Import problems name the field as on the form ("Date of birth: …") instead of the sheet column ("date_of_birth: …").

### Added

- `Dockerfile` (Vite build served by nginx with the API proxied under `/api` and `/files`); CI builds it.
- Text size setting (Normal / Large / Extra large) under Me (#4).
- Activity log filters by person and kind of change, with paging (#5).
- "Is this child already in the school records?" check when adding a student.
- Dashboard card for children absent several school days in a row, with call/WhatsApp.
- Calendar of a child's attendance for any month (Past years tab).
- `AGENTS.md`, `CONTRIBUTING.md`, README screenshots and `npm run screenshots` (#7).
- Docker: `REAL_IP_HEADER` / `REAL_IP_FROM` let nginx take the visitor's IP from a tunnel or proxy header (Cloudflare:
  `CF-Connecting-IP`), so the API's rate limits count each visitor.

### Fixed

- The floating "Add student" button on phones was an oval in the default look and covered the last child in the list.
- Photos stored in Cloudflare R2 were blocked by the content security policy (only AWS S3 was allowed).
- Vercel previews/deploys: `vercel.json` declares the Vite build (`dist/`), SPA routing and security headers
  (the project was still configured for the old Create React App `build/` output).
- Accessibility (axe WCAG 2.1 AA, every screen): labelled progress bars, readable avatar colours, valid list markup,
  keyboard-reachable scrolling tables, photo button visible to screen readers, calendar semantics.
- Marks on phones: one block per child instead of a sideways-scrolling table; "Maximum marks for everyone" fill-in.
- Register and Marks no longer flash "no classes" while classes are loading.
- Text size buttons show a sample letter and fit a phone; dashboard call/WhatsApp buttons no longer squeeze names.
- Avatar initials keep Hindi, Marathi and Gujarati syllables whole (#6).
- Student form no longer leaks an internal layout prop to the page.
- Hindi, Marathi and Gujarati messages use the same words as the buttons they mention.

## 1.0.0

First release for Signal School: React 19 + MUI 9 PWA; teacher home and one-screen attendance that works offline;
students with import, history, health check-ups and leaving certificate; diary with photos; syllabus; marks and report
cards; classes, staff, academic-year wizard; principal dashboard with call/WhatsApp to families in their language;
English, हिंदी, मराठी and ગુજરાતી throughout.
