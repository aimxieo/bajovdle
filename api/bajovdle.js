// GET /api/bajovdle -> "[QXZAA] 31 EP | COMMON | Pair (+10), Double A (+20)"
const { randomInt } = require('crypto');
const list = require('wordlist-english');

const A = 'abcdefghijklmnopqrstuvwxyz';

// 2-letter words are hand-picked: word lists are full of odd abbreviations.
const WORDS = new Set(('am an as at be by do go he hi if in is it me my no of oh ok on or ' +
  'ox so to up us we').split(' '));
for (const level of [10, 20, 35]) {
  for (const w of list['english/' + level]) {
    if (/^[a-z]{3,5}$/.test(w)) WORDS.add(w);
  }
}

// EP values: edit these to rebalance (then recheck RARITIES).
const WORD_EP = { 2: 10, 3: 30, 4: 250, 5: 2500 };
const SAME_EP = { '2': ['Pair', 10], '22': ['Two Pair', 60], '3': ['Three of a Kind', 120],
  '32': ['Full House', 600], '4': ['Four of a Kind', 1500], '5': ['Five of a Kind', 10000] };
const UNIQUE_EP = { 3: 40, 2: 400, 1: 5000 };
const ROW_EP = { 2: ['Double', 20], 3: ['Triple', 250], 4: ['Quad', 2500], 5: ['PENTA', 25000] };
const STRAIGHT_EP = { 3: 150, 4: 2500, 5: 30000 };
const KEYBOARD_EP = { 3: 80, 4: 1200, 5: 12000 };
const PREFIX_EP = 400; // roll must START with one of these
const PREFIXES = ['dr', 'mr', 'mc', 'ms', 'dj'];
const ROMAN_EP = 15000; // the whole roll is a valid roman numeral (e.g. XVIII = 18)
const MULTI_WORD_EP = { 2: 40, 3: 150, 4: 600, 5: 3000 }; // by how many different real words are inside (5 = max)
const ORDER_EP = { 3: 20, 4: 200, 5: 1500 }; // letters in alphabetical or reverse alphabetical order (ABC, ABCD, ABCDE)
const PARITY_EP = 75; // only even-numbered (B D F H J...) or only odd-numbered (A C E G I...) letters

// Highest threshold first: [minimum EP, name]. Comments are the real odds per roll.
const RARITIES = [
  [50000, 'LEGENDARY'], // BAJOV + the special rolls, about 1 in 90,000
  [2361, 'MYTHIC'],     // 0.09%
  [1577, 'ANOMALY'],    // 0.66%
  [445, 'EPIC'],        // 2.7%
  [288, 'RARE'],        // 5.4%
  [125, 'UNCOMMON'],    // 25.6%
  [47, 'COMMON'],       // 64.5%
  [26, 'TRASH'],        // 0.9%
  [0, 'HORSES HIT'],    // 0.01%
];

// Special rolls worth SPECIAL_EP each (less than BAJOV)
const SPECIAL_EP = 50000;
const ALIAS = new Set((
  'drzeg rakax nayuk najom pajok djmic cubio imgdr bbmag piler stout temsy ' +
  'noday gyaua gabub trolo drfaw brdew huzot odari venaw pazlo lison aeboy ' +
  'mahah mydoy scora hisdj bubla mooba bripp sneks hickz unfig ozumu uniqa ' +
  'gonee maldi pexis dogio corak hevor jongp fazap tinpm vagic koday talto ' +
  'gyrio yopey djguw falbu jdpug drdys mcfad srtoe rijam jetqc flazz jovaj ' +
  'karol guzzy stbae amire arpig nanny fijok pojop expln fueld riece wokeg ' +
  'ciity egdor vudmo cumms shuat wldog camor dihiq makax aioid bretz joogz ' +
  'afeef goyit mawae mrvom kysup snigo zxcod sococ tfaps tjimy toebk skwod ' +
  'kemeb otein fverb gdboh xqfah ahhpc wjeep arvin hamun faqhq tvpvz yemaj ' +
  'fipax texon pewww reida piggd bongf lizod dinik fazad rabry bopka caygd ' +
  'arkhd galdy woolo ezgut junxi nanix zmold '
).trim().split(' '));

// First names hidden in the roll. Add your own (3-5 letters, lowercase).
const NAME_EP = { 3: 40, 4: 300, 5: 3000 };
const NAMES = new Set((
  'aaron abdul abe adam aiden alan alex ali alice amber amy ana andy angel ann ' +
  'anna april ariel asher aubry ava bella ben beth blake bob brad brian bruce ' +
  'bryan cal carl carlo carol chad chase chloe chris clara cody cole craig ' +
  'daisy dan dana danny dave david dean deb diana diego don donna drew dylan ' +
  'edgar elena eli elias ellie emily emma eric erin ethan eva evan eve finn ' +
  'frank gab gary gina grace greg gus hazel heidi henry ian ira irene isaac ' +
  'jack jacob jade jake james jamie jan jane jared jason jax jay jean jeff jen ' +
  'jenny jess jesse jill jim jimmy joan joe joel john jon jorge josh juan jude ' +
  'judy julia julie kai kara karen kat kate katie keith kelly ken kevin kim ' +
  'kurt kyle kylie lara laura lee leila lena leo leon levi lex liam lily linda ' +
  'lisa liz logan lola lou louis lucas lucy luis luke lux maria mark mason matt ' +
  'max maya meg megan mel mia mike mila molly nan nancy naomi ned neil nia nick ' +
  'nina noah nolan nora omar oscar owen paige pam pat paul pete peter quinn ' +
  'ralph ray rex rhea rick riley rita rob robin roger ron rose ross roy ruby ' +
  'ryan sally sam sara sarah scott sean seth shane sofia sonia steve sue susan ' +
  'tad tanya tara ted terry tess tia tim tina toby tom tommy tracy troy tyler ' +
  'val vic wanda wendy wes wyatt zac zach zara zoe '
).trim().split(' '));

// Themed bonuses, found anywhere in the roll. Lowercase, 2-5 letters.
const THEME_EP = { 2: 30, 3: 200, 4: 1500, 5: 10000 };
const THEMES = Object.entries({
  'GD Level': 'grief helio tidal tsii slh uskc skc sc orbit cata yata limbo acu',
  'GD Player': 'zoink trick popof wpop dogie whiz arc drngo drong dongo turnp tunip ' +
    'trnip term dzend space zlevi evw colon samme robtp rbtop robto npsta npest krmal',
  'GD Term': 'cbf gd gmd level cube ball ship ufo wave swing spide spder spidr demon',
  'Niche': 'aqua towa kirk diddy jesus sus baka idiot bitch moron gg ez lmao lol tung ' +
    'sahur fuck frick boob penis dick butt bum tiddy titty booty chud phonk nword ' +
    'fslur cock taper larp cum gpt pdf vpn gang ninja',
}).map(([label, list]) => [label, list.split(' ')]);

// Every 5-letter roman numeral (1-3999), mapped to its number
const ROMAN = new Map();
for (let n = 1; n <= 3999; n++) {
  let r = '';
  let rest = n;
  for (const [v, sym] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'],
    [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) {
    while (rest >= v) { r += sym; rest -= v; }
  }
  if (r.length === 5) ROMAN.set(r, n);
}

// Most used to least used: E is worth 1 EP, Z is worth 26.
const BY_USE = 'etaoinshrdlcumwfgypbvkjxqz';

// Longest run where each letter follows the previous one in `order` (either direction)
function longestPath(s, orders) {
  let best = 1;
  for (const order of orders) {
    for (const dir of [1, -1]) {
      let run = 1;
      for (let i = 1; i < 5; i++) {
        const a = order.indexOf(s[i - 1]);
        const b = order.indexOf(s[i]);
        run = a >= 0 && b === a + dir ? run + 1 : 1;
        if (run > best) best = run;
      }
    }
  }
  return best;
}

function score(s) {
  const hits = [];
  const add = (name, ep) => hits.push([name, ep]);
  const up = (x) => x.toUpperCase();

  // Same letters and unique letters
  const count = {};
  for (const c of s) count[c] = (count[c] || 0) + 1;
  const shape = Object.values(count).filter((n) => n > 1).sort((a, b) => b - a).join('');
  if (shape) add(...SAME_EP[shape]);
  const unique = Object.keys(count).length;
  if (UNIQUE_EP[unique]) add(`Only ${unique} letter${unique > 1 ? 's' : ''}`, UNIQUE_EP[unique]);

  // Same letters in a row
  for (const m of s.matchAll(/(.)\1+/g)) {
    const [name, ep] = ROW_EP[m[0].length];
    add(`${name} ${up(m[1])}`, ep);
  }

  // Repeated (AZ_AZ) or mirrored (AZ_ZA) pairs, never overlapping
  let echo = null;
  let mirror = null;
  for (let i = 0; i < 4; i++) {
    const pair = s.slice(i, i + 2);
    if (pair[0] === pair[1]) continue;
    const rest = s.slice(i + 2);
    if (rest.includes(pair)) echo = pair;
    if (rest.includes(pair[1] + pair[0])) mirror = pair;
  }
  if (echo) add(`Echo ${up(echo)}`, 500);
  if (mirror) add(`Mirror ${up(mirror)}`, 150);

  // Rarer letters are worth more
  add('Letters', [...s].reduce((t, c) => t + BY_USE.indexOf(c) + 1, 0));

  // Real words hidden inside
  const found = new Set();
  for (let len = 2; len <= 5; len++) {
    for (let i = 0; i + len <= 5; i++) {
      const w = s.slice(i, i + len);
      if (WORDS.has(w)) found.add(w);
    }
  }
  for (const w of found) add(`Word ${up(w)}`, WORD_EP[w.length]);
  if (found.size >= 2) add(`${found.size} Words`, MULTI_WORD_EP[Math.min(found.size, 5)]);

  // Names hidden inside
  for (let len = 3; len <= 5; len++) {
    for (let i = 0; i + len <= 5; i++) {
      const n = s.slice(i, i + len);
      if (NAMES.has(n)) add(`Name ${up(n)}`, NAME_EP[len]);
    }
  }

  // Geometry Dash and meme bonuses
  for (const [label, list] of THEMES) {
    for (const t of list) {
      if (s.includes(t)) add(`${label} ${up(t)}`, THEME_EP[t.length]);
    }
  }

  // Starts with DR, MR, MC, MS or DJ
  for (const p of PREFIXES) if (s.startsWith(p)) add(`Prefix ${up(p)}`, PREFIX_EP);

  // Roman numerals
  if (ROMAN.has(s)) add(`Roman ${up(s)} = ${ROMAN.get(s)}`, ROMAN_EP);

  // Cool combos
  if (s === [...s].reverse().join('')) add('Symmetrical', 800);
  const parity = new Set([...s].map((c) => A.indexOf(c) % 2)); // A=0 is the 1st letter, so odd-numbered
  if (parity.size === 1) add(parity.has(0) ? 'Only Odd Letters' : 'Only Even Letters', PARITY_EP);
  const straight = longestPath(s, [A]);
  if (STRAIGHT_EP[straight]) add(`${straight}-Straight`, STRAIGHT_EP[straight]);
  const keys = longestPath(s, ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']);
  if (KEYBOARD_EP[keys]) add(`Keyboard Slide x${keys}`, KEYBOARD_EP[keys]);
  // Longest stretch of letters in strict alphabetical (ABC) or reverse alphabetical (CBA) order
  let asc = 1, desc = 1, bestUp = 1, bestDown = 1;
  for (let i = 1; i < 5; i++) {
    asc = s[i] > s[i - 1] ? asc + 1 : 1;
    desc = s[i] < s[i - 1] ? desc + 1 : 1;
    bestUp = Math.max(bestUp, asc);
    bestDown = Math.max(bestDown, desc);
  }
  if (ORDER_EP[bestUp]) add(`Alphabetical x${bestUp}`, ORDER_EP[bestUp]);
  if (ORDER_EP[bestDown]) add(`Reverse Alphabetical x${bestDown}`, ORDER_EP[bestDown]);
  if (/^[aeiou]{5}$/.test(s)) add('Only Vowels', 1500);
  if (/^[^aeiou]{5}$/.test(s)) add('Only Consonants', 10); // Y counts as a consonant
  if (unique === 2 && s[0] === s[2] && s[2] === s[4] && s[1] === s[3]) add('Zigzag', 2000);
  if (s === 'bajov') add('THE BAJOV', 100000);
  else if (ALIAS.has(s)) add(`Special ${up(s)}`, SPECIAL_EP);
  if (s !== 'bajov' && (s.includes('baj') || s.includes('jov'))) add('Bajov Blessing', 300);

  const ep = hits.reduce((t, h) => t + h[1], 0);
  const rarity = RARITIES.find((r) => ep >= r[0])[1];
  hits.sort((a, b) => b[1] - a[1]);
  return { ep, rarity, hits };
}

module.exports = (req, res) => {
  let s = '';
  for (let i = 0; i < 5; i++) s += A[randomInt(26)];
  const { ep, rarity, hits } = score(s);
  const why = hits.length ? hits.map(([n, e]) => `${n} (+${e})`).join(', ') : 'NOTHING';
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(`[${s.toUpperCase()}] ${ep} EP | ${rarity} | ${why}`.slice(0, 400));
};
module.exports.score = score;
module.exports.RARITIES = RARITIES;
