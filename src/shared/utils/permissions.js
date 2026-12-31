import i18n from '../../i18n';

// Mirrors backend src/config/permissions.js for showing/hiding UI. The server stays the authority. This is the standard: a trust can
// change what a role may do and make roles of its own, so screens ask with `access` of useAuth(), what the server says about this person.
// The role `support` (staff who do not teach) has no permission and no login.
const P = {
  'org.manage': ['owner'],
  'school.manage': ['owner', 'admin'],
  'years.manage': ['owner', 'admin'],
  'structure.manage': ['owner', 'admin'],
  'users.manage': ['owner', 'admin'],
  'staff.attendance': ['owner', 'admin'],
  'work.review': ['owner', 'admin'],
  'students.write': ['owner', 'admin', 'clerk', 'teacher'],
  'students.leave': ['owner', 'admin', 'clerk'],
  'students.import': ['owner', 'admin', 'clerk'],
  'students.aadhaar': ['owner', 'admin', 'clerk'],
  'students.gr': ['owner', 'admin', 'clerk'],
  'attendance.write': ['owner', 'admin', 'teacher'],
  'attendance.override': ['owner', 'admin'],
  'diary.write': ['owner', 'admin', 'teacher'],
  'health.write': ['owner', 'admin', 'clerk', 'teacher'],
  'syllabus.edit': ['owner', 'admin'],
  'syllabus.complete': ['owner', 'admin', 'teacher'],
  'marks.write': ['owner', 'admin', 'teacher'],
  'books.manage': ['owner', 'admin'], // a book of all schools: owner only
  'reports.view': ['owner', 'admin', 'clerk', 'teacher'],
  'audit.view': ['owner', 'admin'],
};

// `who`: { role, permissions } of useAuth().access, or the name of a built-in role.
export const roleOf = (who) => (typeof who === 'object' ? who?.role : who);
export const can = (who, perm) => (who?.permissions ? who.permissions.includes(perm) : Boolean(P[perm]?.includes(roleOf(who))));
// Owners and principals: they may also change what others wrote. A role of the trust never is one of them.
export const isStaff = (who) => ['owner', 'admin'].includes(roleOf(who));
// The name of somebody's role in the language of the app: the trust's own word for it, or the usual one.
export const roleName = (t, x) => x?.roleNames?.[i18n.language] || x?.roleName || (x?.role ? t(`staff.roles.${x.role}`) : '');
