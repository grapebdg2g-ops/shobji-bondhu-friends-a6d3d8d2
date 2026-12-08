import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BookOpenText,
  BotMessageSquare,
  Calculator,
  CalendarRange,
  ChartSpline,
  ClipboardList,
  CloudSunRain,
  Layers3,
  NotebookPen,
  Recycle,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Sprout,
  Store,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Tool = { to: string; Icon: LucideIcon; title: string; desc: string };
type ToolGroup = {
  title: string;
  subtitle: string;
  /** Gradient for the icon tile. */
  tile: string;
  /** Soft glow behind the card on hover. */
  glow: string;
  tools: Tool[];
};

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
    title: "AI কৃষি সমাধান",
    subtitle: "ছবি, প্রশ্ন বা মাটির তথ্য দিন — AI মুহূর্তেই পরামর্শ দেবে",
    tile: "from-primary to-accent",
    glow: "hover:shadow-primary/15",
    tools: [
      {
        to: "/ai-bondhu/disease",
        Icon: ScanEye,
        title: "গাছের ডাক্তার",
        desc: "পাতার ছবি তুলুন, রোগ চিনে প্রতিকার জানুন",
      },
      {
        to: "/ai-bondhu/chat",
        Icon: BotMessageSquare,
        title: "বলো বন্ধু",
        desc: "চাষের যেকোনো প্রশ্ন বাংলায় জিজ্ঞেস করুন",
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
    ],
  },
  {
    title: "ফসল ও পরিকল্পনা",
    subtitle: "বীজ বোনা থেকে ফসল তোলা পর্যন্ত ধাপে ধাপে সাথে আছি",
    tile: "from-chart-2 to-primary",
    glow: "hover:shadow-chart-2/15",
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
    title: "বাজার ও কৃষি সহায়তা",
    subtitle: "দাম, আবহাওয়া আর নিরাপদ চাষের দরকারি তথ্য",
    tile: "from-chart-5 to-chart-1",
    glow: "hover:shadow-chart-1/15",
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

function AiBondhuHub() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-secondary/60 via-background to-background pb-10 md:mx-auto md:max-w-[560px]">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-primary via-primary to-accent px-5 pb-8 pt-8 text-primary-foreground shadow-lg shadow-primary/20">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary-foreground/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-accent/40 blur-3xl"
        />
        <div className="relative">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="rounded-full bg-primary-foreground/15 backdrop-blur hover:bg-primary-foreground/25 hover:text-primary-foreground"
          >
            <Link to="/dashboard" aria-label="হোমে ফিরে যান">
              <ArrowLeft />
            </Link>
          </Button>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="size-3.5" />
            AI চালিত কৃষি সহকারী
          </span>
          <h1 className="mt-3 text-[1.7rem] font-bold leading-tight">AI কৃষি সমাধান</h1>
          <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-primary-foreground/85">
            রোগ চেনা থেকে সার হিসাব, ফসলের পরিকল্পনা থেকে বাজারদর — আপনার খেতের সব দরকারি টুল
            এক জায়গায়, সহজ বাংলায়।
          </p>
        </div>
      </header>

      <div className="space-y-8 px-4 pt-6">
        {TOOL_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <div className="mb-3 px-1">
              <h2 className="text-base font-bold text-foreground">{group.title}</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {group.subtitle}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {group.tools.map((tool, i) => {
                // An odd last card spans the full row so the grid never ends with a gap.
                const wide = i === group.tools.length - 1 && group.tools.length % 2 === 1;
                return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className={`group relative flex min-w-0 gap-3 ${wide ? "col-span-2 flex-row items-center" : "min-h-[148px] flex-col"} rounded-2xl border border-border/70 bg-card/90 p-4 text-card-foreground shadow-sm backdrop-blur transition duration-200 hover:border-primary/30 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] motion-safe:hover:-translate-y-0.5 ${group.glow}`}
                >
                  <span className={wide ? "contents" : "flex items-start justify-between"}>
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ring-1 ring-white/30 ${group.tile}`}
                    >
                      <tool.Icon className="size-[22px]" strokeWidth={1.9} />
                    </span>
                    <ArrowUpRight className={`size-4 text-muted-foreground/60 transition group-hover:text-primary motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 ${wide ? "order-last ml-auto shrink-0" : ""}`} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold leading-snug">
                      {tool.title}
                    </span>
                    <span className="mt-1 block break-words text-xs leading-relaxed text-muted-foreground">
                      {tool.desc}
                    </span>
                  </span>
                </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
