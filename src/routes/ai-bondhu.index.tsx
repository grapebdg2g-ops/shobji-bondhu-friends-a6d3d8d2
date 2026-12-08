import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BookOpenText,
  Calculator,
  CalendarRange,
  ChartSpline,
  ChevronRight,
  ClipboardList,
  CloudSunRain,
  History,
  Layers3,
  MessageCircle,
  NotebookPen,
  Recycle,
  ScanEye,
  SendHorizontal,
  ShieldCheck,
  Sprout,
  Store,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { BackButton } from "@/components/krishi/back-button";

type Tool = { to: string; Icon: LucideIcon; title: string; desc: string };
type ToolGroup = {
  title: string;
  /** Classes for the icon tile. */
  tile: string;
  tools: Tool[];
};
type RecentChat = { id: string; title: string; updated_at: string };

/** Ready-made questions that open the chat with the text filled in. */
const PROMPTS = ["ধানের পাতা হলুদ কেন?", "টমেটোর পাতায় দাগ", "আজ কী সার দেব?", "বেগুনের ডগা ছিদ্র"];

/** The AI tools get big cards at the top; everything else is a compact list. */
const AI_TOOLS: Tool[] = [
  {
    to: "/ai-bondhu/disease",
    Icon: ScanEye,
    title: "গাছের ডাক্তার",
    desc: "পাতার ছবি তুলুন, রোগ চিনে প্রতিকার জানুন",
  },
  {
    to: "/ai-bondhu/soil",
    Icon: Layers3,
    title: "মৃত্তিকা বিশ্লেষণ",
    desc: "মাটির অবস্থা বুঝে ঠিক ফসল বেছে নিন",
  },
  {
    to: "/ai-bondhu/calculator",
    Icon: Calculator,
    title: "সার ক্যালকুলেটর",
    desc: "জমির মাপ দিন, কত কেজি সার লাগবে দেখুন",
  },
  {
    to: "/price-prediction",
    Icon: ChartSpline,
    title: "দামের পূর্বাভাস",
    desc: "সামনের দিনে দাম বাড়বে না কমবে জানুন",
  },
];

export const Route = createFileRoute("/ai-bondhu/")({
  component: AiBondhuHub,
  head: () => ({
    meta: [
      { title: "AI কৃষি সমাধান ও সব টুল — কৃষক বন্ধু" },
      {
        name: "description",
        content:
          "মৃত্তিকা বিশ্লেষণ, ফসল পরিকল্পনা, বাজারদর, দামের পূর্বাভাস, রোগ শনাক্ত ও কৃষি গাইড এক জায়গায়।",
      },
      { property: "og:title", content: "AI কৃষি সমাধান ও সব টুল — কৃষক বন্ধু" },
      {
        property: "og:description",
        content:
          "মৃত্তিকা বিশ্লেষণ, ফসল পরিকল্পনা, বাজারদর, দামের পূর্বাভাস, রোগ শনাক্ত ও কৃষি গাইড এক জায়গায়।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TOOL_GROUPS: ToolGroup[] = [
  {
    title: "ফসল ও পরিকল্পনা",
    tile: "bg-primary/10 text-primary",
    tools: [
      {
        to: "/crop-planner",
        Icon: ClipboardList,
        title: "ফসল পরিকল্পনা",
        desc: "আপনার জমির জন্য পুরো মৌসুমের কাজের তালিকা",
      },
      {
        to: "/crop-guide",
        Icon: Sprout,
        title: "ফসল পরামর্শ",
        desc: "প্রতিটি ধাপে কী করবেন, সহজ ভাষায়",
      },
      {
        to: "/crop-diary",
        Icon: NotebookPen,
        title: "ফসল ডায়েরি",
        desc: "খরচ, কাজ আর ফলনের হিসাব এক জায়গায়",
      },
      {
        to: "/ai-bondhu/calendar",
        Icon: CalendarRange,
        title: "চাষের ক্যালেন্ডার",
        desc: "কোন মাসে কোন ফসল বুনবেন দেখে নিন",
      },
      {
        to: "/vegetable-guide",
        Icon: BookOpenText,
        title: "সবজি চাষের গাইড",
        desc: "জনপ্রিয় সবজির পূর্ণ চাষ পদ্ধতি",
      },
    ],
  },
  {
    title: "বাজার ও সহায়তা",
    tile: "bg-amber-100 text-amber-700",
    tools: [
      { to: "/prices", Icon: Store, title: "বাজার দর", desc: "আজকের পাইকারি ও খুচরা দাম" },
      {
        to: "/exchange",
        Icon: ArrowLeftRight,
        title: "বিনিময়",
        desc: "ফসল, বীজ ও যন্ত্র কেনাবেচা-বদল",
      },
      {
        to: "/weather",
        Icon: CloudSunRain,
        title: "আবহাওয়া",
        desc: "বৃষ্টি-ঝড়ের আগাম খবর, কাজের পরিকল্পনা",
      },
      {
        to: "/ai-bondhu/pesticide",
        Icon: ShieldCheck,
        title: "কীটনাশক গাইড",
        desc: "সঠিক ওষুধ, সঠিক মাত্রা, নিরাপদ ব্যবহার",
      },
      {
        to: "/organic-fertilizer",
        Icon: Recycle,
        title: "জৈব কর্নার",
        desc: "ঘরেই জৈব সার ও বালাইনাশক তৈরি",
      },
    ],
  },
];

function bnRelative(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  const bn = (n: number) => n.toLocaleString("bn-BD");
  if (mins < 60) return `${bn(Math.max(1, mins))} মিনিট আগে`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${bn(hours)} ঘণ্টা আগে`;
  return `${bn(Math.round(hours / 24))} দিন আগে`;
}

function AiBondhuHub() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [question, setQuestion] = useState("");
  const [recent, setRecent] = useState<RecentChat[]>([]);

  useEffect(() => {
    if (!user) {
      setRecent([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("chat_sessions" as never)
        .select("id, title, updated_at")
        .eq("is_saved", true)
        .order("updated_at", { ascending: false })
        .limit(3);
      if (!cancelled && !error && data) setRecent(data as unknown as RecentChat[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const ask = (text: string) => {
    const q = text.trim();
    navigate({ to: "/ai-bondhu/chat", search: q ? { q } : {} });
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(question);
  };

  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-6 pt-6 sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3 text-white">
            <BackButton to="/dashboard" label="হোমে ফিরে যান" />
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">AI বন্ধু</h1>
              <p className="text-xs text-white/80">রোগ, সার, মাটি বা দাম নিয়ে বাংলায় প্রশ্ন করুন</p>
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="mt-5 flex h-12 items-center gap-2 rounded-2xl bg-white pl-4 pr-1.5 shadow-lg shadow-black/10 ring-1 ring-black/5 focus-within:ring-2 focus-within:ring-white/70"
          >
            <MessageCircle className="h-5 w-5 shrink-0 text-primary" />
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="AI-কে প্রশ্ন করুন…"
              aria-label="AI-কে প্রশ্ন করুন"
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="প্রশ্ন পাঠান"
              data-guest-allow
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition active:scale-95"
            >
              <SendHorizontal className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                data-guest-allow
                onClick={() => ask(prompt)}
                className="shrink-0 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25 active:scale-95"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-7 px-4 pt-6 sm:px-6">
        {recent.length > 0 && (
          <section aria-label="আগের প্রশ্ন">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-base font-bold text-foreground">আগের প্রশ্ন</h2>
              <Link to="/ai-bondhu/chat" className="text-xs font-semibold text-primary">
                সব চ্যাট
              </Link>
            </div>
            <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--shadow-card)]">
              {recent.map((c) => (
                <Link
                  key={c.id}
                  to="/ai-bondhu/chat/$sessionId"
                  params={{ sessionId: c.id }}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/50"
                >
                  <History className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {c.title}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {bnRelative(c.updated_at)}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section aria-label="AI টুল">
          <h2 className="mb-3 px-1 text-base font-bold text-foreground">AI টুল</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {AI_TOOLS.map((tool) => (
              <Link
                key={tool.to}
                to={tool.to}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 text-card-foreground shadow-[var(--shadow-card)] transition hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
                  <tool.Icon className="size-[22px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0">
                  <span className="block break-words text-sm font-bold leading-snug">
                    {tool.title}
                  </span>
                  <span className="mt-1 block break-words text-xs leading-relaxed text-muted-foreground">
                    {tool.desc}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {TOOL_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <h2 className="mb-2 px-1 text-base font-bold text-foreground">{group.title}</h2>
            <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--shadow-card)] md:grid md:grid-cols-2 md:divide-y-0">
              {group.tools.map((tool) => (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:border-b md:border-border/70 md:last:border-b-0 md:odd:last:col-span-2"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${group.tile}`}
                  >
                    <tool.Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {tool.title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{tool.desc}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
