import { useEffect, useRef, useSyncExternalStore } from "react";
import { Loader2, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getServerSpeechState,
  getSpeechState,
  stopSpeech,
  subscribeSpeech,
  toggleSpeech,
} from "@/lib/speech-player";

/**
 * "শুনুন" button: reads the given text aloud in Bangla. Pressing it while it
 * plays stops it. `id` must be unique per piece of text on the page.
 */
export function SpeakButton({
  id,
  text,
  label = "শুনুন",
  compact = false,
  className,
}: {
  id: string;
  text: string;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const speech = useSyncExternalStore(subscribeSpeech, getSpeechState, getServerSpeechState);
  const active = speech.id === id ? speech.status : "idle";

  // Leaving the page (or the text disappearing) stops its reading.
  const idRef = useRef(id);
  idRef.current = id;
  useEffect(
    () => () => {
      if (getSpeechState().id === idRef.current) stopSpeech();
    },
    [],
  );

  const onClick = () => {
    toggleSpeech(id, text).catch((e: Error) => toast.error(e.message));
  };

  const icon =
    active === "loading" ? (
      <Loader2 className="h-4 w-4 animate-spin" />
    ) : active === "playing" ? (
      <Square className="h-3.5 w-3.5 fill-current" />
    ) : (
      <Volume2 className="h-4 w-4" />
    );
  const text_ = active === "playing" ? "থামান" : active === "loading" ? "লোড হচ্ছে" : label;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active === "playing" ? "পড়া থামান" : "বাংলায় পড়ে শোনান"}
      aria-pressed={active !== "idle"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold transition active:scale-95",
        active !== "idle"
          ? "border-primary bg-primary text-primary-foreground"
          : "border-primary/30 bg-primary/5 text-primary",
        compact ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm",
        className,
      )}
    >
      {icon}
      {!compact || active !== "idle" ? <span>{text_}</span> : null}
    </button>
  );
}
