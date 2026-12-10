import { useState, type FormEvent } from "react";
import { StoreSearchHint } from "@/components/store/store-suggestions";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUp, Loader2, Mic, Search, Square, Video } from "lucide-react";
import { useVoiceInput } from "@/hooks/use-voice-input";

/**
 * Home hero AI bar: type or speak a question and land on AI chat with it already
 * sent; the video button opens the live camera diagnosis.
 */
export function HomeAiSearch({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  const ask = (q: string) => {
    const question = q.trim().slice(0, 300);
    if (!question) return;
    navigate({ to: "/ai-bondhu/chat", search: { q: question, send: true } });
  };

  // A spoken question goes straight to the chat: farmers who speak usually don't want to type.
  const voice = useVoiceInput((spoken) => ask(text ? `${text} ${spoken}` : spoken));
  const busy = voice.recording || voice.transcribing;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  const iconBtn =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50";

  return (
    <div className={className}>
      <form
        onSubmit={onSubmit}
        role="search"
        className={`flex h-12 w-full items-center gap-2 rounded-2xl bg-white pl-4 pr-1.5 shadow-lg shadow-black/10 ring-1 ring-black/5 transition focus-within:shadow-xl focus-within:ring-2 focus-within:ring-white/70`}
      >
        <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            voice.recording
              ? "শুনছি… শেষ হলে ■ চাপুন"
              : voice.transcribing
                ? "লেখায় রূপান্তর হচ্ছে…"
                : "ফসল, রোগ বা সার নিয়ে AI-কে প্রশ্ন করুন…"
          }
          aria-label="AI-কে প্রশ্ন করুন"
          enterKeyHint="search"
          maxLength={300}
          disabled={busy}
          className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500 disabled:opacity-80"
        />
        {text.trim() && !busy ? (
          <button
            type="submit"
            className={`${iconBtn} bg-primary text-primary-foreground hover:bg-primary/90`}
            aria-label="AI-কে জিজ্ঞেস করুন"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={voice.recording ? voice.stop : voice.start}
              disabled={voice.transcribing}
              className={`${iconBtn} ${
                voice.recording
                  ? "animate-pulse bg-red-500 text-white"
                  : "bg-primary/10 text-primary hover:bg-primary/15"
              }`}
              aria-label={voice.recording ? "রেকর্ডিং থামান" : "বলে প্রশ্ন করুন"}
              title={voice.recording ? "রেকর্ডিং থামান" : "বলে প্রশ্ন করুন"}
            >
              {voice.transcribing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : voice.recording ? (
                <Square className="h-3.5 w-3.5" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
            {!busy && (
              <button
                type="button"
                onClick={() => navigate({ to: "/live-diagnosis" })}
                className={`${iconBtn} bg-primary text-primary-foreground hover:bg-primary/90`}
                aria-label="ভিডিও AI: ক্যামেরায় ফসল দেখান"
                title="ভিডিও AI: ক্যামেরায় ফসল দেখান"
              >
                <Video className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </form>
      {text.trim().length >= 3 && !busy && <StoreSearchHint text={text} />}
      <p className="mt-2 flex items-center gap-1.5 px-1 text-xs text-white/75">
        <Mic className="h-3.5 w-3.5" aria-hidden /> বলে প্রশ্ন করুন
        <span aria-hidden>·</span>
        <Video className="h-3.5 w-3.5" aria-hidden /> ক্যামেরায় ফসল দেখান
      </p>
    </div>
  );
}
