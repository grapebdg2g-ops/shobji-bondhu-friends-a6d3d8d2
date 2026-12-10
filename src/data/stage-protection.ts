// Stage-wise crop protection guide: for each growth stage of a crop, what to look
// after, which diseases and pests to watch, and the sourced spray options for each.
//
// Rules for this file (accuracy matters more than coverage):
// - Every spray option carries a source from BRRI (rice), BARI (vegetables) or the
//   DAE "কৃষকের জানালা" plant doctor. If no government source gave a dose, the
//   threat lists no chemical and says so (`noSprayNote`), it never guesses.
// - Generic active ingredients only, no brand names.
// - Banned or highly hazardous products named in old sources are left out
//   (endosulfan is banned; carbofuran is gated elsewhere in the app).
// - When sources disagree, the specialist institute wins (BRRI for rice, BARI for
//   vegetables). The decisions are listed in `SOURCE_DECISIONS`.
// - Stage ids match master-crop-data.ts so day ranges come from one place.

import { MORE_CROPS } from "./stage-protection-more";
import { applyExtraThreats } from "./stage-protection-extra";

export type SourceRef = { label: string; url: string };

/** How a spray is triggered. Calendar spraying for everything is not IPM. */
export type SprayTrigger =
  | "preventive" // routine preventive spray at this stage
  | "weather" // start when the weather favours the disease
  | "on-sight" // when the problem is first seen
  | "threshold"; // only after the stated economic threshold

export const TRIGGER_LABEL: Record<SprayTrigger, string> = {
  preventive: "নিয়মিত প্রতিরোধ",
  weather: "আবহাওয়া দেখে",
  "on-sight": "দেখা দিলে",
  threshold: "সীমা ছাড়ালে",
};

export interface SprayOption {
  /** Active ingredient (Bangla), matching crop-knowledge keywords where possible. */
  ingredient: string;
  formulation?: string;
  /** Dose exactly as the source gives it, per litre where possible. */
  dose: string;
  interval?: string;
  note?: string;
  source: SourceRef;
}

export interface Threat {
  id: string;
  kind: "disease" | "pest";
  name: string;
  /** How to recognise it and when it comes. */
  sign: string;
  threshold?: string;
  trigger: SprayTrigger;
  /** Non-chemical steps first (IPM). */
  steps: string[];
  sprays: SprayOption[];
  /** Shown when there is no sourced chemical, explaining why. */
  noSprayNote?: string;
  /** Days to wait after a spray before picking, when a source states it. */
  harvestGapDays?: number;
  sources: SourceRef[];
  /**
   * Less common threat (third batch, stage-protection-extra.ts): shown in the
   * stage guides and the pesticide page, but it gets no spray reminder of its own,
   * so plan schedules stay focused on the main threats.
   */
  secondary?: boolean;
}

export interface StagePhoto {
  src: string;
  credit: string;
  license: string;
  url?: string;
}

export interface StageProtection {
  /** Same id as the stage in master-crop-data.ts. */
  stageId: string;
  summary: string;
  care: string[];
  /** Threat ids to watch in this stage, most important first. */
  watch: string[];
  photo?: StagePhoto;
}

export interface CropProtection {
  /** Bangla crop name, same as FARMING_STAGES keys and user_crop_plans.crop_type. */
  cropName: string;
  basis: string;
  threats: Threat[];
  stages: StageProtection[];
  notes?: string[];
}

// ── Sources ────────────────────────────────────────────────────────────────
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
const BRRI_BLAST: SourceRef = {
  label: "ব্রি উদ্ভিদ রোগতত্ত্ব বিভাগ — ব্লাস্ট রোগ দমনে জরুরি সতর্কবার্তা (১৯ মার্চ ২০২৩)",
  url: "https://brri.portal.gov.bd/sites/default/files/files/brri.portal.gov.bd/news/245bba32_a089_4da8_9845_d9afcddf455f/2023-04-05-05-24-b9fb45272dcf3a51acb0e89254944725.pdf",
};
const DAE_REG_BPH: SourceRef = {
  label:
    "DAE উদ্ভিদ সংরক্ষণ উইং — বালাইনাশক নিবন্ধন (পাইমেট্রোজিন + নাইটেনপাইরাম, ধানের বাদামি গাছফড়িং)",
  url: "https://ppw.krishi.gov.bd/pesticide-details/13100",
};

const POTATO = BARI_VAR(95, "বারি আলু-৪৩");
const ONION = {
  label: "বারি কৃষি প্রযুক্তি ভাণ্ডার — বারি পেঁয়াজ-৫",
  url: "https://baritechnology.org/m/varities/detailextra/143/diease_cure",
};
const CHILLI = BARI_VAR(146, "বারি মরিচ-১");
const BRINJAL = BARI_VAR(229, "বারি হাইব্রিড বেগুন-২");
const BRINJAL_SUCKING = BARI_TECH(316, "বেগুনের শোষক পোকার সমন্বিত দমন");
const BRINJAL_FSB_IPM = BARI_TECH(120, "বেগুনের ডগা ও ফল ছিদ্রকারী পোকার সমন্বিত দমন");
const CAULI = BARI_VAR(240, "বারি ফুলকপি-১ (রূপা)");
const CUCURBIT = BARI_VAR(244, "বারি করলা-১ (কুমড়াজাতীয় ফসল)");
const FRUITFLY = BARI_TECH(119, "কুমড়াজাতীয় ফসলের মাছি পোকার সমন্বিত দমন");

/** Where official sources disagreed, and what this guide follows. */
export const SOURCE_DECISIONS: string[] = [
  "ধানের ব্লাস্ট: DAE-র একটি পাতায় ট্রাইসাইক্লাজল ২ গ্রাম/লিটার, ব্রি-র সতর্কবার্তায় ৫০ গ্রাম/৬৪ লিটার (প্রায় ০.৮ গ্রাম/লিটার) — ব্রি-র মাত্রা নেওয়া হয়েছে।",
  "আলুর নাবি ধসা: DAE মেটালাক্সিল গ্রুপ বলেছে, বারি বলেছে প্রতিরোধী জীবাণুর কারণে মেটালাক্সিল গ্রুপ দেওয়া যাবে না — বারির সুপারিশ নেওয়া হয়েছে।",
  "পুরনো সূত্রে থাকা এন্ডোসালফান (নিষিদ্ধ) ও কার্বোফুরান (অতি বিষাক্ত) বাদ দেওয়া হয়েছে।",
  "তৃতীয় ধাপে যোগ হওয়া কম দেখা রোগ-পোকায় DAE পাতার যে ওষুধের উপাদান বলা নেই, মাপ গুঁড়া ওষুধের জন্য 'মিলি' লেখা, মাত্রা স্বাভাবিকের প্রায় দ্বিগুণ, বা রোগের ধরনের সাথে মেলে না — সেগুলো বাদ দিয়ে কারণ লেখা হয়েছে।",
  "কিছু ক্ষেত্রে গবেষণা প্রতিষ্ঠানের মাত্রা আর প্যাকেটের নিবন্ধিত মাত্রা আলাদা — প্যাকেটের লেবেলে আলাদা লেখা থাকলে লেবেল মানুন।",
];

export const GENERAL_SAFETY: string[] = [
  "স্প্রের সময় মাস্ক, গ্লাভস, চশমা ও ফুলহাতা জামা পরুন; বাতাসের বিপরীতে স্প্রে করবেন না।",
  "স্প্রের সময় খাওয়া, পান করা বা ধূমপান করবেন না; কাজ শেষে সাবান দিয়ে গোসল করুন।",
  "একই গ্রুপের ওষুধ পরপর দেবেন না — পোকা/রোগ সহ্য করতে শিখে যায়।",
  "খালি বোতল-প্যাকেট পুকুর বা খালে ফেলবেন না, মাটিতে পুঁতে ফেলুন।",
  "শিশু ও গবাদিপশুকে স্প্রে করা জমি থেকে দূরে রাখুন।",
];

// ── ধান (বোরো ও আমন একই রোগ-পোকা) ───────────────────────────────────────────
const RICE_THREATS: Threat[] = [
  {
    id: "rice-bakanae",
    kind: "disease",
    name: "বাকানি বা গোড়া পচা রোগ",
    sign: "বীজতলায় চারা অস্বাভাবিক লম্বা ও হলদেটে-সবুজ হয়; বীজবাহিত রোগ।",
    trigger: "preventive",
    steps: [
      "আক্রান্ত জমির ধান বীজ হিসেবে রাখবেন না।",
      "বীজতলা ভেজা রাখুন; একই জমিতে বারবার বীজতলা করবেন না।",
      "চারা তোলার সময় আক্রান্ত চারা বেছে ফেলুন, তুলে পুড়িয়ে ফেলুন।",
    ],
    sprays: [
      {
        ingredient: "কার্বেন্ডাজিম",
        formulation: "৫০ ডব্লিউপি",
        dose: "৩ গ্রাম / লিটার পানি (বীজ এক রাত ভিজিয়ে রাখুন)",
        note: "বীজ শোধন — বপনের আগে",
        source: KJ(14),
      },
    ],
    sources: [KJ(14)],
  },
  {
    id: "rice-brown-spot",
    kind: "disease",
    name: "বাদামি দাগ রোগ",
    sign: "পাতায় তিলের দানার মতো ছোট বাদামি দাগ, পরে গোল দাগ — মাঝখান সাদাটে, কিনারা বাদামি।",
    trigger: "on-sight",
    steps: [
      "রোগমুক্ত বীজ ব্যবহার করুন; বীজ শোধন করুন (কার্বেন্ডাজিম ৩ গ্রাম / কেজি বীজ)।",
      "পরিমিত সেচ এবং পর্যাপ্ত নাইট্রোজেন ও পটাশ সার দিন।",
      "ফসল কাটার পর আক্রান্ত জমির নাড়া পুড়িয়ে ফেলুন।",
    ],
    sprays: [
      {
        ingredient: "কার্বেন্ডাজিম",
        formulation: "৫০ ডব্লিউপি",
        dose: "১ গ্রাম / লিটার পানি",
        note: "রোগ বেশি হলে",
        source: KJ(5),
      },
      {
        ingredient: "হেক্সাকোনাজল",
        formulation: "৫ ইসি",
        dose: "১ মিলি / লিটার পানি",
        note: "রোগ বেশি হলে",
        source: KJ(5),
      },
    ],
    sources: [KJ(5)],
  },
  {
    id: "rice-blast",
    kind: "disease",
    name: "ব্লাস্ট রোগ (পাতা ও শীষ)",
    sign: "পাতায় চোখের মতো দাগ; শীষের গোড়া কালো হয়ে শীষ ভেঙে পড়ে (শীষ ব্লাস্ট)। রাতে ঠান্ডা, দিনে গরম ও শিশির পড়লে বাড়ে।",
    trigger: "weather",
    steps: [
      "জমিতে সবসময় পানি ধরে রাখুন।",
      "কুশি অবস্থায় রোগ দেখা দিলে বিঘাপ্রতি ৫ কেজি পটাশ উপরি প্রয়োগ করে সেচ দিন।",
      "আক্রান্ত জমির ধান বীজ হিসেবে রাখবেন না; ফসল কাটার পর নাড়া পুড়িয়ে ফেলুন।",
      "ফুল আসছে বা আসবে এমন জমিতে আবহাওয়া অনুকূল হলে আগেই প্রতিরোধমূলক স্প্রে দিন।",
    ],
    sprays: [
      {
        ingredient: "ট্রাইসাইক্লাজল",
        formulation: "৭৫ ডব্লিউপি",
        dose: "০.৮ গ্রাম / লিটার পানি (৫০ গ্রাম ৬৪ লিটার পানিতে, ১ বিঘায়)",
        interval: "৭–১০ দিন পর পর ২ বার, বিকেলে",
        source: BRRI_BLAST,
      },
      {
        ingredient: "ট্রাইফ্লক্সিস্ট্রোবিন + টেবুকোনাজল",
        formulation: "৭৫ ডব্লিউজি",
        dose: "০.৬ গ্রাম / লিটার পানি (৪০ গ্রাম ৬৪ লিটার পানিতে, ১ বিঘায়)",
        interval: "৭–১০ দিন পর পর ২ বার, বিকেলে",
        source: BRRI_BLAST,
      },
    ],
    sources: [BRRI_BLAST, KJ(10), KJ(38)],
  },
  {
    id: "rice-sheath-blight",
    kind: "disease",
    name: "খোলপোড়া রোগ",
    sign: "খোলে পানিভেজা ধূসর-সবুজ লম্বাটে দাগ, পরে দাগ বড় হয়ে ওপরে ওঠে। ফুল আসা থেকে পাকা পর্যন্ত বেশি দেখা যায়।",
    trigger: "on-sight",
    steps: [
      "রোগ দেখা দিলে বিঘাপ্রতি ৫ কেজি পটাশ দুই কিস্তিতে ১৫ দিন পর পর দিন।",
      "জমিতে পালাক্রমে পানি দিন ও শুকান; রোগ দেখা দিলে জমি শুকিয়ে নিন।",
      "সুষম সার দিন; ২৫×২০ সেমি দূরত্বে রোপণ করুন; আক্রান্ত জমির নাড়া পুড়িয়ে ফেলুন।",
    ],
    sprays: [
      {
        ingredient: "হেক্সাকোনাজল",
        formulation: "৫ ইসি",
        dose: "১ মিলি / লিটার পানি",
        note: "রোগ বেশি হলে",
        source: KJ(11),
      },
      {
        ingredient: "কার্বেন্ডাজিম",
        formulation: "৫০ ডব্লিউপি",
        dose: "১ গ্রাম / লিটার পানি",
        note: "রোগ বেশি হলে",
        source: KJ(11),
      },
      {
        ingredient: "অ্যাজক্সিস্ট্রোবিন + ডাইফেনোকোনাজল",
        dose: "১ মিলি / লিটার পানি",
        note: "রোগ বেশি হলে",
        source: KJ(11),
      },
    ],
    sources: [KJ(11)],
  },
  {
    id: "rice-blb",
    kind: "disease",
    name: "ব্যাকটেরিয়াজনিত পাতা পোড়া রোগ",
    sign: "পাতার আগা ও কিনারা থেকে হলদে হয়ে শুকিয়ে যায়; চারা অবস্থায় গাছ নেতিয়ে পড়ে (ক্রিসেক)। ঝড়ের পর বাড়ে।",
    trigger: "on-sight",
    steps: [
      "আক্রান্ত জমির পানি সরিয়ে ৭–১০ দিন শুকনো রাখুন।",
      "আক্রান্ত জমিতে ইউরিয়া দেবেন না, ঝড়ের পরপর ইউরিয়া দেবেন না।",
      "বিঘাপ্রতি ৫ কেজি পটাশ মাটিতে মিশিয়ে দিন।",
      "ক্রিসেক আক্রান্ত গাছ তুলে পাশের সুস্থ গাছের কুশি লাগান; প্রতিরোধী জাত লাগান।",
    ],
    sprays: [
      {
        ingredient: "বিসমারথায়াজল",
        formulation: "২০ ডব্লিউপি",
        dose: "৩ গ্রাম / লিটার পানি",
        source: KJ(15),
      },
      {
        ingredient: "কাসুগামাইসিন + ট্রাইসাইক্লাজল",
        formulation: "৮০ ডব্লিউজি",
        dose: "২ গ্রাম / লিটার পানি",
        source: KJ(15),
      },
    ],
    sources: [KJ(15)],
  },
  {
    id: "rice-false-smut",
    kind: "disease",
    name: "লক্ষ্মীর গু বা ভুয়া ঝুল (ফলস স্মাট)",
    sign: "পাকার সময় শীষের কিছু দানা হলদে-সবুজ বা কালো বলের মতো হয়ে যায়।",
    trigger: "preventive",
    steps: [
      "সকালে আক্রান্ত শীষ পলিথিনে ঢেকে কেটে সরিয়ে ফেলুন, যাতে জীবাণু না ছড়ায়।",
      "আক্রান্ত জমির ধান বীজ হিসেবে রাখবেন না; নাড়া পুড়িয়ে ফেলুন।",
    ],
    sprays: [
      {
        ingredient: "কার্বেন্ডাজিম",
        formulation: "৫০ ডব্লিউপি",
        dose: "১ গ্রাম / লিটার পানি",
        note: "ঝুঁকিপূর্ণ জমিতে শীষ বের হওয়ার ঠিক পরে",
        source: KJ(39),
      },
    ],
    sources: [KJ(39)],
  },
  {
    id: "rice-stem-borer",
    kind: "pest",
    name: "মাজরা পোকা",
    sign: "কুশি অবস্থায় মাঝের পাতা শুকিয়ে যায় (মরা ডিগ), শীষ অবস্থায় সাদা শীষ। আলোর কাছে অনেক মথ দেখা গেলে জমিতে ডিম পাড়া শুরু হয়েছে।",
    threshold: "১০০টি কুশিতে ১০–১৫টি মরা ডিগ, অথবা ৫% সাদা শীষ",
    trigger: "threshold",
    steps: [
      "নিয়মিত জমি দেখুন; থোড় আসা পর্যন্ত হাতজাল দিয়ে মথ ও ডিম সংগ্রহ করে নষ্ট করুন।",
      "পাখি বসার জন্য জমিতে ডাল পুঁতে দিন।",
      "মথ বেশি হলে জমি থেকে ২০০–৩০০ মিটার দূরে আলোক ফাঁদ দিন।",
    ],
    sprays: [
      {
        ingredient: "ক্লোরান্ট্রানিলিপ্রোল + থায়ামেথক্সাম",
        formulation: "৪০ ডব্লিউজি",
        dose: "৭৫ গ্রাম / হেক্টর (প্রায় ১০ গ্রাম / বিঘা)",
        note: "রোপণের ১৫–২০ দিনের মধ্যে, সীমা ছাড়ালে",
        source: KJ(16),
      },
      {
        ingredient: "ক্লোরান্ট্রানিলিপ্রোল",
        formulation: "৪ জি (দানাদার)",
        dose: "৪ কেজি / হেক্টর (প্রায় ৫৪০ গ্রাম / বিঘা)",
        note: "দানাদার দেওয়ার সময় জমিতে পানি থাকতে হবে",
        source: KJ(16),
      },
    ],
    sources: [KJ(16)],
  },
  {
    id: "rice-bph",
    kind: "pest",
    name: "বাদামি গাছফড়িং (কারেন্ট পোকা)",
    sign: "গাছের গোড়ায় বাদামি ফড়িং; আক্রান্ত অংশ গোল হয়ে পুড়ে যাওয়ার মতো শুকিয়ে যায় (হপার বার্ন)। শীষ আসার সময় বেশি।",
    threshold:
      "৫০% গোছায় ২–৪টি ডিমওয়ালা স্ত্রী ফড়িং বা প্রায় ১০টি বাচ্চা ফড়িং। ৫০% গোছায় অন্তত ১টি মাকড়সা থাকলে স্প্রে করবেন না।",
    trigger: "threshold",
    steps: [
      "বিলি কেটে গাছের গোড়ায় আলো-বাতাস চলাচল করান।",
      "জমির দাঁড়ানো পানি সরিয়ে দিন; উর্বর জমিতে ইউরিয়া উপরি প্রয়োগ এড়িয়ে চলুন।",
      "দেরিতে রোপণ এড়ান; ফসল কাটার পর নাড়া পুড়িয়ে ফেলুন।",
    ],
    sprays: [
      {
        ingredient: "পাইমেট্রোজিন + নাইটেনপাইরাম",
        formulation: "৮০ ডব্লিউজি",
        dose: "০.৫–১ গ্রাম / লিটার পানি",
        note: "বিলি কেটে গাছের গোড়ায় স্প্রে করুন",
        source: KJ(17),
      },
      {
        ingredient: "ইমিডাক্লোপ্রিড",
        formulation: "২০ এসএল",
        dose: "০.২৫–০.৫ মিলি / লিটার পানি",
        note: "গাছের গোড়ায়",
        source: KJ(17),
      },
    ],
    harvestGapDays: 14,
    sources: [KJ(17), DAE_REG_BPH],
  },
  {
    id: "rice-leaf-roller",
    kind: "pest",
    name: "পাতা মোড়ানো পোকা",
    sign: "পাতা লম্বালম্বি মুড়িয়ে ভেতরের সবুজ অংশ খেয়ে সাদা দাগ করে।",
    threshold: "প্রায় ২৫% পাতা ক্ষতিগ্রস্ত হলে",
    trigger: "threshold",
    steps: [
      "শুরুতে ডিম বা কীড়াসহ পাতা তুলে নষ্ট করুন।",
      "আলোক ফাঁদ ও পাখি বসার ডাল দিন।",
      "অতিরিক্ত ইউরিয়া ও যথেচ্ছ কীটনাশক এড়িয়ে চলুন।",
    ],
    sprays: [
      {
        ingredient: "ক্লোরপাইরিফস",
        formulation: "২০ ইসি",
        dose: "২ মিলি / লিটার পানি",
        source: KJ(1),
      },
    ],
    sources: [KJ(1)],
  },
  {
    id: "rice-hispa",
    kind: "pest",
    name: "পামরি পোকা",
    sign: "পূর্ণবয়স্ক পোকা পাতার সবুজ অংশ চেঁছে খায়, কীড়া পাতার ভেতরে সুড়ঙ্গ করে; পাতা সাদা হয়ে যায়।",
    threshold: "৩৫% পাতা ক্ষতিগ্রস্ত হলে",
    trigger: "threshold",
    steps: [
      "আইল ও আশপাশের আগাছা পরিষ্কার রাখুন।",
      "হাতজাল দিয়ে পোকা ধরে মাটিতে পুঁতে ফেলুন।",
      "আক্রান্ত পাতার আগা ৩–৪ সেমি কেটে নষ্ট করুন।",
    ],
    sprays: [
      {
        ingredient: "ক্লোরপাইরিফস",
        formulation: "২০ ইসি",
        dose: "২ মিলি / লিটার পানি",
        note: "বিকেলে",
        source: KJ(8),
      },
      {
        ingredient: "কার্টাপ",
        formulation: "৫০ এসপি",
        dose: "১.৬ গ্রাম / লিটার পানি",
        note: "বিকেলে",
        source: KJ(8),
      },
    ],
    sources: [KJ(8)],
  },
  {
    id: "rice-gall-midge",
    kind: "pest",
    name: "গলমাছি",
    sign: "ডিগপাতা পেঁয়াজের পাতার মতো নলাকার হয়ে যায়, শীষ বের হয় না।",
    trigger: "on-sight",
    steps: ["নিয়মিত জমি দেখুন; আক্রমণ দেখা দিলেই ব্যবস্থা নিন।"],
    sprays: [
      {
        ingredient: "ফেনথোয়েট",
        formulation: "৫০ ইসি",
        dose: "৩ মিলি / লিটার পানি",
        note: "বিকেলে",
        source: KJ(20),
      },
      {
        ingredient: "ডায়াজিনন",
        formulation: "১০ জি (দানাদার)",
        dose: "১৬.৮ কেজি / হেক্টর",
        source: KJ(20),
      },
    ],
    sources: [KJ(20)],
  },
  {
    id: "rice-tungro",
    kind: "disease",
    name: "টুংরো রোগ (সবুজ পাতাফড়িং ছড়ায়)",
    sign: "পাতা হলদে-কমলা হয়, গাছ খাটো থাকে, কুশি কম হয়। বীজতলাতেও দেখা যায়।",
    threshold: "হাতজালের ১০০ টানে ৪০–৫০টি সবুজ পাতাফড়িং",
    trigger: "threshold",
    steps: [
      "আলোক ফাঁদে সবুজ পাতাফড়িং ধরে মারুন।",
      "আড়ালি ঘাস, বাওয়া ধানসহ বিকল্প আশ্রয় আগাছা সরান।",
      "টুংরো আক্রান্ত জমির কাছে বীজতলা করবেন না।",
    ],
    sprays: [
      {
        ingredient: "ফেনথোয়েট",
        dose: "২ মিলি / লিটার পানি (২০ মিলি ১০ লিটারে, ৫ শতকে)",
        source: KJ(40),
      },
    ],
    sources: [KJ(40)],
  },
  {
    id: "rice-gandhi-bug",
    kind: "pest",
    name: "গান্ধি পোকা",
    sign: "দুধ অবস্থায় দানার রস চুষে খায়; দানা চিটা হয়, জমিতে বিশেষ গন্ধ।",
    trigger: "on-sight",
    steps: [
      "২০০–৩০০ মিটার দূরে দূরে আলোক ফাঁদ দিন।",
      "এলাকার সবাই কাছাকাছি সময়ে ধান লাগান; খুব আগাম বা নাবি লাগাবেন না।",
    ],
    sprays: [
      {
        ingredient: "ম্যালাথিয়ন",
        formulation: "৫৭ ইসি",
        dose: "২ মিলি / লিটার পানি",
        note: "আক্রমণ বেশি হলে",
        source: KJ(25),
      },
      {
        ingredient: "ক্লোরপাইরিফস",
        formulation: "২০ ইসি",
        dose: "২ মিলি / লিটার পানি",
        note: "আক্রমণ বেশি হলে",
        source: KJ(25),
      },
    ],
    sources: [KJ(25)],
  },
];

const RICE_NOTES = [
  "ধানের রোগ-পোকার মাত্রা ব্রি ও DAE কৃষকের জানালা থেকে নেওয়া। স্প্রে সবসময় বিকেলে, বাতাস কম থাকলে।",
  "উপকারী মাকড়সা ও পোকা থাকলে কীটনাশক কম লাগে — সীমা না ছাড়ালে স্প্রে করবেন না।",
];

const BORO: CropProtection = {
  cropName: "বোরো ধান",
  basis: "ব্রি (ব্লাস্ট সতর্কবার্তা) ও DAE কৃষকের জানালা",
  threats: RICE_THREATS,
  notes: RICE_NOTES,
  stages: [
    {
      stageId: "seedbed",
      summary: "বীজ শোধন করে বীজতলা করুন; শীতে চারা ঠান্ডা থেকে রক্ষা করুন।",
      care: ["বাকানি রোগ ঠেকাতে বীজ শোধন জরুরি।", "আক্রান্ত, লম্বা-হলদে চারা বেছে ফেলুন।"],
      watch: ["rice-bakanae", "rice-brown-spot", "rice-tungro"],
    },
    {
      stageId: "transplanting",
      summary: "সুস্থ চারা রোপণ; রোপণের ১৫–২০ দিনের মধ্যে মাজরা পোকার দিকে নজর।",
      care: ["পাখি বসার ডাল পুঁতে দিন।", "জমিতে ছিপছিপে পানি রাখুন।"],
      watch: ["rice-stem-borer"],
    },
    {
      stageId: "vegetative",
      summary: "কুশি গজানোর সময়; ব্লাস্ট, পাতা পোড়া ও পোকার আক্রমণ সবচেয়ে বেশি দেখা যায়।",
      care: ["সপ্তাহে অন্তত একবার জমি ঘুরে দেখুন।", "অতিরিক্ত ইউরিয়া দেবেন না — রোগ-পোকা বাড়ে।"],
      watch: [
        "rice-blast",
        "rice-stem-borer",
        "rice-blb",
        "rice-bph",
        "rice-hispa",
        "rice-leaf-roller",
        "rice-brown-spot",
        "rice-tungro",
      ],
    },
    {
      stageId: "panicle",
      summary: "থোড় ও ফুল আসার সময়; শীষ ব্লাস্ট ও খোলপোড়া থেকে শীষ বাঁচানো সবচেয়ে জরুরি।",
      care: ["জমিতে পানি ধরে রাখুন।", "ব্লাস্টপ্রবণ আবহাওয়ায় ফুল আসার আগেই প্রতিরোধমূলক স্প্রে দিন।"],
      watch: ["rice-blast", "rice-sheath-blight", "rice-bph", "rice-stem-borer", "rice-false-smut"],
    },
    {
      stageId: "ripening",
      summary: "দানা পুষ্ট হচ্ছে; দুধ অবস্থায় গান্ধি পোকা ও বাদামি গাছফড়িংয়ের দিকে নজর রাখুন।",
      care: ["কাটার আগে অপ্রয়োজনীয় স্প্রে করবেন না।"],
      watch: ["rice-gandhi-bug", "rice-bph", "rice-sheath-blight"],
    },
    {
      stageId: "harvest-rice",
      summary: "শীষের প্রায় তিন-চতুর্থাংশ দানা হলুদ হলে কাটুন। এই সময় কোনো স্প্রে নয়।",
      care: ["আক্রান্ত জমির নাড়া পুড়িয়ে ফেলুন — পরের মৌসুমে রোগ-পোকা কম হবে।"],
      watch: [],
    },
  ],
};

const AMAN: CropProtection = {
  cropName: "আমন ধান",
  basis: "ব্রি (ব্লাস্ট সতর্কবার্তা) ও DAE কৃষকের জানালা",
  threats: RICE_THREATS,
  notes: RICE_NOTES,
  stages: [
    {
      stageId: "seedbed",
      summary: "বীজ শোধন করে বীজতলা করুন; টুংরো আক্রান্ত জমির কাছে বীজতলা নয়।",
      care: ["বাকানি রোগ ঠেকাতে বীজ শোধন জরুরি।"],
      watch: ["rice-bakanae", "rice-brown-spot", "rice-tungro"],
    },
    {
      stageId: "transplanting",
      summary: "সুস্থ চারা রোপণ; রোপণের ১৫–২০ দিনের মধ্যে মাজরা পোকার দিকে নজর।",
      care: ["পাখি বসার ডাল পুঁতে দিন।"],
      watch: ["rice-stem-borer"],
    },
    {
      stageId: "vegetative",
      summary: "কুশি গজানোর সময়; আমনে গলমাছি, পাতা পোড়া ও মাজরা পোকার ঝুঁকি বেশি।",
      care: ["সপ্তাহে অন্তত একবার জমি ঘুরে দেখুন।", "ঝড়ের পরপর ইউরিয়া দেবেন না।"],
      watch: [
        "rice-stem-borer",
        "rice-blb",
        "rice-gall-midge",
        "rice-bph",
        "rice-leaf-roller",
        "rice-hispa",
        "rice-blast",
        "rice-tungro",
        "rice-brown-spot",
      ],
    },
    {
      stageId: "bridge-90",
      summary: "ফুল, দুধ ও দানা পুষ্ট হওয়ার সময়; শীষ ব্লাস্ট, খোলপোড়া, বাদামি গাছফড়িং ও গান্ধি পোকা।",
      care: ["জমিতে পানি ধরে রাখুন।", "দুধ অবস্থায় গান্ধি পোকার জন্য আলোক ফাঁদ দিন।"],
      watch: [
        "rice-bph",
        "rice-blast",
        "rice-sheath-blight",
        "rice-gandhi-bug",
        "rice-false-smut",
        "rice-stem-borer",
      ],
    },
    {
      stageId: "harvest-aman",
      summary: "শীষের প্রায় তিন-চতুর্থাংশ দানা হলুদ হলে কাটুন। এই সময় কোনো স্প্রে নয়।",
      care: ["আক্রান্ত জমির নাড়া পুড়িয়ে ফেলুন।"],
      watch: [],
    },
  ],
};

const AUS: CropProtection = {
  cropName: "আউশ ধান",
  basis: "ব্রি (ব্লাস্ট সতর্কবার্তা) ও DAE কৃষকের জানালা",
  threats: RICE_THREATS,
  notes: RICE_NOTES,
  stages: [
    {
      stageId: "sowing",
      summary: "শোধিত বীজ বপন বা চারা রোপণ; বাকানি ও বাদামি দাগ রোগ ঠেকাতে বীজ শোধন জরুরি।",
      care: ["আক্রান্ত, লম্বা-হলদে চারা বেছে ফেলুন।"],
      watch: ["rice-bakanae", "rice-brown-spot", "rice-stem-borer"],
    },
    {
      stageId: "vegetative",
      summary: "কুশি গজানোর সময়; মাজরা, পাতা পোড়া, পাতা মোড়ানো ও বাদামি দাগের ঝুঁকি।",
      care: ["সপ্তাহে অন্তত একবার জমি ঘুরে দেখুন।", "পাখি বসার ডাল পুঁতে দিন।"],
      watch: [
        "rice-stem-borer",
        "rice-blb",
        "rice-leaf-roller",
        "rice-hispa",
        "rice-brown-spot",
        "rice-blast",
        "rice-bph",
        "rice-tungro",
      ],
    },
    {
      stageId: "bridge-70",
      summary: "ফুল, দুধ ও দানা পুষ্ট হওয়ার সময়; শীষ ব্লাস্ট, খোলপোড়া ও গান্ধি পোকা।",
      care: ["জমিতে পানি ধরে রাখুন।"],
      watch: [
        "rice-blast",
        "rice-sheath-blight",
        "rice-gandhi-bug",
        "rice-bph",
        "rice-stem-borer",
        "rice-false-smut",
      ],
    },
    {
      stageId: "harvest-aus",
      summary: "শীষের প্রায় তিন-চতুর্থাংশ দানা হলুদ হলে কাটুন। এই সময় কোনো স্প্রে নয়।",
      care: ["আক্রান্ত জমির নাড়া পুড়িয়ে ফেলুন।"],
      watch: [],
    },
  ],
};

// ── আলু ─────────────────────────────────────────────────────────────────────
const POTATO_CROP: CropProtection = {
  cropName: "আলু",
  basis: "বারি আলুর জাতভিত্তিক সুপারিশ ও DAE কৃষকের জানালা",
  notes: [
    "নাবি ধসার জন্য মেটালাক্সিল গ্রুপের ওষুধ দেবেন না — বারি জানিয়েছে জীবাণু এতে প্রতিরোধী হয়ে গেছে।",
    "নাবি ধসার ঝুঁকি মধ্য ডিসেম্বর থেকে ফেব্রুয়ারি; কুয়াশা, ঠান্ডা ও গুঁড়িগুঁড়ি বৃষ্টিতে বাড়ে।",
  ],
  threats: [
    {
      id: "potato-seed-treatment",
      kind: "disease",
      name: "বীজ আলুর রোগ (দাঁদ, কালো পা, শুকনো পচা)",
      sign: "বীজ আলু থেকে মাঠে ও গুদামে রোগ ছড়ায়।",
      trigger: "preventive",
      steps: [
        "কাটা বা থেঁতলানো বীজ আলু ব্যবহার করবেন না।",
        "বস্তা, ঝুড়ি ও গুদাম ৫% ফরমালিন দিয়ে শোধন করুন।",
      ],
      sprays: [
        {
          ingredient: "বোরিক এসিড",
          dose: "৩০ গ্রাম / লিটার কুসুম গরম পানি (বীজ আলু ডুবিয়ে শোধন)",
          note: "দাঁদ ও কালো পা রোগ — গুদামে রাখার আগে",
          source: POTATO,
        },
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / কেজি আলু (বীজ শোধন)",
          note: "শুকনো পচা রোগ — গুদামে রাখার আগে",
          source: POTATO,
        },
      ],
      sources: [POTATO],
    },
    {
      id: "potato-bacterial-wilt",
      kind: "disease",
      name: "ব্যাকটেরিয়াজনিত ঢলে পড়া",
      sign: "সবুজ অবস্থায় হঠাৎ গাছ নেতিয়ে পড়ে; কাটা আলু চাপলে সাদা পুঁজের মতো রস বের হয়।",
      trigger: "preventive",
      steps: [
        "আক্রান্ত জমিতে সেচ, নিড়ানি ও মালচিং বন্ধ রাখুন।",
        "আক্রান্ত গাছ আশপাশের মাটিসহ তুলে ফেলুন।",
        "আক্রান্ত জমিতে পরের বার আলু, টমেটো, বেগুন, মরিচ বা তামাক লাগাবেন না।",
      ],
      sprays: [
        {
          ingredient: "ব্লিচিং পাউডার",
          dose: "১৫–২০ কেজি / হেক্টর (শেষ চাষের আগে মাটিতে)",
          note: "স্প্রে নয় — মাটিতে প্রয়োগ",
          source: POTATO,
        },
      ],
      sources: [POTATO],
    },
    {
      id: "potato-late-blight",
      kind: "disease",
      name: "নাবি ধসা বা মড়ক রোগ",
      sign: "পাতায় পানিভেজা কালচে দাগ, নিচে সাদা ছত্রাক; কয়েক দিনে পুরো জমি পুড়ে যাওয়ার মতো হয়।",
      trigger: "weather",
      steps: [
        "কম তাপমাত্রা, কুয়াশা বা বৃষ্টির পূর্বাভাস পেলেই প্রতিরোধমূলক স্প্রে শুরু করুন।",
        "সকালে সেচ দিন, বিকেলে নয়; পানি নিকাশ ভালো রাখুন; অতিরিক্ত নাইট্রোজেন দেবেন না।",
        "স্প্রের দ্রবণে লিটারে ২–৩ গ্রাম গুঁড়া সাবান মেশান; পাতার উপর-নিচ দুই দিকেই ভেজান।",
        "মাটি শুকনো থাকলে আলু তুলুন, ভেজা মাটিতে নয়।",
      ],
      sprays: [
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭–১০ দিন পর পর",
          note: "প্রতিরোধমূলক — রোগ আসার আগে",
          source: POTATO,
        },
        {
          ingredient: "ফেনামিডন + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭ দিন পর পর",
          note: "রোগ দেখা দিলে",
          source: POTATO,
        },
        {
          ingredient: "ডাইমেথোমর্ফ + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭ দিন পর পর",
          note: "রোগ দেখা দিলে। প্যাকেটের নিবন্ধিত মাত্রা ৪ গ্রাম / লিটার — লেবেল দেখে নিন।",
          source: POTATO,
        },
      ],
      sources: [POTATO, KJ(691)],
    },
    {
      id: "potato-early-blight",
      kind: "disease",
      name: "আগাম ধসা রোগ",
      sign: "পুরনো পাতায় চক্রাকার রেখাসহ বাদামি দাগ; কাণ্ডেও দাগ হতে পারে।",
      trigger: "preventive",
      steps: [
        "সুষম সার ও পরিমিত সেচ সময়মতো দিন।",
        "আক্রান্ত জমির আলু বীজ হিসেবে রাখবেন না; একই জমিতে বারবার আলু নয়।",
      ],
      sprays: [
        {
          ingredient: "ম্যানকোজেব বা প্রোপিনেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭ দিন পর পর",
          note: "রোপণের ২৫–৩০ দিন পর থেকে প্রতিরোধমূলক",
          source: KJ(699),
        },
      ],
      sources: [KJ(699)],
    },
    {
      id: "potato-cutworm",
      kind: "pest",
      name: "কাটুই পোকা",
      sign: "রাতে চারা গোড়া থেকে কেটে দেয়; দিনে মাটির নিচে লুকিয়ে থাকে।",
      trigger: "on-sight",
      steps: [
        "ভোরে কাটা চারার গোড়ার মাটি খুঁড়ে কীড়া মেরে ফেলুন।",
        "সেচের পানিতে হেক্টরপ্রতি ৭–৮ লিটার কেরোসিন মেশান; পাখি বসার ডাল পুঁতুন।",
      ],
      sprays: [
        {
          ingredient: "কার্বারিল ৮৫ এসপি বা কার্টাপ ৫০ এসপি (বিষটোপ)",
          dose: "২ কেজি / হেক্টর, ১০০ কেজি গম/ধানের কুঁড়া ও ১৫ কেজি ঝোলা গুড়ের সাথে",
          note: "সন্ধ্যায় চারার গোড়ায় ছিটিয়ে দিন — স্প্রে নয়",
          source: POTATO,
        },
        {
          ingredient: "ক্লোরপাইরিফস",
          formulation: "২০ ইসি",
          dose: "৫ মিলি / লিটার পানি",
          note: "আক্রমণ তীব্র হলে চারার গোড়ার মাটি ভিজিয়ে",
          source: POTATO,
        },
      ],
      sources: [POTATO],
    },
    {
      id: "potato-aphid",
      kind: "pest",
      name: "জাব পোকা ও সাদা মাছি",
      sign: "কচি পাতার নিচে দলবদ্ধ পোকা রস চুষে খায় ও ভাইরাস ছড়ায়।",
      threshold: "গাছপ্রতি ৫০টির বেশি জাব পোকা",
      trigger: "threshold",
      steps: [
        "নিম বীজের দ্রবণ (১ কেজি আধাভাঙা বীজ ১০ লিটার পানিতে ১২ ঘণ্টা ভিজিয়ে) বা সাবান-পানি (১০ লিটারে ২ চা-চামচ গুঁড়া সাবান) স্প্রে করুন।",
        "হলুদ আঠালো ফাঁদ দিন।",
        "বীজ আলুর জমিতে রোগিং ও হাম পুলিং অবশ্যই করুন।",
      ],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(688),
        },
        {
          ingredient: "থায়ামেথক্সাম",
          formulation: "২৫ ডব্লিউজি",
          dose: "০.৫ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর ২–৩ বার",
          note: "বিশেষ করে বীজ আলুর জমিতে",
          source: POTATO,
        },
        {
          ingredient: "ম্যালাথিয়ন",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "শুধু আক্রান্ত জায়গায়",
          source: POTATO,
        },
      ],
      harvestGapDays: 15,
      sources: [POTATO, KJ(688)],
    },
    {
      id: "potato-tuber-moth",
      kind: "pest",
      name: "আলুর সুতলি পোকা",
      sign: "কীড়া পাতা ও আলুর ভেতরে সুড়ঙ্গ করে; গুদামে খোলা আলুতে রাতে মথ ডিম পাড়ে।",
      trigger: "on-sight",
      steps: [
        "সেক্স ফেরোমন ফাঁদ দিন; সময়মতো মাটি তুলে আলু ঢেকে রাখুন।",
        "সেচের পর বেরিয়ে পড়া আলু মাটি দিয়ে ঢাকুন; জমি আবর্জনামুক্ত রাখুন।",
        "তোলা আলু খোলা রাখবেন না — মশারি বা পাতলা কাপড়ে ঢেকে রাখুন।",
      ],
      sprays: [
        {
          ingredient: "ল্যাম্বডা-সাইহ্যালোথ্রিন",
          formulation: "২.৫ ইসি",
          dose: "২ মিলি / লিটার পানি",
          interval: "১৫ দিন পর পর, গাছ ও মাটি ভিজিয়ে",
          source: POTATO,
        },
        {
          ingredient: "ডেল্টামেথ্রিন",
          formulation: "২.৫ ইসি",
          dose: "২ মিলি / লিটার পানি",
          interval: "১৫ দিন পর পর, গাছ ও মাটি ভিজিয়ে",
          source: POTATO,
        },
      ],
      sources: [POTATO],
    },
  ],
  stages: [
    {
      stageId: "seed-prep",
      summary: "সুস্থ বীজ আলু বাছাই ও শোধন; ঢলে পড়া রোগের জমিতে শেষ চাষের আগে ব্লিচিং পাউডার।",
      care: ["কাটা বা পচা বীজ আলু বাদ দিন।"],
      watch: ["potato-seed-treatment", "potato-bacterial-wilt"],
    },
    {
      stageId: "planting",
      summary: "রোপণ ও প্রথম সেচ; চারা বের হওয়ার পর কাটুই পোকা চারা কেটে দিতে পারে।",
      care: ["রোপণের ২০–২৫ দিনে (স্টোলন বের হওয়ার সময়) সেচ দিন।"],
      watch: ["potato-cutworm", "potato-bacterial-wilt"],
    },
    {
      stageId: "emergence",
      summary: "গাছ বাড়ছে; রোপণের ৩০–৩৫ দিনে দ্বিতীয় কিস্তির সার ও মাটি তোলা।",
      care: [
        "রোপণের ৩০–৫৫ দিন মাটিতে রসের ঘাটতি রাখবেন না (দাঁদ রোগ কমে)।",
        "কুয়াশার পূর্বাভাস পেলেই নাবি ধসার প্রতিরোধমূলক স্প্রে শুরু করুন।",
      ],
      watch: ["potato-cutworm", "potato-late-blight", "potato-early-blight", "potato-aphid"],
    },
    {
      stageId: "hilling",
      summary: "আলু গঠনের সময় (৪০–৪৫ দিনে সেচ); নাবি ধসার সবচেয়ে ঝুঁকিপূর্ণ সময় শুরু।",
      care: ["মাটি তুলে আলু ভালোভাবে ঢেকে দিন — সুতলি পোকা ও সবুজ আলু কমে।"],
      watch: ["potato-late-blight", "potato-early-blight", "potato-aphid", "potato-tuber-moth"],
    },
    {
      stageId: "bridge-60",
      summary: "আলু বড় হচ্ছে; নাবি ধসা আর বীজ আলুর জমিতে জাব পোকা সবচেয়ে বড় ঝুঁকি।",
      care: ["৬০–৬৫ দিনের পর মাটিতে অতিরিক্ত রস রাখবেন না।"],
      watch: ["potato-late-blight", "potato-aphid", "potato-tuber-moth"],
    },
    {
      stageId: "harvest-potato",
      summary: "তোলার ৭–১০ দিন আগে সেচ বন্ধ; শুকনো মাটিতে আলু তুলুন। এই সময় স্প্রে নয়।",
      care: ["তোলা আলু ঢেকে রাখুন; গুদামে রাখার আগে বীজ আলু শোধন করুন।"],
      watch: ["potato-tuber-moth", "potato-seed-treatment"],
    },
  ],
};

// ── বেগুন ──────────────────────────────────────────────────────────────────
const BRINJAL_CROP: CropProtection = {
  cropName: "বেগুন",
  basis: "বারি বেগুনের সুপারিশ, বারি সমন্বিত বালাই ব্যবস্থাপনা ও DAE কৃষকের জানালা",
  notes: [
    "DAE: বেগুনে স্প্রে করার পর ১৫ দিনের মধ্যে খাওয়া বা বিক্রি করা যাবে না। নিয়মিত তোলার সময়ে জৈব পদ্ধতিকে অগ্রাধিকার দিন।",
  ],
  threats: [
    {
      id: "brinjal-phomopsis",
      kind: "disease",
      name: "কাণ্ড পচা ও ফল পচা (ফোমোপসিস)",
      sign: "চারার গোড়া ও কাণ্ডে বাদামি দাগ; ফলে গোল বাদামি দাগ হয়ে পচে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত ফল ও ডাল সরিয়ে নষ্ট করুন।"],
      sprays: [
        {
          ingredient: "কার্বক্সিন + থিরাম",
          dose: "২ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: BRINJAL,
        },
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "কাণ্ডে রোগ দেখা দিলে গাছের গোড়া ও চারপাশের মাটি ভিজিয়ে",
          source: BRINJAL,
        },
      ],
      sources: [BRINJAL],
    },
    {
      id: "brinjal-wilt",
      kind: "disease",
      name: "ঢলে পড়া রোগ",
      sign: "সবুজ অবস্থায় গাছ হঠাৎ নেতিয়ে পড়ে মরে যায়।",
      trigger: "on-sight",
      steps: [
        "আক্রান্ত গাছ তুলে ফেলুন।",
        "বুনো বেগুনের (Solanum torvum বা S. sisymbriifolium) শিকড়ে জোড় কলম করা চারা লাগান।",
      ],
      sprays: [],
      noSprayNote: "বারি এই রোগে কোনো রাসায়নিক সুপারিশ করেনি — কলম চারাই প্রধান উপায়।",
      sources: [BRINJAL],
    },
    {
      id: "brinjal-little-leaf",
      kind: "disease",
      name: "গুচ্ছপাতা বা ক্ষুদে পাতা রোগ",
      sign: "পাতা খুব ছোট হয়ে গুচ্ছ বাঁধে, ফুল-ফল হয় না; জ্যাসিড পোকা ছড়ায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে ফেলুন।", "জমি আগাছামুক্ত রাখুন।", "জ্যাসিড পোকা দমন করুন (নিচে দেখুন)।"],
      sprays: [],
      noSprayNote: "রোগের নিজের কোনো ওষুধ নেই — বাহক জ্যাসিড পোকা দমনই উপায়।",
      sources: [BRINJAL],
    },
    {
      id: "brinjal-fsb",
      kind: "pest",
      name: "ডগা ও ফল ছিদ্রকারী পোকা",
      sign: "চারা লাগানোর ৪–৫ সপ্তাহ পর কচি ডগা নেতিয়ে পড়ে; ফুল আসার পর ফলে ছিদ্র। শেষ তোলা পর্যন্ত চলে।",
      trigger: "on-sight",
      steps: [
        "সপ্তাহে অন্তত একবার আক্রান্ত ডগা ও ফল কেটে নষ্ট করুন।",
        "চারা লাগানোর ২–৩ সপ্তাহের মধ্যে প্রতি শতকে ১টি সেক্স ফেরোমন ফাঁদ দিন।",
        "উপকারী পোকা ট্রাইকোগ্রামা ও ব্র্যাকন ছাড়ুন (গ্রীষ্মে ১৫ দিন, শীতে ৭ দিন পর পর)।",
      ],
      sprays: [
        {
          ingredient: "স্পিনোসাড",
          formulation: "৪৫ এসসি",
          dose: "০.৪ মিলি / লিটার পানি",
          interval: "গ্রীষ্মে ফুল আসার পর থেকে ২ সপ্তাহ পর পর ৩–৪ বার; শীতে ১০–১২ দিন পর পর",
          note: "জৈব উৎসের — প্রথম পছন্দ",
          source: KJ(701),
        },
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি (শীতে ০.৫ মিলি)",
          note: "স্পিনোসাডের সাথে পালা করে",
          source: KJ(701),
        },
        {
          ingredient: "কার্টাপ",
          formulation: "৫০ এসপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "পালা করে",
          source: KJ(701),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(701), BRINJAL_FSB_IPM],
    },
    {
      id: "brinjal-sucking",
      kind: "pest",
      name: "জ্যাসিড, সাদা মাছি, জাব ও থ্রিপস (শোষক পোকা)",
      sign: "পাতার নিচে রস চুষে খায়; পাতা কুঁকড়ে হলদে হয়, গুচ্ছপাতা ও ভাইরাস ছড়ায়।",
      trigger: "on-sight",
      steps: [
        "চারা লাগানোর ২–৩ সপ্তাহ পর ১৫–২০ মিটার পর পর হলুদ (জাব) ও সাদা (থ্রিপস) আঠালো ফাঁদ দিন।",
        "নিম তেল ৫ মিলি + তরল সাবান ৫ মিলি প্রতি লিটার পানিতে মিশিয়ে পাতার নিচে স্প্রে করুন।",
        "সাদা মাছিতে ১০ লিটার পানিতে ৫০ গ্রাম সাবান সপ্তাহে ২–৩ বার পাতার নিচে।",
      ],
      sprays: [
        {
          ingredient: "অ্যাজাডিরাকটিন (নিম)",
          formulation: "১ ইসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "৭–১০ দিন পর পর ৩–৪ বার",
          note: "জৈব — প্রথম পছন্দ",
          source: BRINJAL_SUCKING,
        },
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          note: "শুধু আক্রমণ তীব্র হলে; বারবার নয়",
          source: BRINJAL,
        },
        {
          ingredient: "ম্যালাথিয়ন",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "শুধু আক্রমণ তীব্র হলে",
          source: BRINJAL,
        },
      ],
      harvestGapDays: 15,
      sources: [BRINJAL, BRINJAL_SUCKING],
    },
    {
      id: "brinjal-epilachna",
      kind: "pest",
      name: "কাঁটালে পোকা (ইপিল্যাকনা বিটল)",
      sign: "হলুদ-কমলা গোল পোকা ও কাঁটাওয়ালা কীড়া পাতা চেঁছে খায়, পাতা ঝাঁঝরা হয়।",
      trigger: "on-sight",
      steps: [
        "ডিম, কীড়া ও পোকা হাতে ধরে নষ্ট করুন।",
        "নিম তেল ৫ মিলি + তরল সাবান ৫ মিলি প্রতি লিটারে, বা নিম বীজের দ্রবণ (১ কেজি আধাভাঙা বীজ ১০ লিটারে ১২ ঘণ্টা) স্প্রে করুন।",
      ],
      sprays: [
        {
          ingredient: "ম্যালাথিয়ন",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "আক্রমণ তীব্র হলে",
          source: BRINJAL,
        },
      ],
      harvestGapDays: 15,
      sources: [BRINJAL],
    },
    {
      id: "brinjal-mite",
      kind: "pest",
      name: "লাল মাকড়",
      sign: "পাতার নিচে খুব ছোট লাল মাকড় ও জাল; পাতা ফ্যাকাশে-বাদামি হয়ে ঝরে। শুকনো গরমে বাড়ে।",
      trigger: "on-sight",
      steps: ["নিম তেল ৫ মিলি + তরল সাবান ৫ মিলি প্রতি লিটারে পাতার নিচে স্প্রে করুন।"],
      sprays: [
        {
          ingredient: "এবামেক্টিন",
          formulation: "১.৮ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "আক্রমণ তীব্র হলে, পাতার নিচে",
          source: BRINJAL,
        },
        {
          ingredient: "প্রোপারগাইট",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "আক্রমণ তীব্র হলে, পাতার নিচে",
          source: BRINJAL,
        },
      ],
      harvestGapDays: 15,
      sources: [BRINJAL],
    },
  ],
  stages: [
    {
      stageId: "seedbed",
      summary: "শোধিত বীজে বীজতলা; সুস্থ, সবল চারা তৈরি।",
      care: ["বীজ শোধন করুন (কার্বক্সিন + থিরাম ২ গ্রাম / কেজি বীজ)।", "বীজতলায় পানি জমতে দেবেন না।"],
      watch: ["brinjal-phomopsis", "brinjal-sucking"],
    },
    {
      stageId: "bridge-25",
      summary: "চারা রোপণ ও লেগে যাওয়ার সময়; ফাঁদ বসানোর ঠিক সময়।",
      care: [
        "ঢলে পড়া রোগের জমিতে কলম চারা লাগান।",
        "রোপণের ২–৩ সপ্তাহের মধ্যে ফেরোমন ও আঠালো ফাঁদ বসান।",
      ],
      watch: ["brinjal-sucking", "brinjal-wilt"],
    },
    {
      stageId: "vegetative",
      summary: "গাছ বাড়ছে; রোপণের ৪–৫ সপ্তাহ পর ডগা ছিদ্রকারী পোকা শুরু হয়।",
      care: ["সপ্তাহে একবার আক্রান্ত ডগা কেটে নষ্ট করুন।", "গুচ্ছপাতা রোগের গাছ দেখামাত্র তুলে ফেলুন।"],
      watch: [
        "brinjal-fsb",
        "brinjal-sucking",
        "brinjal-epilachna",
        "brinjal-mite",
        "brinjal-little-leaf",
        "brinjal-wilt",
      ],
    },
    {
      stageId: "flowering",
      summary: "ফুল ও ফল; ফল ছিদ্রকারী পোকার আক্রমণ সবচেয়ে বেশি। তোলাও শুরু হয়।",
      care: [
        "স্প্রে করলে ১৫ দিন ফল তুলবেন না — তাই তোলার আগে স্প্রের দিন ঠিক করুন।",
        "আক্রান্ত ফল তুলে মাটিতে পুঁতে ফেলুন।",
      ],
      watch: ["brinjal-fsb", "brinjal-phomopsis", "brinjal-mite", "brinjal-sucking"],
    },
    {
      stageId: "harvest",
      summary: "নিয়মিত তোলা; শেষ ১৫ দিন কোনো রাসায়নিক স্প্রে নয়, শুধু জৈব পদ্ধতি।",
      care: ["৫–৭ দিন পর পর বেগুন তুলুন।"],
      watch: ["brinjal-fsb"],
    },
  ],
};

// ── মরিচ ───────────────────────────────────────────────────────────────────
const CHILLI_CROP: CropProtection = {
  cropName: "মরিচ",
  basis: "বারি মরিচের সুপারিশ ও DAE কৃষকের জানালা",
  notes: ["DAE: মরিচে স্প্রে করার পর ১৫ দিনের মধ্যে তোলা বা বিক্রি করা যাবে না।"],
  threats: [
    {
      id: "chilli-damping-off",
      kind: "disease",
      name: "চারা ধসা (ড্যাম্পিং অফ)",
      sign: "বীজতলায় চারার গোড়া পচে চারা হেলে পড়ে।",
      trigger: "preventive",
      steps: ["বীজতলায় পানি নিকাশ ভালো রাখুন।"],
      sprays: [
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "৩ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: CHILLI,
        },
        {
          ingredient: "মেটালাক্সিল-এম + ম্যানকোজেব",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭ দিন পর পর ৩ বার",
          note: "বীজতলার মাটি ভিজিয়ে",
          source: CHILLI,
        },
      ],
      sources: [CHILLI],
    },
    {
      id: "chilli-wilt",
      kind: "disease",
      name: "ঢলে পড়া রোগ",
      sign: "গাছ হঠাৎ নেতিয়ে পড়ে শুকিয়ে যায়।",
      trigger: "on-sight",
      steps: ["শুরুতে ১–২টি গাছে দেখা দিলে তুলে ফেলুন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম বা ক্যাপটান",
          dose: "২ গ্রাম / লিটার পানি",
          note: "আক্রান্ত গাছের গোড়ার মাটিতে",
          source: CHILLI,
        },
      ],
      sources: [CHILLI],
    },
    {
      id: "chilli-anthracnose",
      kind: "disease",
      name: "ক্ষত (অ্যানথ্রাকনোজ), আগা মরা ও ফল পচা",
      sign: "পাতা, কাণ্ড ও ফলে বাদামি গোল দাগ; ডালের আগা শুকিয়ে যায়, মরিচ পচে।",
      trigger: "preventive",
      steps: ["আক্রান্ত অংশ সংগ্রহ করে নষ্ট করুন।", "সুস্থ গাছের বীজ রাখুন ও শোধন করুন।"],
      sprays: [
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২.৫ গ্রাম / লিটার পানি",
          note: "ফুল আসার সময় থেকে, পরে রোগ দেখা দিলে",
          source: CHILLI,
        },
        {
          ingredient: "প্রোপিকোনাজল",
          formulation: "২৫০ ইসি",
          dose: "০.৫ মিলি / লিটার পানি",
          interval: "১০–১২ দিন পর পর ২ বার",
          note: "রোগ দেখা দিলে",
          source: KJ(636),
        },
      ],
      harvestGapDays: 15,
      sources: [CHILLI, KJ(636)],
    },
    {
      id: "chilli-thrips",
      kind: "pest",
      name: "থ্রিপস পোকা",
      sign: "কচি পাতা ও ডগার রস চুষে খায়; পাতা ওপরের দিকে কুঁকড়ে নৌকার মতো হয়।",
      trigger: "on-sight",
      steps: [
        "আক্রান্ত অংশ সরান; শুরুতে শুকনো ছাই ছিটান; জোরে পরিষ্কার পানি স্প্রে করুন।",
        "হলুদ আঠালো ফাঁদ দিন।",
        "প্রতি লিটার পানিতে ১০ গ্রাম তামাকের গুঁড়া + ৫ গ্রাম সাবান + নিম পাতার রস মিশিয়ে স্প্রে করুন।",
      ],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          note: "অনেক পোকা দেখা দিলে",
          source: KJ(638),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(638)],
    },
    {
      id: "chilli-mite",
      kind: "pest",
      name: "মাকড়",
      sign: "কচি পাতা নিচের দিকে কুঁকড়ে যায়, ছোট গাছ বাড়ে না, ফুল ঝরে পড়ে।",
      trigger: "on-sight",
      steps: [
        "একই জমিতে বারবার মরিচ নয়; ছায়াহীন জমি বাছুন; সেচ নিয়ন্ত্রণ করুন।",
        "ডিটারজেন্ট মেশানো পানি বা ১–২% তেলের দ্রবণ স্প্রে করুন।",
        "তোলার সময় আক্রান্ত গাছ থেকে সুস্থ জমিতে কাপড়-শরীরে মাকড় বয়ে নেবেন না।",
      ],
      sprays: [
        {
          ingredient: "স্পাইরোটেট্রামেট",
          formulation: "১৫০ ওডি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          note: "আক্রমণ বেশি হলে",
          source: KJ(637),
        },
        {
          ingredient: "ডায়াফেনথিউরন",
          formulation: "৫০০ এসসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১০ দিন পর পর ২ বার",
          note: "আক্রমণ বেশি হলে",
          source: KJ(637),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(637)],
    },
    {
      id: "chilli-virus",
      kind: "disease",
      name: "ভাইরাসজনিত পাতা কোঁকড়ানো রোগ",
      sign: "পাতা কুঁকড়ে ছোট ও বিকৃত হয়, হলদে-সবুজ ছোপ; জাব পোকা ও সাদা মাছি ছড়ায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে নষ্ট করুন।", "ভাইরাসমুক্ত বীজ-চারা ব্যবহার করুন।"],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          note: "রোগ নয়, বাহক জাব পোকা ও সাদা মাছি দমনের জন্য",
          source: KJ(638),
        },
      ],
      noSprayNote: "ভাইরাসের নিজের কোনো ওষুধ নেই — বাহক পোকা দমন করতে হয়।",
      harvestGapDays: 15,
      sources: [KJ(642)],
    },
  ],
  stages: [
    {
      stageId: "seedbed",
      summary: "শোধিত বীজে বীজতলা; চারা ধসা ঠেকাতে মাটি ভিজিয়ে ছত্রাকনাশক।",
      care: ["বীজ শোধন করুন।", "বীজতলায় পানি জমতে দেবেন না।"],
      watch: ["chilli-damping-off", "chilli-thrips"],
    },
    {
      stageId: "bridge-25",
      summary: "চারা রোপণ ও লেগে যাওয়ার সময়।",
      care: ["ভাইরাস আক্রান্ত চারা লাগাবেন না।", "হলুদ আঠালো ফাঁদ বসান।"],
      watch: ["chilli-thrips", "chilli-virus", "chilli-wilt"],
    },
    {
      stageId: "vegetative",
      summary: "গাছ বাড়ছে; থ্রিপস, মাকড় ও ভাইরাস — পাতা কোঁকড়ানোর প্রধান তিন কারণ।",
      care: ["পাতা উপরে কুঁকড়ালে থ্রিপস, নিচে কুঁকড়ালে মাকড় — চিনে দমন করুন।"],
      watch: ["chilli-thrips", "chilli-mite", "chilli-virus", "chilli-wilt"],
    },
    {
      stageId: "flowering",
      summary: "ফুল ও ফল; ফুল আসার সময় থেকে ফল পচা ও আগা মরার প্রতিরোধমূলক স্প্রে।",
      care: ["স্প্রে করলে ১৫ দিন মরিচ তুলবেন না।"],
      watch: ["chilli-anthracnose", "chilli-mite", "chilli-thrips", "chilli-virus"],
    },
    {
      stageId: "harvest",
      summary: "নিয়মিত তোলা; শেষ ১৫ দিন রাসায়নিক স্প্রে নয়।",
      care: ["পচা ও দাগি মরিচ আলাদা করে নষ্ট করুন।"],
      watch: ["chilli-anthracnose"],
    },
  ],
};

// ── পেঁয়াজ ─────────────────────────────────────────────────────────────────
const ONION_CROP: CropProtection = {
  cropName: "পেঁয়াজ",
  basis: "বারি পেঁয়াজ-৫-এর সুপারিশ ও DAE কৃষকের জানালা",
  threats: [
    {
      id: "onion-damping-off",
      kind: "disease",
      name: "চারার গোড়া পচা ও বীজবাহিত রোগ",
      sign: "বীজতলায় চারার গোড়া পচে চারা নেতিয়ে পড়ে।",
      trigger: "preventive",
      steps: ["উঁচু বীজতলা করুন, অতিরিক্ত পানি বের করে দিন।", "শতকপ্রতি ৭–১০ কেজি ট্রাইকো-কম্পোস্ট দিন।"],
      sprays: [
        {
          ingredient: "ইপ্রোডিয়ন বা কার্বক্সিন + থিরাম",
          dose: "২.৫ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: ONION,
        },
      ],
      sources: [ONION, KJ(610)],
    },
    {
      id: "onion-purple-blotch",
      kind: "disease",
      name: "পার্পল ব্লচ ও কাণ্ড পচা",
      sign: "পাতা ও ফুলের দণ্ডে বেগুনি কেন্দ্রসহ লম্বাটে দাগ; পাতা ভেঙে পড়ে। গরম-আর্দ্র আবহাওয়ায় বাড়ে।",
      trigger: "preventive",
      steps: [
        "আক্রান্ত পাতা ও দণ্ড সরিয়ে পুড়িয়ে ফেলুন।",
        "ঘন করে লাগাবেন না; একই জমিতে বারবার পেঁয়াজ-রসুন নয়।",
        "ছত্রাকনাশক পালা করে দিন; পাতা ও গাছের গোড়া দুটোই ভেজান।",
      ],
      sprays: [
        {
          ingredient: "অ্যাজক্সিস্ট্রোবিন + ডাইফেনোকোনাজল",
          dose: "১ মিলি / লিটার পানি",
          source: KJ(609),
        },
        {
          ingredient: "মেটালাক্সিল + ম্যানকোজেব",
          formulation: "৭২ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১২ দিন পর পর ২ বার",
          source: KJ(609),
        },
        {
          ingredient: "প্রোপিনেব",
          formulation: "৭০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর, পালা করে",
          source: ONION,
        },
        {
          ingredient: "ট্রাইফ্লক্সিস্ট্রোবিন + টেবুকোনাজল",
          formulation: "৭৫ ডব্লিউজি",
          dose: "১ গ্রাম / লিটার পানি",
          interval: "১০ দিন পর পর, পালা করে",
          source: ONION,
        },
      ],
      sources: [ONION, KJ(609)],
    },
    {
      id: "onion-thrips",
      kind: "pest",
      name: "থ্রিপস পোকা",
      sign: "কচি পাতা ও ফুলের দণ্ডে রস চুষে খায়; পাতায় রুপালি সাদা দাগ, আগা শুকিয়ে যায়।",
      trigger: "on-sight",
      steps: [
        "হলুদ আঠালো ফাঁদ দিন; জমি পরিষ্কার রাখুন।",
        "প্রতি লিটার পানিতে ১০ গ্রাম তামাকের গুঁড়া + ৫ গ্রাম সাবান + নিম পাতার রস মিশিয়ে স্প্রে করুন।",
      ],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(615),
        },
      ],
      sources: [KJ(615)],
    },
  ],
  stages: [
    {
      stageId: "seedbed",
      summary: "শোধিত বীজে উঁচু বীজতলা; চারার গোড়া পচা ঠেকান।",
      care: ["বীজ শোধন করুন।", "ট্রাইকো-কম্পোস্ট দিন।"],
      watch: ["onion-damping-off"],
    },
    {
      stageId: "transplanting",
      summary: "সুস্থ চারা রোপণ; ঘন করে লাগাবেন না।",
      care: ["আক্রান্ত চারা বাদ দিন।"],
      watch: ["onion-thrips"],
    },
    {
      stageId: "vegetative",
      summary: "পাতা বাড়ছে; থ্রিপস ও পার্পল ব্লচের প্রধান সময়।",
      care: ["গরম-আর্দ্র আবহাওয়ায় ১০ দিন পর পর পালা করে ছত্রাকনাশক দিন।"],
      watch: ["onion-purple-blotch", "onion-thrips"],
    },
    {
      stageId: "bulbing",
      summary: "কন্দ বাঁধছে; পাতা সুস্থ রাখলেই কন্দ বড় হয়।",
      care: ["পার্পল ব্লচ দেখা দিলে স্প্রে চালিয়ে যান।"],
      watch: ["onion-purple-blotch", "onion-thrips"],
    },
    {
      stageId: "harvest",
      summary: "গলা নরম হয়ে পাতা হেলে পড়লে তোলার সময়। এই সময় স্প্রে নয়।",
      care: ["তোলার পর ছায়ায় ভালোভাবে শুকিয়ে সংরক্ষণ করুন।"],
      watch: [],
    },
  ],
};

// ── শসা ─────────────────────────────────────────────────────────────────────
const CUCUMBER_CROP: CropProtection = {
  cropName: "শসা",
  basis: "DAE কৃষকের জানালা (শসা) ও বারির কুমড়াজাতীয় ফসলের সুপারিশ",
  notes: [
    "শসা ২–৩ দিন পর পর তোলা হয়, অথচ রাসায়নিক স্প্রের পর ১৫ দিন তোলা যায় না। তাই তোলার সময়ে ফাঁদ ও জৈব পদ্ধতিই ভরসা।",
    "বারি শসার আলাদা জাত-পাতা পাওয়া যায়নি; পাউডারি মিলডিউ ও মাছি পোকার মাত্রা বারির কুমড়াজাতীয় ফসলের সুপারিশ থেকে।",
  ],
  threats: [
    {
      id: "cucumber-red-pumpkin-beetle",
      kind: "pest",
      name: "লাল কুমড়া পোকা (রেড পামকিন বিটল)",
      sign: "চারা অবস্থায় পাতা ঝাঁঝরা করে খায়; ফুল ও কচি ফলেও আক্রমণ।",
      trigger: "on-sight",
      steps: [
        "চারা গজানো থেকে ২০–২৫ দিন মশারি দিয়ে ঢেকে রাখুন।",
        "পোকা হাতে ধরে মেরে ফেলুন; জমি পরিষ্কার রাখুন।",
        "কেরোসিন মেশানো ছাই ছিটিয়ে দিন।",
      ],
      sprays: [],
      noSprayNote:
        "সরকারি সূত্রে শসার জন্য কোনো স্প্রে মাত্রা নেই; বারি যে দানাদার ওষুধের কথা বলেছে সেটি অতি বিষাক্ত বলে বাদ।",
      sources: [KJ(852), CUCURBIT],
    },
    {
      id: "cucumber-aphid-whitefly",
      kind: "pest",
      name: "জাব পোকা ও সাদা মাছি",
      sign: "পাতার নিচে রস চুষে খায়; মোজাইক ভাইরাস ছড়ায়।",
      threshold: "জাব পোকা গাছপ্রতি ৫০টির বেশি",
      trigger: "threshold",
      steps: [
        "হলুদ বা সাদা আঠালো ফাঁদ দিন; নিয়মিত জমি দেখুন।",
        "১০ লিটার পানিতে ৫০ গ্রাম সাবান সপ্তাহে ২–৩ বার পাতার নিচে স্প্রে করুন।",
      ],
      sprays: [
        {
          ingredient: "ইমিডাক্লোপ্রিড",
          formulation: "২০ এসএল",
          dose: "০.৫ মিলি / লিটার পানি",
          source: KJ(853),
        },
        {
          ingredient: "ডাইমেথোয়েট",
          formulation: "৪০ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "সাদা মাছিতে শেষ উপায়",
          source: KJ(855),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(853), KJ(855)],
    },
    {
      id: "cucumber-mosaic",
      kind: "disease",
      name: "মোজাইক ভাইরাস",
      sign: "পাতায় হলুদ-সবুজ ছোপ, পাতা কুঁকড়ে যায়, ফল বিকৃত হয়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে ফেলুন।", "বাহক জাব পোকা ও সাদা মাছি দমন করুন।"],
      sprays: [],
      noSprayNote: "ভাইরাসের নিজের কোনো ওষুধ নেই — বাহক পোকা দমনই উপায়।",
      sources: [KJ(854)],
    },
    {
      id: "cucumber-wilt",
      kind: "disease",
      name: "ঢলে পড়া রোগ",
      sign: "গাছ হঠাৎ নেতিয়ে পড়ে।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ তুলে ফেলুন।", "চারা লাগানোর সময় মাদায় কিছু ছাই মেশান।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "১ গ্রাম / লিটার পানি",
          source: KJ(850),
        },
      ],
      sources: [KJ(850), CUCURBIT],
    },
    {
      id: "cucumber-gummy-stem",
      kind: "disease",
      name: "গামি স্টেম ব্লাইট ও পাতার দাগ (টার্গেট স্পট)",
      sign: "পাতায় বাদামি দাগ, কাণ্ড থেকে আঠালো রস বের হয়; পুরনো পাতায় চক্রাকার দাগ।",
      trigger: "on-sight",
      steps: ["আক্রান্ত গাছ ও পাতা সরিয়ে ফেলুন।", "রোগমুক্ত বীজ-চারা ব্যবহার করুন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম + ম্যানকোজেব",
          formulation: "৭২ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭–১০ দিন পর পর ২ বার",
          source: KJ(857),
        },
        {
          ingredient: "ম্যানকোজেব",
          formulation: "৮০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          interval: "৭–১০ দিন পর পর ৩ বার",
          note: "পাতার দাগ (টার্গেট স্পট)",
          source: KJ(858),
        },
      ],
      sources: [KJ(857), KJ(858)],
    },
    {
      id: "cucumber-powdery",
      kind: "disease",
      name: "পাউডারি মিলডিউ",
      sign: "পাতা ও কাণ্ডে সাদা পাউডারের মতো আবরণ।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা ও গাছ সংগ্রহ করে পুড়িয়ে ফেলুন।"],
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
      ],
      sources: [CUCURBIT],
    },
    {
      id: "cucumber-downy",
      kind: "disease",
      name: "ডাউনি মিলডিউ",
      sign: "পাতার ওপরে কোণাকার হলুদ দাগ, নিচে ধূসর-বেগুনি ছত্রাক; বর্ষা-আর্দ্রতায় বাড়ে।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা সরান; মাচায় আলো-বাতাস চলাচল রাখুন; পাতা ভিজিয়ে সেচ নয়।"],
      sprays: [],
      noSprayNote:
        "শসার ডাউনি মিলডিউর জন্য নির্ভরযোগ্য সরকারি মাত্রা পাওয়া যায়নি — উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।",
      sources: [CUCURBIT],
    },
    {
      id: "cucumber-fruit-fly",
      kind: "pest",
      name: "ফলের মাছি পোকা",
      sign: "কচি ফলের নিচের অংশে ডিম পাড়ে; কীড়া ভেতরে খেয়ে ফল পচিয়ে ঝরিয়ে দেয়।",
      trigger: "preventive",
      steps: [
        "প্রথম ফুল আসার সময় ১০ শতকে ৩টি কিউলিওর ফেরোমন ফাঁদ দিন (সাবান-পানির ফাঁদে ১ মিলি কিউলিওর)।",
        "কচি ফল কাগজ বা পলিথিনে ঢেকে দিন।",
        "আক্রান্ত ফল ও ফুল তুলে অন্তত ৩০ সেমি গভীরে পুঁতে ফেলুন।",
        "বিষটোপ: ১০০ গ্রাম থেঁতলানো পাকা মিষ্টি কুমড়া + ০.২৫ গ্রাম কার্বারিল ৮৫ বা আইসোপ্রোকার্ব ৭৫ + ১০০ মিলি পানি; ৩–৪ দিন পর পর বদলান, ১২ মিটার পর পর রাখুন।",
      ],
      sprays: [
        {
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          note: "শুধু আক্রমণ বেশি হলে; ১৫ দিন তোলা যাবে না",
          source: KJ(849),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(849), FRUITFLY],
    },
  ],
  stages: [
    {
      stageId: "sowing",
      summary: "বীজ বপন ও চারা গজানো; লাল কুমড়া পোকা থেকে চারা বাঁচানো জরুরি।",
      care: ["মাদায় কিছু ছাই মেশান।", "চারা মশারি দিয়ে ঢেকে রাখুন।"],
      watch: ["cucumber-red-pumpkin-beetle", "cucumber-wilt"],
    },
    {
      stageId: "vegetative",
      summary: "লতা বাড়ছে, মাচা দিন; শোষক পোকা ও পাতার রোগের দিকে নজর।",
      care: ["আঠালো ফাঁদ দিন।", "প্রথম ফুল দেখা দিলেই মাছি পোকার ফেরোমন ফাঁদ বসান।"],
      watch: [
        "cucumber-red-pumpkin-beetle",
        "cucumber-aphid-whitefly",
        "cucumber-mosaic",
        "cucumber-powdery",
        "cucumber-downy",
        "cucumber-gummy-stem",
        "cucumber-wilt",
      ],
    },
    {
      stageId: "bridge-40",
      summary: "ফুল ও কচি ফল; মাছি পোকার প্রধান সময়।",
      care: ["কচি ফল ঢেকে দিন; বিষটোপ নিয়মিত বদলান।"],
      watch: [
        "cucumber-fruit-fly",
        "cucumber-powdery",
        "cucumber-downy",
        "cucumber-aphid-whitefly",
      ],
    },
    {
      stageId: "harvest",
      summary: "২–৩ দিন পর পর তোলা; রাসায়নিক স্প্রে নয় — ফাঁদ ও জৈব পদ্ধতি।",
      care: ["আক্রান্ত ফল আলাদা করে পুঁতে ফেলুন।"],
      watch: ["cucumber-fruit-fly"],
    },
  ],
};

// ── ফুলকপি ─────────────────────────────────────────────────────────────────
const CAULIFLOWER_CROP: CropProtection = {
  cropName: "ফুলকপি",
  basis: "বারি ফুলকপি-১ (রূপা)-এর সুপারিশ, বারি সমন্বিত বালাই ব্যবস্থাপনা ও DAE কৃষকের জানালা",
  notes: ["বারি: রোপণের ৪৫–৫৫ দিনে ফুল (কার্ড) আসে, ৬০–৭০ দিনে তোলার উপযোগী হয়।"],
  threats: [
    {
      id: "cauli-damping-off",
      kind: "disease",
      name: "চারার গোড়া পচা (ড্যাম্পিং অফ)",
      sign: "চারার গোড়ায় পানিভেজা দাগ, সাদা ছত্রাক; শিকড় পচে চারা নেতিয়ে পড়ে।",
      trigger: "preventive",
      steps: [
        "পরিমিত সেচ ও ভালো নিকাশ; বীজতলায় হেক্টরপ্রতি ২ টন ট্রাইকো-কম্পোস্ট দিন।",
        "একই জমিতে বারবার কপি জাতীয় ফসল নয়; দিনের বেশিরভাগ ছায়া থাকে এমন জমি নয়।",
      ],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          dose: "২–৩ গ্রাম / কেজি বীজ",
          note: "বীজ শোধন — বপনের আগে",
          source: KJ(779),
        },
        {
          ingredient: "ইপ্রোডিয়ন",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি",
          note: "স্প্রে করে মাটি ভিজিয়ে দিন",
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
    {
      id: "cauli-cutworm",
      kind: "pest",
      name: "কাটুই পোকা",
      sign: "রাতে চারা গোড়া থেকে কেটে দেয়।",
      trigger: "on-sight",
      steps: [
        "সকালে কাটা চারার গোড়া খুঁড়ে কীড়া মেরে ফেলুন; রাতে টর্চ দিয়ে ধরুন।",
        "রোপণের এক সপ্তাহের মধ্যে ২০ মিটার পর পর ফেরোমন ফাঁদ দিন।",
        "সেচ দিলে কীড়া উপরে আসে — পাখি বা হাতে ধরা সহজ হয়।",
      ],
      sprays: [
        {
          ingredient: "কার্বারিল ৮৫ ডব্লিউপি বা কার্টাপ ৫০ এসপি (বিষটোপ)",
          dose: "২ গ্রাম / শতক, ৪০০ গ্রাম গম বা ধানের কুঁড়ার সাথে পানি মিশিয়ে",
          note: "সন্ধ্যায় চারার গোড়ায় ছিটিয়ে দিন — স্প্রে নয়",
          source: CAULI,
        },
      ],
      sources: [CAULI, BARI_TECH(317, "কপি জাতীয় ফসলের পাতাখেকো পোকার সমন্বিত দমন")],
    },
    {
      id: "cauli-caterpillar",
      kind: "pest",
      name: "পাতাখেকো লেদা পোকা ও ডায়মন্ড ব্যাক মথ",
      sign: "দলবদ্ধ কীড়া পাতা ঝাঁঝরা করে খায়; বড় হলে ছড়িয়ে পড়ে কপির ভেতরে ঢোকে।",
      trigger: "on-sight",
      steps: [
        "পাতায় ডিম বা দলবদ্ধ কীড়া দেখামাত্র ২–৩ বার হাতে তুলে নষ্ট করুন।",
        "উপকারী পোকা (ট্রাইকোগ্রামা, ব্র্যাকন) সাপ্তাহিক ছাড়ুন; এলাকার সবাই একসাথে দমন করুন।",
        "ফসল তোলার পর অবশিষ্টাংশ পুড়িয়ে ভালো করে চাষ দিন।",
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
          ingredient: "সাইপারমেথ্রিন",
          formulation: "১০ ইসি",
          dose: "১ মিলি / লিটার পানি",
          interval: "১৫ দিন পর পর ২–৩ বার",
          note: "আক্রমণ বেশি হলে",
          source: KJ(778),
        },
      ],
      harvestGapDays: 15,
      sources: [KJ(778), CAULI],
    },
    {
      id: "cauli-aphid",
      kind: "pest",
      name: "জাব পোকা",
      sign: "কচি পাতা ও ডগায় দলবদ্ধ পোকা রস চুষে খায়।",
      trigger: "on-sight",
      steps: [
        "শুরুতে আক্রান্ত পাতায় হাত দিয়ে পিষে মারুন।",
        "নিম বীজের দ্রবণ (১ কেজি আধাভাঙা বীজ ১০ লিটারে ১২ ঘণ্টা) বা সাবান-পানি (১০ লিটারে ২ চা-চামচ) স্প্রে করুন।",
        "লেডিবার্ড বিটল ও সিরফিড মাছির কীড়া রক্ষা করুন।",
      ],
      sprays: [
        {
          ingredient: "ম্যালাথিয়ন",
          formulation: "৫৭ ইসি",
          dose: "২ মিলি / লিটার পানি",
          note: "আক্রমণ বেশি হলে, শুধু আক্রান্ত জায়গায়",
          source: CAULI,
        },
        {
          ingredient: "পিরিমিকার্ব",
          formulation: "৫০ ডিপি",
          dose: "১ গ্রাম / লিটার পানি",
          note: "মৌমাছির জন্য তুলনামূলক নিরাপদ",
          source: CAULI,
        },
      ],
      sources: [CAULI],
    },
    {
      id: "cauli-leaf-spot",
      kind: "disease",
      name: "পাতার দাগ (অল্টারনারিয়া)",
      sign: "পাতায় চক্রাকার বাদামি দাগ; বেশি হলে পাতা শুকিয়ে যায়।",
      trigger: "on-sight",
      steps: ["সুষম সার ও নিয়মিত সেচ দিন; সঠিক দূরত্বে লাগান; শস্য পর্যায় মানুন।"],
      sprays: [
        {
          ingredient: "ইপ্রোডিয়ন",
          formulation: "৫০ ডব্লিউপি",
          dose: "২ গ্রাম / লিটার পানি (২০ গ্রাম ১০ লিটারে)",
          interval: "১০–১২ দিন পর পর",
          source: CAULI,
        },
      ],
      sources: [CAULI],
    },
    {
      id: "cauli-curd-rot",
      kind: "disease",
      name: "কার্ড (ফুল) পচা",
      sign: "কপির ফুলে বাদামি গোল দাগ, পরে বড় হয়ে দ্রুত পচে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত কপি তুলে সরিয়ে ফেলুন।"],
      sprays: [
        {
          ingredient: "কার্বেন্ডাজিম",
          formulation: "৫০ ডব্লিউপি",
          dose: "১ গ্রাম / লিটার পানি",
          note: "স্প্রের পর এক সপ্তাহ কপি তোলা যাবে না",
          source: KJ(780),
        },
      ],
      harvestGapDays: 7,
      sources: [KJ(780)],
    },
    {
      id: "cauli-black-rot",
      kind: "disease",
      name: "কালো পচা (ব্ল্যাক রট)",
      sign: "পাতার কিনারা থেকে ইংরেজি V আকারের হলুদ দাগ, শিরা কালো হয়ে যায়।",
      trigger: "on-sight",
      steps: ["আক্রান্ত পাতা ও গাছ সংগ্রহ করে নষ্ট করুন।", "একই জমিতে বারবার কপি জাতীয় ফসল নয়।"],
      sprays: [],
      noSprayNote:
        "এটি ব্যাকটেরিয়াজনিত রোগ, ছত্রাকনাশকে কাজ হয় না। নির্ভরযোগ্য সরকারি স্প্রে মাত্রা পাওয়া যায়নি — পরিচ্ছন্নতাই প্রধান উপায়।",
      sources: [KJ(781)],
    },
  ],
  stages: [
    {
      stageId: "seedbed",
      summary: "শোধিত বীজে বীজতলা; চারার গোড়া পচা ঠেকান।",
      care: ["বীজ শোধন ও ট্রাইকো-কম্পোস্ট।", "বীজতলায় পানি জমতে দেবেন না।"],
      watch: ["cauli-damping-off"],
    },
    {
      stageId: "transplanting",
      summary: "চারা রোপণ; প্রথম সপ্তাহেই কাটুই পোকার ফেরোমন ফাঁদ দিন।",
      care: ["সকালে কাটা চারা খুঁজে কীড়া মারুন।"],
      watch: ["cauli-cutworm", "cauli-damping-off"],
    },
    {
      stageId: "vegetative",
      summary: "পাতা বাড়ছে; লেদা পোকা, ডায়মন্ড ব্যাক মথ ও জাব পোকার প্রধান সময়।",
      care: ["সপ্তাহে দুবার পাতার নিচে ডিম ও কীড়া খুঁজুন।"],
      watch: ["cauli-caterpillar", "cauli-aphid", "cauli-leaf-spot", "cauli-black-rot"],
    },
    {
      stageId: "curd",
      summary: "ফুল (কার্ড) আসছে; পাতা দিয়ে ফুল ঢেকে রাখলে সাদা থাকে।",
      care: ["স্প্রের আগে তোলার দিন হিসাব করুন।"],
      watch: ["cauli-curd-rot", "cauli-caterpillar", "cauli-leaf-spot", "cauli-black-rot"],
    },
    {
      stageId: "harvest",
      summary: "ফুল আঁটসাঁট ও সাদা থাকতে তুলুন। এই সময় রাসায়নিক স্প্রে নয়।",
      care: ["দেরি করলে ফুল আলগা ও হলদে হয়ে দাম কমে।"],
      watch: [],
    },
  ],
};

export const STAGE_PROTECTION: Record<string, CropProtection> = Object.fromEntries(
  applyExtraThreats([
    BORO,
    AMAN,
    POTATO_CROP,
    BRINJAL_CROP,
    CHILLI_CROP,
    ONION_CROP,
    CUCUMBER_CROP,
    CAULIFLOWER_CROP,
    AUS,
    ...MORE_CROPS,
  ]).map((c) => [c.cropName, c]),
);

export function getStageProtection(cropName: string): CropProtection | null {
  return STAGE_PROTECTION[cropName] ?? null;
}

export function threatById(crop: CropProtection, id: string): Threat | undefined {
  return crop.threats.find((t) => t.id === id);
}

export function stageProtectionFor(
  crop: CropProtection,
  stageId: string,
): StageProtection | undefined {
  return crop.stages.find((s) => s.stageId === stageId);
}
