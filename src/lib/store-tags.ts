// Ingredient / nutrient tags that link the owner's store products to the app's advice.
//
// Every product carries tag ids (store_products.ingredient_ids). Wherever the app
// recommends something (AI disease result, pesticide guide, stage guides,
// fertilizer calculator, soil test) the advice text is turned into tag ids with
// `recommendationsFromText`, and `matchProducts` finds products with exactly
// those ingredients. The advice itself never changes for the store.
//
// Chemical ids reuse ACTIVE_INGREDIENTS ids from src/data/crop-knowledge.ts where
// they exist; aliases cover the spelling variants used in stage-protection*.ts.

export type TagKind = "chemical" | "nutrient" | "organic";

export interface StoreTag {
  id: string;
  label: string;
  kind: TagKind;
  /** Bangla / English spellings found in advice text. Matched at a word start. */
  aliases: string[];
}

/** Never sold in the store (also enforced by a CHECK in drizzle 0035). */
export const BLOCKED_TAGS = new Set(["carbofuran", "endosulfan"]);

const c = (id: string, label: string, aliases: string[]): StoreTag => ({
  id,
  label,
  kind: "chemical",
  aliases: [label, ...aliases],
});
const n = (id: string, label: string, aliases: string[]): StoreTag => ({
  id,
  label,
  kind: "nutrient",
  aliases: [label, ...aliases],
});
const o = (id: string, label: string, aliases: string[]): StoreTag => ({
  id,
  label,
  kind: "organic",
  aliases: [label, ...aliases],
});

export const STORE_TAGS: StoreTag[] = [
  // Fungicides / bactericides
  c("mancozeb", "ম্যানকোজেব", ["ম্যানকোজেভ", "mancozeb"]),
  c("carbendazim", "কার্বেন্ডাজিম", ["কার্বেনডাজিম", "carbendazim"]),
  c("metalaxyl", "মেটালাক্সিল", ["মেটালেক্সিল", "metalaxyl"]),
  c("propiconazole", "প্রোপিকোনাজল", ["প্রোপিকোনাজোল", "propiconazole"]),
  c("hexaconazole", "হেক্সাকোনাজল", ["হেক্সাকোনাজোল", "hexaconazole"]),
  c("tebuconazole", "টেবুকোনাজল", ["টেবুকোনাজোল", "tebuconazole"]),
  c("difenoconazole", "ডাইফেনোকোনাজল", ["ডাইফেনোকোনাজোল", "difenoconazole"]),
  c("tetraconazole", "টেট্রাকোনাজল", ["tetraconazole"]),
  c("azoxystrobin", "অ্যাজক্সিস্ট্রোবিন", ["এজোক্সিস্ট্রোবিন", "azoxystrobin"]),
  c("trifloxystrobin", "ট্রাইফ্লক্সিস্ট্রোবিন", ["trifloxystrobin"]),
  c("iprodione", "ইপ্রোডিয়ন", ["ইপ্রোডিওন", "iprodione"]),
  c("propineb", "প্রোপিনেব", ["propineb"]),
  c("fenamidone", "ফেনামিডন", ["fenamidone"]),
  c("dimethomorph", "ডাইমেথোমর্ফ", ["dimethomorph"]),
  c("thiophanate", "থায়োফানেট মিথাইল", ["থায়োফানেট", "thiophanate"]),
  c("chlorothalonil", "ক্লোরোথ্যালোনিল", ["chlorothalonil"]),
  c("triadimefon", "ট্রাইডিমেফন", ["triadimefon"]),
  c("tricyclazole", "ট্রাইসাইক্লাজল", ["ট্রাইসাইক্লাজোল", "tricyclazole"]),
  c("kasugamycin", "কাসুগামাইসিন", ["kasugamycin"]),
  c("carboxin-thiram", "কার্বক্সিন + থিরাম", ["কার্বক্সিন", "থিরাম", "carboxin", "thiram"]),
  c("captan", "ক্যাপটান", ["captan"]),
  c("copper", "কপার অক্সিক্লোরাইড", ["কপার", "copper"]),
  c("bismerthiazol", "বিসমারথায়াজল", ["bismerthiazol"]),
  c("bleaching", "ব্লিচিং পাউডার", ["bleaching powder"]),
  c("sulphur", "সালফার", ["গন্ধক", "sulphur", "sulfur"]),
  // Insecticides / miticides
  c("imidacloprid", "ইমিডাক্লোপ্রিড", ["imidacloprid"]),
  c("thiamethoxam", "থায়ামেথক্সাম", ["থায়ামেথোক্সাম", "thiamethoxam"]),
  c("acetamiprid", "অ্যাসিটামিপ্রিড", ["এসিটামিপ্রিড", "acetamiprid"]),
  c("cypermethrin", "সাইপারমেথ্রিন", ["cypermethrin"]),
  c("lambda", "ল্যাম্বডা-সাইহ্যালোথ্রিন", ["ল্যাম্বডা", "lambda-cyhalothrin", "lambda cyhalothrin"]),
  c("deltamethrin", "ডেল্টামেথ্রিন", ["deltamethrin"]),
  c("emamectin", "এমামেকটিন বেনজোয়েট", ["এমামেকটিন", "ইমামেক্টিন", "emamectin"]),
  c("abamectin", "এবামেক্টিন", ["অ্যাবামেকটিন", "abamectin"]),
  c("spinosad", "স্পিনোসাড", ["স্পিনোস্যাড", "spinosad"]),
  c("chlorantraniliprole", "ক্লোরান্ট্রানিলিপ্রোল", ["ক্লোরানট্রানিলিপ্রোল", "chlorantraniliprole"]),
  c("malathion", "ম্যালাথিয়ন", ["malathion"]),
  c("chlorpyrifos", "ক্লোরপাইরিফস", ["chlorpyrifos"]),
  c("dimethoate", "ডাইমেথোয়েট", ["ডাইমিথয়েট", "dimethoate"]),
  c("diazinon", "ডায়াজিনন", ["diazinon"]),
  c("fenitrothion", "ফেনিট্রোথিয়ন", ["fenitrothion"]),
  c("phenthoate", "ফেনথোয়েট", ["phenthoate"]),
  c("carbaryl", "কার্বারিল", ["carbaryl"]),
  c("cartap", "কার্টাপ", ["কারটাপ", "cartap"]),
  c("fenobucarb", "ফেনোবুকার্ব", ["BPMC", "fenobucarb"]),
  c("quinalphos", "কুইনালফস", ["quinalphos"]),
  c("acephate", "অ্যাসিফেট", ["এসিফেট", "acephate"]),
  c("isoprocarb", "আইসোপ্রোকার্ব", ["isoprocarb"]),
  c("fipronil", "ফিপ্রোনিল", ["fipronil"]),
  c("diafenthiuron", "ডায়াফেনথিউরন", ["diafenthiuron"]),
  c("spirotetramat", "স্পাইরোটেট্রামেট", ["spirotetramat"]),
  c("pymetrozine", "পাইমেট্রোজিন", ["pymetrozine"]),
  c("nitenpyram", "নাইটেনপাইরাম", ["nitenpyram"]),
  c("pirimicarb", "পিরিমিকার্ব", ["pirimicarb"]),
  c("propargite", "প্রোপারগাইট", ["propargite"]),
  c("fenpyroximate", "ফেনপাইরক্সিমেট", ["fenpyroximate"]),
  c("npv", "এনপিভি (জৈব ভাইরাস)", ["এসএনপিভি", "এমএনপিভি", "SNPV", "NPV"]),
  // Nutrients and fertilizers
  n("urea", "ইউরিয়া", ["urea"]),
  n("tsp", "টিএসপি", ["TSP", "ট্রিপল সুপার ফসফেট"]),
  n("mop", "এমওপি", ["MOP", "মিউরেট অব পটাশ", "পটাশ"]),
  n("dap", "ডিএপি", ["DAP"]),
  n("gypsum", "জিপসাম", ["gypsum"]),
  n("zinc", "জিংক", ["জিংক সালফেট", "দস্তা", "zinc"]),
  n("boron", "বোরন", ["বোরিক এসিড", "বোরিক", "সলুবোর", "boron", "boric"]),
  n("calcium", "ক্যালসিয়াম", ["ক্যালশিয়াম", "calcium"]),
  n("magnesium", "ম্যাগনেসিয়াম", ["ম্যাগনেশিয়াম", "magnesium"]),
  n("lime", "চুন", ["ডলোচুন", "ডলোমাইট", "dolomite", "lime"]),
  // Organic and biological
  o("vermicompost", "ভার্মি কম্পোস্ট", ["ভার্মিকম্পোস্ট", "ভার্মি-কম্পোস্ট", "কেঁচো সার", "vermicompost"]),
  o("tricho-compost", "ট্রাইকো কম্পোস্ট", ["ট্রাইকো-কম্পোস্ট", "ট্রাইকোকম্পোস্ট"]),
  o("trichoderma", "ট্রাইকোডার্মা", ["trichoderma"]),
  o("compost", "কম্পোস্ট / গোবর সার", ["গোবর", "কম্পোস্ট", "জৈব সার", "compost"]),
  o("neem", "নিম (অ্যাজাডিরাকটিন)", [
    "অ্যাজাডিরাকটিন",
    "নিম তেল",
    "নিম বীজ",
    "নিমের",
    "নিম পাতা",
    "azadirachtin",
    "neem",
  ]),
  o("pheromone", "ফেরোমন ফাঁদ", ["ফেরোমন", "pheromone"]),
];

export const TAG_BY_ID = new Map(STORE_TAGS.map((t) => [t.id, t]));

export function tagLabel(id: string) {
  return TAG_BY_ID.get(id)?.label ?? id;
}

// Longest alias first, so "জিংক সালফেট" wins over "জিংক" and "ট্রাইকো কম্পোস্ট"
// over "কম্পোস্ট".
const ALIASES = STORE_TAGS.flatMap((t) =>
  t.aliases.map((a) => ({ a: a.toLowerCase(), id: t.id })),
).sort((x, y) => y.a.length - x.a.length);

const isWordChar = (ch: string | undefined) => !!ch && /[ঀ-৿A-Za-z0-9]/.test(ch);

/** Tag ids named in a piece of text, in order of first appearance. */
export function tagsInText(text: string): string[] {
  const lower = text.toLowerCase();
  const taken = new Array<boolean>(lower.length).fill(false);
  const hits: { at: number; id: string }[] = [];
  for (const { a, id } of ALIASES) {
    let from = 0;
    while (from <= lower.length - a.length) {
      const at = lower.indexOf(a, from);
      if (at < 0) break;
      from = at + 1;
      // Must start a word; Bangla case endings after it are fine (ম্যানকোজেবের).
      if (isWordChar(lower[at - 1])) continue;
      // Short Latin aliases (TSP, NPV, lime) must also end a word.
      if (/^[a-z]+$/.test(a) && isWordChar(lower[at + a.length])) continue;
      if (taken.slice(at, at + a.length).some(Boolean)) continue;
      for (let i = at; i < at + a.length; i++) taken[i] = true;
      hits.push({ at, id });
    }
  }
  const out: string[] = [];
  for (const h of hits.sort((x, y) => x.at - y.at)) if (!out.includes(h.id)) out.push(h.id);
  return out.filter((id) => !BLOCKED_TAGS.has(id));
}

/**
 * Turns advice text into recommended ingredient sets. Lines, sentences and
 * "বা"/"অথবা"/"or" separate alternatives; "+" inside one alternative is a mix.
 * "ম্যানকোজেব বা প্রোপিনেব" → [["mancozeb"], ["propineb"]]
 * "মেটালাক্সিল + ম্যানকোজেব" → [["metalaxyl", "mancozeb"]]
 */
export function recommendationsFromText(text: string | string[]): string[][] {
  const parts = (Array.isArray(text) ? text : [text])
    .flatMap((t) => t.split(/[\n।;]|\s(?:বা|অথবা|or)\s|,|\//i))
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[][] = [];
  for (const part of parts) {
    const ids = tagsInText(part);
    if (!ids.length) continue;
    // A part that names several things without "+" (e.g. "ইউরিয়া ও এমওপি")
    // means separate items, not a mix.
    const sets = /\+|মিশ্রণ/.test(part) ? [ids] : ids.map((id) => [id]);
    for (const s of sets) {
      const key = [...s].sort().join("|");
      if (!out.some((x) => [...x].sort().join("|") === key)) out.push(s);
    }
  }
  return out;
}

export interface TaggedProduct {
  id: string;
  ingredient_ids: string[];
  stock: number;
  pin: number;
  price: number;
}

/**
 * Products for one recommended set. `exact` has exactly those ingredients
 * (a mix only when the advice names that mix); `mixes` also contain them plus
 * something else, shown only behind the "মিশ্রণসহ" chip. Ordered: pinned, in stock, cheaper.
 */
export function matchProducts<P extends TaggedProduct>(products: P[], wanted: string[]) {
  const want = new Set(wanted);
  const exact: P[] = [];
  const mixes: P[] = [];
  for (const p of products) {
    const have = new Set(p.ingredient_ids);
    if (![...want].every((w) => have.has(w))) continue;
    if (have.size === want.size) exact.push(p);
    else mixes.push(p);
  }
  const order = (a: P, b: P) =>
    b.pin - a.pin || Number(b.stock > 0) - Number(a.stock > 0) || a.price - b.price;
  return { exact: exact.sort(order), mixes: mixes.sort(order) };
}

/** How many packs cover `needKg`, when the pack weight is known. */
export function packsFor(needKg: number, packGrams: number | null | undefined): number | null {
  if (!packGrams || packGrams <= 0 || !(needKg > 0)) return null;
  return Math.min(50, Math.max(1, Math.ceil((needKg * 1000) / packGrams - 1e-9)));
}

export const STORE_CATEGORIES = {
  fungicide: "ছত্রাকনাশক",
  insecticide: "কীটনাশক",
  micronutrient: "অণুসার",
  fertilizer: "সার",
  organic: "জৈব",
  seed: "বীজ",
  tool: "স্প্রেয়ার ও যন্ত্র",
  other: "অন্যান্য",
} as const;
export type StoreCategory = keyof typeof STORE_CATEGORIES;

/** Places that can show product suggestions; admin can switch each off. */
export const STORE_SURFACES = {
  disease: "রোগ নির্ণয়ের ফল",
  pesticide: "বালাইনাশক গাইড",
  protection: "ফসল সুরক্ষা ও ধাপের গাইড",
  calculator: "সার ক্যালকুলেটর",
  soil: "মাটি পরীক্ষা",
  chat: "AI চ্যাটের উত্তর",
  live: "লাইভ ক্যামেরা নির্ণয়",
  history: "রোগ নির্ণয়ের ইতিহাস",
  vegguide: "সবজি গাইডের সার অংশ",
  organic: "জৈব সার গাইড",
  search: "হোমের AI খোঁজ",
  spray: "স্প্রে সময়সূচি",
  dashboard: "ড্যাশবোর্ড: এখন যা লাগবে",
} as const;
export type StoreSurface = keyof typeof STORE_SURFACES;
