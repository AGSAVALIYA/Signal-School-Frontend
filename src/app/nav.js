import { can, roleOf } from '../shared/utils/permissions';

// Navigation is data, filtered by permission: add a page by adding one entry. `group` orders the side menu. The words are in the texts:
// `nav.<key>`, and `nav.hints.<key>` says in a few words what is inside.
export const NAV = [
  { to: '/', key: 'today', icon: 'today', group: 'daily', show: (r) => roleOf(r) === 'teacher' },
  { to: '/dashboard', key: 'today', icon: 'today', group: 'daily', show: (r) => can(r, 'reports.view') && roleOf(r) !== 'teacher' },
  { to: '/attendance', key: 'attendance', icon: 'attendance', group: 'daily', show: () => true },
  { to: '/students', key: 'students', icon: 'students', group: 'daily', show: () => true },
  { to: '/syllabus', key: 'syllabus', icon: 'syllabus', group: 'daily', show: () => true },
  { to: '/marks', key: 'marks', icon: 'marks', group: 'daily', show: (r) => can(r, 'marks.write') },
  { to: '/marks/results', key: 'results', icon: 'marks', group: 'daily', show: (r) => can(r, 'reports.view') && !can(r, 'marks.write') },
  // For teachers on a phone the bar ends before this one: their books stand on Today and in the syllabus.
  { to: '/books', key: 'books', icon: 'books', group: 'daily', show: () => true },
  { to: '/follow-ups', key: 'followUps', icon: 'health', group: 'daily', show: (r) => can(r, 'reports.view') },
  { to: '/teacher-work', key: 'teacherWork', icon: 'photo', group: 'daily', show: (r) => can(r, 'work.review') },
  { to: '/classes', key: 'classesSubjects', icon: 'classes', group: 'setup', show: (r) => can(r, 'structure.manage') },
  { to: '/staff', key: 'staff', icon: 'staff', group: 'setup', show: (r) => can(r, 'users.manage') },
  { to: '/staff-attendance', key: 'staffAttendance', icon: 'history', group: 'setup', show: (r) => can(r, 'staff.attendance') },
  { to: '/years', key: 'years', icon: 'years', group: 'setup', show: (r) => can(r, 'years.manage') },
  { to: '/holidays', key: 'holidays', icon: 'holidays', group: 'setup', show: (r) => can(r, 'structure.manage') },
  { to: '/school', key: 'school', icon: 'school', group: 'setup', show: (r) => can(r, 'school.manage') },
  { to: '/audit', key: 'audit', icon: 'audit', group: 'other', show: (r) => can(r, 'audit.view') },
  { to: '/me', key: 'me', icon: 'me', group: 'other', show: () => true },
];

export const isActive = (pathname, to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));

// What the "New" button offers: `writes` needs a year that can be changed.
export const NEW = [
  { to: '/students?new=1', key: 'students.add', icon: 'addPerson', perm: 'students.write', writes: true },
  { to: '/attendance', key: 'today.takeAttendance', icon: 'attendance', perm: 'attendance.write', writes: true },
  { to: '/staff?new=1', key: 'staff.add', icon: 'staff', perm: 'users.manage' },
  { to: '/holidays', key: 'holidays.addTitle', icon: 'holidays', perm: 'structure.manage', writes: true },
  { to: '/classes', key: 'classes.addSection', icon: 'classes', perm: 'structure.manage', writes: true },
  { to: '/students/import', key: 'import.title', icon: 'upload', perm: 'students.import', writes: true },
];
export const newFor = (who, readOnly) => NEW.filter((n) => can(who, n.perm) && !(n.writes && readOnly));
