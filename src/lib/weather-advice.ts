// Farm-work advice from the forecast (pure; safe on client and server).
//
// Every rule is taken from a published source, named in WEATHER_ADVICE_SOURCES:
// - BAMIS agromet bulletins (DAE/BMD): spray only on clear days with no rain
//   forecast, apply after a rain spell, don't irrigate before rain, protect
//   boro seedbeds and young plants from cold and fog, prop banana/papaya
//   against gusty wind, keep cattle safe in storms, shade/water in heat.
// - Ministry of Agriculture / DAE cold advice: keep 3–5 cm water in boro
//   seedbeds, cover with clear polythene at night, shake off dew; DAE warns
//   below 13 °C seedbed leaves can turn yellow.
// - BMD heat wave scale: a mild heat wave starts at 36 °C.
// - BAMIS rain categories: 44 mm/day and above is heavy rain.
// - Spray wind limit (international): University of Minnesota Extension says
//   spray below 10 mph (about 16 km/h).
// No doses or chemical names here: those stay in the crop protection guide.
import type { DailyPoint, Forecast } from "./weather-types";

export type AdviceLevel = "good" | "caution" | "danger";
export type DayAdvice = { level: AdviceLevel; title: string; tips: string[] };

/** Thresholds, so tests and the UI agree on the numbers. */
export const ADVICE_LIMITS = {
  coldMinC: 13,
  heatMaxC: 36,
  heavyRainMm: 44,
  rainLikelyPct: 70,
  rainPossiblePct: 40,
  sprayMaxWindKmh: 15,
  sprayDryPct: 30,
} as const;

const isStorm = (code: number) => code >= 95;
const isRainCode = (code: number) => (code >= 61 && code <= 67) || (code >= 80 && code <= 82);
const isFog = (code: number) => code >= 45 && code <= 48;

/** One day's main advice, most serious condition first. */
export function dailyAdvice(d: DailyPoint): DayAdvice {
  const L = ADVICE_LIMITS;
  if (isStorm(d.weather_code)) {
    return {
      level: "danger",
      title: "বজ্রঝড় হতে পারে: মাঠে যাবেন না",
      tips: [
        "গবাদিপশু নিরাপদ ঘরে রাখুন",
        "কলা-পেঁপে গাছে খুঁটি দিন",
        "পাকা ফসল আগেই তুলে শুকনো জায়গায় রাখুন",
      ],
    };
  }
  if (d.precipitation_sum >= L.heavyRainMm) {
    return {
      level: "danger",
      title: "ভারী বৃষ্টি হতে পারে",
      tips: [
        "পাকা ফসল কেটে শুকনো জায়গায় রাখুন",
        "জমির নালা খোলা রাখুন যাতে পানি জমে না",
        "কীটনাশক, সার বা সেচ দেবেন না",
      ],
    };
  }
  if (d.precipitation_probability_max >= L.rainLikelyPct || isRainCode(d.weather_code)) {
    return {
      level: "caution",
      title: "বৃষ্টি হতে পারে: স্প্রে ও সার দেবেন না",
      tips: ["বৃষ্টি থামার পরে পরিষ্কার দিনে স্প্রে করুন", "সেচ দেবেন না", "জমির পানি বের হওয়ার পথ খোলা রাখুন"],
    };
  }
  if (d.temp_min <= L.coldMinC) {
    return {
      level: "caution",
      title: "ঠান্ডা রাত: বীজতলা ও চারা ঢেকে রাখুন",
      tips: [
        "বোরো বীজতলা রাতে স্বচ্ছ পলিথিনে ঢাকুন, সকালে খুলে দিন",
        "বীজতলায় ৩–৫ সেমি পানি রাখুন, সকালে পানি বদলান",
        "চারার শিশির ঝরিয়ে দিন; ছোট সবজি চারা ঠান্ডা থেকে বাঁচান",
      ],
    };
  }
  if (isFog(d.weather_code)) {
    return {
      level: "caution",
      title: "কুয়াশা: রোগের দিকে নজর রাখুন",
      tips: [
        "আলু ও টমেটোতে লেট ব্লাইট, গমে ব্লাস্টের লক্ষণ খুঁজুন",
        "বোরো বীজতলা রাতে পলিথিনে ঢাকুন",
      ],
    };
  }
  if (d.temp_max >= L.heatMaxC) {
    return {
      level: "caution",
      title: "গরম দিন: সকালে বা বিকেলে কাজ করুন",
      tips: [
        "সেচ সকালে বা বিকেলে দিন",
        "দুপুরে মাঠের কাজ ও গরু চরানো এড়িয়ে চলুন, পশু ছায়ায় রাখুন",
        "সবজিতে রস-চোষা পোকা বাড়তে পারে, পাতার নিচে দেখুন",
      ],
    };
  }
  if (d.precipitation_probability_max >= L.rainPossiblePct) {
    return {
      level: "caution",
      title: "হালকা বৃষ্টি হতে পারে",
      tips: ["স্প্রে করলে সকালে করুন, মেঘ জমলে বাদ দিন"],
    };
  }
  return {
    level: "good",
    title: "পরিষ্কার দিন: মাঠের কাজের ভালো সময়",
    tips: ["স্প্রে, সার দেওয়া ও ফসল তোলার উপযুক্ত দিন"],
  };
}

export type SprayCheck = { ok: boolean; reason: string };

/** Can the farmer spray in the next few hours? Uses wind now and rain chance in the next 6 hours. */
export function sprayNow(f: Forecast): SprayCheck {
  const L = ADVICE_LIMITS;
  const next6 = f.hourly.slice(0, 6);
  const maxRain = Math.max(f.current.precipitation_prob, ...next6.map((h) => h.precipitation_probability));
  const stormy = [f.current.weather_code, ...next6.map((h) => h.weather_code)].some(isStorm);
  if (stormy) return { ok: false, reason: "বজ্রঝড়ের সম্ভাবনা আছে" };
  if (maxRain > L.sprayDryPct) return { ok: false, reason: "আগামী ৬ ঘণ্টায় বৃষ্টি হতে পারে, ওষুধ ধুয়ে যাবে" };
  if (f.current.wind_speed > L.sprayMaxWindKmh) return { ok: false, reason: "বাতাস বেশি, ওষুধ উড়ে অন্য দিকে যাবে" };
  return { ok: true, reason: "বাতাস কম আর আগামী ৬ ঘণ্টায় বৃষ্টির সম্ভাবনা কম" };
}

export const WEATHER_ADVICE_SOURCES =
  "সূত্র: BAMIS কৃষি-আবহাওয়া বুলেটিন (DAE ও আবহাওয়া অধিদপ্তর), কৃষি মন্ত্রণালয়ের শীতকালীন নির্দেশনা; স্প্রের বাতাসের সীমা: University of Minnesota Extension (আন্তর্জাতিক সূত্র)।";
