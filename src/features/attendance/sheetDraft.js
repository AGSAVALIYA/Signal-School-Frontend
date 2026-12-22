import { session } from '../../api/session';

// Marks tapped but not saved yet, kept for this tab only (sessionStorage). Cheap phones drop a page from memory when a
// call comes in; the teacher then finds the marks as they were. Only ids and P/A/L are stored, never names.
const PREFIX = 'ss.sheet.';
const keyOf = ({ sectionId, date }) => `${PREFIX}${session.get().userId}.${sectionId}.${date}`;

export const sheetDraft = {
  get(sheet) {
    try {
      return JSON.parse(sessionStorage.getItem(keyOf(sheet)));
    } catch {
      return null;
    }
  },
  set(sheet, marks) {
    try {
      if (marks) sessionStorage.setItem(keyOf(sheet), JSON.stringify(marks));
      else sessionStorage.removeItem(keyOf(sheet));
    } catch {
      /* storage blocked: the marks live as long as the page */
    }
  },
};

export function clearSheetDrafts() {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* storage blocked: nothing was kept */
  }
}
