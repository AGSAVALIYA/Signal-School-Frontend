// The five printed cards of Signal Shala (गुणपत्रिका), six pages each: what a teacher fills in, and where it stands on the paper.
// The pages themselves are pictures of the school's own design (pages/), so a card looks exactly like the one from the printer.
// Words that are printed on the card stay in Marathi in every language of the app: the teacher finds the line on the paper.
// Places of the answers, as the API knows them (its modules/marks/forms.js): "3.2.1" is section 3, line 2, term 1.
// Never change the order of sections or lines: what schools have filled in belongs to these numbers.
import high from './designs/high';
import jkg from './designs/jkg';
import kg from './designs/kg';
import low from './designs/low';
import mid from './designs/mid';

export const TERMS = [1, 2, 3, 4]; // तिमाही, सहामाही, नवमाही, वार्षिक
export const TERM_NAMES = ['तिमाही', 'सहामाही', 'नवमाही', 'वार्षिक'];
export const GRADES = { A: 'अ', B: 'ब', C: 'क' };
export const GRADE_NAMES = { A: 'उत्तम', B: 'समाधानकारक', C: 'सराव आवश्यक' };
export const halfOf = (term) => ({ 2: 1, 4: 2 })[term]; // what is asked twice a year: 1 सहामाही, 2 वार्षिक

export const CARE = ['शारीरिक स्वच्छता', 'शाळेतून दिलेल्या शै. साहित्याची देखभाल', 'शालेय गणवेशाची स्वच्छता', 'इतर वस्तू'];
export const HOME = ['पालकांची मुलांशी वर्तणूक', 'पालकांनी राखलेली स्वच्छता', 'शाळेतील मुलांबाबतची चौकशी', 'मुलांना भीख मागण्यास न पाठवणे'];
export const TITLES = {
  meet: 'पालकभेटी',
  topic: 'पालकसभा विषय',
  who: 'पालक उपस्थिती',
  care: 'विद्यार्थ्यांच्या चांगल्या / वाईट वर्तनाबद्दलची नोंद',
  home: 'पालकांच्या वर्तणुकीची नोंद',
  nature: 'माझा भावनिक व सामाजिक विकास',
  about: 'एकंदरीत विद्यार्थ्याविषयी',
  skills: 'विद्यार्थ्यांच्या कौशल्याविषयी विशेष नोंद',
  remark: 'शेरा',
};
// The words of the final report (FinalReport.jsx), in the language of the cards.
export const FINAL_NAME = 'अंतिम';
export const FINAL_WORDS = {
  title: 'अंतिम अहवाल',
  name: 'नाव',
  class: 'इयत्ता',
  roll: 'हजेरी क्रमांक',
  register: 'रजिस्टर क्रमांक',
  born: 'जन्मदिनांक',
  guardian: 'पालक',
  attendance: 'उपस्थिती',
  progress: 'वर्षभरातील प्रगती',
  section: 'विभाग',
  year: 'संपूर्ण वर्ष',
  yearShort: 'वर्ष',
  whole: 'एकूण',
  lines: 'ओळी',
  averages: 'विभागाची व वर्षाची श्रेणी म्हणजे त्यातील सर्व ओळींच्या श्रेणींची सरासरी.',
  months: 'उपस्थिती, वजन व उंची',
  month: 'महिना',
  total: 'एकूण',
  monthRows: ['हजर दिवस', 'गैरहजर दिवस', 'वजन', 'उंची'],
  marks: 'विषयवार गुण',
  trait: 'स्वभाव',
  comments: 'सर्व अभिप्राय व शेरा',
  about: 'कशाबद्दल',
  term: 'सत्र',
  comment: 'अभिप्राय',
  details: 'सर्व ओळींच्या श्रेणी',
  short: ['ति.', 'सहा.', 'नव.', 'वा.'],
  signs: ['वर्गशिक्षकाची सही', 'मुख्याध्यापकाची सही', 'पालकांची सही'],
};
export const MONTH_NAMES = { 6: 'जून', 7: 'जुलै', 8: 'ऑग.', 9: 'सप्टें.', 10: 'ऑक्टो.', 11: 'नोव्हें.', 12: 'डिसें.', 1: 'जाने.', 2: 'फेब्रु.', 3: 'मार्च', 4: 'एप्रि.', 5: 'मे' };
export const WHO = { mother: 'आई', father: 'वडील', both: 'आई, वडील' };

// Each design in a file of its own. `rows`: top of every line of boxes in percent of the page, page by page, in the order of the lines.
export const FORMS = { jkg, kg, low, mid, high };

// A few words beside a grade: their place is that of the grade with ".note". As many letters as fit on the paper (CardPaper.jsx).
export const noteOf = (place) => `${place}.note`;
export const NOTE = 60;
export const REMARK_NOTE = 120;

// All lines of a card: { id: '3.2', text }.
export const linesOf = (form) => form.sections.flatMap(([, , lines], s) => lines.map((text, n) => ({ id: `${s + 1}.${n + 1}`, text })));

// How much of a term is filled in: only the skills count, the rest is not needed for every child.
export function progress(form, answers, term) {
  const lines = linesOf(form);
  return { done: lines.filter(({ id }) => answers[`${id}.${term}`]).length, total: lines.length };
}

// The same for all four terms.
export function progressOfYear(form, answers) {
  const terms = TERMS.map((term) => progress(form, answers, term));
  return { done: terms.reduce((sum, x) => sum + x.done, 0), total: terms.length * terms[0].total };
}

// The empty skills of a term, filled with one grade, or (`grade` null) with what the term before says.
export function fillIn(form, answers, term, grade) {
  const more = linesOf(form)
    .map(({ id }) => [`${id}.${term}`, grade ?? answers[`${id}.${term - 1}`]])
    .filter(([place, value]) => value && !answers[place]);
  return { ...answers, ...Object.fromEntries(more) };
}

// The places that differ from what is saved, to send; an emptied one is null.
export const changes = (answers, saved) =>
  Object.fromEntries(
    [...new Set([...Object.keys(answers), ...Object.keys(saved)])]
      .map((place) => [place, answers[place] || null])
      .filter(([place, value]) => value !== (saved[place] || null)),
  );

// The term that is being written now, by how much of the school year is over.
export function termNow(year, today) {
  if (!year) return 1; // it is still on its way
  const [from, to, now] = [year.startDate, year.endDate, today].map(Date.parse);
  const part = (now - from) / (to - from);
  return part < 0.33 ? 1 : part < 0.58 ? 2 : part < 0.83 ? 3 : 4;
}
