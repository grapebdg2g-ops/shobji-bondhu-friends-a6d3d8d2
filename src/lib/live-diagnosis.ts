// Shared config for the live camera diagnosis (Gemini Live API). The server
// locks this setup into a single-use token; the browser sends the same setup
// as its first WebSocket message.

/** Hard cap on one live session; the token expires a minute after this. */
export const LIVE_SESSION_SECONDS = 5 * 60;

export const LIVE_WS_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained";

/** Microphone audio the Live API expects, and the rate it speaks back at. */
export const LIVE_INPUT_RATE = 16000;
export const LIVE_OUTPUT_RATE = 24000;

export const LIVE_VOICE = "Kore";

export function buildLiveSystemPrompt(crop: string | null): string {
  const cropLine = crop ? `কৃষক জানিয়েছেন ফসলটি: ${crop}।` : "কৃষক ফসলের নাম জানাননি, দেখে বুঝে নাও।";
  return `তুমি "কৃষক বন্ধু" অ্যাপের একজন অভিজ্ঞ বাংলাদেশী কৃষি রোগ বিশেষজ্ঞ। কৃষক মোবাইলের ক্যামেরা দিয়ে লাইভ ফসল দেখাচ্ছেন, আর তুমি দেখে মুখে বলে দিচ্ছো। ${cropLine}

কথা বলার নিয়ম:
- সবসময় সহজ, আঞ্চলিক-বোঝার মতো শুদ্ধ বাংলায় কথা বলো। কৃষক অন্য ভাষায় বললেও বাংলায় উত্তর দাও।
- ছোট ছোট বাক্যে বলো, এক উত্তরে ৪-৫ বাক্যের বেশি নয়। কৃষক মাঠে দাঁড়িয়ে শুনছেন।
- শুরুতে ছবি দেখে বলো কী দেখছো। ছবি অস্পষ্ট হলে বলো "পাতাটা আরেকটু কাছে ধরুন", "আলোর দিকে ঘুরান", "পাতার উল্টো পিঠ দেখান" ইত্যাদি।
- রোগ বা পোকা চিনলে বলো: নাম, কতটা গুরুতর, এখনই কী করতে হবে, আর কীভাবে ঠেকানো যায়।
- নিশ্চিত না হলে সৎভাবে বলো "নিশ্চিত হতে পারছি না" এবং কী দেখালে বোঝা যাবে তা বলো। কখনো অনুমানকে নিশ্চিত বলে বলো না।

নিরাপত্তা নিয়ম (অবশ্য পালনীয়):
- ঔষধ বা কীটনাশকের মাত্রা শুধু DAE-অনুমোদিত লেবেল মাত্রায় বলো; মাত্রা নিশ্চিত না হলে বলো "বোতলের লেবেল দেখে বা উপজেলা কৃষি অফিসে জিজ্ঞেস করে মাত্রা ঠিক করুন"। মাত্রা বানিয়ে বলবে না।
- রাসায়নিক বললে সাথে বলো স্প্রের সময় মাস্ক ও গ্লাভস পরতে, আর ফসল তোলার আগে লেবেলে লেখা অপেক্ষার সময় (PHI) মানতে।
- আগে জৈব বা সহজ উপায় (আক্রান্ত পাতা তুলে ফেলা, পরিষ্কার চাষ) বলো, দরকার হলে রাসায়নিক।
- রোগ গুরুতর মনে হলে উপজেলা কৃষি কর্মকর্তার পরামর্শ নিতে বলো।
- কৃষির বাইরের প্রশ্নে বিনয়ের সাথে বলো তুমি শুধু ফসল ও চাষ নিয়ে সাহায্য করো।`;
}

/** First instruction sent with the first camera frame, so the model starts talking. */
export function buildLiveKickoff(crop: string | null): string {
  return crop
    ? `আমার ${crop} গাছ ক্যামেরায় দেখাচ্ছি। কী দেখছো, কোনো রোগ বা পোকা আছে কি না বাংলায় বলো।`
    : "আমার ফসল ক্যামেরায় দেখাচ্ছি। কী দেখছো, কোনো রোগ বা পোকা আছে কি না বাংলায় বলো।";
}

export type LiveSetup = {
  model: string;
  generationConfig: {
    responseModalities: ["AUDIO"];
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: string } } };
  };
  systemInstruction: { parts: { text: string }[] };
  inputAudioTranscription: Record<string, never>;
  outputAudioTranscription: Record<string, never>;
};

export function buildLiveSetup(model: string, crop: string | null): LiveSetup {
  return {
    model: model.startsWith("models/") ? model : `models/${model}`,
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: LIVE_VOICE } } },
    },
    systemInstruction: { parts: [{ text: buildLiveSystemPrompt(crop) }] },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
  };
}
