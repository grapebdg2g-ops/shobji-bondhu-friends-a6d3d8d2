import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { StoreSuggestions } from "@/components/store/store-suggestions";
import { recommendationsFromText } from "@/lib/store-tags";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Camera, Loader2, Mic, MicOff, PhoneOff, Send, Video } from "lucide-react";
import { toast } from "sonner";
import { BengaliButton } from "@/components/krishi/bengali-button";
import { cn } from "@/lib/utils";
import { toBn } from "@/lib/bn";
import { AI_CROP_LABELS } from "@/lib/crop-options";
import { startLiveDiagnosis } from "@/lib/voice.functions";
import { LiveDiagnosisSession, type LiveStatus } from "@/lib/live-session";
import { stopSpeech } from "@/lib/speech-player";

type Search = { crop?: string };

export const Route = createFileRoute("/live-diagnosis")({
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s.crop === "string" && s.crop.length <= 50 ? { crop: s.crop } : {},
  component: LiveDiagnosisPage,
  head: () => ({
    meta: [
      { title: "লাইভ রোগ নির্ণয় — কৃষক বন্ধু" },
      {
        name: "description",
        content: "ক্যামেরায় ফসল দেখান, AI দেখে বাংলায় মুখে রোগ ও প্রতিকার বলে দেবে।",
      },
    ],
  }),
});

type Phase = "idle" | "starting" | LiveStatus;

function LiveDiagnosisPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const startFn = useServerFn(startLiveDiagnosis);
  const [crop, setCrop] = useState<string | null>(search.crop ?? null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [aiText, setAiText] = useState("");
  // Every AI turn of this session, so the store card can match what was advised.
  const aiTurns = useRef<string[]>([]);
  const [userText, setUserText] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [typed, setTyped] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<LiveDiagnosisSession | null>(null);

  const releaseCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const end = () => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    releaseCamera();
  };

  // Always release camera, microphone and socket when leaving the page.
  useEffect(() => () => end(), []);

  useEffect(() => {
    if (phase !== "live") return;
    const t = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof WebSocket === "undefined") {
      setError("এই ফোন বা ব্রাউজারে লাইভ ক্যামেরা চলে না। ছবি তুলে রোগ শনাক্ত করুন।");
      setPhase("error");
      return;
    }
    stopSpeech();
    setError(null);
    setAiText("");
    aiTurns.current = [];
    setUserText("");
    setMuted(false);
    setPhase("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
    } catch {
      setError("ক্যামেরা ও মাইক্রোফোনের অনুমতি দিন, তারপর আবার চেষ্টা করুন।");
      setPhase("error");
      return;
    }
    streamRef.current = stream;
    const video = videoRef.current!;
    video.srcObject = stream;
    await video.play().catch(() => undefined);

    const session = new LiveDiagnosisSession(stream, video, crop, {
      onStatus: (status, message) => {
        setPhase(status);
        if (status === "error") {
          setError(message ?? "লাইভ সংযোগে সমস্যা হয়েছে");
          releaseCamera();
        }
        if (status === "ended") releaseCamera();
      },
      onAiText: (t) => {
        setAiText(t);
        if (!t) return;
        const turns = aiTurns.current;
        const last = turns[turns.length - 1];
        if (last && t.startsWith(last)) turns[turns.length - 1] = t;
        else turns.push(t);
      },
      onUserText: setUserText,
      onSpeaking: setSpeaking,
      onWarning: (m) => {
        toast.error(m);
        setMuted(true);
      },
    });
    sessionRef.current = session;
    try {
      const ticket = await startFn({ data: { crop } });
      setSecondsLeft(ticket.maxSeconds);
      await session.start(ticket);
    } catch (e) {
      session.stop();
      sessionRef.current = null;
      releaseCamera();
      const msg = e instanceof Error && /[ঀ-৿]/.test(e.message) ? e.message : null;
      setError(msg ?? "লাইভ সেবা চালু করা যাচ্ছে না, পরে চেষ্টা করুন");
      setPhase("error");
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sessionRef.current?.setMuted(next);
  };

  const sendTyped = () => {
    const q = typed.trim();
    if (!q || !sessionRef.current) return;
    sessionRef.current.sendText(q);
    setUserText(q);
    setTyped("");
  };

  // Spoken advice can't show products mid-call; once it ends, match what the AI said.
  const liveRecs = useMemo(
    () => (phase === "ended" ? recommendationsFromText(aiTurns.current) : []),
    [phase],
  );
  const inCall = phase === "starting" || phase === "connecting" || phase === "live";

  return (
    <main className="min-h-screen bg-background pb-10">
      {!inCall && (
        <header className="sticky top-0 z-10 bg-card/95 backdrop-blur border-b border-border">
          <div className="flex items-center gap-3 px-4 h-14">
            <button
              onClick={() => navigate({ to: "/disease-detection" })}
              className="h-10 w-10 -ml-2 rounded-full flex items-center justify-center active:bg-muted"
              aria-label="ফিরে যান"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-foreground leading-tight">লাইভ রোগ নির্ণয়</h1>
              <p className="text-xs text-muted-foreground">ক্যামেরা ধরুন, AI মুখে বলে দেবে</p>
            </div>
          </div>
        </header>
      )}

      {/* The video element stays mounted so the stream can attach before the call view shows. */}
      <div className={cn(inCall ? "fixed inset-0 z-50 bg-black flex flex-col" : "hidden")}>
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="relative z-10 flex items-center justify-between p-4 text-white">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold",
              phase === "live" ? "bg-red-600" : "bg-black/50",
            )}
          >
            {phase === "live" ? (
              <>
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" /> লাইভ ·{" "}
                {toBn(String(Math.floor(secondsLeft / 60)))}:
                {toBn(String(secondsLeft % 60).padStart(2, "0"))}
              </>
            ) : (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> সংযোগ হচ্ছে...
              </>
            )}
          </span>
          {crop && (
            <span className="rounded-full bg-black/50 px-3 py-1 text-sm font-semibold">{crop}</span>
          )}
        </div>

        <div className="relative z-10 mt-auto space-y-2 p-4">
          {userText && (
            <p className="ml-auto max-w-[85%] rounded-2xl bg-white/85 px-3 py-2 text-sm text-gray-900">
              {userText}
            </p>
          )}
          <div className="min-h-16 rounded-2xl bg-black/65 px-4 py-3 text-white">
            {aiText ? (
              <p className="text-base leading-relaxed">{aiText}</p>
            ) : (
              <p className="text-sm text-white/80">
                {phase === "live"
                  ? speaking
                    ? "AI বলছে..."
                    : "রোগাক্রান্ত পাতা ক্যামেরার কাছে ধরুন। প্রশ্ন থাকলে মুখে বলুন।"
                  : "ক্যামেরা ও AI চালু হচ্ছে..."}
              </p>
            )}
          </div>

          {phase === "live" && (
            <div className="flex gap-2">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendTyped()}
                placeholder="লিখে প্রশ্ন করুন (ঐচ্ছিক)"
                className="h-11 min-w-0 flex-1 rounded-full bg-white/90 px-4 text-sm text-gray-900 outline-none"
              />
              <button
                onClick={sendTyped}
                aria-label="প্রশ্ন পাঠান"
                className="h-11 w-11 shrink-0 rounded-full bg-white/90 text-gray-900 flex items-center justify-center"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-6 pt-2 pb-[env(safe-area-inset-bottom)]">
            <button
              onClick={toggleMute}
              disabled={phase !== "live"}
              aria-label={muted ? "মাইক চালু করুন" : "মাইক বন্ধ করুন"}
              className={cn(
                "h-14 w-14 rounded-full flex items-center justify-center text-white disabled:opacity-50",
                muted ? "bg-white/30" : "bg-white/15 border border-white/40",
              )}
            >
              {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </button>
            <button
              onClick={() => {
                end();
                setPhase("ended");
              }}
              aria-label="লাইভ বন্ধ করুন"
              className="h-16 w-16 rounded-full bg-red-600 flex items-center justify-center text-white"
            >
              <PhoneOff className="h-7 w-7" />
            </button>
          </div>
        </div>
      </div>

      {!inCall && (
        <div className="px-5 pt-6 space-y-6">
          {phase === "ended" && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
              লাইভ সেশন শেষ হয়েছে। দরকার হলে আবার শুরু করুন, অথবা ছবি তুলে বিস্তারিত বিশ্লেষণ ও ইতিহাসে
              সংরক্ষণ করুন।
            </div>
          )}
          {phase === "ended" && liveRecs.length > 0 && (
            <StoreSuggestions recs={liveRecs} surface="live" />
          )}
          {phase === "error" && error && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="relative mx-auto h-44 w-44 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-dashed border-primary/40 animate-pulse" />
            <Video className="h-16 w-16 text-primary" strokeWidth={1.6} />
          </div>

          <div>
            <h2 className="text-base font-bold text-foreground mb-2">কোন ফসল? (ঐচ্ছিক)</h2>
            <div className="flex gap-2 overflow-x-auto pb-2 -mx-5 px-5 scrollbar-none">
              {AI_CROP_LABELS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCrop(crop === c ? null : c)}
                  className={cn(
                    "shrink-0 px-4 h-10 rounded-full border font-semibold text-sm transition active:scale-95",
                    crop === c
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <BengaliButton
            variant="primary"
            fullWidth
            onClick={() => void start()}
            leftIcon={<Video className="h-5 w-5" />}
          >
            লাইভ শুরু করুন
          </BengaliButton>

          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-4">
            <p className="text-sm font-bold text-foreground mb-2">💡 কীভাবে ব্যবহার করবেন</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• রোগাক্রান্ত পাতা, কাণ্ড বা ফল ক্যামেরার কাছে ধরুন</li>
              <li>• AI দেখে বাংলায় মুখে রোগ ও করণীয় বলবে</li>
              <li>• মুখে প্রশ্ন করুন, যেমন "কী স্প্রে করব?"</li>
              <li>• একবারে সর্বোচ্চ ৫ মিনিট; মোবাইল ডেটা খরচ হয়</li>
              <li>• এটি AI পরামর্শ, নিশ্চিত নির্ণয় নয়। ঔষধের মাত্রা লেবেল দেখে ঠিক করুন</li>
            </ul>
          </div>

          <Link
            to="/disease-detection"
            className="flex items-center justify-center gap-2 text-sm font-semibold text-primary"
          >
            <Camera className="h-4 w-4" /> ছবি তুলে বিস্তারিত বিশ্লেষণ করুন
          </Link>
        </div>
      )}
    </main>
  );
}
