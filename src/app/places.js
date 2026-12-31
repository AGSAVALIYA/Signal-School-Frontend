import { can } from '../shared/utils/permissions';
import { NAV } from './nav';

// Every place of the app that the search finds: the pages of the menu, the tabs inside a page, the settings and lists on it, and
// what one can do there. A new one is one entry here and its words in the four languages:
//   id      its other names stand under `search.words.<id>`: what people would type for it, with commas between them
//   name    the text that names it on its page
//   at      the pages (and tabs) it is on, as they are called: "School settings, Colours"
//   tab     it is a tab of the first of them
//   to      its address
//   find    the element with this `data-find` is brought into sight and lights up (useFound.js)
//   perm    who may use it; writes: not in a closed year; when: anything else that must be so
//   first   'child', 'class', 'person' or 'subject': it belongs to one of them, who must be opened first; `then`: at which tab
const office = ({ role }) => role !== 'teacher';
const SCHOOL = ['nav.school', 'school.tabs.school'];
const COLOURS = ['nav.school', 'school.tabs.look'];
const TRUST = ['nav.school', 'school.tabs.organization'];
const LEFT = '/students?status=left';
const register = (period) => `/attendance/register?period=${period}`;

const PARTS = [
  // Attendance
  { id: 'takeAttendance', name: 'today.takeAttendance', icon: 'attendance', at: ['nav.attendance'], to: '/attendance', perm: 'attendance.write', writes: true },
  { id: 'absentToday', name: 'dashboard.figures.absent', icon: 'absent', at: ['nav.attendance'], to: '/attendance', find: 'absent', when: office },
  { id: 'forgottenDays', name: 'attendance.forgottenTitle', icon: 'attendance', at: ['nav.attendance'], to: '/attendance', find: 'forgotten', when: office },
  ...[
    ['registerMonth', 'month'],
    ['registerWeek', 'week'],
    ['registerDay', 'day'],
    ['registerDates', 'dates'],
  ].map(([id, period]) => ({ id, name: `search.names.${id}`, icon: 'register', at: ['nav.attendance'], to: register(period), perm: 'reports.view' })),
  {
    id: 'downloadAttendance',
    name: 'search.names.downloadAttendance',
    icon: 'download',
    at: ['nav.attendance'],
    to: register('month'),
    find: 'download',
    perm: 'reports.view',
  },
  {
    id: 'printRegister',
    name: 'search.names.printRegister',
    icon: 'print',
    at: ['nav.attendance'],
    to: register('month'),
    find: 'print',
    perm: 'reports.view',
  },
  // The first page of the office, and of a teacher
  { id: 'streak', name: 'dashboard.streakTitle', icon: 'absent', at: ['nav.today'], to: '/dashboard', find: 'streak', when: office },
  { id: 'atRisk', name: 'dashboard.atRisk', icon: 'warning', at: ['nav.today'], to: '/dashboard', find: 'at-risk', when: office },
  { id: 'trend', name: 'dashboard.trend', icon: 'attendance', at: ['nav.today'], to: '/dashboard', find: 'trend', when: office },
  { id: 'birthdays', name: 'dashboard.birthdays', icon: 'birthday', at: ['nav.today'], to: '/dashboard', find: 'birthdays', when: office },
  { id: 'taught', name: 'dashboard.syllabusProgress', icon: 'syllabus', at: ['nav.today'], to: '/dashboard', find: 'taught', when: office },
  {
    id: 'classDiary',
    name: 'today.classNote',
    icon: 'note',
    at: ['nav.today'],
    to: '/',
    find: 'class-diary',
    perm: 'diary.write',
    writes: true,
    when: (x) => !office(x),
  },
  // Children
  { id: 'addStudent', name: 'students.add', icon: 'addPerson', at: ['nav.students'], to: '/students?new=1', perm: 'students.write', writes: true },
  { id: 'importStudents', name: 'import.title', icon: 'upload', at: ['nav.students'], to: '/students/import', perm: 'students.import', writes: true },
  {
    id: 'template',
    name: 'import.downloadTemplate',
    icon: 'download',
    at: ['nav.students', 'import.title'],
    to: '/students/import',
    find: 'template',
    perm: 'students.import',
    writes: true,
  },
  { id: 'downloadStudents', name: 'search.names.downloadStudents', icon: 'download', at: ['nav.students'], to: '/students', find: 'excel', when: office },
  { id: 'leftStudents', name: 'search.names.leftStudents', icon: 'students', at: ['nav.students'], to: LEFT },
  { id: 'graduated', name: 'search.names.graduated', icon: 'students', at: ['nav.students'], to: '/students?status=graduated' },
  { id: 'allYears', name: 'students.allYears', icon: 'search', at: ['nav.students'], to: '/students?status=all&allYears=true' },
  { id: 'editStudent', name: 'students.edit', icon: 'edit', to: '/students', perm: 'students.write', writes: true, first: 'child' },
  { id: 'studentPhoto', name: 'search.names.studentPhoto', icon: 'camera', to: '/students', perm: 'students.write', writes: true, first: 'child' },
  {
    id: 'studentNote',
    name: 'search.names.studentNote',
    icon: 'note',
    to: '/students',
    perm: 'diary.write',
    writes: true,
    first: 'child',
    then: 'students.tabs.diary',
  },
  { id: 'healthCheck', name: 'health.add', icon: 'health', to: '/students', perm: 'health.write', writes: true, first: 'child', then: 'students.tabs.health' },
  { id: 'pastYears', name: 'search.names.pastYears', icon: 'history', to: '/students', first: 'child', then: 'students.tabs.history' },
  {
    id: 'markLeft',
    name: 'students.markLeft',
    icon: 'logout',
    to: '/students',
    perm: 'students.leave',
    writes: true,
    first: 'child',
    then: 'students.tabs.details',
  },
  { id: 'readmit', name: 'students.readmit', icon: 'addPerson', to: LEFT, perm: 'students.leave', writes: true, first: 'child' },
  { id: 'certificate', name: 'certificate.open', icon: 'certificate', to: LEFT, perm: 'students.leave', first: 'child' },
  // Lessons and marks
  { id: 'results', name: 'search.names.results', icon: 'marks', at: ['nav.marks'], to: '/marks/results', perm: 'marks.write' },
  { id: 'schoolCard', name: 'cards.tab', icon: 'marks', at: ['nav.marks'], to: '/marks/cards', perm: 'marks.write' },
  { id: 'reportCards', name: 'search.names.reportCards', icon: 'print', at: ['nav.marks'], to: '/marks/results', find: 'report-cards', perm: 'reports.view' },
  { id: 'rollNumbers', name: 'rolls.button', icon: 'numbers', at: ['nav.students'], to: '/students', perm: 'students.write', writes: true, first: 'class' },
  {
    id: 'reportCardOf',
    name: 'marks.reportCard',
    icon: 'print',
    to: '/students',
    first: 'child',
    then: 'students.tabs.studies',
    when: ({ access }) => !can(access, 'marks.write'),
  },
  ...[
    ['marksFirst', 'S1'],
    ['marksSecond', 'S2'],
    ['marksAnnual', 'ANNUAL'],
  ].map(([id, term]) => ({ id, name: `marks.terms.${term}`, icon: 'marks', at: ['nav.marks'], to: `/marks?term=${term}`, perm: 'marks.write' })),
  { id: 'markTaught', name: 'today.markTopics', icon: 'done', at: ['nav.syllabus'], to: '/syllabus', perm: 'syllabus.complete', writes: true },
  { id: 'editPlan', name: 'syllabus.edit', icon: 'edit', to: '/syllabus', perm: 'syllabus.edit', writes: true, first: 'subject' },
  // Classes
  ...[
    ['classList', 'sections'],
    ['classLevels', 'grades'],
    ['activities', 'activities'],
  ].map(([id, tab]) => ({
    id,
    name: `classes.tabs.${tab}`,
    icon: 'classes',
    at: ['nav.classesSubjects'],
    tab: true,
    to: `/classes?tab=${tab}`,
    perm: 'structure.manage',
  })),
  {
    id: 'addClass',
    name: 'classes.addSection',
    icon: 'add',
    at: ['nav.classesSubjects'],
    to: '/classes',
    find: 'add-class',
    perm: 'structure.manage',
    writes: true,
  },
  { id: 'subjects', name: 'classes.subjects', icon: 'syllabus', to: '/classes', perm: 'structure.manage', first: 'class' },
  { id: 'classTeacher', name: 'classes.classTeacher', icon: 'staff', to: '/classes', perm: 'structure.manage', first: 'class' },
  {
    id: 'addGrade',
    name: 'classes.addGrades',
    icon: 'add',
    at: ['nav.classesSubjects', 'classes.tabs.grades'],
    to: '/classes?tab=grades',
    find: 'add-grade',
    perm: 'structure.manage',
  },
  {
    id: 'addActivity',
    name: 'search.names.addActivity',
    icon: 'add',
    at: ['nav.classesSubjects', 'classes.tabs.activities'],
    to: '/classes?tab=activities',
    find: 'add-activity',
    perm: 'structure.manage',
    writes: true,
  },
  // Teachers and staff
  { id: 'addStaff', name: 'staff.add', icon: 'addPerson', at: ['nav.staff'], to: '/staff?new=1', perm: 'users.manage' },
  { id: 'reviewPoints', name: 'work.pointsTitle', icon: 'edit', at: ['nav.teacherWork'], to: '/teacher-work/points', perm: 'org.manage' },
  { id: 'roles', name: 'roles.title', icon: 'lock', at: ['nav.staff'], to: '/staff/roles', perm: 'org.manage' },
  {
    id: 'staffMachine',
    name: 'staffAttendance.addMachine',
    icon: 'history',
    at: ['nav.staffAttendance'],
    to: '/staff-attendance?new=1',
    perm: 'staff.attendance',
  },
  {
    id: 'staffLink',
    name: 'staffAttendance.tabs.people',
    icon: 'staff',
    at: ['nav.staffAttendance'],
    tab: true,
    to: '/staff-attendance?tab=people',
    perm: 'staff.attendance',
  },
  {
    id: 'staffMonth',
    name: 'staffAttendance.monthPlace',
    icon: 'register',
    at: ['nav.staffAttendance'],
    to: '/staff-attendance?period=month',
    perm: 'staff.attendance',
  },
  { id: 'myWork', name: 'work.mine', icon: 'photo', at: ['nav.me'], to: '/my-work', perm: 'syllabus.complete' },
  { id: 'inactiveStaff', name: 'staff.inactive', icon: 'staff', at: ['nav.staff'], tab: true, to: '/staff?status=inactive', perm: 'users.manage' },
  { id: 'resetPassword', name: 'staff.resetPassword', icon: 'lock', to: '/staff', perm: 'users.manage', first: 'person', then: 'staff.tabs.profile' },
  {
    id: 'giveClass',
    name: 'staff.assignTitle',
    icon: 'classes',
    to: '/staff',
    perm: 'users.manage',
    writes: true,
    first: 'person',
    then: 'staff.tabs.assignments',
  },
  // Years and holidays
  { id: 'newYear', name: 'years.startNew', icon: 'rollover', at: ['nav.years'], to: '/years/new', perm: 'years.manage' },
  {
    id: 'unplaced',
    name: 'years.childrenTitle',
    icon: 'students',
    at: ['nav.years'],
    to: ({ yearId }) => `/years/${yearId}/children`,
    perm: 'years.manage',
    when: ({ yearId }) => yearId,
  },
  { id: 'unlockYear', name: 'years.unlock', icon: 'lock', at: ['nav.years'], to: '/years', find: 'unlock', perm: 'years.manage' },
  {
    id: 'addHoliday',
    name: 'holidays.addTitle',
    icon: 'holidays',
    at: ['nav.holidays'],
    to: '/holidays',
    find: 'add-holiday',
    perm: 'structure.manage',
    writes: true,
  },
  // School settings
  { id: 'colours', name: 'school.tabs.look', icon: 'look', at: ['nav.school'], tab: true, to: '/school?tab=look', perm: 'school.manage' },
  { id: 'schools', name: 'school.tabs.organization', icon: 'school', at: ['nav.school'], tab: true, to: '/school?tab=organization', perm: 'org.manage' },
  ...[
    ['weeklyOffs', 'school.weeklyOffs', 'holidays', 'weekly-offs'],
    ['logo', 'school.uploadLogo', 'photo', 'logo'],
    ['editDays', 'school.editDays', 'lock', 'attendanceEditDays'],
    ['schoolName', 'school.name', 'edit', 'name'],
    ['schoolAddress', 'school.address', 'edit', 'address'],
    ['schoolCity', 'school.location', 'edit', 'location'],
    ['schoolPhone', 'school.contactNumber', 'edit', 'contactNumber'],
    ['udise', 'school.udiseCode', 'edit', 'udiseCode'],
    ['schoolLanguage', 'school.defaultLanguage', 'edit', 'defaultLanguage'],
    ['grPrefix', 'school.grPrefix', 'edit', 'grPrefix'],
  ].map(([id, name, icon, find]) => ({ id, name, icon, at: SCHOOL, to: '/school?tab=school', find, perm: 'school.manage' })),
  { id: 'colourStrength', name: 'look.strength', icon: 'look', at: COLOURS, to: '/school?tab=look', find: 'colour-strength', perm: 'school.manage' },
  { id: 'addSchool', name: 'school.addSchool', icon: 'add', at: TRUST, to: '/school?tab=organization', find: 'add-school', perm: 'org.manage' },
  { id: 'trustName', name: 'school.renameTrust', icon: 'edit', at: TRUST, to: '/school?tab=organization', find: 'trust-name', perm: 'org.manage' },
  { id: 'closeSchool', name: 'school.archive', icon: 'school', at: TRUST, to: '/school?tab=organization', find: 'close-school', perm: 'org.manage' },
  // Me
  { id: 'changePassword', name: 'auth.changePassword', icon: 'lock', at: ['nav.me'], to: '/me', find: 'password' },
  { id: 'language', name: 'profile.language', icon: 'me', at: ['nav.me'], to: '/me', find: 'language' },
  { id: 'textSize', name: 'profile.textSize', icon: 'look', at: ['nav.me'], to: '/me', find: 'text-size' },
  { id: 'myColours', name: 'look.mine', icon: 'look', at: ['nav.me'], to: '/me/look' },
  // Seen only by those who have their own colours; the others choose that first.
  { id: 'easyToRead', name: 'look.strong', icon: 'look', at: ['nav.me', 'look.mine'], to: '/me/look', find: ['strong', 'own-colours'] },
  { id: 'myPhoto', name: 'search.names.myPhoto', icon: 'camera', at: ['nav.me'], to: '/me', find: 'my-photo' },
  {
    id: 'switchSchool',
    name: 'search.names.switchSchool',
    icon: 'school',
    at: ['nav.me'],
    to: '/me',
    find: 'switch-school',
    when: ({ schools }) => schools > 1,
  },
  { id: 'install', name: 'install.title', icon: 'install', at: ['nav.me'], to: '/me', find: 'install', when: (x) => x.canInstall },
  { id: 'help', name: 'profile.help', icon: 'help', at: ['nav.me'], to: '/me', find: 'help' },
  { id: 'logout', name: 'auth.logout', icon: 'logout', at: ['nav.me'], to: '/me', find: 'logout' },
];

// The pages of the menu are found by themselves: also a new one, by its name.
const PAGES = NAV.map(({ to, key, icon, show }) => ({ id: key, name: `nav.${key}`, hint: `nav.hints.${key}`, icon, to, when: ({ access }) => show(access) }));
export const PLACES = [...PAGES, ...PARTS];

// What this person can use here and now. `now`: { role, access, readOnly, yearId, schools, canInstall }.
export const placesFor = (now) =>
  PLACES.filter((p) => (!p.perm || can(now.access, p.perm)) && !(p.writes && now.readOnly) && (!p.when || p.when(now))).map((p) =>
    typeof p.to === 'function' ? { ...p, to: p.to(now) } : p,
  );

// What it is and where: "Tab in School settings", "First open the child, then “Health”".
export function whereIs(t, { hint, at, tab, first, then }) {
  if (hint) return t(hint);
  if (first) return t(then ? `search.first.${first}Tab` : `search.first.${first}`, { tab: then && t(then) });
  return t(tab ? 'search.tabIn' : 'search.in', { place: at.map((k) => t(k)).join(', ') });
}

// Before anything is typed: what this person needs most.
const OFTEN = {
  teacher: ['takeAttendance', 'registerMonth', 'addStudent', 'classDiary', 'marks', 'language'],
  clerk: ['addStudent', 'downloadStudents', 'downloadAttendance', 'leftStudents', 'importStudents', 'changePassword'],
  office: ['downloadAttendance', 'addStudent', 'addStaff', 'addHoliday', 'weeklyOffs', 'reportCards'],
};
export const oftenNeeded = (places, role) => (OFTEN[role] ?? OFTEN.office).map((id) => places.find((p) => p.id === id)).filter(Boolean);

// --- The tabs of a child, a class, a person and a subject ----------------------------------------------------------------
// `words`: their other names, under `search.tabs.<kind>.<id>`. `may({ role, mine, teaches })`: who can open it.
const attends = ({ role, mine }) => role !== 'teacher' || mine;
export const TABS_OF = {
  students: [
    { id: 'studies', name: 'students.tabs.studies', icon: 'marks', to: ({ id }) => `/students/${id}` },
    { id: 'diary', name: 'students.tabs.diary', icon: 'note', to: ({ id }) => `/students/${id}?tab=diary` },
    { id: 'health', name: 'students.tabs.health', icon: 'health', to: ({ id }) => `/students/${id}?tab=health` },
    { id: 'details', name: 'students.tabs.details', icon: 'details', to: ({ id }) => `/students/${id}?tab=details` },
    { id: 'history', name: 'students.tabs.history', icon: 'history', to: ({ id }) => `/students/${id}?tab=history` },
    { id: 'reportCard', name: 'marks.reportCard', icon: 'print', to: ({ id }) => `/report-card/${id}` },
  ],
  sections: [
    { id: 'attendance', name: 'nav.attendance', icon: 'attendance', to: ({ id }) => `/attendance/${id}`, may: attends },
    { id: 'children', name: 'nav.students', icon: 'students', to: ({ id }) => `/students?sectionId=${id}` },
    { id: 'register', name: 'search.names.register', icon: 'register', to: ({ id }) => `${register('month')}&section=${id}`, perm: 'reports.view' },
    { id: 'syllabus', name: 'nav.syllabus', icon: 'syllabus', to: ({ id }) => `/syllabus?sectionId=${id}` },
    {
      id: 'marks',
      name: 'nav.marks',
      icon: 'marks',
      to: ({ id }) => `/marks?sectionId=${id}`,
      perm: 'marks.write',
      may: ({ role, teaches }) => role !== 'teacher' || teaches,
    },
    { id: 'results', name: 'nav.results', icon: 'marks', to: ({ id }) => `/marks/results?sectionId=${id}`, perm: 'reports.view' },
    { id: 'page', name: 'search.names.classPage', icon: 'classes', to: ({ id }) => `/classes/${id}`, perm: 'structure.manage' },
  ],
  staff: [
    { id: 'profile', name: 'staff.tabs.profile', icon: 'details', perm: 'users.manage', to: ({ id }) => `/staff/${id}` },
    { id: 'assignments', name: 'staff.tabs.assignments', icon: 'classes', perm: 'users.manage', to: ({ id }) => `/staff/${id}?tab=assignments` },
    { id: 'work', name: 'staff.tabs.work', icon: 'photo', perm: 'work.review', to: ({ id }) => `/staff/${id}?tab=work` },
    { id: 'activity', name: 'staff.tabs.activity', icon: 'audit', perm: 'users.manage', to: ({ id }) => `/staff/${id}?tab=activity` },
    { id: 'password', name: 'staff.resetPassword', icon: 'lock', perm: 'users.manage', to: ({ id }) => `/staff/${id}`, find: 'reset-password', quiet: true },
  ],
  subjects: [
    { id: 'topics', name: 'nav.syllabus', icon: 'syllabus', to: ({ id }) => `/syllabus/subjects/${id}` },
    {
      id: 'marks',
      name: 'nav.marks',
      icon: 'marks',
      to: ({ id, sectionId }) => `/marks?sectionId=${sectionId}&subjectId=${id}`,
      perm: 'marks.write',
      may: ({ role, teaches }) => role !== 'teacher' || teaches,
    },
  ],
};
// The tabs of one thing that this person may open. A class opens at its page, or at its children for those who have no such page.
export const tabsOf = (kind, now) => (TABS_OF[kind] ?? []).filter((x) => (!x.perm || can(now.access, x.perm)) && (!x.may || x.may(now)));
export const homeOf = (kind, tabs) => (kind === 'sections' ? (tabs.find((x) => x.id === 'page') ?? tabs.find((x) => x.id === 'children')) : tabs[0]);
