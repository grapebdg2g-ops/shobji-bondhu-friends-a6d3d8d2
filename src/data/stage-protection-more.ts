// Stage-wise protection guides, second batch: the remaining crops of the master
// catalog (all except rice, which lives with the first batch in stage-protection.ts).
// Same rules as stage-protection.ts: every dose comes from a DAE "কৃষকের জানালা"
// or BARI page, generic active ingredients only, and a threat with no reliable
// official dose shows why instead of a guess. Where a DAE page for one crop was
// missing, the page for the same pest on a sister crop of the same family is cited
// (for example the bottle gourd fruit fly page for pumpkin); the crop notes say so.
// Research excerpts: /mnt/project-files/stage-guides/research-notes.md
import type { CropProtection, SourceRef, StageProtection, Threat } from "./stage-protection";

const KJ = (n: number): SourceRef => ({
  label: "কৃষি সম্প্রসারণ অধিদপ্তর (DAE) — কৃষকের জানালা",
  url: `https://krishokerjanala.gov.bd/crop-problem/${n}`,
});
const BARI_VAR = (n: number, variety: string): SourceRef => ({
  label: `বারি কৃষি প্রযুক্তি ভাণ্ডার — ${variety}`,
  url: `https://baritechnology.org/m/varities/detail/${n}`,
});
const BARI_TECH = (n: number, title: string): SourceRef => ({
  label: `বারি কৃষি প্রযুক্তি ভাণ্ডার — ${title}`,
  url: `https://m.baritechnology.org/crops/tech_detail/${n}`,
});

const TOMATO = BARI_VAR(238, "বারি হাইব্রিড টমেটো-৮");
const CAULI = BARI_VAR(240, "বারি ফুলকপি-১ (রূপা)");
const CUCURBIT = BARI_VAR(244, "বারি করলা-১ (কুমড়াজাতীয় ফসল)");
const FRUITFLY = BARI_TECH(119, "কুমড়াজাতীয় ফসলের মাছি পোকার সমন্বিত দমন");

const SISTER_NOTE =
  "যে রোগ-পোকার জন্য এই ফসলের আলাদা DAE পাতা পাওয়া যায়নি, সেখানে একই পরিবারের ফসলের একই রোগ-পোকার DAE পাতা উৎস হিসেবে দেওয়া হয়েছে।";

const stage = (
  stageId: string,
  summary: string,
  care: string[],
  watch: string[],
): StageProtection => ({ stageId, summary, care, watch });

// ── Shared threat builders (same pest, same DAE advice across sister crops) ─────
const redPumpkinBeetle = (p: string, src: SourceRef = KJ(741)): Threat => ({
  id: `${p}-red-pumpkin-beetle`,
  kind: "pest",
  name: "লাল কুমড়া পোকা (রেড পামকিন বিটল)",
  sign: "চারার পাতা কিনারা থেকে খেয়ে ঝাঁঝরা করে; ফুল ও কচি ফলেও আক্রমণ।",
  trigger: "on-sight",
  steps: [
    "চারা গজানো থেকে ২০–২৫ দিন মশারি দিয়ে ঢেকে রাখুন।",
    "সকালে পোকা হাতে ধরে মেরে ফেলুন; জমি ও আশপাশ পরিষ্কার রাখুন।",
    "গাছের গোড়ার মাটি আলগা করে কীড়া বের করুন; পাখি বসার ডাল পুঁতে দিন।",
    "কেরোসিন মেশানো ছাই ছিটিয়ে দিন।",
  ],
  sprays: [],
  noSprayNote: "DAE এই পোকার জন্য কোনো রাসায়নিক মাত্রা দেয়নি — ঢেকে রাখা ও হাতে দমনই উপায়।",
  sources: [src],
});

const cucurbitDowny = (p: string, src: SourceRef): Threat => ({
  id: `${p}-downy`,
  kind: "disease",
  name: "ডাউনি মিলডিউ",
  sign: "প্রথমে পুরনো পাতায় হলুদ কোণাকার দাগ, পাতার নিচে ধূসর ছত্রাক; আর্দ্র আবহাওয়ায় দ্রুত ছড়ায়।",
  trigger: "on-sight",
  steps: [
    "আক্রান্ত পাতা সরিয়ে নষ্ট করুন; জমি পরিষ্কার ও পানি নিকাশের ব্যবস্থা রাখুন।",
    "আগাম বপন, সুষম সার ও রোগ সহনশীল জাত; আক্রান্ত জমির বীজ রাখবেন না।",
  ],
  sprays: [
    {
      ingredient: "ফেনামিডন + ম্যানকোজেব",
      dose: "২ গ্রাম / লিটার পানি",
      note: "রোগ দেখা দেওয়ামাত্র",
      source: src,
    },
  ],
  harvestGapDays: 15,
  sources: [src],
});

const cucurbitPowdery = (p: string): Threat => ({
  id: `${p}-powdery`,
  kind: "disease",
  name: "পাউডারি মিলডিউ",
  sign: "পাতা ও কাণ্ডে সাদা পাউডারের মতো দাগ, পরে সব পাতায় ছড়ায়; পাতা হলদে-কালো হয়ে মরে।",
  trigger: "on-sight",
  steps: ["আক্রান্ত পাতা সংগ্রহ করে নষ্ট করুন।", "আগাছা পরিষ্কার রাখুন; আক্রান্ত জমির বীজ রাখবেন না।"],
  sprays: [
    {
      ingredient: "সালফার",
      formulation: "৮০ ডব্লিউপি",
      dose: "২ গ্রাম / লিটার পানি",
      interval: "৭–১০ দিন পর পর",
      source: CUCURBIT,
    },
    {
      ingredient: "প্রোপিকোনাজল",
      formulation: "২৫০ ইসি",
      dose: "০.৫ মিলি / লিটার পানি",
      interval: "৭–১০ দিন পর পর",
      source: CUCURBIT,
    },
    {
      ingredient: "কার্বেন্ডাজিম",
      formulation: "৫০ ডব্লিউপি",
      dose: "২ গ্রাম / লিটার পানি",
      source: KJ(738),
    },
  ],
  harvestGapDays: 15,
  sources: [CUCURBIT, KJ(738)],
});

const cucurbitFruitFly = (p: string, src: SourceRef): Threat => ({
  id: `${p}-fruit-fly`,
  kind: "pest",
  name: "ফলের মাছি পোকা",
  sign: "কচি ফলের গোড়ার দিকে ডিম পাড়ে, সেখান থেকে রস বের হয়ে বাদামি হয়; কীড়া ভেতরে খেয়ে ফল পচিয়ে ঝরিয়ে দেয়।",
  trigger: "preventive",
  steps: [
    "প্রথম ফুল আসার সময় ১০ শতকে ৩টি কিউলিওর ফেরোমন ফাঁদ দিন।",
    "কচি ফল কাগজ বা পলিথিনে ঢেকে দিন।",
    "আক্রান্ত ফল ও ফুল তুলে মাটিতে পুঁতে বা পুড়িয়ে ফেলুন।",
    "বিষটোপ: ১০০ গ্রাম থেঁতলানো পাকা মিষ্টি কুমড়া মাটির পাত্রে রেখে জমিতে দিন (বারির পদ্ধতি)।",
    "ফসল তোলার পর জমি ভালো করে চাষ দিন — পাখি পুত্তলি খেয়ে ফেলে।",
  ],
  sprays: [
    {
      ingredient: "সাইপারমেথ্রিন",
      formulation: "১০ ইসি",
      dose: "১ মিলি / লিটার পানি",
      note: "শুধু আক্রমণ বেশি হলে",
      source: src,
    },
  ],
  harvestGapDays: 15,
  sources: [src, KJ(744), FRUITFLY],
});

const cucurbitVirus = (p: string): Threat => ({
  id: `${p}-mosaic`,
  kind: "disease",
  name: "মোজাইক ভাইরাস",
  sign: "পাতায় হলুদ ও গাঢ় সবুজ ছোপ ছোপ দাগ; পাতা কুঁকড়ে যায়।",
  trigger: "on-sight",
  steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "বাহক জাব পোকা ও সাদা মাছি দমন করুন; হলুদ আঠালো ফাঁদ দিন।"],
  sprays: [
    {
      ingredient: "ইমিডাক্লোপ্রিড",
      formulation: "২০০ এসএল",
      dose: "১ মিলি / লিটার পানি",
      note: "ভাইরাসের ওষুধ নয় — বাহক পোকা দমনে",
      source: KJ(736),
    },
  ],
  sources: [KJ(736)],
});

const epilachna = (p: string): Threat => ({
  id: `${p}-epilachna`,
  kind: "pest",
  name: "কাঁটালে পোকা (এপিল্যাকনা বিটল)",
  sign: "পূর্ণবয়স্ক ও কীড়া পাতার সবুজ অংশ চেঁছে খায়, পাতা জালের মতো হয়ে যায়।",
  threshold: "১০% পাতা আক্রান্ত হলে",
  trigger: "threshold",
  steps: [
    "পাতায় ছাই ছিটিয়ে দিন।",
    "ডিম, কীড়া ও পোকা হাতে সংগ্রহ করে নষ্ট করুন; উপকারী বোলতা রক্ষা করুন।",
  ],
  sprays: [
    {
      ingredient: "ফেনিট্রোথিয়ন",
      formulation: "৫০ ইসি",
      dose: "২ মিলি / লিটার পানি",
      source: KJ(881),
    },
    {
      ingredient: "কার্বারিল",
      formulation: "৮৫ ডব্লিউপি",
      dose: "২ গ্রাম / লিটার পানি",
      source: KJ(881),
    },
  ],
  harvestGapDays: 15,
  sources: [KJ(881)],
});

const gummyStem = (p: string, src: SourceRef): Threat => ({
  id: `${p}-gummy-stem`,
  kind: "disease",
  name: "গামি স্টেম ব্লাইট (কাণ্ড থেকে আঠা ঝরা)",
  sign: "পাতায় পানিভেজা দাগ; কাণ্ড ফেটে লালচে আঠালো রস বের হয়।",
  trigger: "on-sight",
  steps: ["আক্রান্ত গাছ তুলে ফেলুন।", "রোগমুক্ত বীজ বা চারা ব্যবহার করুন।"],
  sprays: [
    {
      ingredient: "ম্যানকোজেব",
      formulation: "৮০ ডব্লিউপি",
      dose: "২ গ্রাম / লিটার পানি",
      interval: "৭–১০ দিন পর পর ৩ বার",
      source: src,
    },
    {
      ingredient: "মেটালাক্সিল + ম্যানকোজেব",
      dose: "২ গ্রাম / লিটার পানি",
      interval: "৭–১০ দিন পর পর ৩ বার",
      source: src,
    },
  ],
  sources: [src],
});

const podBorer = (p: string, src: SourceRef): Threat => ({
  id: `${p}-pod-borer`,
  kind: "pest",
  name: "ফল (শুঁটি) ছিদ্রকারী পোকা",
  sign: "কীড়া ফুল ও শুঁটি ছিদ্র করে ভেতরের বীজ খেয়ে নষ্ট করে।",
  trigger: "on-sight",
  steps: [
    "প্রতিদিন আক্রান্ত ফুল ও শুঁটি পোকাসহ তুলে নষ্ট করুন; ঝরে পড়া ফুল-শুঁটি মাটিতে পুঁতে দিন।",
    "সপ্তাহে একবার ট্রাইকোগ্রামা (১ গ্রাম/হেক্টর) ও ব্র্যাকন (৮০০–১২০০টি/হেক্টর) ছাড়ুন।",
    "আগাম বপন ও সুষম সার।",
  ],
  sprays: [
    {
      ingredient: "এমএনপিভি (জৈব ভাইরাস)",
      dose: "০.২ গ্রাম / লিটার পানি",
      interval: "১০–১২ দিন পর পর ২–৩ বার",
      note: "প্রথম পছন্দ",
      source: src,
    },
    {
      ingredient: "সাইপারমেথ্রিন",
      formulation: "১০ ইসি",
      dose: "১ মিলি / লিটার পানি",
      note: "আক্রমণ বেশি হলে, বিকেলে",
      source: src,
    },
    {
      ingredient: "এমামেকটিন বেনজোয়েট",
      formulation: "৫ এসজি",
      dose: "১ গ্রাম / লিটার পানি",
      note: "আক্রমণ বেশি হলে, বিকেলে",
      source: src,
    },
  ],
  harvestGapDays: 15,
  sources: [src],
});

const legumeAphid = (p: string, src: SourceRef): Threat => ({
  id: `${p}-aphid`,
  kind: "pest",
  name: "জাব পোকা",
  sign: "কচি পাতা ও ডগার রস চুষে খায়; বেশি হলে শুটি মোল্ড ছত্রাক জন্মায়, গাছ মরে যেতে পারে। পিঁপড়া দেখলে সন্দেহ করুন।",
  trigger: "on-sight",
  steps: [
    "হাতে পিষে মারুন; আক্রান্ত পাতা ও ডগা ছেঁটে ফেলুন।",
    "লেডিবার্ড বিটল রক্ষা করুন।",
    "ডিটারজেন্ট-পানি (৪ গ্রাম / লিটার) স্প্রে করুন।",
  ],
  sprays: [
    {
      ingredient: "ইমিডাক্লোপ্রিড",
      formulation: "২০০ এসএল",
      dose: "০.৫ মিলি / লিটার পানি",
      note: "বিকেলে",
      source: src,
    },
  ],
  sources: [src],
});

const legumeRust = (p: string, src: SourceRef, gap?: number): Threat => ({
  id: `${p}-rust`,
  kind: "disease",
  name: "মরিচা রোগ",
  sign: "পাতা ও শুঁটিতে মরিচার মতো বাদামি দাগ।",
  trigger: "on-sight",
  steps: ["আক্রান্ত পাতা, ডগা ও শুঁটি সরিয়ে ফেলুন।", "রোগমুক্ত বীজ ব্যবহার করুন।"],
  sprays: [
    {
      ingredient: "প্রোপিকোনাজল",
      formulation: "২৫০ ইসি",
      dose: "০.৫ মিলি / লিটার পানি",
      interval: "১০ দিন পর পর ৩ বার, বিকেলে",
      source: src,
    },
  ],
  ...(gap ? { harvestGapDays: gap } : {}),
  sources: [src],
});

const hairyCaterpillar = (p: string, src: SourceRef, sprays: Threat["sprays"]): Threat => ({
  id: `${p}-hairy-caterpillar`,
  kind: "pest",
  name: "বিছা পোকা",
  sign: "কীড়া পাতার নিচের সবুজ অংশ খেয়ে পাতা সাদা পর্দার মতো করে; পরে পুরো জমিতে ছড়িয়ে সব পাতা খেয়ে ফেলে।",
  trigger: "on-sight",
  steps: [
    "পাতায় ডিমের গাদা খুঁজে নষ্ট করুন।",
    "শুরুতে কীড়া দলবদ্ধ থাকে — পাতাসহ ছিঁড়ে পায়ে পিষে বা গর্তে পুঁতে ফেলুন।",
    "জমির আইল ও আশপাশের আগাছা পরিষ্কার রাখুন; এক জমি থেকে অন্য জমিতে যাওয়া ঠেকাতে নালা কাটুন।",
  ],
  sprays,
  sources: [src],
});

// ── আউশ ধান is defined with the rice data in stage-protection.ts ───────────────

// ── গম ──────────────────────────────────────────────────────────────────────
const WHEAT: CropProtection = {
  cropName: "গম",
  basis: "DAE কৃষকের জানালা (গম)",
  notes: [
    "গমের ব্লাস্ট রোগ এখানে এখনও যোগ হয়নি — শিষে ব্লাস্টের লক্ষণ দেখলে সাথে সাথে উপজেলা কৃষি অফিস বা বাংলাদেশ গম ও ভুট্টা গবেষণা ইনস্টিটিউটের পরামর্শ নিন।",
  ],
  threats: [
    {
      id: "wheat-loose-smut",
      kind: "disease",
      name: "আলগা ঝুল (লুজ স্মাট)",
      sign: "শিষের দানার জায়গায় কালো গুঁড়া; বীজের মাধ্যমে ছড়ায়।",
      trigger: "preventive",
      steps: ["আক্রান্ত জমির বীজ রাখবেন না।", "আক্রান্ত শিষ সাবধানে তুলে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          dose: "২.৫–৩ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: KJ(49),
        },
      ],
      sources: [KJ(49)],
    },
    {
      id: "wheat-leaf-blight",
      kind: "disease",
      name: "পাতা ঝলসানো (বাইপোলারিস লিফ ব্লাইট)",
      sign: "পাতায় বাদামি লম্বাটে দাগ, দাগ মিশে পাতা ঝলসে যায়।",
      trigger: "on-sight",
      steps: ["বীজ শোধন করে বপন করুন; সুষম সার দিন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          dose: "২.৫–৩ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন",
          source: KJ(44),
        },
        {
          ingredient: "হেক্সাকোনাজল",
          formulation: "৫ ইসি",
          dose: "০.৫ মিলি / লিটার পানি (১ মিলি ২ লিটারে)",
          source: KJ(44),
        },
      ],
      sources: [KJ(44)],
    },
    {
      id: "wheat-rust",
      kind: "disease",
      name: "পাতার মরিচা রোগ",
      sign: "পাতায় কমলা-বাদামি গুঁড়ার মতো ছোট ফোসকা।",
      trigger: "on-sight",
      steps: ["রোগ সহনশীল জাত বপন করুন।"],
      sprays: [
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১২ দিন পর পর ২–৩ বার",
          source: KJ(46),
        },
      ],
      sources: [KJ(46)],
    },
    {
      id: "wheat-aphid",
      kind: "pest",
      name: "জাব পোকা",
      sign: "পাতা ও শিষের রস চুষে খায়।",
      threshold: "গাছপ্রতি ৫০টির বেশি",
      trigger: "threshold",
      steps: ["লেডিবার্ড বিটল রক্ষা করুন।"],
      sprays: [
        {
          ingredient: "ম্যালাথিয়ন",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "বিকেলে",
          source: KJ(45),
        },
      ],
      sources: [KJ(45)],
    },
  ],
  stages: [
    stage(
      "sowing",
      "শোধিত বীজ বপন — আলগা ঝুল ও পাতা ঝলসানো রোগের প্রথম প্রতিরোধ।",
      ["আক্রান্ত জমির বীজ নয়।"],
      ["wheat-loose-smut", "wheat-leaf-blight"],
    ),
    stage(
      "vegetative",
      "কুশি ও গাছ বাড়ছে; পাতার রোগ ও জাব পোকার দিকে নজর।",
      ["সপ্তাহে একবার জমি দেখুন।"],
      ["wheat-leaf-blight", "wheat-rust", "wheat-aphid"],
    ),
    stage(
      "bridge-60",
      "শিষ ও দানা আসছে; পাতা ঝলসানো ও মরিচা দানার ক্ষতি করে।",
      ["আলগা ঝুলের শিষ তুলে ফেলুন।"],
      ["wheat-leaf-blight", "wheat-rust", "wheat-aphid", "wheat-loose-smut"],
    ),
    stage(
      "harvest-wheat",
      "দানা শক্ত ও খড় হলুদ হলে কাটুন। এই সময় কোনো স্প্রে নয়।",
      ["বীজের জন্য সুস্থ জমির গম আলাদা রাখুন।"],
      [],
    ),
  ],
};

// ── ভুট্টা ────────────────────────────────────────────────────────────────────
const MAIZE: CropProtection = {
  cropName: "ভুট্টা",
  basis: "DAE কৃষকের জানালা (ভুট্টা)",
  threats: [
    {
      id: "maize-cutworm",
      kind: "pest",
      name: "কাটুই পোকা",
      sign: "রাতে চারা গোড়া থেকে কেটে দেয়।",
      trigger: "on-sight",
      steps: [
        "সকালে কাটা চারার গোড়া খুঁড়ে কীড়া মেরে ফেলুন।",
        "সেচের পানিতে হেক্টরপ্রতি ২–৩ লিটার কেরোসিন মিশিয়ে দিন।",
      ],
      sprays: [
        {
          ingredient: "ল্যাম্বডা-সাইহ্যালোথ্রিন",
          formulation: "২.৫ ইসি",
          dose: "১.৫ মিলি / লিটার পানি",
          note: "সন্ধ্যায় চারার গোড়ায়",
          source: KJ(65),
        },
      ],
      sources: [KJ(65)],
    },
    {
      id: "maize-caterpillar",
      kind: "pest",
      name: "পাতা খেকো লেদা পোকা (ফল আর্মিওয়ার্ম)",
      sign: "কীড়া পাতা ও মোচার ভেতরের কচি অংশ খেয়ে ছিদ্র করে।",
      threshold: "২৫% পাতা আক্রান্ত হলে",
      trigger: "threshold",
      steps: ["ডিমের গাদা ও কীড়া হাতে তুলে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "এমামেকটিন বেনজোয়েট",
          formulation: "৫ এসজি",
          dose: "১ গ্রাম / লিটার পানি",
          source: KJ(77),
        },
        {
          ingredient: "স্পিনোস্যাড",
          formulation: "৪৫ এসসি",
          dose: "০.৪ মিলি / লিটার পানি",
          source: KJ(77),
        },
        {
          ingredient: "ক্লোরানট্রানিলিপ্রোল",
          formulation: "১৮.৫ এসসি",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(77),
        },
      ],
      sources: [KJ(77)],
    },
    {
      id: "maize-stem-borer",
      kind: "pest",
      name: "কাণ্ড ছিদ্রকারী পোকা",
      sign: "পাতায় সারি সারি ছিদ্র, কাণ্ডে ছিদ্র ও গুঁড়া।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "ফসল তোলার পর নাড়া ও অবশিষ্টাংশ নষ্ট করুন।"],
      sprays: [],
      noSprayNote: "DAE-র মতে এই পোকায় রাসায়নিক দমন লাভজনক নয় — পরিচর্যাই উপায়।",
      sources: [KJ(66)],
    },
    {
      id: "maize-leaf-blight",
      kind: "disease",
      name: "পাতা ঝলসানো রোগ",
      sign: "পাতায় লম্বাটে ধূসর-বাদামি দাগ, পরে পাতা ঝলসে যায়।",
      trigger: "on-sight",
      steps: ["সুষম সার দিন; আক্রান্ত পাতা ও অবশিষ্টাংশ নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(69),
        },
        {
          ingredient: "টেবুকোনাজল",
          formulation: "২৫ ইসি",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(69),
        },
        {
          ingredient: "অ্যাজোক্সিস্ট্রোবিন + ডাইফেনোকোনাজল",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(69),
        },
      ],
      sources: [KJ(69)],
    },
  ],
  stages: [
    stage(
      "sowing",
      "বীজ বপন ও চারা; কাটুই পোকা চারা কেটে দেয়।",
      ["সকালে জমি ঘুরে কাটা চারা খুঁজুন।"],
      ["maize-cutworm"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে; ফল আর্মিওয়ার্ম ও কাণ্ড ছিদ্রকারী পোকার প্রধান সময়।",
      ["পাতার মোড়কের ভেতর কীড়া খুঁজুন।"],
      ["maize-caterpillar", "maize-stem-borer", "maize-leaf-blight"],
    ),
    stage(
      "bridge-70",
      "মোচা ও দানা আসছে; পাতা ঝলসানো রোগ দানার ক্ষতি করে।",
      ["সেচ ও নিকাশ ঠিক রাখুন।"],
      ["maize-leaf-blight", "maize-caterpillar"],
    ),
    stage(
      "harvest-maize",
      "মোচার খোসা শুকিয়ে বাদামি হলে তুলুন। এই সময় কোনো স্প্রে নয়।",
      ["ভালো করে শুকিয়ে সংরক্ষণ করুন।"],
      [],
    ),
  ],
};

// ── টমেটো (spray schedule stays the IPM one; this is the guide page) ───────────
const TOMATO_CROP: CropProtection = {
  cropName: "টমেটো",
  basis: "বারি হাইব্রিড টমেটো-৮-এর সুপারিশ ও DAE কৃষকের জানালা (টমেটো)",
  threats: [
    {
      id: "tomato-damping-off",
      kind: "disease",
      name: "চারার গোড়া পচা",
      sign: "বীজতলায় চারার গোড়া পচে চারা নেতিয়ে পড়ে।",
      trigger: "preventive",
      steps: [
        "বীজতলায় হেক্টরপ্রতি ৩০০ কেজি সরিষার খৈল বা ২ টন ট্রাইকো-কম্পোস্ট দিন।",
        "বীজতলার মাটি রোদে শোধন করুন; পানি জমতে দেবেন না।",
      ],
      sprays: [],
      noSprayNote: "DAE এখানে রাসায়নিক নয়, খৈল-ট্রাইকো-কম্পোস্ট ও মাটি শোধনের পরামর্শ দিয়েছে।",
      sources: [KJ(811)],
    },
    {
      id: "tomato-leaf-curl",
      kind: "disease",
      name: "পাতা কোঁকড়ানো ভাইরাস",
      sign: "পাতা কুঁকড়ে ছোট ও হলুদ হয়; সাদা মাছি দিয়ে ছড়ায়।",
      trigger: "preventive",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "হলুদ আঠালো ফাঁদ দিন।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          interval: "রোপণের ১ সপ্তাহ পর থেকে ৭–১০ দিন পর পর",
          note: "সাদা মাছি দমনে; তোলার ২ সপ্তাহ আগে বন্ধ",
          source: TOMATO,
        },
      ],
      harvestGapDays: 14,
      sources: [TOMATO, KJ(812)],
    },
    {
      id: "tomato-early-blight",
      kind: "disease",
      name: "আগাম ধসা (আর্লি ব্লাইট)",
      sign: "পুরনো পাতায় চক্রাকার বাদামি দাগ।",
      trigger: "on-sight",
      steps: ["১–২টি দাগ দেখামাত্র আক্রান্ত পাতা সরান।"],
      sprays: [
        {
          ingredient: "ইপ্রোডিয়ন",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১৫ দিন পর পর",
          source: TOMATO,
        },
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          source: KJ(814),
        },
      ],
      sources: [TOMATO, KJ(814)],
    },
    {
      id: "tomato-late-blight",
      kind: "disease",
      name: "নাবি ধসা (লেট ব্লাইট)",
      sign: "পাতা ও কাণ্ডে পানিভেজা কালচে দাগ, দ্রুত পুরো গাছ পচে যায়।",
      threshold: "৩–৪ দিন একটানা মেঘলা, কুয়াশা বা গুঁড়ি বৃষ্টি হলে",
      trigger: "weather",
      steps: ["আক্রান্ত গাছ সরিয়ে ফেলুন; সেচ বন্ধ রাখুন।"],
      sprays: [
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি (২০ গ্রাম ১০ লিটারে)",
          interval: "৩ দিন পর পর ২ বার",
          source: TOMATO,
        },
        {
          ingredient: "মেটালাক্সিল + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৩ দিন পর পর ২ বার",
          source: TOMATO,
        },
        {
          ingredient: "ফেনামিডন + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          note: "আক্রমণ বেশি হলে",
          source: KJ(815),
        },
      ],
      sources: [TOMATO, KJ(815)],
    },
    {
      id: "tomato-fruit-borer",
      kind: "pest",
      name: "ফল ছিদ্রকারী পোকা",
      sign: "কীড়া ফল ছিদ্র করে ভেতরে খায়।",
      trigger: "on-sight",
      steps: [
        "ফুল আসার পর থেকে প্রতিদিন আক্রান্ত ফল তুলে নষ্ট করুন।",
        "সপ্তাহে ট্রাইকোগ্রামা (১ গ্রাম/হেক্টর) ও ব্র্যাকন ছাড়ুন।",
      ],
      sprays: [
        {
          ingredient: "নিম বীজের দ্রবণ",
          dose: "৫০ গ্রাম / লিটার পানি (১২ ঘণ্টা ভিজিয়ে)",
          interval: "ফুল আসার পর ১০ দিন পর পর ৩ বার",
          source: KJ(816),
        },
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          note: "আক্রমণ বেশি হলে, বিকেলে",
          source: KJ(816),
        },
        {
          ingredient: "এমামেকটিন বেনজোয়েট",
          formulation: "৫ এসজি",
          dose: "১ গ্রাম / লিটার পানি",
          note: "আক্রমণ বেশি হলে, বিকেলে",
          source: KJ(816),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(816)],
    },
    {
      id: "tomato-leaf-miner",
      kind: "pest",
      name: "পাতা সুড়ঙ্গকারী পোকা",
      sign: "পাতায় আঁকাবাঁকা সাদা সুড়ঙ্গ।",
      trigger: "on-sight",
      steps: ["আঠালো ফাঁদ দিন; আক্রান্ত পাতা ছিঁড়ে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(817),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(817)],
    },
  ],
  stages: [
    stage(
      "seedbed",
      "শোধিত মাটিতে বীজতলা; চারার গোড়া পচা ঠেকান।",
      ["বীজতলা নেট দিয়ে ঢাকলে সাদা মাছি কম আসে।"],
      ["tomato-damping-off", "tomato-leaf-curl"],
    ),
    stage(
      "transplanting",
      "সুস্থ চারা রোপণ; রোপণের ১ সপ্তাহ পর থেকে সাদা মাছির দিকে নজর।",
      ["হলুদ আঠালো ফাঁদ বসান।"],
      ["tomato-leaf-curl"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে, খুঁটি দিন; পাতার রোগ ও সাদা মাছি।",
      ["নিচের পুরনো পাতা ছেঁটে আলো-বাতাস দিন।"],
      ["tomato-leaf-curl", "tomato-early-blight", "tomato-late-blight", "tomato-leaf-miner"],
    ),
    stage(
      "flowering",
      "ফুল আসছে; ফল ছিদ্রকারী পোকা শুরু হয়, কুয়াশায় নাবি ধসা।",
      ["আবহাওয়া মেঘলা থাকলে নাবি ধসার জন্য প্রস্তুত থাকুন।"],
      ["tomato-fruit-borer", "tomato-late-blight", "tomato-early-blight", "tomato-leaf-curl"],
    ),
    stage(
      "fruit-dev",
      "ফল বড় হচ্ছে; ফল ছিদ্রকারী পোকা ও নাবি ধসা সবচেয়ে ক্ষতিকর।",
      ["আক্রান্ত ফল প্রতিদিন তুলে ফেলুন।"],
      ["tomato-fruit-borer", "tomato-late-blight", "tomato-early-blight"],
    ),
    stage(
      "harvest",
      "ফল তোলা চলছে — স্প্রের পর অপেক্ষার দিন মেনে তুলুন।",
      ["তোলার সময় রাসায়নিক নয়, ফাঁদ ও হাতে দমন।"],
      ["tomato-fruit-borer"],
    ),
  ],
};

// ── বাঁধাকপি ────────────────────────────────────────────────────────────────
const brassicaAlternaria = (p: string, kjPage: number): Threat => ({
  id: `${p}-leaf-spot`,
  kind: "disease",
  name: "পাতার দাগ (অল্টারনারিয়া)",
  sign: "পাতায় চক্রাকার বাদামি দাগ, চারপাশে পানিভেজা বলয়; বেশি হলে পাতা শুকিয়ে যায়।",
  trigger: "on-sight",
  steps: ["জমি ও যন্ত্রপাতি পরিষ্কার রাখুন; সুষম সার দিন।"],
  sprays: [
    {
      ingredient: "ইপ্রোডিয়ন",
      formulation: "৫০ ডব্লিউপি",
      dose: "২ গ্রাম / লিটার পানি (২০ গ্রাম ১০ লিটারে)",
      interval: "১০–১২ দিন পর পর",
      note: "বারির কপি জাতীয় ফসলের সুপারিশ",
      source: CAULI,
    },
  ],
  sources: [CAULI, KJ(kjPage)],
});

const brassicaCutworm = (p: string): Threat => ({
  id: `${p}-cutworm`,
  kind: "pest",
  name: "কাটুই পোকা",
  sign: "রাতে চারা গোড়া থেকে কেটে দেয়।",
  trigger: "on-sight",
  steps: ["সকালে কাটা চারার গোড়া খুঁড়ে কীড়া মেরে ফেলুন।", "রোপণের এক সপ্তাহের মধ্যে ফেরোমন ফাঁদ দিন।"],
  sprays: [
    {
      ingredient: "কার্বারিল ৮৫ ডব্লিউপি (বিষটোপ)",
      dose: "২ গ্রাম / শতক, ৪০০ গ্রাম গম বা ধানের কুঁড়ার সাথে পানি মিশিয়ে",
      note: "সন্ধ্যায় চারার গোড়ায় ছিটিয়ে দিন — স্প্রে নয়",
      source: CAULI,
    },
  ],
  sources: [CAULI],
});

const brassicaAphid = (p: string): Threat => ({
  id: `${p}-aphid`,
  kind: "pest",
  name: "জাব পোকা",
  sign: "কচি পাতায় দলবদ্ধ পোকা রস চুষে খায়।",
  threshold: "গাছপ্রতি ৫০টির বেশি",
  trigger: "threshold",
  steps: ["শুরুতে হাতে পিষে মারুন; লেডিবার্ড বিটল রক্ষা করুন।"],
  sprays: [
    {
      ingredient: "ইমিডাক্লোপ্রিড",
      formulation: "২০০ এসএল",
      dose: "০.৫ মিলি / লিটার পানি",
      source: KJ(784),
    },
  ],
  harvestGapDays: 15,
  sources: [KJ(784)],
});

const CABBAGE: CropProtection = {
  cropName: "বাঁধাকপি",
  basis: "DAE কৃষকের জানালা (বাঁধাকপি) ও বারির কপি জাতীয় ফসলের সুপারিশ",
  notes: [
    "বাঁধাকপির পাতার দাগে DAE-র পাতায় যে ওষুধ লেখা, সেটি এই ছত্রাকের জন্য নয় — তাই বারির ফুলকপির (একই রোগ) মাত্রা দেওয়া হয়েছে।",
  ],
  threats: [
    {
      id: "cabbage-damping-off",
      kind: "disease",
      name: "চারার গোড়া পচা",
      sign: "চারার গোড়ায় পানিভেজা দাগ, চারা নেতিয়ে পড়ে।",
      trigger: "preventive",
      steps: ["বীজতলায় ট্রাইকো-কম্পোস্ট দিন; পানি জমতে দেবেন না।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          dose: "২–৩ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন",
          source: KJ(779),
        },
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "১ গ্রাম / লিটার পানি",
          note: "স্প্রে করে মাটি ভিজিয়ে দিন",
          source: KJ(779),
        },
      ],
      sources: [KJ(779)],
    },
    brassicaCutworm("cabbage"),
    {
      id: "cabbage-caterpillar",
      kind: "pest",
      name: "পাতাখেকো লেদা পোকা ও ডায়মন্ড ব্যাক মথ",
      sign: "কীড়া পাতা ঝাঁঝরা করে খায়, মাথার ভেতরে ঢুকে যায়।",
      trigger: "on-sight",
      steps: [
        "ডিম ও দলবদ্ধ কীড়া হাতে তুলে নষ্ট করুন।",
        "জমির চারপাশে ফাঁদ ফসল হিসেবে সরিষার সারি লাগান।",
      ],
      sprays: [
        {
          ingredient: "এসএনপিভি (জৈব ভাইরাস)",
          dose: "০.২ গ্রাম / লিটার পানি",
          interval: "১০–১২ দিন পর পর ২–৩ বার",
          note: "লেদা পোকা — প্রথম পছন্দ",
          source: KJ(778),
        },
        {
          ingredient: "ল্যাম্বডা-সাইহ্যালোথ্রিন",
          formulation: "২.৫ ইসি",
          dose: "১ মিলি / লিটার পানি",
          note: "আক্রমণ বেশি হলে",
          source: KJ(786),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(786), KJ(778)],
    },
    brassicaAphid("cabbage"),
    brassicaAlternaria("cabbage", 785),
  ],
  stages: [
    stage(
      "seedbed",
      "শোধিত বীজে বীজতলা; চারার গোড়া পচা ঠেকান।",
      ["বীজতলায় পানি জমতে দেবেন না।"],
      ["cabbage-damping-off"],
    ),
    stage(
      "transplanting",
      "চারা রোপণ; প্রথম সপ্তাহেই কাটুই পোকার দিকে নজর।",
      ["সকালে কাটা চারা খুঁজে কীড়া মারুন।"],
      ["cabbage-cutworm", "cabbage-damping-off"],
    ),
    stage(
      "bridge-35",
      "পাতা বাড়ছে; লেদা পোকা, ডায়মন্ড ব্যাক মথ ও জাব পোকার প্রধান সময়।",
      ["সপ্তাহে দুবার পাতার নিচে ডিম ও কীড়া খুঁজুন।"],
      ["cabbage-caterpillar", "cabbage-aphid", "cabbage-leaf-spot"],
    ),
    stage(
      "heading",
      "মাথা বাঁধছে; কীড়া ভেতরে ঢুকলে ক্ষতি বেশি।",
      ["স্প্রের আগে তোলার দিন হিসাব করুন।"],
      ["cabbage-caterpillar", "cabbage-leaf-spot", "cabbage-aphid"],
    ),
    stage(
      "harvest",
      "মাথা শক্ত ও আঁটসাঁট হলে তুলুন। এই সময় রাসায়নিক স্প্রে নয়।",
      ["অবশিষ্টাংশ নষ্ট করে চাষ দিন।"],
      [],
    ),
  ],
};

// ── ব্রকলি ──────────────────────────────────────────────────────────────────
const BROCCOLI: CropProtection = {
  cropName: "ব্রকলি",
  basis: "DAE কৃষকের জানালা (ব্রকলি) ও বারির কপি জাতীয় ফসলের সুপারিশ",
  notes: [
    "ব্রকলির পাতার দাগে DAE-র পাতায় যে ওষুধ লেখা, সেটি এই ছত্রাকের জন্য নয় — তাই বারির ফুলকপির (একই রোগ) মাত্রা দেওয়া হয়েছে।",
    SISTER_NOTE,
  ],
  threats: [
    brassicaCutworm("broccoli"),
    {
      id: "broccoli-caterpillar",
      kind: "pest",
      name: "লেদা পোকা (টোব্যাকো ক্যাটারপিলার)",
      sign: "দলবদ্ধ কীড়া পাতার সবুজ অংশ খেয়ে জালের মতো করে, পরে ছড়িয়ে বড় ছিদ্র করে।",
      trigger: "on-sight",
      steps: [
        "কীড়াসহ পাতা তুলে পায়ে পিষে মারুন।",
        "রোপণের এক সপ্তাহের মধ্যে ফেরোমন ফাঁদ দিন; সাপ্তাহিক ব্র্যাকন ছাড়ুন।",
      ],
      sprays: [
        {
          ingredient: "এসএনপিভি (জৈব ভাইরাস)",
          dose: "০.২ গ্রাম / লিটার পানি",
          interval: "১০–১২ দিন পর পর ২–৩ বার",
          note: "ফাঁদের পরও আক্রমণ থাকলে",
          source: KJ(794),
        },
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১৫ দিন পর পর ২–৩ বার",
          note: "আক্রমণ বেশি হলে",
          source: KJ(794),
        },
      ],
      harvestGapDays: 14,
      sources: [KJ(794)],
    },
    brassicaAphid("broccoli"),
    brassicaAlternaria("broccoli", 793),
  ],
  stages: [
    stage("seedbed", "শোধিত বীজে বীজতলা; পানি জমতে দেবেন না।", ["বীজতলায় ট্রাইকো-কম্পোস্ট দিন।"], []),
    stage(
      "transplanting",
      "চারা রোপণ; এক সপ্তাহের মধ্যে ফেরোমন ফাঁদ।",
      ["সকালে কাটা চারা খুঁজে কীড়া মারুন।"],
      ["broccoli-cutworm", "broccoli-caterpillar"],
    ),
    stage(
      "heading",
      "পাতা বাড়ছে ও মাথা গঠন হচ্ছে; লেদা পোকা ও জাব পোকার সময়।",
      ["স্প্রের আগে তোলার দিন হিসাব করুন।"],
      ["broccoli-caterpillar", "broccoli-aphid", "broccoli-leaf-spot"],
    ),
    stage(
      "harvest",
      "মাথা ঘন সবুজ ও কুঁড়ি বন্ধ থাকতে তুলুন। এই সময় রাসায়নিক স্প্রে নয়।",
      ["প্রধান মাথা কাটার পর পাশের ছোট মাথাও তোলা যায়।"],
      [],
    ),
  ],
};

// ── ঢেঁড়স ───────────────────────────────────────────────────────────────────
const OKRA: CropProtection = {
  cropName: "ঢেঁড়স",
  basis: "DAE কৃষকের জানালা (ঢেঁড়স)",
  threats: [
    {
      id: "okra-jassid",
      kind: "pest",
      name: "জ্যাসিড (পাতা ফড়িং)",
      sign: "পাতার নিচে রস চুষে খায়; পাতার কিনারা হলুদ হয়ে কুঁকড়ে যায়।",
      trigger: "on-sight",
      steps: [
        "সাবান-পানি (৫ মিলি / লিটার) স্প্রে করুন।",
        "নিম বীজের দ্রবণ (৫০০ গ্রাম ১০ লিটারে) স্প্রে করুন।",
      ],
      sprays: [
        {
          ingredient: "ডাইমেথোয়েট",
          formulation: "৪০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(725),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(725)],
    },
    {
      id: "okra-yvmv",
      kind: "disease",
      name: "হলুদ শিরা মোজাইক ভাইরাস",
      sign: "পাতার শিরা হলুদ হয়ে জালের মতো দেখায়; ফল ছোট ও বিবর্ণ।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "সহনশীল জাত (যেমন বারি ঢেঁড়স-১) চাষ করুন।"],
      sprays: [
        {
          ingredient: "ডাইমেথোয়েট",
          formulation: "৪০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          note: "ভাইরাসের ওষুধ নয় — বাহক সাদা মাছি দমনে",
          source: KJ(726),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(726)],
    },
    {
      id: "okra-fruit-borer",
      kind: "pest",
      name: "ডগা ও ফল ছিদ্রকারী পোকা",
      sign: "কীড়া ডগা ও ফল ছিদ্র করে খায়; ডগা নেতিয়ে পড়ে।",
      threshold: "১০% এর বেশি ক্ষতি হলে",
      trigger: "threshold",
      steps: ["রোপণের ১৫ দিন পর থেকে জমি দেখুন; আক্রান্ত ডগা ও ফল তুলে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "অ্যাজাডিরাকটিন (নিম)",
          dose: "৩ মিলি / লিটার পানি",
          note: "প্রথম পছন্দ",
          source: KJ(722),
        },
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          note: "আক্রমণ বেশি হলে",
          source: KJ(722),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(722)],
    },
    {
      id: "okra-powdery",
      kind: "disease",
      name: "পাউডারি মিলডিউ",
      sign: "পাতায় সাদা পাউডারের মতো আবরণ।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা সরিয়ে ফেলুন।"],
      sprays: [
        {
          ingredient: "সালফার",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          source: KJ(729),
        },
      ],
      sources: [KJ(729)],
    },
  ],
  stages: [
    stage(
      "sowing",
      "বীজ বপন ও চারা গজানো; চারা থেকেই জ্যাসিডের দিকে নজর।",
      ["সহনশীল জাতের বীজ নিন।"],
      ["okra-jassid"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে; জ্যাসিড, সাদা মাছি ও হলুদ শিরা মোজাইকের প্রধান সময়।",
      ["আক্রান্ত গাছ দ্রুত তুলে ফেলুন।"],
      ["okra-jassid", "okra-yvmv", "okra-fruit-borer", "okra-powdery"],
    ),
    stage(
      "bridge-45",
      "ফুল ও ফল আসছে; ডগা ও ফল ছিদ্রকারী পোকা।",
      ["আক্রান্ত ফল প্রতিদিন তুলুন।"],
      ["okra-fruit-borer", "okra-yvmv", "okra-powdery"],
    ),
    stage(
      "harvest",
      "কচি ফল ২–৩ দিন পর পর তোলা; রাসায়নিক স্প্রে নয়।",
      ["আক্রান্ত ফল আলাদা করে নষ্ট করুন।"],
      ["okra-fruit-borer"],
    ),
  ],
};

// ── কুমড়াজাতীয়: করলা, লাউ, মিষ্টি কুমড়া, পটল, তরমুজ ──────────────────────────
const cucurbitNotes = [
  "এসব সবজি ঘন ঘন তোলা হয়, অথচ রাসায়নিক স্প্রের পর ১৫ দিন তোলা যায় না। তাই তোলার সময়ে ফাঁদ ও হাতে দমনই ভরসা।",
  SISTER_NOTE,
];

const BITTER_GOURD: CropProtection = {
  cropName: "করলা",
  basis: "DAE কৃষকের জানালা (করলা) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: cucurbitNotes,
  threats: [
    redPumpkinBeetle("bitter"),
    {
      id: "bitter-aphid",
      kind: "pest",
      name: "জাব পোকা",
      sign: "কচি পাতা ও ডগার রস চুষে খায়, গাছ দুর্বল হয়।",
      trigger: "on-sight",
      steps: ["জোরে পানি স্প্রে করুন; ছাই ছিটিয়ে দিন; হলুদ ফাঁদ দিন।"],
      sprays: [
        {
          ingredient: "ডায়াফেনথিউরন",
          formulation: "৫০ এসসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          source: KJ(878),
        },
        {
          ingredient: "স্পাইরোটেট্রামেট",
          formulation: "১৫০ ওডি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          source: KJ(878),
        },
      ],
      sources: [KJ(878)],
    },
    cucurbitVirus("bitter"),
    epilachna("bitter"),
    {
      id: "bitter-downy",
      kind: "disease",
      name: "ডাউনি মিলডিউ",
      sign: "পাতার ওপরে হলুদ কোণাকার দাগ, নিচে ধূসর ছত্রাক।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ সরিয়ে ফেলুন; রোগমুক্ত বীজ ব্যবহার করুন।"],
      sprays: [
        {
          ingredient: "মেটালাক্সিল + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          source: KJ(876),
        },
      ],
      sources: [KJ(876)],
    },
    cucurbitPowdery("bitter"),
    cucurbitFruitFly("bitter", KJ(877)),
  ],
  stages: [
    stage(
      "sowing",
      "বীজ বপন ও চারা; লাল কুমড়া পোকা থেকে চারা বাঁচান।",
      ["চারা মশারি দিয়ে ঢেকে রাখুন।"],
      ["bitter-red-pumpkin-beetle"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে, মাচা দিন; শোষক পোকা, কাঁটালে পোকা ও পাতার রোগ।",
      ["প্রথম ফুল দেখা দিলেই ফেরোমন ফাঁদ বসান।"],
      [
        "bitter-aphid",
        "bitter-mosaic",
        "bitter-epilachna",
        "bitter-downy",
        "bitter-powdery",
        "bitter-red-pumpkin-beetle",
      ],
    ),
    stage(
      "bridge-55",
      "ফুল ও কচি ফল; মাছি পোকার প্রধান সময়।",
      ["কচি ফল ঢেকে দিন।"],
      ["bitter-fruit-fly", "bitter-downy", "bitter-powdery", "bitter-epilachna"],
    ),
    stage(
      "harvest",
      "ঘন ঘন তোলা; রাসায়নিক নয় — ফাঁদ ও হাতে দমন।",
      ["আক্রান্ত ফল পুঁতে ফেলুন।"],
      ["bitter-fruit-fly"],
    ),
  ],
};

const BOTTLE_GOURD: CropProtection = {
  cropName: "লাউ",
  basis: "DAE কৃষকের জানালা (লাউ) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: cucurbitNotes,
  threats: [
    redPumpkinBeetle("bottle"),
    cucurbitVirus("bottle"),
    cucurbitDowny("bottle", KJ(737)),
    cucurbitPowdery("bottle"),
    cucurbitFruitFly("bottle", KJ(744)),
  ],
  stages: [
    stage(
      "sowing",
      "বীজ বপন ও চারা; লাল কুমড়া পোকা থেকে চারা বাঁচান।",
      ["চারা মশারি দিয়ে ঢেকে রাখুন।"],
      ["bottle-red-pumpkin-beetle"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে, মাচা দিন; ভাইরাস ও পাতার রোগের দিকে নজর।",
      ["প্রথম ফুল দেখা দিলেই ফেরোমন ফাঁদ বসান।"],
      ["bottle-mosaic", "bottle-downy", "bottle-powdery", "bottle-red-pumpkin-beetle"],
    ),
    stage(
      "bridge-60",
      "ফুল ও কচি ফল; মাছি পোকার প্রধান সময়।",
      ["কচি ফল কাগজ বা পলিথিনে ঢেকে দিন।"],
      ["bottle-fruit-fly", "bottle-downy", "bottle-powdery"],
    ),
    stage(
      "harvest",
      "কচি লাউ তোলা; রাসায়নিক নয় — ফাঁদ ও হাতে দমন।",
      ["আক্রান্ত ফল পুঁতে ফেলুন।"],
      ["bottle-fruit-fly"],
    ),
  ],
};

const PUMPKIN: CropProtection = {
  cropName: "মিষ্টি কুমড়া",
  basis: "DAE কৃষকের জানালা (মিষ্টি কুমড়া, লাউ) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: cucurbitNotes,
  threats: [
    redPumpkinBeetle("pumpkin"),
    cucurbitVirus("pumpkin"),
    cucurbitDowny("pumpkin", KJ(758)),
    cucurbitPowdery("pumpkin"),
    cucurbitFruitFly("pumpkin", KJ(744)),
  ],
  stages: [
    stage(
      "sowing",
      "বীজ বপন ও চারা; লাল কুমড়া পোকা থেকে চারা বাঁচান।",
      ["চারা মশারি দিয়ে ঢেকে রাখুন।"],
      ["pumpkin-red-pumpkin-beetle"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে; ভাইরাস ও পাতার রোগের দিকে নজর।",
      ["প্রথম ফুল দেখা দিলেই ফেরোমন ফাঁদ বসান।"],
      ["pumpkin-mosaic", "pumpkin-downy", "pumpkin-powdery", "pumpkin-red-pumpkin-beetle"],
    ),
    stage(
      "bridge-70",
      "ফুল ও ফল; মাছি পোকা কচি ফলে আক্রমণ করে।",
      ["কচি ফল ঢেকে দিন।"],
      ["pumpkin-fruit-fly", "pumpkin-downy", "pumpkin-powdery"],
    ),
    stage(
      "harvest",
      "ফল পরিপক্ব হলে তুলুন। এই সময় রাসায়নিক স্প্রে নয়।",
      ["বোঁটাসহ কেটে ছায়ায় রাখুন।"],
      [],
    ),
  ],
};

const POINTED_GOURD: CropProtection = {
  cropName: "পটল",
  basis: "DAE কৃষকের জানালা (পটল) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: cucurbitNotes,
  threats: [
    cucurbitVirus("pointed"),
    epilachna("pointed"),
    cucurbitDowny("pointed", KJ(886)),
    gummyStem("pointed", KJ(883)),
    cucurbitFruitFly("pointed", KJ(744)),
  ],
  stages: [
    stage(
      "planting",
      "রোগমুক্ত গাছ থেকে কাটিং নিয়ে রোপণ।",
      ["আক্রান্ত গাছের কাটিং নেবেন না।"],
      ["pointed-gummy-stem"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে, মাচা দিন; কাঁটালে পোকা ও পাতার রোগ।",
      ["প্রথম ফুল দেখা দিলেই ফেরোমন ফাঁদ বসান।"],
      ["pointed-epilachna", "pointed-mosaic", "pointed-downy", "pointed-gummy-stem"],
    ),
    stage(
      "bridge-80",
      "ফুল ও কচি ফল; মাছি পোকার প্রধান সময়।",
      ["কচি ফল ঢেকে দিন।"],
      ["pointed-fruit-fly", "pointed-downy", "pointed-epilachna"],
    ),
    stage(
      "harvest",
      "ঘন ঘন তোলা; রাসায়নিক নয় — ফাঁদ ও হাতে দমন।",
      ["আক্রান্ত ফল পুঁতে ফেলুন।"],
      ["pointed-fruit-fly"],
    ),
  ],
};

const WATERMELON: CropProtection = {
  cropName: "তরমুজ",
  basis: "DAE কৃষকের জানালা (তরমুজ) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: cucurbitNotes,
  threats: [
    {
      id: "watermelon-cutworm",
      kind: "pest",
      name: "কাটুই পোকা",
      sign: "রাতে চারা মাটি বরাবর কেটে দেয়; সকালে কাটা চারা পড়ে থাকে।",
      trigger: "on-sight",
      steps: [
        "রোপণের পর প্রতিদিন সকালে জমি দেখুন; একটি-দুটি কাটা চারাও অবহেলা করবেন না।",
        "কাটা চারার গোড়া খুঁড়ে কীড়া মেরে ফেলুন; কেরোসিন মেশানো পানি দিয়ে সেচ দিন।",
        "রাতে জমিতে আবর্জনার স্তূপ রাখুন — সকালে নিচে জড়ো হওয়া কীড়া মারুন; পাখি বসার ডাল পুঁতে দিন।",
      ],
      sprays: [],
      noSprayNote:
        "DAE-র পাতায় ওষুধের মাত্রা স্পষ্ট নয়, তাই কোনো রাসায়নিক দেখানো হয়নি — উপরের পদ্ধতিই নিরাপদ।",
      sources: [KJ(403)],
    },
    redPumpkinBeetle("watermelon"),
    cucurbitDowny("watermelon", KJ(405)),
    gummyStem("watermelon", KJ(406)),
  ],
  stages: [
    stage(
      "planting",
      "বীজ বপন ও চারা; কাটুই পোকা ও লাল কুমড়া পোকা।",
      ["প্রতিদিন সকালে জমি দেখুন।"],
      ["watermelon-cutworm", "watermelon-red-pumpkin-beetle"],
    ),
    stage(
      "vine",
      "লতা বাড়ছে; পাতার রোগ ও কাণ্ড থেকে আঠা ঝরা।",
      ["লতার নিচে খড় বিছিয়ে দিন।"],
      ["watermelon-downy", "watermelon-gummy-stem", "watermelon-red-pumpkin-beetle"],
    ),
    stage(
      "flowering",
      "ফুল ও ফল ধরছে; আর্দ্র আবহাওয়ায় ডাউনি মিলডিউ।",
      ["পাতা ভিজিয়ে সেচ দেবেন না।"],
      ["watermelon-downy", "watermelon-gummy-stem"],
    ),
    stage(
      "fruit-growth",
      "ফল বড় হচ্ছে; রোগ দেখা দিলে তোলার দিন হিসাব করে স্প্রে।",
      ["ফলের নিচে খড় দিন, যাতে মাটি না লাগে।"],
      ["watermelon-gummy-stem", "watermelon-downy"],
    ),
    stage("harvest", "বোঁটার পাশের আকর্ষী শুকালে ও টোকা দিলে ভারী শব্দ হলে তুলুন। স্প্রে নয়।", [], []),
  ],
};

// ── শিম ও বরবটি ─────────────────────────────────────────────────────────────
const BEAN: CropProtection = {
  cropName: "শিম",
  basis: "DAE কৃষকের জানালা (শিম)",
  threats: [
    {
      id: "bean-anthracnose",
      kind: "disease",
      name: "অ্যানথ্রাকনোজ",
      sign: "পাতা ও শুঁটিতে বাদামি-কালো দাগ।",
      trigger: "on-sight",
      steps: ["রোগমুক্ত বীজ ব্যবহার করুন।", "আক্রান্ত পাতা, ডগা ও শুঁটি সরিয়ে ফেলুন।"],
      sprays: [
        {
          ingredient: "কার্বক্সিন + থিরাম",
          dose: "২.৫ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: KJ(658),
        },
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "০.৫ মিলি / লিটার পানি",
          interval: "১০ দিন পর পর ৩ বার, বিকেলে",
          source: KJ(658),
        },
      ],
      sources: [KJ(658)],
    },
    legumeAphid("bean", KJ(655)),
    legumeRust("bean", KJ(665)),
    podBorer("bean", KJ(657)),
  ],
  stages: [
    stage(
      "sowing",
      "শোধিত বীজ বপন — অ্যানথ্রাকনোজের প্রথম প্রতিরোধ।",
      ["রোগমুক্ত বীজ নিন।"],
      ["bean-anthracnose"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে, মাচা দিন; জাব পোকা ও পাতার রোগ।",
      ["পিঁপড়া দেখলে জাব পোকা খুঁজুন।"],
      ["bean-aphid", "bean-anthracnose", "bean-rust"],
    ),
    stage(
      "bridge-60",
      "ফুল ও শুঁটি আসছে; ফল ছিদ্রকারী পোকার প্রধান সময়।",
      ["আক্রান্ত ফুল-শুঁটি প্রতিদিন তুলুন।"],
      ["bean-pod-borer", "bean-aphid", "bean-rust", "bean-anthracnose"],
    ),
    stage(
      "harvest",
      "কচি শুঁটি তোলা; স্প্রের পর ১৫ দিন তোলা যাবে না।",
      ["তোলার সময় রাসায়নিক নয়, হাতে দমন।"],
      ["bean-pod-borer"],
    ),
  ],
};

const YARDLONG: CropProtection = {
  cropName: "বরবটি",
  basis: "DAE কৃষকের জানালা (বরবটি)",
  threats: [
    legumeAphid("yardlong", KJ(676)),
    {
      ...legumeRust("yardlong", KJ(684), 15),
      sprays: [
        {
          ingredient: "কার্বক্সিন + থিরাম",
          dose: "২.৫ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: KJ(684),
        },
        ...legumeRust("yardlong", KJ(684)).sprays,
      ],
    },
    podBorer("yardlong", KJ(687)),
  ],
  stages: [
    stage(
      "sowing",
      "শোধিত বীজ বপন — মরিচা রোগের প্রথম প্রতিরোধ।",
      ["রোগমুক্ত বীজ নিন।"],
      ["yardlong-rust"],
    ),
    stage(
      "vegetative",
      "লতা বাড়ছে, মাচা দিন; জাব পোকা ও মরিচা রোগ।",
      ["পিঁপড়া দেখলে জাব পোকা খুঁজুন।"],
      ["yardlong-aphid", "yardlong-rust"],
    ),
    stage(
      "bridge-40",
      "ফুল ও শুঁটি আসছে; ফল ছিদ্রকারী পোকার প্রধান সময়।",
      ["আক্রান্ত ফুল-শুঁটি প্রতিদিন তুলুন।"],
      ["yardlong-pod-borer", "yardlong-aphid", "yardlong-rust"],
    ),
    stage(
      "harvest",
      "কচি শুঁটি তোলা; স্প্রের পর ১৫ দিন তোলা যাবে না।",
      ["তোলার সময় রাসায়নিক নয়, হাতে দমন।"],
      ["yardlong-pod-borer"],
    ),
  ],
};

// ── তেলবীজ: সরিষা, চিনাবাদাম, তিল, সূর্যমুখী ────────────────────────────────
const MUSTARD: CropProtection = {
  cropName: "সরিষা",
  basis: "DAE কৃষকের জানালা (সরিষা)",
  notes: ["DAE: ১৫ নভেম্বরের পরে সরিষা বপন করবেন না — দেরিতে বুনলে জাব পোকা ও পাতা ঝলসানো বেশি হয়।"],
  threats: [
    {
      id: "mustard-alternaria",
      kind: "disease",
      name: "পাতা ঝলসানো (অল্টারনারিয়া ব্লাইট)",
      sign: "প্রথমে পুরনো পাতায় দাগ, পরে কাণ্ড ও শুঁটিতে ছড়ায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত জমির বীজ রাখবেন না।", "আগাম বপন ও উন্নত জাত।"],
      sprays: [
        {
          ingredient: "কার্বক্সিন + থিরাম বা কার্বেন্ডাজিম",
          dose: "২.৫ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: KJ(143),
        },
        {
          ingredient: "কার্বেন্ডাজিম + ইপ্রোডিয়ন",
          formulation: "৫২.৫ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          source: KJ(143),
        },
      ],
      sources: [KJ(143)],
    },
    {
      id: "mustard-aphid",
      kind: "pest",
      name: "জাব পোকা",
      sign: "ফুল ও কচি শুঁটিতে দলবদ্ধ পোকা রস চুষে খায়; শুটি মোল্ড জন্মায়।",
      threshold: "গাছপ্রতি ৫০টির বেশি",
      trigger: "threshold",
      steps: ["আক্রান্ত ডগা ছেঁটে ফেলুন; লেডিবার্ড বিটল রক্ষা করুন।", "ডিটারজেন্ট-পানি স্প্রে করুন।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          note: "বিকেলে — মৌমাছি তখন কম থাকে",
          source: KJ(144),
        },
      ],
      sources: [KJ(144)],
    },
  ],
  stages: [
    stage(
      "sowing",
      "শোধিত বীজ ১৫ নভেম্বরের আগে বপন।",
      ["আক্রান্ত জমির বীজ নয়।"],
      ["mustard-alternaria"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে; পাতা ঝলসানো রোগের দিকে নজর।",
      ["সপ্তাহে একবার জমি দেখুন।"],
      ["mustard-alternaria", "mustard-aphid"],
    ),
    stage(
      "bridge-50",
      "ফুল ও শুঁটি; জাব পোকার প্রধান সময়।",
      ["স্প্রে শুধু বিকেলে — মৌমাছি রক্ষা করুন।"],
      ["mustard-aphid", "mustard-alternaria"],
    ),
    stage("harvest", "শুঁটির ৮০% হলদে হলে কাটুন। এই সময় স্প্রে নয়।", [], []),
  ],
};

const GROUNDNUT: CropProtection = {
  cropName: "চিনাবাদাম",
  basis: "DAE কৃষকের জানালা (চিনাবাদাম)",
  threats: [
    {
      id: "groundnut-tikka",
      kind: "disease",
      name: "পাতার দাগ (টিক্কা)",
      sign: "পাতায় হলুদ বলয়ঘেরা গোল বাদামি দাগ, পরে পাতা ঝরে যায়।",
      trigger: "on-sight",
      steps: [
        "আক্রান্ত অংশ পুড়িয়ে ফেলুন; সহনশীল জাত চাষ করুন।",
        "ফসল তোলার পর আগাছা ও অবশিষ্টাংশ পুড়িয়ে দিন।",
      ],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "১ গ্রাম / লিটার পানি",
          interval: "১২–১৫ দিন পর পর ২–৩ বার",
          source: KJ(152),
        },
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১২–১৫ দিন পর পর ২–৩ বার",
          source: KJ(152),
        },
      ],
      sources: [KJ(152)],
    },
    {
      id: "groundnut-rust",
      kind: "disease",
      name: "মরিচা রোগ",
      sign: "নিচের পাতার উল্টো পিঠে মরিচার মতো ছোট উঁচু দাগ; বয়স্ক গাছে বেশি।",
      trigger: "on-sight",
      steps: ["রোগ প্রতিরোধী জাত চাষ করুন; অবশিষ্টাংশ নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম + ম্যানকোজেব",
          formulation: "৭৫ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          source: KJ(151),
        },
        {
          ingredient: "কার্বেন্ডাজিম + টেট্রাকোনাজল",
          dose: "২ মিলি / লিটার পানি",
          source: KJ(151),
        },
      ],
      sources: [KJ(151)],
    },
    hairyCaterpillar("groundnut", KJ(156), [
      {
        ingredient: "ক্লোরপাইরিফস + সাইপারমেথ্রিন",
        formulation: "৫৫ ইসি",
        dose: "১ মিলি / লিটার পানি",
        source: KJ(156),
      },
    ]),
  ],
  stages: [
    stage("sowing", "বীজ বপন; সুস্থ, পুষ্ট বীজ নিন।", ["জমিতে পানি জমতে দেবেন না।"], []),
    stage(
      "vegetative",
      "গাছ বাড়ছে; পাতার দাগ, মরিচা ও বিছা পোকা।",
      ["পাতায় ডিমের গাদা খুঁজুন।"],
      ["groundnut-tikka", "groundnut-hairy-caterpillar", "groundnut-rust"],
    ),
    stage(
      "bridge-75",
      "বাদাম পুষ্ট হচ্ছে; মরিচা ও টিক্কা পাতা ঝরিয়ে ফলন কমায়।",
      ["সেচ ও নিকাশ ঠিক রাখুন।"],
      ["groundnut-rust", "groundnut-tikka"],
    ),
    stage("harvest", "পাতা হলদে হয়ে ঝরতে শুরু করলে ও খোসার ভেতর কালচে হলে তুলুন।", [], []),
  ],
};

const SESAME: CropProtection = {
  cropName: "তিল",
  basis: "DAE কৃষকের জানালা (তিল)",
  threats: [
    {
      id: "sesame-stem-rot",
      kind: "disease",
      name: "কাণ্ড পচা",
      sign: "কাণ্ডে পানিভেজা কালো দাগ; গাছ পচে মরে যায়।",
      trigger: "on-sight",
      steps: [
        "পানি নিকাশের ব্যবস্থা রাখুন — তিল জলাবদ্ধতা সহ্য করে না।",
        "একই জমিতে বারবার তিল নয়; সহনশীল জাত।",
      ],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম + ম্যানকোজেব",
          formulation: "৭৫ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          source: KJ(216),
        },
      ],
      sources: [KJ(216)],
    },
    hairyCaterpillar("sesame", KJ(213), [
      {
        ingredient: "কার্বারিল",
        formulation: "৮৫ ডব্লিউপি",
        dose: "৩ গ্রাম / লিটার পানি",
        source: KJ(213),
      },
      {
        ingredient: "সাইপারমেথ্রিন",
        formulation: "১০ ইসি",
        dose: "১ মিলি / লিটার পানি",
        source: KJ(213),
      },
    ]),
  ],
  stages: [
    stage(
      "sowing",
      "উঁচু, নিকাশযুক্ত জমিতে বীজ বপন।",
      ["বৃষ্টির পানি যেন দাঁড়াতে না পারে।"],
      ["sesame-stem-rot"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে; বিছা পোকা ও কাণ্ড পচা।",
      ["পাতায় ডিমের গাদা খুঁজুন।"],
      ["sesame-hairy-caterpillar", "sesame-stem-rot"],
    ),
    stage(
      "bridge-65",
      "ফুল ও ফল; বৃষ্টিতে কাণ্ড পচা বাড়ে।",
      ["স্প্রে বিকেলে — মৌমাছি রক্ষা করুন।"],
      ["sesame-stem-rot", "sesame-hairy-caterpillar"],
    ),
    stage("harvest", "ফল ও পাতা হলদে হলে কাটুন। স্প্রে নয়।", [], []),
  ],
};

const SUNFLOWER: CropProtection = {
  cropName: "সূর্যমুখী",
  basis: "DAE কৃষকের জানালা (সূর্যমুখী)",
  threats: [
    {
      id: "sunflower-leaf-spot",
      kind: "disease",
      name: "পাতার দাগ (অল্টারনারিয়া)",
      sign: "পাতায় ছোট দাগ, চারপাশে পানিভেজা বলয়; বেশি হলে পাতা শুকিয়ে যায়।",
      trigger: "on-sight",
      steps: [
        "জমি ও যন্ত্রপাতি পরিষ্কার রাখুন; আগাম বপন ও সুষম সার।",
        "আক্রান্ত জমিতে পরের বছর সূর্যমুখী নয়।",
      ],
      sprays: [],
      noSprayNote:
        "DAE-র পাতায় যে ওষুধ লেখা, সেটি এই ছত্রাকের জন্য উপযুক্ত নয় — নির্ভরযোগ্য সরকারি মাত্রা না পাওয়ায় দেখানো হয়নি। উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।",
      sources: [KJ(224)],
    },
    {
      id: "sunflower-hairy-caterpillar",
      kind: "pest",
      name: "বিছা পোকা",
      sign: "কীড়া পাতার সবুজ অংশ খেয়ে ছিদ্র করে।",
      trigger: "on-sight",
      steps: ["কীড়াসহ আক্রান্ত পাতা তুলে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(227),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(227)],
    },
  ],
  stages: [
    stage("sowing", "বীজ বপন; সঠিক দূরত্বে চারা রাখুন।", [], []),
    stage(
      "vegetative",
      "গাছ বাড়ছে; বিছা পোকা ও পাতার দাগ।",
      ["সপ্তাহে একবার জমি দেখুন।"],
      ["sunflower-hairy-caterpillar", "sunflower-leaf-spot"],
    ),
    stage(
      "flowering",
      "ফুল ফুটছে; স্প্রে করলে বিকেলে — মৌমাছি পরাগায়ন করে।",
      ["ফুলে সরাসরি স্প্রে করবেন না।"],
      ["sunflower-hairy-caterpillar", "sunflower-leaf-spot"],
    ),
    stage("bridge-85", "দানা পুষ্ট হচ্ছে; পাখি থেকে মাথা রক্ষা করুন।", [], ["sunflower-leaf-spot"]),
    stage("harvest", "মাথার পেছন হলদে-বাদামি হলে কাটুন। স্প্রে নয়।", [], []),
  ],
};

// ── মসলা: আদা, হলুদ, রসুন ───────────────────────────────────────────────────
const GINGER: CropProtection = {
  cropName: "আদা",
  basis: "DAE কৃষকের জানালা (আদা)",
  threats: [
    {
      id: "ginger-rhizome-rot",
      kind: "disease",
      name: "কন্দ পচা রোগ",
      sign: "কাণ্ডের নিচের অংশ ও কন্দ পচে যায়; গাছ হলুদ, পরে লালচে হয়ে মরে।",
      trigger: "preventive",
      steps: [
        "রোগমুক্ত গাছের সুস্থ কন্দ বীজ হিসেবে নিন; রোগ প্রতিরোধী উন্নত জাত।",
        "শেষ চাষে বিঘাপ্রতি ২ কেজি ব্লিচিং পাউডার মাটিতে মেশান।",
        "আক্রান্ত গাছ তুলে পুড়িয়ে ফেলুন; রোপণের পর গজানো পিলাই তুলবেন না।",
      ],
      sprays: [
        {
          ingredient: "ট্রাইকোডার্মা (জৈব ছত্রাকনাশক)",
          dose: "৩–৪ গ্রাম / লিটার পানি",
          note: "বীজ কন্দ শোধন",
          source: KJ(598),
        },
        {
          ingredient: "কার্বক্সিন + থিরাম",
          formulation: "২০০ ডব্লিউপি",
          dose: "৩ গ্রাম / লিটার পানি",
          note: "বীজ কন্দ ৩০ মিনিট ডুবিয়ে ছায়ায় শুকিয়ে রোপণ",
          source: KJ(598),
        },
        {
          ingredient: "মেটালাক্সিল + ম্যানকোজেব",
          formulation: "৭২ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১০–১২ দিন পর পর",
          note: "রোগ দেখা দিলে, গোড়ার মাটি ভিজিয়ে",
          source: KJ(598),
        },
      ],
      sources: [KJ(598)],
    },
    {
      id: "ginger-rhizome-borer",
      kind: "pest",
      name: "কন্দ ছিদ্রকারী পোকা",
      sign: "কীড়া কন্দের ভেতরে ঢুকে খায়; গাছ হলুদ হয়, পরে কন্দ পচে যায়।",
      trigger: "on-sight",
      steps: [
        "কীড়া-পুত্তলিসহ পচা কন্দ তুলে নষ্ট করুন।",
        "গাছের গোড়ার মাটি নিয়মিত উল্টে দিন — পোকা মাটিতে ডিম পাড়ে।",
      ],
      sprays: [
        {
          ingredient: "ফেনিট্রোথিয়ন",
          formulation: "৫০ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "শুধু বেশি আক্রান্ত এলাকায়, আক্রমণের শুরুতে; গোড়ার মাটি ভিজিয়ে",
          source: KJ(597),
        },
      ],
      sources: [KJ(597)],
    },
  ],
  stages: [
    stage(
      "planting",
      "শোধিত, রোগমুক্ত কন্দ রোপণ — কন্দ পচার প্রধান প্রতিরোধ।",
      ["নিকাশযুক্ত উঁচু জমি বা বেড।"],
      ["ginger-rhizome-rot"],
    ),
    stage(
      "vegetative",
      "দীর্ঘ বৃদ্ধি; বর্ষায় কন্দ পচা ও কন্দ ছিদ্রকারী পোকা।",
      ["গোড়ায় মাটি তুলে দিন; পানি জমতে দেবেন না।"],
      ["ginger-rhizome-rot", "ginger-rhizome-borer"],
    ),
    stage(
      "bridge-200",
      "কন্দ পুষ্ট হচ্ছে; পাতা হলদে হতে শুরু করে।",
      ["পচা গাছ দেখলে সাথে সাথে তুলুন।"],
      ["ginger-rhizome-rot"],
    ),
    stage("harvest", "পাতা শুকিয়ে গেলে তুলুন। স্প্রে নয়।", ["বীজের জন্য সুস্থ কন্দ আলাদা রাখুন।"], []),
  ],
};

const TURMERIC: CropProtection = {
  cropName: "হলুদ",
  basis: "DAE কৃষকের জানালা (হলুদ)",
  threats: [
    {
      id: "turmeric-rhizome-rot",
      kind: "disease",
      name: "কন্দ পচা রোগ",
      sign: "কাণ্ডের নিচের অংশ ও কন্দ পচে যায়; গাছ হলুদ, পরে লালচে হয়ে মরে।",
      trigger: "preventive",
      steps: [
        "রোগমুক্ত গাছের সুস্থ কন্দ বীজ হিসেবে নিন; রোগ প্রতিরোধী জাত।",
        "আক্রান্ত গাছ তুলে পুড়িয়ে ফেলুন; পিলাই তুলবেন না।",
      ],
      sprays: [
        {
          ingredient: "ট্রাইকোডার্মা (জৈব ছত্রাকনাশক)",
          dose: "৩–৪ গ্রাম / লিটার পানি",
          note: "বীজ কন্দ শোধন, ছায়ায় শুকিয়ে রোপণ",
          source: KJ(594),
        },
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "বীজ কন্দ শোধন, অথবা রোগ দেখা দিলে গোড়ায় স্প্রে",
          source: KJ(594),
        },
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "রোগ দেখা দিলে গোড়ায় স্প্রে",
          source: KJ(594),
        },
      ],
      sources: [KJ(594)],
    },
    {
      id: "turmeric-leaf-spot",
      kind: "disease",
      name: "পাতার দাগ",
      sign: "পাতায় বাদামি বা সাদাটে মাঝখান ও হলুদ কিনারাযুক্ত দাগ।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা কেটে পুঁতে বা পুড়িয়ে ফেলুন; সুষম সার দিন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "১ গ্রাম / লিটার পানি",
          note: "বিকেলে",
          source: KJ(593),
        },
      ],
      sources: [KJ(593)],
    },
  ],
  stages: [
    stage("planting", "শোধিত, রোগমুক্ত কন্দ রোপণ।", ["নিকাশযুক্ত উঁচু জমি।"], ["turmeric-rhizome-rot"]),
    stage(
      "vegetative",
      "দীর্ঘ বৃদ্ধি; বর্ষায় কন্দ পচা ও পাতার দাগ।",
      ["গোড়ায় মাটি তুলে দিন; পানি জমতে দেবেন না।"],
      ["turmeric-rhizome-rot", "turmeric-leaf-spot"],
    ),
    stage(
      "bridge-220",
      "কন্দ পুষ্ট হচ্ছে।",
      ["পচা গাছ দেখলে সাথে সাথে তুলুন।"],
      ["turmeric-leaf-spot", "turmeric-rhizome-rot"],
    ),
    stage("harvest", "পাতা শুকিয়ে গেলে তুলুন। স্প্রে নয়।", [], []),
  ],
};

const GARLIC: CropProtection = {
  cropName: "রসুন",
  basis: "DAE কৃষকের জানালা (রসুন)",
  threats: [
    {
      id: "garlic-thrips",
      kind: "pest",
      name: "থ্রিপস",
      sign: "কচি পাতার রস চুষে খায়; পাতায় সাদাটে-বাদামি দাগ।",
      trigger: "on-sight",
      steps: ["হলুদ ফাঁদ দিন; জমি পরিষ্কার রাখুন; খুব ঘন করে লাগাবেন না।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(605),
        },
      ],
      sources: [KJ(605)],
    },
    {
      id: "garlic-purple-blotch",
      kind: "disease",
      name: "পার্পল ব্লচ",
      sign: "পাতায় পানিভেজা হালকা বেগুনি-বাদামি দাগ; পাতা আগা থেকে মরে ভেঙে পড়ে।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা ছেঁটে নষ্ট করুন; সুষম সার দিন।", "একই জমিতে বারবার রসুন বা পেঁয়াজ নয়।"],
      sprays: [
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "০.৫ মিলি / লিটার পানি (৫ মিলি ১০ লিটারে)",
          interval: "১২ দিন পর পর ২ বার; গরম-আর্দ্র আবহাওয়ায় বেশি",
          source: KJ(604),
        },
      ],
      sources: [KJ(604)],
    },
  ],
  stages: [
    stage(
      "planting",
      "সুস্থ কোয়া রোপণ; খুব ঘন নয়।",
      ["আগের বছর রসুন-পেঁয়াজ ছিল এমন জমি এড়িয়ে চলুন।"],
      [],
    ),
    stage(
      "vegetative",
      "পাতা বাড়ছে; থ্রিপস ও পার্পল ব্লচ।",
      ["হলুদ ফাঁদ বসান।"],
      ["garlic-thrips", "garlic-purple-blotch"],
    ),
    stage(
      "bulbing",
      "কন্দ গঠন; পার্পল ব্লচে পাতা নষ্ট হলে কন্দ ছোট হয়।",
      ["কুয়াশা-আর্দ্রতায় নিয়মিত জমি দেখুন।"],
      ["garlic-purple-blotch", "garlic-thrips"],
    ),
    stage("bridge-120", "কন্দ পুষ্ট; সেচ কমিয়ে দিন।", [], []),
    stage("harvest", "পাতা হলদে হয়ে নুয়ে পড়লে তুলুন। স্প্রে নয়।", [], []),
  ],
};

// ── ফল: পেঁপে ────────────────────────────────────────────────────────────────
const PAPAYA: CropProtection = {
  cropName: "পেঁপে",
  basis: "DAE কৃষকের জানালা (পেঁপে)",
  threats: [
    {
      id: "papaya-foot-rot",
      kind: "disease",
      name: "গোড়া পচা",
      sign: "পাতা হলুদ হয়; গোড়া ও শিকড় পচে গাছ নেতিয়ে মরে যায়।",
      trigger: "on-sight",
      steps: [
        "আক্রান্ত গাছ সরিয়ে ফেলুন; আক্রান্ত গাছের বীজ নেবেন না।",
        "সুষম সার ও রোগ প্রতিরোধী জাত; গোড়ায় পানি জমতে দেবেন না।",
      ],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "গাছের গোড়া ও শিকড়ের মাটি ভিজিয়ে দিন",
          source: KJ(401),
        },
      ],
      sources: [KJ(401)],
    },
    {
      id: "papaya-mosaic",
      kind: "disease",
      name: "মোজাইক ভাইরাস",
      sign: "পাতায় হলুদ-গাঢ় সবুজ ছোপ, পাতা কুঁকড়ে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "ভাইরাসমুক্ত বীজ বা চারা লাগান।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০০ এসএল",
          dose: "১ মিলি / লিটার পানি",
          note: "ভাইরাসের ওষুধ নয় — বাহক জাব পোকা ও সাদা মাছি দমনে",
          source: KJ(393),
        },
      ],
      sources: [KJ(393)],
    },
    {
      id: "papaya-mealybug",
      kind: "pest",
      name: "মিলিবাগ (ছাতরা পোকা)",
      sign: "পাতা, ফল ও ডালে সাদা তুলার মতো পোকা; রস চুষে গাছ দুর্বল করে।",
      trigger: "on-sight",
      steps: [
        "আক্রান্ত পাতা ও ডগা ছেঁটে নষ্ট করুন; ডিম ও বাচ্চার গাদা হাতে তুলে নষ্ট করুন।",
        "মাটি থেকে ১৫–২০ সেমি উপরে কাণ্ডে স্বচ্ছ পলিথিন পেঁচিয়ে দিন, যাতে পোকা উঠতে না পারে।",
      ],
      sprays: [
        {
          ingredient: "ডাইমেথোয়েট",
          formulation: "৪০ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "শুধু আক্রমণ বেশি হলে",
          source: KJ(395),
        },
      ],
      sources: [KJ(395)],
    },
  ],
  stages: [
    stage(
      "planting",
      "ভাইরাসমুক্ত চারা উঁচু মাদায় রোপণ।",
      ["গোড়ায় পানি জমতে দেবেন না।"],
      ["papaya-foot-rot", "papaya-mosaic"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে; মোজাইক ও গোড়া পচা।",
      ["আক্রান্ত গাছ দ্রুত তুলে ফেলুন।"],
      ["papaya-mosaic", "papaya-foot-rot", "papaya-mealybug"],
    ),
    stage(
      "flowering",
      "ফুল ও ফল ধরছে; মিলিবাগের দিকে নজর।",
      ["কাণ্ডে পলিথিন পেঁচিয়ে দিন।"],
      ["papaya-mealybug", "papaya-mosaic", "papaya-foot-rot"],
    ),
    stage(
      "fruit-growth",
      "ফল বড় হচ্ছে।",
      ["স্প্রের আগে তোলার দিন হিসাব করুন।"],
      ["papaya-mealybug", "papaya-foot-rot"],
    ),
    stage(
      "harvest",
      "ফলে হলুদ রেখা দেখা দিলে তুলুন; পরিচর্যা চলমান।",
      ["স্প্রে করলে লেবেলের অপেক্ষার দিন মেনে তুলুন।"],
      ["papaya-mealybug"],
    ),
  ],
};

// ── ক্যাপসিকাম ────────────────────────────────────────────────────────────────
const CAPSICUM: CropProtection = {
  cropName: "ক্যাপসিকাম",
  basis: "DAE কৃষকের জানালা (মিষ্টি মরিচ)",
  threats: [
    {
      id: "capsicum-aphid",
      kind: "pest",
      name: "জাব পোকা",
      sign: "কচি পাতা ও ডগার রস চুষে খায়।",
      threshold: "গাছপ্রতি ৫০টির বেশি",
      trigger: "threshold",
      steps: ["শুরুতে শুকনো ছাই ছিটান; জোরে পানি স্প্রে; হলুদ আঠালো ফাঁদ।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(621),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(621)],
    },
    {
      id: "capsicum-thrips",
      kind: "pest",
      name: "থ্রিপস",
      sign: "কচি পাতার রস চুষে খায়; পাতা কুঁকড়ে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত অংশ সরান; হলুদ ফাঁদ; তামাক-সাবান-নিমপাতার দ্রবণ।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          note: "শুধু পোকা বেশি হলে",
          source: KJ(623),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(623)],
    },
    {
      id: "capsicum-leaf-curl",
      kind: "disease",
      name: "পাতা কোঁকড়ানো (জেমিনি ভাইরাস)",
      sign: "কচি পাতা ঢেউ খেলানো ও কুঁকড়ে যায়; সাদা মাছি দিয়ে ছড়ায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন; রোগমুক্ত গাছের বীজ; সঠিক দূরত্বে চারা।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          dose: "১ মিলি / লিটার পানি",
          note: "ভাইরাসের ওষুধ নয় — বাহক সাদা মাছি দমনে",
          source: KJ(631),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(631)],
    },
    {
      id: "capsicum-anthracnose",
      kind: "disease",
      name: "অ্যানথ্রাকনোজ",
      sign: "পাতা, কাণ্ড ও ফলে বাদামি দাগ; দাগ বড় হয়ে ফল পচে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত অংশ সংগ্রহ করে নষ্ট করুন; সুস্থ গাছের বীজ রাখুন।"],
      sprays: [
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "০.৫ মিলি / লিটার পানি",
          interval: "১০–১২ দিন পর পর ২ বার",
          source: KJ(625),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(625)],
    },
  ],
  stages: [
    stage(
      "seedbed",
      "বীজতলা; নেট দিয়ে ঢাকলে সাদা মাছি ও জাব পোকা কম আসে।",
      ["সুস্থ গাছের বীজ নিন।"],
      ["capsicum-leaf-curl"],
    ),
    stage(
      "transplanting",
      "সুস্থ চারা রোপণ; হলুদ আঠালো ফাঁদ বসান।",
      [],
      ["capsicum-aphid", "capsicum-leaf-curl"],
    ),
    stage(
      "vegetative",
      "গাছ বাড়ছে, খুঁটি দিন; শোষক পোকা ও ভাইরাস।",
      ["আক্রান্ত গাছ দ্রুত তুলে ফেলুন।"],
      ["capsicum-aphid", "capsicum-thrips", "capsicum-leaf-curl", "capsicum-anthracnose"],
    ),
    stage(
      "harvest",
      "ফল তোলা চলছে — স্প্রের পর ১৫ দিন তোলা যাবে না।",
      ["তোলার সময় রাসায়নিক নয়, ফাঁদ ও হাতে দমন।"],
      ["capsicum-anthracnose", "capsicum-thrips"],
    ),
  ],
};

export const MORE_CROPS: CropProtection[] = [
  WHEAT,
  MAIZE,
  TOMATO_CROP,
  CABBAGE,
  OKRA,
  BITTER_GOURD,
  BOTTLE_GOURD,
  PUMPKIN,
  POINTED_GOURD,
  BEAN,
  YARDLONG,
  MUSTARD,
  GROUNDNUT,
  SESAME,
  SUNFLOWER,
  GINGER,
  TURMERIC,
  GARLIC,
  PAPAYA,
  WATERMELON,
  CAPSICUM,
  BROCCOLI,
];
