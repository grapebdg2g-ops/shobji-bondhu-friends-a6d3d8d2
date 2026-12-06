// Pure helpers that turn app text (AI answers, guides, disease results) into
// short, speakable Bangla chunks. Shared by the read-aloud button and tests.

/** Longest chunk sent to the speech model in one request. */
export const MAX_SPEECH_CHUNK = 400;
/** Longest total text one read-aloud press will speak. */
export const MAX_SPEECH_TEXT = 4000;

/** Strip markdown, links, emoji and table pipes so the voice reads only words. */
export function toSpeakableText(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+•]\s+/gm, "")
    .replace(/^\s*\|?[\s:-]+\|[\s|:-]*$/gm, " ")
    .replace(/[|*_`~>#]/g, " ")
    .replace(/\p{Extended_Pictographic}|️|‍/gu, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()
    .slice(0, MAX_SPEECH_TEXT);
}

/**
 * Split text at sentence ends (দাঁড়ি, ?, !, newline) into chunks no longer than
 * `max`, so playback can start after the first chunk and each request stays small.
 */
export function splitForSpeech(text: string, max = MAX_SPEECH_CHUNK): string[] {
  const sentences = text
    .split(/(?<=[।?!.\n])\s*/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  const push = () => {
    if (current) chunks.push(current);
    current = "";
  };
  for (const sentence of sentences) {
    if (sentence.length > max) {
      push();
      // A single very long sentence: cut at the last space before the limit.
      let rest = sentence;
      while (rest.length > max) {
        const cut = rest.lastIndexOf(" ", max);
        const at = cut > max / 2 ? cut : max;
        chunks.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      current = rest;
      continue;
    }
    if ((current ? current.length + 1 : 0) + sentence.length > max) push();
    current = current ? `${current} ${sentence}` : sentence;
  }
  push();
  return chunks;
}
