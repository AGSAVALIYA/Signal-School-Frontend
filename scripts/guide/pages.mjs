// The content of the guide, one entry per page, in the order in which it is explained: what children and teachers do every day comes first.
// Blocks: flow (steps with arrows), fork (a question with two answers), phones / screens (pictures), notes, table, html.
import { flow, fork, html, notes, phones, row, screens, stack, table, timeline } from './parts.mjs';

const T = 'Teacher',
  O = 'Office',
  P = 'Principal',
  W = 'Trust owner';

export const PARTS = [
  {
    name: 'Start here',
    tone: 'blue',
    pages: [
      {
        id: 'overview',
        title: 'The whole system on one page',
        lead: 'Every day adds up to the results, and the results lead into the next year.',
        body: [
          html(`<div class="rhythms">
            ${[
              [
                'Every day',
                'blue',
                'Teachers, on the phone',
                'No registers to collect: the principal sees every class at once.',
                [
                  ['attendance', 'Attendance'],
                  ['diary', 'Daily diary'],
                  ['syllabus', 'Syllabus'],
                  ['child', 'The page of a child'],
                ],
              ],
              [
                'Every semester',
                'purple',
                'Teachers and principal',
                'All report cards of a class are printed in one go.',
                [
                  ['marks', 'Enter marks'],
                  ['results', 'Results of a class'],
                  ['cards', 'Report cards'],
                  ['register', 'Attendance register'],
                ],
              ],
              [
                'Once a year',
                'deep',
                'Principal',
                'Classes, children, teachers and subjects go along. The old year stays readable.',
                [
                  ['year', 'How the year changes'],
                  ['year-prepare', 'Prepare the next year'],
                  ['year-first-day', 'The first day'],
                  ['year-cases', 'Special cases'],
                ],
              ],
              [
                'When it happens',
                'green',
                'Office',
                'No child stands in the records twice, and none is ever deleted.',
                [
                  ['admit', 'A child comes'],
                  ['leave', 'A child leaves'],
                  ['health', 'Health camp'],
                  ['staff', 'A new teacher'],
                ],
              ],
            ]
              .map(
                ([name, tone, who, result, list]) =>
                  `<div class="rhythm ${tone}"><h3>${name}</h3><p>${who}</p>${list.map(([id, text]) => `<a href="#${id}">${text}<i data-page="${id}"></i></a>`).join('')}<p class="result">${result}</p></div>`,
              )
              .join('')}
          </div>`),
          html(
            `<div class="base"><b>Set up once:</b> <a href="#setup">school, year, classes, teachers, children, holidays</a> <span>Works on any phone and computer, in English, हिंदी, मराठी and ગુજરાતી, also without internet.</span></div>`,
          ),
        ],
      },
      {
        id: 'people',
        title: 'Who works with it',
        lead: 'Everybody logs in at the same address and sees only what belongs to their work.',
        body: [
          html(`<div class="people">
            ${[
              [
                'Teacher',
                'On the phone',
                [
                  'Takes attendance of the own class',
                  'Writes the class diary and notes about children',
                  'Ticks the topics that are taught',
                  'Enters marks of the own subjects',
                  'Prints report cards',
                ],
                'today',
              ],
              [
                'Office clerk',
                'On the computer',
                [
                  'Admits children, one by one or from Excel',
                  'Writes down who leaves, prints certificates',
                  'Records health check-ups',
                  'Prints registers and results',
                  'Sees attendance, but does not take it',
                ],
                'students',
              ],
              [
                'Principal',
                'Computer and phone',
                [
                  'Sees the whole school at one look',
                  'Classes, subjects, teachers, holidays',
                  'Prepares the next academic year',
                  'School settings and colours',
                  'Can do everything a teacher or the office does',
                ],
                'dashboard',
              ],
              [
                'Trust owner',
                'Computer and phone',
                ['Everything a principal can do', 'Changes between the schools of the trust', 'Adds a new school'],
                'trust',
              ],
            ]
              .map(
                ([who, where, list, img]) =>
                  `<div class="person"><div class="crop"><img src="img/${img}.jpg" alt=""></div><h3>${who}</h3><p>${where}</p><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul></div>`,
              )
              .join('')}
          </div>`),
        ],
      },
    ],
  },
  {
    name: 'Children, every day',
    tone: 'blue',
    pages: [
      {
        id: 'attendance',
        title: 'Attendance',
        lead: 'Every morning, in a few taps. Everybody starts as present; only the exceptions are tapped.',
        who: [T, P],
        body: [
          flow([
            ['Open Today', 'One big button: Take attendance'],
            ['Tap the exceptions', 'A for absent, L for leave'],
            ['Save attendance', 'The button turns green'],
            ['The school knows', 'The principal sees it at once'],
          ]),
          row([
            phones(['today', 'The day begins'], ['take', 'A and L are tapped'], ['taken', 'Saved, can still be changed'], ['today-done', 'Done for today']),
            notes('Good to know', [
              'A mistake? Open the class again, change it, save again.',
              'Teachers can correct the last 7 days. The school chooses how many; the principal can always.',
              'Two people save the same class? The newest mark counts.',
              'A child comes late? Tap P instead of A, and save again.',
            ]),
          ]),
        ],
      },
      {
        id: 'attendance-special',
        title: 'Forgotten days, holidays, no internet',
        lead: 'The three things that go wrong in every school, and what the app does about them.',
        who: [T],
        body: [
          fork(
            ['Save attendance', 'As always'],
            'Internet?',
            ['Yes: saved for everybody', 'The principal sees it at once'],
            ['No: saved on this phone', 'It goes up by itself when the internet is back'],
          ),
          row([
            phones(['offline', 'Saved without internet'], ['calendar', 'The month of a class']),
            stack([
              notes('A forgotten day', [
                'Today says so in orange, and leads to the day.',
                'In the calendar of the class the day has a “!”. Green days say how many came.',
                'The principal sees which class forgot which day, and whom to ask.',
              ]),
              notes('Holidays', [
                'Sundays and holidays are grey: nobody is asked for attendance.',
                'A holiday is added after attendance was taken? The day no longer counts in any percent.',
              ]),
              notes('Before logging out', ['The app warns when something still waits on the phone.']),
            ]),
          ]),
        ],
      },
      {
        id: 'diary',
        title: 'Daily diary',
        lead: 'What the class learnt today, with a photo. And what a teacher noticed about one child.',
        who: [T, P],
        body: [
          flow([
            ['Class diary', 'On Today, or after attendance'],
            ['Write one or two lines', 'Choose subjects, add a photo'],
            ['Save', 'One note for the whole class'],
            ['In every diary', 'Each child of the class has it'],
          ]),
          row([
            phones(['diary-write', 'The note of the day'], ['diary-child', 'The same note in the diary of a child']),
            stack([
              notes('A note about one child', ['Child’s page, tab Diary, “Add a note about this child”.', 'For example: “Read a full story today!”']),
              notes('Good to know', [
                'One class note a day. Opening it again shows what was written, to add to it.',
                'Photos are made small on the phone, so they cost little internet. The place where a photo was taken is removed.',
                'In a meeting with parents the diary tells the story of the year.',
              ]),
            ]),
          ]),
        ],
      },
      {
        id: 'syllabus',
        title: 'Syllabus',
        lead: 'The plan of the year, month by month. One tap on a topic after the lesson.',
        who: [T, P],
        body: [
          flow([
            ['Plan of the year', 'Topics for every month, once for all classes that share it'],
            ['This month', 'The teacher sees the topics of the month'],
            ['Tap the topic', 'Taught: for one class, or for several classes together'],
            ['The month turns green', 'The principal sees every class'],
          ]),
          row([
            phones(['syllabus', 'The year and this month'], ['syllabus-topics', 'Topics to tick']),
            screens(['syllabus-classes', 'The principal: every class in this month'], ['syllabus-plan', 'Changing the plan, also for other classes']),
            notes('Good to know', [
              'Green month: all taught. Orange month: some topics are still open.',
              'Tapped by mistake? Tap the topic again.',
              'A topic that is taught cannot be deleted from the plan.',
              'Next year the plan is taken over, with empty ticks.',
            ]),
          ]),
        ],
      },
      {
        id: 'books',
        title: 'Books',
        lead: 'The textbooks of the school, to read like books of paper. From a topic straight to its page.',
        who: [T, P],
        body: [
          flow([
            ['Topic of the day', 'In the syllabus, with a small book beside it'],
            ['Tap the book', 'It opens at the page about this topic'],
            ['Turn the page', 'With the finger, at the edge, or by number'],
            ['Back', 'To the topic, to mark it as taught'],
          ]),
          row([
            phones(['book-topic', 'A book beside every topic'], ['book-turn', 'The page follows the finger']),
            screens(['book-two', 'Two pages on a computer'], ['books', 'All books, and adding one from a PDF']),
            notes('Good to know', [
              '“Make available offline”: the whole book opens without internet.',
              'Only the pages that are read are loaded, so it is quick and cheap.',
              'The list at the top: contents by month and topic.',
              'Pages cannot be saved or printed, and copies are locked.',
            ]),
          ]),
        ],
      },
      {
        id: 'child',
        title: 'The page of a child',
        lead: 'Everything the school knows about one child, on one page with five tabs.',
        who: [T, O, P],
        body: [
          flow(
            [
              ['Studies', 'Calendar, attendance, marks'],
              ['Diary', 'Notes and photos'],
              ['Health', 'Every check-up'],
              ['Details', 'Family, phone, address'],
              ['Past years', 'Class, attendance, results'],
            ],
            { plain: true },
          ),
          row([
            phones(['child', 'Studies: the month and the year'], ['diary-child', 'Diary'], ['health-child', 'Health']),
            notes('Good to know', [
              'Green came, orange was on leave, red was absent. A tap on a day says more.',
              'The arrows lead to the months before.',
              'The phone number of a family is only here, never in a list.',
              'The Aadhaar number is hidden. The office can show it.',
              'The record of a child is never deleted, also when the child leaves.',
            ]),
          ]),
        ],
      },
    ],
  },
  {
    name: 'Marks and results',
    tone: 'purple',
    pages: [
      {
        id: 'marks',
        title: 'How a result is made',
        lead: 'Teachers enter marks; the system adds them up, shows what is missing, and prints.',
        who: [T, P],
        body: [
          flow([
            ['Enter marks', 'Each teacher, own subjects'],
            ['See what is missing', 'Orange, with the teacher’s name'],
            ['Check the class', 'Total, percent, attendance'],
            ['Print report cards', 'The whole class in one go'],
            ['Sign and hand out', 'Teacher, principal, parent'],
          ]),
          row([
            phones(['marks', 'One block for each child'], ['results-phone', 'Results: what is missing stands on top']),
            stack([
              notes('Entering marks', [
                'Choose class, subject and semester. Type a grade, or marks “out of”, or both.',
                '“Maximum marks for everyone” fills the maximum in one tap.',
                'On a computer Enter jumps to the next child, like in Excel.',
                'More marks than the maximum are refused.',
                'A remark for a child is one tap away, and stands on the report card.',
              ]),
              notes('Three times to enter', ['Semester 1, Semester 2 and Annual. A school uses what it needs.', 'Together they are the “Whole year”.']),
              notes('Not lost', ['Marks that were typed and not saved come back when the page is opened again.']),
            ]),
          ]),
        ],
      },
      {
        id: 'results',
        title: 'Results of a class',
        lead: 'Marks, then Results. All children and subjects in one table, and one line per class for the principal.',
        who: [T, O, P],
        body: [
          row([
            screens(['results-all', 'All classes: who is ready, what is missing, whom to ask']),
            screens(['results', 'One class: total, percent and attendance of every child']),
          ]),
          row([
            notes('What the total counts', [
              'It adds up the subjects that have marks. A grade alone (for example in Balwadi) does not count.',
              'Nobody gets a rank. The system shows results, it does not compare children.',
            ]),
            notes('Missing marks', [
              'Orange. A tap on the subject opens the sheet where they are entered.',
              'The principal sees the name of the teacher to ask.',
            ]),
            notes('To take away', [
              '“Print the list” prints the table on one page.',
              '“Download Excel” gives a class, or a file with a sheet for every class.',
            ]),
          ]),
        ],
      },
      {
        id: 'cards',
        title: 'Report cards',
        lead: 'One child, or the whole class in one go: a page for each child, ready to sign.',
        who: [T, O, P],
        body: [
          flow([
            ['Marks, Results', 'Choose the class'],
            ['Semester or whole year', 'Whole year shows both side by side'],
            ['All report cards', 'As many pages as children'],
            ['Print / Save PDF', 'A4, in the chosen language'],
          ]),
          row([
            html('<figure class="paper"><img src="img/card-year.jpg" alt=""><figcaption>Report card of a whole year</figcaption></figure>'),
            screens(['cards', 'Before printing: all cards of the class']),
            notes('What stands on it', [
              'Logo, name and address of the school, and the logo of Samarth Bharat Vyaspeeth.',
              'Child, class, roll number, parent.',
              'Every subject with grade or marks, remarks, total and percent.',
              'Attendance of the year.',
              'Places for the class teacher, the principal and a parent to sign.',
              'For one child: child’s page, “Open report card”.',
            ]),
          ]),
        ],
      },
      {
        id: 'school-card',
        title: 'The school’s own card, गुणपत्रिका',
        lead: 'For Senior KG and Std 8 to 10: filled in on the phone, printed exactly as the school designed it.',
        who: [T, P],
        body: [
          flow([
            ['Marks, Report card', 'Choose the term and tap a child'],
            ['अ, ब or क for every line', 'One tap fills all empty lines'],
            ['Save and next child', 'The list shows who is ready'],
            ['All report cards', 'Six pages for each child, A4'],
          ]),
          row([
            phones(['card-form', 'Three big buttons for every line']),
            html(
              '<figure class="paper"><img style="height:94mm" src="img/card-cover.jpg" alt=""><figcaption>The first page comes by itself</figcaption></figure>',
            ),
            html('<figure class="paper"><img style="height:94mm" src="img/card-lines.jpg" alt=""><figcaption>The grades of every term</figcaption></figure>'),
            notes('Good to know', [
              'Name, photo, age, attendance, weight and height are written on it by the system.',
              '“Same as last term” copies the grades; change the few that differ.',
              'Behaviour and overall remark: twice a year. Parents’ meetings: at any time.',
              'Print with A4, 100 % and no margins.',
            ]),
          ]),
        ],
      },
    ],
  },
  {
    name: 'Children’s records',
    tone: 'green',
    pages: [
      {
        id: 'admit',
        title: 'A child comes',
        lead: 'Name and class are enough. Everything else can follow later.',
        who: [T, O, P],
        body: [
          fork(
            ['Add student', 'Name and class'],
            'Known already?',
            ['No: a new child', 'GR number and roll number come by themselves'],
            ['Yes: open the old record', 'Re-admit: the old history stays together'],
          ),
          row([screens(['admit', 'The form: only two fields are needed']), screens(['admit-known', 'A similar name or the same phone number: the app asks'])]),
          row([
            notes('No birth certificate?', ['Tick “Date of birth not known” and type the approximate age.']),
            notes('Why it asks', ['Families move away and come back. The names Dipak and Deepak sound the same, so the app finds both.']),
            notes('For next year', ['Once the next year is prepared, the form asks for which year the child is admitted.']),
          ]),
        ],
      },
      {
        id: 'import',
        title: 'Many children at once, and roll numbers',
        lead: 'A class list from Excel, and numbers for a whole class with one button.',
        who: [O, P],
        body: [
          flow([
            ['Download the template', 'One row for each child'],
            ['Upload the file', 'Excel or CSV'],
            ['Look at the problems', 'Each row says what is wrong'],
            ['Import the good rows', 'Correct the others, upload again'],
          ]),
          row([
            screens(['import', 'Rows with problems come first']),
            phones(['rolls', 'Students, a class, Give roll numbers']),
            stack([
              notes('No child twice', ['Children who are in the school already are left out, also when the same file is uploaded again.']),
              notes('Roll numbers', [
                'Usually only new children get one, after the last.',
                'Or number everybody anew: by name, girls first or boys first.',
                'A new child gets the next number by itself. A new year numbers all classes.',
              ]),
            ]),
          ]),
        ],
      },
      {
        id: 'leave',
        title: 'A child leaves',
        lead: 'The child leaves the class, never the records. The certificate is ready at once.',
        who: [O, P],
        body: [
          flow([
            ['Mark as left school', 'At the end of the child’s page'],
            ['Date and reason', 'And the new school, if known'],
            ['Leaving certificate', 'Print it, A4'],
            ['Comes back?', 'Re-admit: everything is still there'],
          ]),
          row([
            screens(['leave', 'When, why and where to']),
            html('<figure class="paper"><img src="img/certificate.jpg" alt=""><figcaption>The leaving certificate</figcaption></figure>'),
            notes('Good to know', [
              'From that day the child is in no attendance list.',
              'Children who left are found with “Search all years”.',
              'The certificate has the attendance and the last class.',
              'A place already given in next year’s class comes back with the child.',
            ]),
          ]),
        ],
      },
      {
        id: 'health',
        title: 'Health camp',
        lead: 'What the doctor found, and who must be seen again.',
        who: [T, O, P],
        body: [
          flow([
            ['Add health check-up', 'Child’s page, tab Health'],
            ['Height, weight, findings', 'Two numbers and a line'],
            ['Needs a doctor again?', 'One tick'],
            ['Health follow-ups', 'The list of who is waiting'],
            ['Next check-up', 'Without the tick: off the list'],
          ]),
          row([
            phones(['health-add', 'A check-up']),
            screens(['follow-ups', 'The longest waiting come first. Open the child to call the family']),
            notes('Good to know', [
              'Every check-up stays, so one sees how a child grows.',
              'The principal’s Today page counts who should see a doctor.',
              'Only the latest check-up decides whether a child is on the list.',
            ]),
          ]),
        ],
      },
    ],
  },
  {
    name: 'Office and principal',
    tone: 'amber',
    pages: [
      {
        id: 'dashboard',
        title: 'The principal’s day',
        lead: 'The Today page says how the school stands, and what waits.',
        who: [P, O, W],
        body: [
          flow([
            ['Who has not taken attendance?', 'Orange, with the teacher’s name'],
            ['Who is absent?', 'All children of today in one list'],
            ['Who needs a call?', 'Absent several days in a row'],
            ['Who must see a doctor?', 'The health follow-ups'],
          ]),
          row([screens(['dashboard', 'Today']), screens(['attendance-all', 'Attendance: every class, and who is absent'])]),
          row([
            notes('Six numbers', ['Came, absent, classes without attendance, children, doctor, topics taught. Each opens its page.']),
            notes('Who needs a call', [
              'Children absent 3 school days or more in a row.',
              'Children who came less than 75% of the last 30 days. They may have moved away, or need help.',
            ]),
            notes('Also on Today', ['Classes that forgot a day, birthdays, the last two weeks as bars, the next step of a new school.']),
          ]),
        ],
      },
      {
        id: 'register',
        title: 'Attendance register',
        lead: 'For a day, a week, a month or any dates. On the screen, on paper, as Excel.',
        who: [T, O, P],
        body: [
          flow([
            ['Attendance register', 'In Attendance'],
            ['Which time?', 'Day, week, month, other dates'],
            ['Which class?', 'One class, or all classes'],
            ['Print or Excel', 'A month fits on one page'],
          ]),
          row([
            screens(['register', 'A class and a month']),
            html('<figure class="paper wide"><img src="img/register-print.jpg" alt=""><figcaption>The same, printed on one A4 page</figcaption></figure>'),
          ]),
          row([
            notes('Reading it', [
              'P present, A absent, L leave, LT late. Grey days are holidays.',
              'The percent counts only days on which attendance was taken.',
            ]),
            notes('All classes', ['One line for each class.', 'The Excel file has a sheet for every class.']),
            notes('On paper', ['A class of up to 40 children fits on one page.', 'Print it at the end of every month, for the file of the school.']),
          ]),
        ],
      },
      {
        id: 'papers',
        title: 'Everything to print or download',
        lead: 'Every list the school hands out, and where it is.',
        who: [T, O, P],
        body: [
          table(
            ['What', 'Where', 'Paper', 'Excel'],
            [
              ['Attendance register: day, week, month, any dates; one class or all', 'Attendance, Attendance register', 'Yes', 'Yes'],
              ['Results of a class or of all classes', 'Marks, Results', 'Yes', 'Yes'],
              ['Report cards of a whole class, for a semester or the whole year', 'Marks, Results, All report cards', 'Yes', ''],
              ['Report card of one child', 'Child’s page, Open report card', 'Yes', ''],
              ['Leaving certificate', 'Child’s page, Leaving certificate', 'Yes', ''],
              ['List of children: a class, a search or the whole school', 'Students, Download Excel', '', 'Yes'],
              ['Template for many children', 'Students, Import from Excel', '', 'Yes'],
            ],
          ),
          row([
            notes('As PDF', ['“Print / Save PDF” opens the print window. Choose “Save as PDF” there to send it instead.']),
            notes('In the right language', ['It is printed in the language the person has chosen under Me.']),
            notes('Attendance to the office', ['Nobody has to collect registers on paper: what a teacher saves is there at once.']),
          ]),
        ],
      },
      {
        id: 'search',
        title: 'Find anything',
        lead: 'One search for children, teachers, classes, topics, holidays, pages and settings.',
        who: [T, O, P],
        body: [
          flow([
            ['Tap the magnifying glass', 'On a computer: Ctrl and K'],
            ['Type a few letters', 'In any of the four languages'],
            ['Tap the line', 'It opens the very place'],
          ]),
          row([
            screens(['search', 'Pages, settings and topics']),
            phones(['search-phone', 'A child with its tabs']),
            notes('Try it', [
              '“rahul”: children and teachers with this name.',
              '“kiran health”: the health tab of Kiran.',
              '“1a results”: the results of Std 1 A.',
              '“logo”, “password”, “holiday”: the setting itself.',
              'A phone number or a GR number finds the child.',
              'A small spelling mistake does no harm.',
            ]),
          ]),
        ],
      },
    ],
  },
  {
    name: 'Setting up',
    tone: 'teal',
    pages: [
      {
        id: 'setup',
        title: 'A new school, step by step',
        lead: 'Today shows the next step on top. Done once; afterwards every year is taken over from the last.',
        who: [P, W],
        body: [
          flow([
            ['Academic year', 'Name, first and last day'],
            ['Class levels', 'Balwadi, Std 1, Std 2 …'],
            ['Classes', 'Std 1 A, Std 1 B …'],
            ['Teachers', 'Name and mobile number'],
          ]),
          flow(
            [
              ['Class teacher, subjects', 'For every class'],
              ['Children', 'One by one, or from Excel'],
              ['Holidays', 'And the weekly holiday'],
              ['Logo and colours', 'The school’s own look'],
            ],
            { from: 5 },
          ),
          row([
            screens(['class', 'A class: teacher, children, subjects']),
            screens(['holidays', 'Holidays of the year']),
            notes('Good to know', [
              'Several subjects at once: “Marathi, Hindi, Maths”.',
              'Class levels say what comes next. That is how children move up at the end of the year.',
              'A holiday of many days is entered once, with first and last day.',
              'Later Today says when a class has no teacher or no subjects.',
            ]),
          ]),
        ],
      },
      {
        id: 'staff',
        title: 'Teachers and logins',
        lead: 'A mobile number is enough. The teacher gets a message with a link, and is in.',
        who: [P, W],
        body: [
          flow([
            ['Add teacher', 'Name, mobile number, role'],
            ['Copy message', 'Link, number and password'],
            ['The teacher taps the link', 'Everything is filled in'],
            ['Chooses an own password', 'Stays logged in'],
            ['Puts it on the phone', '“Install”: opens like an app'],
          ]),
          row([
            screens(['staff-login', 'The message for the new teacher']),
            phones(['login', 'Four languages']),
            stack([
              notes('Forgot the password? Lost the phone?', ['Teachers & staff, the person, “Reset password”. The old login ends on every phone at once.']),
              notes('Somebody leaves', ['“Make inactive”. The work stays; the class gets another class teacher.']),
              notes('What a teacher may change', ['Only the own classes and subjects. Everything else can be seen, not changed.']),
            ]),
          ]),
        ],
      },
      {
        id: 'look',
        title: 'Colours, letters, language',
        lead: 'The school chooses one colour. Everybody can choose their own, and larger letters.',
        who: [T, O, P],
        body: [
          row(
            [
              screens(['look', 'School settings, Colours']),
              phones(['me', 'Me: language, letters, password']),
              stack([
                notes('The school’s colour', [
                  'A tap, the slider, or taken from the logo or a photo. The system works out all shades so that everything stays readable.',
                ]),
                notes('For each person', ['Me: language, text size, own colours, “Easier to read” for weak eyes or bright sun.']),
                notes('Four languages', ['English, हिंदी, मराठी, ગુજરાતી. Each person chooses; all see the same data.']),
              ]),
            ],
            { wide: true },
          ),
        ],
      },
    ],
  },
  {
    name: 'The academic year changes',
    tone: 'deep',
    pages: [
      {
        id: 'year',
        title: 'How the year changes',
        lead: 'The dates decide. The next year is prepared once and starts by itself on its first day.',
        who: [P, W],
        body: [
          timeline(),
          row([
            notes('Until the first day', ['Everybody works in the old year as before.', 'New children can already be admitted for the next year.']),
            notes('On the first day', [
              'The new classes are there, with children, teachers, subjects and roll numbers.',
              'The old year closes. It can be seen, not changed.',
            ]),
            notes('In the first month', [
              'Marks of the old year can still be entered: a line in Marks leads there.',
              'Afterwards the principal can unlock it for a short time, with a reason.',
            ]),
          ]),
          fork(
            ['The first day comes', '15 June'],
            'Next year prepared?',
            ['Yes: it starts by itself', 'Nobody has to do anything'],
            [
              'No: a large button on Today tells the principal',
              'Until then nobody is asked for attendance. Preparing takes some minutes and the year starts at once',
            ],
          ),
        ],
      },
      {
        id: 'year-prepare',
        title: 'Prepare the next year in four steps',
        lead: 'Academic years, “Start new academic year”. Best in April, when the results are complete.',
        who: [P, W],
        body: [
          flow([
            ['New year', 'Name and dates are filled in'],
            ['Classes', 'Taken over; add or leave out'],
            ['Children', 'All move up; change single ones'],
            ['Check and create', 'Safe to repeat, can be discarded'],
          ]),
          html(
            `<div class="four">${[
              ['year-1', '1. If marks are missing, it says so first'],
              ['year-2', '2. The classes of the new year'],
              ['year-3', '3. Attendance and result under every name help to decide'],
              ['year-4', '4. What will happen, before it happens'],
            ]
              .map(([img, text]) => `<figure class="screen"><img src="img/${img}.jpg" alt=""><figcaption>${text}</figcaption></figure>`)
              .join('')}</div>`,
          ),
        ],
      },
      {
        id: 'year-first-day',
        title: 'What goes along, what begins anew',
        lead: 'Nothing is deleted. The old year stays as it was, for certificates, report cards and questions of parents.',
        who: [P, W],
        body: [
          row(
            [
              html(`<div class="along">
              <div class="yes"><h3>Taken over into the new year</h3><ul><li>Classes and class levels</li><li>Children, one class higher</li><li>Class teachers and subject teachers</li><li>Subjects and the plan of the year</li><li>Activities (their members are chosen anew)</li><li>Everything about a child: photo, family, health, diary</li></ul></div>
              <div class="new"><h3>Begins anew</h3><ul><li>Attendance</li><li>Ticks of the syllabus</li><li>Marks and report cards</li><li>Roll numbers: given by name on the first day</li><li>Holidays: enter those of the new year</li></ul></div>
            </div>`),
              screens(['years', 'Academic years: the next one is ready and says when it starts']),
            ],
            { wide: true },
          ),
          flow(
            [
              ['Move to next class', 'The usual way'],
              ['Stay in same class', 'The same class once more'],
              ['Left school', 'With a reason'],
              ['Completed school', 'After the last class'],
            ],
            { plain: true, title: 'What can happen to a child' },
          ),
        ],
      },
      {
        id: 'year-cases',
        title: 'Special cases of the year change',
        lead: 'What people ask, and what the system does.',
        who: [P, O],
        body: [
          table(
            ['What happens', 'What the system does', 'What you do'],
            [
              ['A child is admitted after the next year was prepared', 'It moves up with its class on the first day', 'Nothing'],
              ['It is not clear where a child belongs', 'Today and Academic years say “1 child has no class yet”', 'Tap the line, choose the class'],
              [
                'Something is wrong in the prepared year',
                '“Discard and prepare again” takes everything back, until the year begins or a new child was admitted into it',
                'Discard it, or correct a name, teacher or date directly',
              ],
              ['A child comes only for the next year', 'It is in no attendance list before the first day', 'Add student, choose the next year'],
              ['Marks of the old year were forgotten', 'They can be entered for 30 days in the new year', 'Marks, “Marks of last year”'],
              ['A mistake in an old year is found later', 'The year is closed', 'Unlock it for 30 minutes to 4 hours, with a reason. It is written down'],
              ['A parent asks for an old result', 'Every year stays', 'Child’s page, Past years'],
              ['The first day of school is moved', 'The year starts on the new date', 'Academic years, the pencil, change the date'],
            ],
          ),
        ],
      },
    ],
  },
  {
    name: 'Rules and routine',
    tone: 'grey',
    pages: [
      {
        id: 'rights',
        title: 'Who may do what',
        lead: 'The usual rights. The trust owner changes them, or adds roles, under Teachers & staff, Roles and permissions.',
        body: [
          table(
            ['', 'Teacher', 'Office', 'Principal', 'Trust owner'],
            [
              ['Take attendance', 'own class', 'sees it', '✓', '✓'],
              ['Class diary, notes about a child', 'own class', 'sees it', '✓', '✓'],
              ['Mark topics as taught', 'own subjects', 'sees it', '✓', '✓'],
              ['Enter marks', 'own subjects', '', '✓', '✓'],
              ['See and print results, report cards, registers', '✓', '✓', '✓', '✓'],
              ['Add and change children, give roll numbers', 'own class', '✓', '✓', '✓'],
              ['Health check-ups', 'own class', '✓', '✓', '✓'],
              ['Import, a child leaves or comes back, certificate', '', '✓', '✓', '✓'],
              ['Classes, subjects, plan of the year, holidays, activities', '', '', '✓', '✓'],
              ['Teachers and staff, passwords, academic years', '', '', '✓', '✓'],
              ['School settings, colours of the school, activity log', '', '', '✓', '✓'],
              ['All schools of the trust', '', '', '', '✓'],
            ],
            { ticks: true },
          ),
        ],
      },
      {
        id: 'safe',
        title: 'Safe with children’s data',
        lead: 'The app holds names, photos and health notes of children. This is how they are protected.',
        body: [
          row(
            [
              stack([
                notes('Only who should see it', [
                  'Every person has an own login. A school never sees the children of another trust.',
                  'A person who leaves is logged out everywhere at once.',
                  'Links to photos stop working after a short time.',
                ]),
                notes('Only what is needed', [
                  'Aadhaar numbers are encrypted and hidden. No bank data.',
                  'Phone numbers only on the child’s own page.',
                  'Parents say whether photos are allowed.',
                ]),
                notes('Nothing gets lost', [
                  'Children are never deleted. Old years cannot be changed by accident.',
                  'Work without internet waits on the phone and goes up later.',
                  'Every update of the server makes a backup of the database first. Between updates: “stack.sh backup”, best every day.',
                ]),
              ]),
              screens(['audit', 'The activity log: who changed what, and when. Kept for two years']),
            ],
            { wide: true },
          ),
        ],
      },
      {
        id: 'trust',
        title: 'Several schools',
        lead: 'A trust with more than one school works in one system, and each school stays for itself.',
        who: [W],
        body: [
          flow([
            ['Tap the school’s name', 'In the bar at the top'],
            ['Choose the other school', 'It has its own colour'],
            ['Work there', 'Children and teachers of that school only'],
          ]),
          row([screens(['trust', 'All schools: children, teachers, attendance']), screens(['schools', 'Change the school in the bar above'])]),
          row([
            notes('A teacher in two schools', ['Has one login for both, and changes between them the same way.']),
            notes('A new school', ['School settings, All schools, add it. Its Today page leads through the first steps.']),
            notes('A school closes', ['It can be closed and opened again. Its records stay.']),
          ]),
        ],
      },
      {
        id: 'routine',
        title: 'The routine of a school year',
        lead: 'To hang on the wall of the office.',
        body: [
          table(
            ['When', 'Teacher', 'Office', 'Principal'],
            [
              ['Every morning', 'Take attendance. No internet? Save anyway', 'Children who come or leave', 'Today: which class has not taken attendance yet?'],
              ['After lessons', 'Mark topics as taught. Class diary with a photo', '', ''],
              [
                'Every week',
                'Is a day missing? The orange line on Today',
                'Ask families of children who are absent for days',
                'Absent several days in a row, health follow-ups',
              ],
              ['End of the month', '', 'Print the attendance register, one page for each class', 'Children below 75%'],
              ['After a health camp', '', 'Enter the check-ups, tick who needs a doctor', 'See that they go'],
              ['End of a semester', 'Enter marks of the own subjects', '', 'Results: what is missing? Then print all report cards'],
              ['March and April', 'Marks of the second semester', 'Admit children for the next year', 'Prepare the next academic year'],
              ['First day in June', 'The new class is there', 'Give missing roll numbers', 'Children without a class? Enter the holidays'],
            ],
          ),
        ],
      },
      {
        id: 'questions',
        title: 'Questions people ask',
        lead: 'Short answers for the first weeks.',
        body: [
          html(
            `<div class="faq">${[
              ['I marked the wrong child absent.', 'Open the class again, tap the right letter, save. The last save counts.'],
              ['The app says “Saved on this phone”.', 'There was no internet. It goes up by itself. Do not log out until then.'],
              ['A teacher forgot the password.', 'Principal: Teachers & staff, the person, Reset password, Copy message.'],
              ['A child changes to another class.', 'Child’s page, the pencil, choose the class. The attendance goes along.'],
              ['A child is not in my class.', 'Look with “Search all years”. The child may have left, or be in another class.'],
              ['Two children have the same name.', 'The GR number is different. It stands in the list of children, in the search and on the child’s page.'],
              ['A holiday was announced today.', 'Principal: Holidays, add it. Attendance of that day no longer counts.'],
              ['Can I use it on my old phone?', 'Yes, with a current Chrome. It is made for cheap phones and slow internet.'],
              ['The letters are too small.', 'Me, Text size. Or “Easier to read” under My colours.'],
              ['Somebody changed something. Who?', 'Principal: Activity log. Choose the person or the kind of change.'],
            ]
              .map(([q, a]) => `<div><h3>${q}</h3><p>${a}</p></div>`)
              .join('')}</div>`,
          ),
        ],
      },
    ],
  },
];
