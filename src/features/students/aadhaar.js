// Aadhaar numbers: how they are written, and whether one can be right. The same check as on the server (src/utils/aadhaar.js there).
const D = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'];
const P = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258'];

const digitsOf = (text) => text.replace(/[\s-]/g, '');
export const isAadhaar = (text) => {
  const n = digitsOf(text);
  return /^[2-9]\d{11}$/.test(n) && [...n].reverse().reduce((sum, digit, i) => Number(D[sum][P[i % 8][digit]]), 0) === 0;
};
export const inFours = (number) => number.replace(/(\d{4})(?=\d)/g, '$1 ');
// What is shown of a saved number; the form sends it only when something else was typed.
export const masked = (last4) => (last4 ? `XXXX XXXX ${last4}` : '');
