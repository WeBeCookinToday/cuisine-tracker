// Everything the 1×/2× toggle needs: scaling the amounts written in ingredient,
// mise en place, and method text, and estimating how prep and cook times grow.
// Pure functions with no JSX, so `npm test` can run them against every recipe.

export const UNICODE_FRACTIONS = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1/3, "⅔": 2/3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
const FRACTION_OUT = [[0.125,"⅛"],[0.25,"¼"],[0.333,"⅓"],[0.375,"⅜"],[0.5,"½"],[0.625,"⅝"],[0.667,"⅔"],[0.75,"¾"],[0.875,"⅞"]];

export function numToNiceString(n) {
  if (Number.isInteger(n)) return String(n);
  const whole = Math.floor(n);
  const frac = n - whole;
  for (const [val, sym] of FRACTION_OUT) {
    if (Math.abs(frac - val) < 0.02) return whole > 0 ? `${whole}${sym}` : sym;
  }
  return String(Math.round(n * 100) / 100);
}

// ---------------------------------------------------------------------------
// Amounts
// ---------------------------------------------------------------------------

const FRAC = "¼½¾⅓⅔⅛⅜⅝⅞";
const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+\\.\\d+|\\d+\\s*[${FRAC}]|[${FRAC}]|\\d+)`;
// In order: a {0001} ingredient ref, a {=2 tbsp} fixed amount, then a number or range.
const TOKEN_SRC = `\\{(\\d{4})\\}|\\{=([^}]*)\\}|(${NUM})(?:(\\s*[-–]\\s*|\\s+to\\s+|\\s+or\\s+)(${NUM}))?`;

function parseNum(str) {
  let total = 0;
  for (const part of str.replace(new RegExp(`([${FRAC}])`), " $1").trim().split(/\s+/)) {
    if (UNICODE_FRACTIONS[part]) total += UNICODE_FRACTIONS[part];
    else if (part.includes("/")) { const [a, b] = part.split("/").map(Number); total += a / b; }
    else total += Number(part);
  }
  return total;
}

// Numbers followed by these are times, temperatures, sizes, or ratios. They
// describe how to cook, not how much, so they stay put when the recipe grows.
const NOT_AN_AMOUNT = /^(?:\s*[°%:"″/]|\+?[\s-]*(?:(?:more|additional|extra|full|further)\s+)?(?:minutes?|mins?|seconds?|secs?|hours?|hrs?|days?|weeks?|months?|degrees|cm|mm|inch(?:es)?|in\.|parts?|times|layers?|changes|topping|st|nd|rd|th|[FC])\b|-[a-z])/i;
const UNIT = "(?:g|kg|ml|l|cups?|tbsp|tsp|tablespoons?|teaspoons?|lb|oz|quarts?|cans?|pieces?)";
// "2 tbsp each" is a per-item size; "1 tsp each of the cumin" and "300 g each: pork, beef" are totals.
const EACH_ITEM = new RegExp(`^\\s*(?:${UNIT}\\s+)?(?:each(?!\\s+of\\b|\\s*:)|per\\b)`, "i");

function isAmount(text, start, end) {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const num = text.slice(start, end);
  if (/[\w°:/#]$|\dx\s*$|\d\s+x\s+$/.test(before) || /^x\d/.test(after)) return false; // "9x13 dish", "2 x 400g cans"
  if (/^(\d+)\/\1$/.test(num)) return false; // "a 50/50 blend"
  if (/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s$/.test(before)) return false;
  if (NOT_AN_AMOUNT.test(after) || EACH_ITEM.test(after)) return false;
  // Package sizes: "1 can (28 oz)", "1 (15 oz) can"
  if (/\b(?:cans?|tins?|jars?|packets?|packages?)\s*\($/i.test(before)) return false;
  if (/\($/.test(before) && /^[^)]*\)\s*(?:cans?|tins?|jars?|packets?|packages?)\b/i.test(after)) return false;
  // Per-item directions: "cut each roll into 8 pieces", "3 slashes in each fish"
  const sentenceBefore = before.split(/[.;!?]\s|\s—\s/).pop();
  const sentenceAfter = after.split(/[.;!?](?:\s|$)|\s—\s/)[0];
  if (/\beach\b(?!\s+of\b|\s*:)/i.test(sentenceBefore)) return false;
  if (/\b(?:in|on|onto|into|of|over|inside|for)\s+each\b/i.test(sentenceAfter)) return false;
  return true;
}

const PLURAL_UNITS = { cup: "cups", can: "cans", bunch: "bunches", head: "heads", tablespoon: "tablespoons", teaspoon: "teaspoons", quart: "quarts", pint: "pints", packet: "packets", slice: "slices", piece: "pieces", bulb: "bulbs", ear: "ears", sheet: "sheets" };
const PLURAL_NOUNS = {
  onion: "onions", tomato: "tomatoes", lime: "limes", lemon: "lemons", "lemon's": "lemons'", orange: "oranges", carrot: "carrots", egg: "eggs", yolk: "yolks",
  clove: "cloves", stalk: "stalks", sprig: "sprigs", stick: "sticks", leaf: "leaves", chicken: "chickens", cabbage: "cabbages", cube: "cubes",
  pepper: "peppers", chili: "chilies", chile: "chiles", jalapeño: "jalapeños", bonnet: "bonnets", habanero: "habaneros", potato: "potatoes", cucumber: "cucumbers",
  eggplant: "eggplants", plantain: "plantains", avocado: "avocados", parsnip: "parsnips", celeriac: "celeriacs", leek: "leeks", shallot: "shallots",
  zucchini: "zucchini", breadfruit: "breadfruits", banana: "bananas", rabbit: "rabbits", yam: "yams", pumpkin: "pumpkins", pear: "pears", turnip: "turnips", snapper: "snappers",
  catfish: "catfish", radish: "radishes", rookworst: "rookworsts", beet: "beets", root: "roots", scallion: "scallions",
};

const MEASURES = /^(?:g|kg|ml|l|tbsp|tsp|lb|oz|qt)$/;
const JOINERS = /^(?:of|and|in|into|with|for|to|from|the|plus)$/;

// "1 large onion" doubles to "2 large onions". Looks only at the words right after
// the number, up to the first punctuation mark or joining word.
function pluralizeNext(after, wasSingular) {
  const phrase = after.match(/^(?:\s*\([^)]*\))?(?:\s+[\wÀ-ÿ'’-]+)*/)[0];
  const words = [...phrase.matchAll(/[\wÀ-ÿ'’-]+(?![^(]*\))/g)].map((m) => ({ text: m[0].toLowerCase(), at: m.index }));
  const swap = (word, plural) => after.slice(0, word.at) + plural + after.slice(word.at + word.text.length);
  if (words[0]?.text === "cup") return swap(words[0], "cups");
  if (!wasSingular) return after;

  const nouns = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i].text;
    if (MEASURES.test(w) || JOINERS.test(w)) break;
    if (PLURAL_UNITS[w]) return swap(words[i], PLURAL_UNITS[w]);
    // In "scotch bonnet pepper" or "egg yolk" only the last noun takes the plural,
    // and in "scotch bonnet or habanero pepper" both choices do.
    if (PLURAL_NOUNS[w] && !PLURAL_NOUNS[words[i + 1]?.text]) nouns.push(words[i]);
    if (nouns.length && words[i + 1]?.text !== "or" && w !== "or" && !words.slice(0, i).some((x) => x.text === "or")) break;
  }
  for (const noun of nouns.reverse()) after = swap(noun, PLURAL_NOUNS[noun.text]);
  return after;
}

function scaleText(text, multiplier, { leadIsAmount = false, resolveRef = () => "" } = {}) {
  const re = new RegExp(TOKEN_SRC, "g");
  let out = "";
  let rest = text; // unprocessed tail, which pluralizing may lengthen
  let m;
  while ((m = re.exec(rest)) !== null) {
    const [token, ref, fixed, first, joiner, second] = m;
    const end = m.index + token.length;
    let piece = token;
    let tail = rest.slice(end);
    if (ref !== undefined) piece = resolveRef(ref);
    else if (fixed !== undefined) piece = fixed;
    else if (multiplier !== 1) {
      const start = out.length + m.index;
      const isLead = leadIsAmount && start === 0;
      if (isLead || isAmount(out + rest, start, out.length + end)) {
        const last = parseNum(second ?? first);
        piece = numToNiceString(parseNum(first) * multiplier);
        if (second) piece += joiner + numToNiceString(last * multiplier);
        if (last * multiplier > 1) tail = pluralizeNext(tail, last <= 1);
      }
    }
    out += rest.slice(0, m.index) + piece;
    rest = tail;
    re.lastIndex = 0;
  }
  return out + rest;
}

export function ingredientText(ing, multiplier = 1) {
  let str = ing;
  if (typeof ing !== "string") {
    str = [ing.amount != null ? numToNiceString(ing.amount) : "", ing.unit, ing.name].filter(Boolean).join(" ");
  }
  return scaleText(str, multiplier, { leadIsAmount: true });
}

// Method and mise en place text. {0001} becomes the matching ingredient, scaled.
// {=2 tbsp} marks a per-item amount (filling for one dumpling) that never scales.
export function instructionText(text, ingredients, multiplier = 1) {
  return scaleText(text, multiplier, {
    resolveRef: (idx) => {
      const ing = ingredients[parseInt(idx, 10)];
      // "(sub: …)" substitution notes stay on the shopping list only.
      return ing ? ingredientText(ing, multiplier).replace(/\s*\(sub: [^)]*\)/g, "") : "";
    },
  });
}

// ---------------------------------------------------------------------------
// Times
// ---------------------------------------------------------------------------

// Parse a duration string like "45 min", "1 hr 30 min", "2 hr" into total minutes
export function parseTimeToMinutes(str) {
  if (!str) return 0;
  let total = 0;
  const hrMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:hr|hour)/i);
  const minMatch = str.match(/(\d+(?:\.\d+)?)\s*min/i);
  if (hrMatch) total += parseFloat(hrMatch[1]) * 60;
  if (minMatch) total += parseFloat(minMatch[1]);
  if (!hrMatch && !minMatch) {
    const n = parseFloat(str);
    if (!isNaN(n)) total = n;
  }
  return total;
}

export function minutesToTimeString(mins) {
  if (mins <= 0) return "";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h} hr ${m} min`;
  if (h > 0) return `${h} hr`;
  return `${m} min`;
}

// How much longer each kind of work takes for a double batch.
const TIME_FACTOR = {
  batches: 1.9, // one pan or grill of food at a time, so nearly twice the rounds
  stovetop: 1.5, // a fuller pan browns and softens more slowly
  handsOff: 1.1, // oven, simmer, steam: only the heat-up is slower
  other: 1.3,
};
const BATCH_WORK = /\bper (?:side|batch)\b|\bbatch(?:es)?\b|\bdeep[- ]?fry|\bfry\b|\bgrill\b|\bsear\b|\b(?:each|other|second) side\b|\bone at a time\b/i;
const STOVETOP_WORK = /\bsaut|\bbrown(?:ed|ing)?\b|\bcarameli|\bstir|\bsoft(?:en|ened)?\b|\btoast|\bfragrant\b|\bgolden\b|\bknead|\bwhisk/i;
const HANDS_OFF_WORK = /\bsimmer|\bboil|\bbak(?:e|ing)\b|\broast|\bbrais|\bsteam|\boven\b|\bcover(?:ed)?\b|\bpoach|\bcook until tender|\bslow|\brest\b|\bchill|\bcur(?:e|ing)\b/i;
const DURATION = /(\d+(?:\.\d+)?|\d*\s*[¼½¾])(?:\s*(?:[-–]|to)\s*(\d+(?:\.\d+)?|\d*\s*[¼½¾]))?\s*(?:more |additional )?(hours?|hrs?|minutes?|mins?)\b/gi;

// Nothing that runs this long in one go is hands-on, whatever words surround it.
const LONG_COOK = 40;

function workFactor(sentence) {
  if (BATCH_WORK.test(sentence)) return TIME_FACTOR.batches;
  if (HANDS_OFF_WORK.test(sentence)) return TIME_FACTOR.handsOff;
  if (STOVETOP_WORK.test(sentence)) return TIME_FACTOR.stovetop;
  return TIME_FACTOR.other;
}

// Weigh the recipe's own step times by the kind of work they describe. Cook time
// the steps don't account for (heating up, plating) gets the middling factor.
function cookFactor(recipe, cookMinutes) {
  let timed = 0;
  let weighted = 0;
  for (const step of recipe.steps) {
    const text = typeof step === "string" ? step : `${step.title || ""}: ${step.content}`;
    for (const sentence of text.split(/[.;]\s+/)) {
      for (const [, lo, hi, unit] of sentence.matchAll(DURATION)) {
        const mins = ((parseNum(lo) + parseNum(hi || lo)) / 2) * (/^h/i.test(unit) ? 60 : 1);
        if (mins > cookMinutes) continue; // overnight marinades and the like
        timed += mins;
        weighted += mins * (mins >= LONG_COOK ? TIME_FACTOR.handsOff : workFactor(sentence));
      }
    }
  }
  const untimed = Math.max(0, cookMinutes - timed);
  return (weighted + untimed * TIME_FACTOR.other) / (timed + untimed);
}

const KNIFE_WORK = /\b(?:peel|chop|dice|slice|mince|cut|cube|grate|shred|julienne|quarter|halve|pound|roll|stuff|joint|trim|pit|crush|chunk)\b/gi;

// Prep is mostly knife work, which grows with the pile of vegetables. Recipes
// with more of it land closer to double.
function prepFactor(recipe) {
  const mise = (recipe.miseEnPlace || []).map((it) => (typeof it === "string" ? it : it.text)).join(" ");
  return Math.min(1.9, 1.5 + 0.05 * (mise.match(KNIFE_WORK) || []).length);
}

const roundTo5 = (mins) => Math.round(mins / 5) * 5;

// Prep, cook, and total time strings for a single or double batch. Notes such as
// "(plus overnight marinating)" carry over, since waiting takes as long either way.
// Doubled times are estimates, so they get a "~".
export function recipeTimes(recipe, doubled) {
  const total = parseTimeToMinutes(recipe.prepTime) + parseTimeToMinutes(recipe.cookTime);
  if (!doubled) return { prep: recipe.prepTime, cook: recipe.cookTime, total: minutesToTimeString(total) };

  let added = 0;
  const grow = (str, factorOf) => {
    const [, active, note = ""] = (str || "").match(/^([^(]*?)(\s*\(.*)?$/);
    const mins = parseTimeToMinutes(active);
    if (!mins || /mostly curing/i.test(note)) return str;
    const scaled = Math.max(mins + 5, roundTo5(mins * factorOf(mins)));
    added += scaled - mins;
    return `~${minutesToTimeString(scaled)}${note}`;
  };
  const prep = grow(recipe.prepTime, () => prepFactor(recipe));
  const cook = grow(recipe.cookTime, (mins) => cookFactor(recipe, mins));
  return { prep, cook, total: `~${minutesToTimeString(total + added)}` };
}
