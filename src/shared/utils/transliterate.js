// How a person's name is written in the other languages of the app, worked out on the phone: names of children are never sent to a
// service for translation. Marathi and Hindi share their letters, Gujarati has the same ones in another shape. From English letters it
// is a good guess (Std "Patil" → पाटील from the list, others by sound), which somebody reads before it is saved.
import { languageOf } from './otherNames';

// Usual first names and surnames, as they are written.
const KNOWN = Object.fromEntries(
  `aarav आरव|aarti आरती|arti आरती|aditi अदिती|aditya आदित्य|ajay अजय|akash आकाश|amit अमित|amol अमोल|anand आनंद|anil अनिल|anita अनिता|anjali अंजली|ankit अंकित|ankita अंकिता|anu अनु|aparna अपर्णा|arjun अर्जुन|arun अरुण|aryan आर्यन|asha आशा|ashok अशोक|ashwini अश्विनी|atul अतुल|avinash अविनाश|ayesha आयेशा|ayush आयुष|bala बाळा|bharat भारत|bharati भारती|bhavna भावना|chetan चेतन|deepa दीपा|deepak दीपक|dipak दीपक|dev देव|dilip दिलीप|dinesh दिनेश|divya दिव्या|durga दुर्गा|farhan फरहान|fatima फातिमा|ganesh गणेश|gaurav गौरव|gauri गौरी|gayatri गायत्री|geeta गीता|gita गीता|gopal गोपाळ|govind गोविंद|hari हरी|harsh हर्ष|imran इम्रान|isha ईशा|ishwar ईश्वर|jay जय|jaya जया|jyoti ज्योती|kailas कैलास|kajal काजल|kamal कमल|karan करण|kartik कार्तिक|kavita कविता|kavya काव्या|khushi खुशी|kiran किरण|kishor किशोर|komal कोमल|krishna कृष्णा|lakshmi लक्ष्मी|laxmi लक्ष्मी|laxman लक्ष्मण|lata लता|madhuri माधुरी|mahesh महेश|mangal मंगल|mangesh मंगेश|manisha मनीषा|manoj मनोज|maya माया|meena मीना|meera मीरा|mohan मोहन|mohammed मोहम्मद|mukesh मुकेश|naresh नरेश|neha नेहा|nikita निकिता|nilesh निलेश|nisha निशा|nitin नितीन|om ओम|pallavi पल्लवी|pankaj पंकज|payal पायल|pooja पूजा|puja पूजा|pradeep प्रदीप|prakash प्रकाश|prashant प्रशांत|pratik प्रतीक|priya प्रिया|priyanka प्रियंका|radha राधा|rahul राहुल|raj राज|raju राजू|rajesh राजेश|ram राम|ramesh रमेश|rani राणी|ravi रवी|rekha रेखा|riya रिया|rohan रोहन|rohit रोहित|roshni रोशनी|sachin सचिन|sagar सागर|sai साई|sakshi साक्षी|salman सलमान|sandeep संदीप|sandesh संदेश|sangita संगीता|sanjay संजय|santosh संतोष|sarika सारिका|savita सविता|seema सीमा|shankar शंकर|shanti शांती|sharad शरद|sheetal शीतल|shital शीतल|shiv शिव|shivani शिवानी|shraddha श्रद्धा|shreya श्रेया|shruti श्रुती|shubham शुभम|simran सिमरन|sita सीता|sneha स्नेहा|sonali सोनाली|sonu सोनू|subhash सुभाष|sudhir सुधीर|sunil सुनील|sunita सुनीता|suraj सूरज|suresh सुरेश|swati स्वाती|tanvi तन्वी|tejas तेजस|uma उमा|usha उषा|vaishali वैशाली|vaishnavi वैष्णवी|varsha वर्षा|vidya विद्या|vijay विजय|vikas विकास|vilas विलास|vinod विनोद|vishal विशाल|yash यश|yogesh योगेश|zoya झोया|
bhosale भोसले|chavan चव्हाण|desai देसाई|deshmukh देशमुख|deshpande देशपांडे|dhotre धोत्रे|gaikwad गायकवाड|gaykwad गायकवाड|gupta गुप्ता|jadhav जाधव|joshi जोशी|kadam कदम|kale काळे|kamble कांबळे|khan खान|kolhe कोल्हे|koli कोळी|kulkarni कुलकर्णी|kumar कुमार|kumari कुमारी|mane माने|mhatre म्हात्रे|mishra मिश्रा|more मोरे|naik नाईक|patel पटेल|patil पाटील|pawar पवार|powar पोवार|rathod राठोड|rao राव|sawant सावंत|shaikh शेख|sheikh शेख|sharma शर्मा|shelar शेलार|shinde शिंदे|singh सिंग|solanki सोळंकी|sonawane सोनवणे|thakur ठाकूर|thorat थोरात|tiwari तिवारी|verma वर्मा|waghmare वाघमारे|yadav यादव`
    .split('|')
    .map((pair) => pair.trim().split(' ')),
);

const CONSONANTS =
  `ksh क्ष|dny ज्ञ|gny ज्ञ|chh छ|kh ख|gh घ|ch च|jh झ|th थ|dh ध|ph फ|bh भ|sh श|k क|g ग|j ज|t त|d द|n न|p प|b ब|m म|y य|r र|l ल|v व|w व|s स|h ह|z झ|f फ|q क|x क्स|c क`
    .split('|')
    .map((pair) => pair.split(' '));
const VOWELS = `aai ाई आई|aau ाऊ आऊ|aa ा आ|ai ै ऐ|au ौ औ|ou ौ औ|ee ी ई|ii ी ई|oo ू ऊ|uu ू ऊ|ea े ए|a - अ|i ि इ|u ु उ|e े ए|o ो ओ`.split('|').map((x) => x.split(' '));
const starts = (list, text) => list.find(([latin]) => text.startsWith(latin));

function toDeva(word) {
  const w = word.toLowerCase();
  if (KNOWN[w]) return KNOWN[w];
  let out = '';
  let bare = false; // the last letter is a consonant without a vowel yet
  for (let i = 0; i < w.length;) {
    const rest = w.slice(i);
    const vowel = starts(VOWELS, rest);
    if (vowel) {
      const [latin, sign, alone = sign] = vowel;
      const last = i + latin.length === w.length;
      if (!bare) out += alone === '-' ? 'अ' : alone;
      else if (latin === 'a') out += last ? 'ा' : '';
      else out += last && latin === 'i' ? 'ी' : last && latin === 'u' ? 'ू' : sign;
      bare = false;
      i += latin.length;
      continue;
    }
    const [latin, letter] = starts(CONSONANTS, rest) ?? [rest[0], rest[0]];
    const next = rest.slice(latin.length);
    const before = out.length > 0;
    if (bare) {
      // Two consonants: joined when they are said together (श्व, र्म, त्र), else each keeps its own short a (Satpute, सतपुते).
      const joins = /^[yrlvw]/.test(latin) || /[र]$/.test(out) || out.at(-1) === letter || latin === 'h';
      if (joins) out += '्';
    }
    if (/^[nm]$/.test(latin) && before && /^(kh|gh|ch|jh|th|dh|ph|bh|sh|[kgcjtdpbsv])/.test(next)) {
      out += 'ं';
      bare = false;
    } else {
      out += letter;
      bare = true;
    }
    i += latin.length;
  }
  return out;
}

// Devanagari and Gujarati stand in the same order in Unicode, 0x180 apart.
const SHIFT = 0x180;
const toGujarati = (deva) =>
  deva
    .replace(/ॲ/g, 'ॅ')
    .replace(/[ऱ]/g, 'र')
    .replace(/[ऀ-ॣ०-९]/g, (c) => String.fromCodePoint(c.codePointAt(0) + SHIFT));
const fromGujarati = (text) => text.replace(/[ઁ-ૣ૦-૯]/g, (c) => String.fromCodePoint(c.codePointAt(0) - SHIFT));

const LATIN = Object.fromEntries(
  `क k|ख kh|ग g|घ gh|ङ n|च ch|छ chh|ज j|झ jh|ञ n|ट t|ठ th|ड d|ढ dh|ण n|त t|थ th|द d|ध dh|न n|प p|फ ph|ब b|भ bh|म m|य y|र r|ऱ r|ल l|ळ l|व v|श sh|ष sh|स s|ह h|अ a|आ a|इ i|ई i|उ u|ऊ u|ऋ ru|ए e|ऐ ai|ओ o|औ au|ॲ a|ऑ o|ा a|ि i|ी i|ु u|ू u|ृ ru|े e|ै ai|ो o|ौ au|ॅ a|ॉ o`
    .split('|')
    .map((pair) => pair.split(' ')),
);
const BY_DEVA = Object.fromEntries(Object.entries(KNOWN).map(([latin, deva]) => [deva, latin]));
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function toLatin(word) {
  if (BY_DEVA[word]) return capital(BY_DEVA[word]);
  const letters = [...word.replace(/ज्ञ/g, 'ज्ञ')];
  // Every letter with whether a vowel follows it by itself; the last one, and one between two others with vowels, loses it.
  const parts = [];
  letters.forEach((c, i) => {
    const next = letters[i + 1];
    if (/[क-ह]/.test(c)) parts.push({ text: LATIN[c], own: next !== '्' && !/[ा-ौॅॉृ]/.test(next ?? '') });
    else if (/[ंँ]/.test(c)) parts.push({ text: /[पफबभम]/.test(next ?? '') ? 'm' : 'n', sign: true });
    else if (LATIN[c]) parts.push({ text: LATIN[c], vowel: true });
    else if (!/[़्ः]/.test(c)) parts.push({ text: c });
  });
  const said = (p) => p && (p.own || p.vowel);
  for (let i = parts.length - 1; i > 0; i -= 1) {
    if (!parts[i].own) continue;
    if (i === parts.length - 1) parts[i].own = false;
    else if (said(parts[i - 1]) && parts[i + 2]?.vowel && !parts[i + 1].vowel && !parts[i + 1].sign) parts[i].own = false;
  }
  return capital(parts.map((p) => p.text + (p.own ? 'a' : '')).join(''));
}

const eachWord = (text, change) => text.replace(/[\p{L}\p{M}]+/gu, change);

// { mr, hi, gu } for a name in English letters, { hi, gu, en } for one in Marathi, …; `reads`: the language of the app.
export function writtenIn(name, reads) {
  const from = languageOf(name, reads);
  const deva = from === 'gu' ? fromGujarati(name) : from === 'en' ? eachWord(name, toDeva) : name;
  const all = { mr: deva, hi: deva, gu: from === 'gu' ? name : toGujarati(deva), en: from === 'en' ? name : eachWord(deva, toLatin) };
  delete all[from];
  return all;
}
