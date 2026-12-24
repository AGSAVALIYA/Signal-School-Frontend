// What somebody typed into a box for a number. The digits of Hindi, Marathi and Gujarati count too, and a comma is a point.
//   null: nothing typed        NaN: something else ("45-", "4e")
// Such a box is a text box: a number box of the browser hands "45-" over as empty, and the mark would be wiped unseen.
export function typedNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  const text = value
    .trim()
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x0966)
    .replace(/[૦-૯]/g, (d) => d.charCodeAt(0) - 0x0ae6)
    .replace(',', '.');
  if (!text) return null;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : NaN;
}
