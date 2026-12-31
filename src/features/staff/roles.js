// What a role may do, in the groups and the order in which the page shows it. The words are `roles.can.<permission>`; which of them a
// role can get comes from the API (`offered`).
export const GROUPS = {
  children: ['students.write', 'students.aadhaar', 'students.gr', 'health.write', 'students.leave', 'students.import'],
  lessons: ['attendance.write', 'attendance.override', 'diary.write', 'syllabus.complete', 'syllabus.edit', 'marks.write', 'books.manage'],
  look: ['reports.view', 'staff.attendance', 'work.review', 'audit.view'],
  run: ['structure.manage', 'years.manage', 'users.manage', 'school.manage'],
};
export const wordOf = (perm) => `roles.can.${perm.replace('.', '_')}`;

// A right that needs another one: unlocking days without taking attendance would do nothing.
const NEEDS = { 'attendance.override': 'attendance.write' };
export function toggle(permissions, perm) {
  if (permissions.includes(perm)) return permissions.filter((p) => p !== perm && NEEDS[p] !== perm);
  return [...new Set([...permissions, perm, NEEDS[perm]].filter(Boolean))];
}

// In the form a role is one word: "teacher", or "r12" for a role of the trust.
export const keyOf = (x) => (x.staffRoleId ? `r${x.staffRoleId}` : x.role);
export const roleBody = (key) => (/^r\d+$/.test(key) ? { staffRoleId: Number(key.slice(1)) } : { role: key });

// The same rights, in whatever order.
export const same = (a, b) => a.length === b.length && a.every((p) => b.includes(p));
