// Flags are static SVGs in public/flags/ (one small request per visible tile)
// rather than base64 inlined into the JS bundle, which made it ~1.8 MB larger.
const FLAG_CODES = new Set("ad ae af ag al am ao aq ar at au az ba bb bd be bf bg bh bi bj bn bo br bs bt bw by bz ca cd cf cg ch ci cl cm cn co cr cu cv cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fr ga gb gd ge gh gl gm gn gq gr gt gw gy hk hn hr ht hu id ie il in iq ir is it jm jo jp ke kg kh ki km kn kp kr kw kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mr mt mu mv mw mx my mz na nc ne ng ni nl no np nr nz om pa pe pg ph pk pl pr ps pt pw py qa ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sy sz td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vn vu ws ye za zm zw".split(" "));
export const flagUrl = (code) => (FLAG_CODES.has(code) ? `${import.meta.env.BASE_URL}flags/${code}.svg` : "");

// Wikimedia serves pre-scaled thumbnails at fixed widths. Grid tiles are
// ~150–250px wide, so a 500px thumb stays sharp on retina screens while being a
// fraction of the 960px / full-resolution files stored in recipes.js.
export function wikimediaThumb(url, width) {
  if (!url || !url.startsWith("https://upload.wikimedia.org/wikipedia/commons/")) return url;
  const thumb = url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/.+\/)\d+px-([^/]+)$/);
  if (thumb) return `${thumb[1]}${width}px-${thumb[2]}`;
  const orig = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f]\/[0-9a-f]{2}\/([^/]+))$/);
  if (orig) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${orig[1]}/${width}px-${orig[2]}`;
  return url;
}
export const p2 = (n) => String(n).padStart(2, "0");
export const fd = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); } catch { return ""; } };

// Equipment/appliance icon lookup — keys used in each recipe's `equipment` array
export const EQUIPMENT_ICONS = {
  pan: { icon: "🍳", label: "Pan" },
  pot: { icon: "🍲", label: "Pot" },
  "dutch-oven": { icon: "🍲", label: "Dutch oven" },
  saucepan: { icon: "🍲", label: "Saucepan" },
  stockpot: { icon: "🍲", label: "Stockpot" },
  "cast-iron-skillet": { icon: "🍳", label: "Cast iron skillet" },
  "stainless-skillet": { icon: "🍳", label: "Stainless steel skillet" },
  "nonstick-skillet": { icon: "🍳", label: "Nonstick skillet" },
  "carbon-steel-skillet": { icon: "🍳", label: "Carbon steel skillet" },
  "12in-skillet": { icon: "🍳", label: "12-in skillet" },
  "10in-skillet": { icon: "🍳", label: "10-in skillet" },
  "8in-skillet": { icon: "🍳", label: "8-in skillet" },
  oven: { icon: "🔥", label: "Oven" },
  grill: { icon: "♨️", label: "Grill" },
  blender: { icon: "🥤", label: "Blender" },
  "immersion-blender": { icon: "🧃", label: "Immersion blender" },
  "food-processor": { icon: "⚙️", label: "Food processor" },
  "citrus-juicer": { icon: "🍋", label: "Citrus juicer" },
  peeler: { icon: "🥔", label: "Peeler" },
  "air-fryer": { icon: "🌀", label: "Air fryer" },
  "stand-mixer": { icon: "🥣", label: "Stand mixer" },
  "slow-cooker": { icon: "⏲️", label: "Slow cooker" },
  wok: { icon: "🥘", label: "Wok" },
  "baking-sheet": { icon: "🍪", label: "Baking sheet" },
  "rice-cooker": { icon: "🍚", label: "Rice cooker" },
  steamer: { icon: "♨️", label: "Steamer" },
  grater: { icon: "🧀", label: "Grater" },
  "knife-board": { icon: "🔪", label: "Knife & board" },
  thermometer: { icon: "🌡️", label: "Thermometer" },
  skewers: { icon: "🍢", label: "Skewers" },
  "mortar-pestle": { icon: "🪨", label: "Mortar & pestle" },
};

// Builds a custom equipment entry on the fly for combos not worth hardcoding,
// e.g. equipmentCustom("🍳", "12-in Cast Iron Skillet") for a size+material the
// table above doesn't have a dedicated key for.
export function equipmentCustom(icon, label) {
  return { icon, label };
}

// Wraps "tsp"/"teaspoon" and "tbsp"/"tablespoon" (any common written form) in distinct
// colored badges so the two are never confused at a glance. Returns an array of strings
// and React elements suitable for rendering directly inside a <span>.
const TSP_COLOR = "#7C3AED"; // violet — teaspoon
const TBSP_COLOR = "#D97706"; // amber — tablespoon
export function renderIngredientWithUnits(text) {
  const unitRe = /\b(tablespoons?|tbsp\.?|teaspoons?|tsp\.?)\b/gi;
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;
  while ((match = unitRe.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const word = match[0];
    const isTbsp = /^t(ablespoons?|bsp\.?)/i.test(word);
    parts.push(
      <span key={`unit-${key++}`} style={{
        display: "inline-block",
        fontWeight: 700,
        color: "white",
        background: isTbsp ? TBSP_COLOR : TSP_COLOR,
        borderRadius: 4,
        padding: "1px 6px",
        fontSize: "0.92em",
        margin: "0 1px",
        whiteSpace: "nowrap",
      }}>{word}</span>
    );
    lastIndex = unitRe.lastIndex;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}
