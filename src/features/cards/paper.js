// What is written on the card, in the words and numerals of the card (Marathi).
export const deva = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);

// "Std 8 B" is "८ वी B" on the card; other names stay as the school writes them.
export function classOnCard(name) {
  if (/^(senior|sr\.?|upper)\s*kg$/i.test(name)) return 'मोठा शिशु';
  if (/^(junior|jr\.?|lower)\s*kg$/i.test(name)) return 'छोटा शिशु';
  if (/^nursery$/i.test(name)) return 'नर्सरी';
  const std = name.match(/^(?:std|class)\.?\s*(\d+)\s*(.*)$/i);
  return std ? [`${deva(std[1])} ${{ 1: 'ली', 2: 'री', 3: 'री', 4: 'थी' }[std[1]] ?? 'वी'}`, std[2]].filter(Boolean).join(' ') : name;
}

// The age in whole years on a day; of many children only the year of birth is known.
function ageOn(day, { dob, estimatedBirthYear }) {
  const year = Number(day.slice(0, 4));
  if (dob) return year - Number(dob.slice(0, 4)) - (day.slice(5) < dob.slice(5) ? 1 : 0);
  return estimatedBirthYear ? year - estimatedBirthYear : null;
}

// `today`: YYYY-MM-DD. The card of an earlier year says how old the child was at its end.
export function coverOf({ student, section, year, today }) {
  const age = ageOn(today < year.endDate ? today : year.endDate, student);
  return {
    name: student.marathiName || student.name,
    class: classOnCard(section),
    year: deva(year.name),
    age: age > 0 ? `${deva(age)} वर्षे` : '',
    born: student.dob ? deva(student.dob.split('-').reverse().join('/')) : student.estimatedBirthYear ? `${deva(student.estimatedBirthYear)} (अंदाजे)` : '',
  };
}

// The card runs from June to May; a school year that starts in April has these months at the end of the row.
export const MONTHS = [6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5];
export const monthRows = (months) =>
  ['present', 'absent', 'weight', 'height'].map((what) =>
    MONTHS.map((month) => (months[month]?.[what] === undefined || months[month][what] === null ? '' : deva(months[month][what]))),
  );
