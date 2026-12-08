import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  MapPin,
  Menu,
  ChevronRight,
  Stethoscope,
  MessageSquareText,
  CalendarDays,
  Leaf,
  FlaskConical,
  ShoppingBasket,
  Bug,
  Sprout,
  Camera,
  MessageCircle,
  Sparkles,
  CircleCheck,
  CloudRain,
  Activity,
  Recycle,
  Carrot,
  TrendingUp,
  ArrowLeftRight,
  UserCheck,
  UserPlus,
  X,
  Landmark,
  Store,
  Newspaper,
  Search,
  Mic,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { useNotifications } from "@/hooks/use-notifications";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { useUser } from "@/contexts/user-context";
import { NotificationPrompt } from "@/components/krishi/notification-prompt";
import { WeatherAlertBanner } from "@/components/krishi/weather-alert-banner";
import { DashboardWeatherWidget } from "@/components/krishi/dashboard-weather-widget";
import { useSidebar } from "@/components/krishi/app-sidebar";
const CreatePostSheet = lazy(() =>
  import("@/components/krishi/create-post-sheet").then((m) => ({ default: m.CreatePostSheet })),
);
import { CommentsSection } from "@/components/krishi/comments-section";
import { PostSocialActions } from "@/components/krishi/post-social-actions";
import { PostPhotoViewer } from "@/components/krishi/post-photo-viewer";
const CropAdvisoryWidget = lazy(() =>
  import("@/components/krishi/crop-advisory-widget").then((m) => ({
    default: m.CropAdvisoryWidget,
  })),
);
import { useMutedIds, NO_MUTED_IDS } from "@/hooks/use-muted-users";
import { supabase } from "@/integrations/supabase/client";
import type { Post } from "@/hooks/use-feed";
import { readSavedPostIds, writeSavedPostIds } from "@/lib/saved-posts";
import { usePostReactions } from "@/hooks/use-post-reactions";
import { useAuthorAvatars } from "@/hooks/use-author-avatars";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NewsLinkPreview } from "@/components/krishi/news-link-preview";
import { newsPostPreview } from "@/lib/news-preview";
import { realtimeTopic } from "@/lib/realtime-topic";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [
    { title: "হোম — কৃষক বন্ধু" },
    { name: "description", content: "আপনার এলাকার আবহাওয়া, আজকের বাজারদর ও কৃষি পরামর্শ দেখুন কৃষক বন্ধুর হোমে।" },
    { property: "og:title", content: "হোম — কৃষক বন্ধু" },
    { property: "og:description", content: "আপনার এলাকার আবহাওয়া, আজকের বাজারদর ও কৃষি পরামর্শ একসাথে।" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function Dashboard() {
  const navigate = useNavigate();
  const { user, loading } = useUser();
  const { unreadCount, items: notifItems, markRead } = useNotifications(user?.id ?? null);
  const push = usePushNotifications();
  const friendNotifs = notifItems.filter(
    (n) => !n.is_read && (n.type === "friend_added" || n.type === "connection_request"),
  );
  const { setCollapsed } = useSidebar();
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) return; // guests may browse; actions redirect to login
    // First login after sign-up: show the profile completion flow once.
    let cancelled = false;
    supabase
      .from("profile_details")
      .select("onboarding_completed_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled || error) return;
        if (!data?.onboarding_completed_at) navigate({ to: "/onboarding", replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [loading, user, navigate]);

  return (
    <main className="min-h-screen w-full bg-[#F6FBF7] md:mx-auto md:max-w-[760px]">
      {push.supported && (
        <NotificationPrompt
          status={push.status}
          busy={push.busy}
          enable={push.enable}
          loggedIn={!!user}
        />
      )}
      {/* SECTION 1 — Dynamic Hero */}
      <header
        className="relative overflow-hidden rounded-b-[28px] px-4 pt-5 pb-14 sm:px-6 sm:pt-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="home-float pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#74C69D]/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-40 w-40 rounded-full bg-[#F4A261]/15 blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                data-guest-allow
                onClick={() => setCollapsed(false)}
                aria-label="মেনু খুলুন"
                className="home-pressable flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20"
              >
                <Menu className="h-5 w-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={async () => {
                  if (user && push.supported && push.status === "disabled") {
                    const ok = await push.enable();
                    if (ok) toast.success("সব বিজ্ঞপ্তি চালু হয়েছে");
                  } else if (push.status === "denied") {
                    toast.error("ব্রাউজারের সাইট সেটিংস থেকে বিজ্ঞপ্তির অনুমতি দিন");
                  }
                  navigate({ to: "/notifications" });
                }}
                aria-label="বিজ্ঞপ্তি"
                className="home-pressable relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur-md"
              >
                <Bell className="h-5 w-5 text-white" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#F4A261] px-1 text-[10px] font-extrabold text-[#123B2A] ring-2 ring-[#2D6A4F]">
                    {unreadCount > 9 ? "৯+" : unreadCount}
                  </span>
                )}
              </button>
            </div>
            <div className="inline-flex min-w-0 max-w-[62%] items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-white/95 ring-1 ring-white/20 backdrop-blur-md sm:max-w-none">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate text-xs font-bold">{user?.district ?? "আপনার এলাকা"}</span>
            </div>
          </div>
          <div className="mt-6 max-w-xl">
            <p className="text-sm font-medium text-white/80">
              {greeting()}, {user?.name || "কৃষক"}
            </p>
            <h1 className="home-rise-in mt-1 text-2xl font-extrabold leading-snug tracking-tight text-white sm:text-3xl">
              আজ কীভাবে সাহায্য করতে পারি?
            </h1>
            <button
              type="button"
              onClick={() => navigate({ to: "/ai-bondhu/chat" })}
              className="home-rise-in-2 mt-4 flex h-12 w-full items-center gap-3 rounded-2xl bg-white px-4 text-left shadow-lg shadow-black/10 ring-1 ring-black/5 transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <Search className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate text-sm text-gray-500">
                ফসল, রোগ বা সার নিয়ে AI-কে প্রশ্ন করুন…
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Mic className="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="relative -mt-8 space-y-3 px-4 sm:px-6">
        {friendNotifs.length > 0 && (
          <div className="space-y-2">
            {friendNotifs.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-card)]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {n.type === "friend_added" ? (
                    <UserCheck className="h-5 w-5" />
                  ) : (
                    <UserPlus className="h-5 w-5" />
                  )}
                </div>
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => {
                    void markRead(n.id);
                    if (n.type === "friend_added" && n.ref_id)
                      navigate({ to: "/u/$userId", params: { userId: n.ref_id } });
                    else navigate({ to: "/connections" });
                  }}
                >
                  <p className="text-sm font-extrabold text-foreground">{n.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{n.body}</p>
                </button>
                <button
                  type="button"
                  aria-label="বন্ধ করুন"
                  onClick={() => void markRead(n.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <WeatherAlertBanner district={user?.district} />
        {/* SECTION 2 — Weather */}
        <DashboardWeatherWidget district={user?.district} upazila={user?.upazila} />
      </div>

      <TodayBrief onCreatePost={() => setCreateOpen(true)} />

      {/* Crop Advisory urgent tasks */}
      <Suspense fallback={null}>
        <CropAdvisoryWidget />
      </Suspense>

      {/* SECTION 3 — AI কৃষি সমাধান */}
      <AiSolutionsSection />

      {/* SECTION 4 — Quick Actions */}
      <QuickActionsSection />

      {/* SECTION 5 — Community Feed */}
      <CommunityFeedSection userName={user?.name ?? null} onCompose={() => setCreateOpen(true)} />

      {createOpen && (
        <Suspense fallback={null}>
          <CreatePostSheet
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            onCreated={() => {
              /* refresh handled via query invalidation in sheet */
            }}
          />
        </Suspense>
      )}
    </main>
  );
}

/* ──────────────────────────── SECTION 3 ──────────────────────────── */

/** Time-of-day greeting in the farmer's local time. */
function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "শুভ সকাল";
  if (h >= 12 && h < 15) return "শুভ দুপুর";
  if (h >= 15 && h < 18) return "শুভ বিকাল";
  if (h >= 18 && h < 21) return "শুভ সন্ধ্যা";
  return "শুভ রাত্রি";
}

function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: { label: string; to: string };
}) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="text-lg font-extrabold tracking-tight text-gray-900">{title}</h2>
      {action && (
        <Link
          to={action.to as never}
          className="inline-flex min-h-9 items-center gap-0.5 rounded-full px-2 text-sm font-semibold text-primary hover:bg-primary/5"
        >
          {action.label} <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

const AI_CARDS = [
  {
    href: "/ai-bondhu/disease",
    Icon: Stethoscope,
    title: "AI গাছের ডাক্তার",
    desc: "ফসলের ছবি তুলে রোগ শনাক্ত করুন",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-700",
  },
  {
    href: "/ai-bondhu/chat",
    Icon: MessageSquareText,
    title: "AI বন্ধু",
    desc: "ভয়েস বা টেক্সটে পরামর্শ নিন",
    iconBg: "bg-purple-100",
    iconColor: "text-purple-700",
  },
  {
    href: "/ai-bondhu/calendar",
    Icon: CalendarDays,
    title: "ফসল চাষের ক্যালেন্ডার",
    desc: "আপনার এলাকার চাষের সময়সূচি দেখুন",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-700",
  },
  {
    href: "/vegetable-guide",
    Icon: Carrot,
    title: "সবজি চাষ গাইড",
    desc: "সবজি চাষের পূর্ব প্রস্তুতি হিসেবে সকল সবজি সম্পর্কে জানুন",
    iconBg: "bg-green-100",
    iconColor: "text-green-700",
  },
  {
    href: "/crop-planner",
    Icon: Sparkles,
    title: "ফসল পরিকল্পনা",
    desc: "মাটি ও লক্ষ্য অনুযায়ী সেরা ফসল সুপারিশ",
    iconBg: "bg-yellow-100",
    iconColor: "text-yellow-700",
  },
  {
    href: "/ai-bondhu/soil",
    Icon: Activity,
    title: "মৃত্তিকা বিশ্লেষণ",
    desc: "মাটির পুষ্টি ও সারের স্মার্ট রিপোর্ট",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-700",
  },
  {
    href: "/ai-bondhu/calculator",
    Icon: FlaskConical,
    title: "সার ক্যালকুলেটর",
    desc: "জমির জন্য প্রয়োজনীয় সার হিসাব করুন",
    iconBg: "bg-teal-100",
    iconColor: "text-teal-700",
  },
  {
    href: "/organic-fertilizer",
    Icon: Recycle,
    title: "জৈব কর্নার",
    desc: "নিজে জমির জৈব সার নিজেই উৎপাদন করুন",
    iconBg: "bg-lime-100",
    iconColor: "text-lime-700",
  },
  {
    href: "/ai-bondhu/pesticide",
    Icon: Leaf,
    title: "কীটনাশক গাইড",
    desc: "পোকা ও রোগ দমনের নিরাপদ পদ্ধতি",
    iconBg: "bg-red-100",
    iconColor: "text-red-700",
  },
  {
    href: "/price-prediction",
    Icon: TrendingUp,
    title: "দামের পূর্বাভাস",
    desc: "আপনার চাষকৃত সবজির বাজার মূল্য কেমন হতে পারে যাচাই করুন",
    iconBg: "bg-indigo-100",
    iconColor: "text-indigo-700",
  },
  {
    href: "/prices",
    Icon: ShoppingBasket,
    title: "বাজার দর দেখুন",
    desc: "আজকের বাজার দর কত দেখুন",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-700",
  },
  {
    href: "/exchange",
    Icon: ArrowLeftRight,
    title: "বিনিময়",
    desc: "কৃষকদের মাঝে আপনার দেশি বীজ ছড়িয়ে দিন অথবা নিজেদের মধ্যে ফসল, কৃষি পণ্য ও যন্ত্রপাতি বিনিময় করুন",
    iconBg: "bg-cyan-100",
    iconColor: "text-cyan-700",
  },
];

function AiSolutionsSection() {
  const navigate = useNavigate();
  const featured = AI_CARDS.slice(0, 2);
  return (
    <section className="mt-6 px-4 sm:px-6">
      <div
        className="relative overflow-hidden rounded-3xl p-4 shadow-[0_16px_36px_-20px_rgba(27,67,50,0.7)] sm:p-5"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#74C69D]/25 blur-3xl" />
        <div className="relative z-10">
          <button
            type="button"
            onClick={() => navigate({ to: "/ai-bondhu" })}
            className="flex w-full items-center gap-3 text-left text-white"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-extrabold leading-tight">AI কৃষি সহকারী</span>
              <span className="mt-0.5 block text-sm text-white/80">
                ছবি তুলে রোগ চিনুন, যেকোনো প্রশ্ন করুন
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-white/80" strokeWidth={2.5} />
          </button>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {featured.map((c) => (
              <button
                key={c.href}
                type="button"
                onClick={() => navigate({ to: c.href })}
                className="home-pressable rounded-2xl bg-white p-3.5 text-left shadow-sm transition hover:shadow-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <c.Icon className="h-5 w-5" strokeWidth={2.2} />
                </span>
                <span className="mt-3 block text-sm font-bold leading-tight text-gray-900">
                  {c.title}
                </span>
                <span className="mt-1 block text-[13px] leading-snug text-gray-600">{c.desc}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {["টমেটোর পাতায় দাগ", "আজ কী সার দেব?", "বাজারদর কেমন?"].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => navigate({ to: "/ai-bondhu/chat", search: { q: prompt } })}
                className="home-pressable shrink-0 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/25"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── SECTION 4 ──────────────────────────── */

const TOOLS = [
  { href: "/prices", Icon: ShoppingBasket, label: "বাজারদর", desc: "আজকের দাম দেখুন", tone: "bg-orange-50 text-orange-700" },
  { href: "/price-prediction", Icon: TrendingUp, label: "দামের পূর্বাভাস", desc: "সামনে দাম কেমন হবে", tone: "bg-indigo-50 text-indigo-700" },
  { href: "/vegetable-guide", Icon: Carrot, label: "চাষ গাইড", desc: "৩১টি ফসলের পূর্ণ তথ্য", tone: "bg-green-50 text-green-700" },
  { href: "/crop-planner", Icon: Sprout, label: "ফসল পরিকল্পনা", desc: "চাষের ধাপ সাজান", tone: "bg-violet-50 text-violet-700" },
  { href: "/ai-bondhu/pesticide", Icon: Bug, label: "কীটনাশক গাইড", desc: "নিরাপদে পোকা দমন", tone: "bg-red-50 text-red-700" },
  { href: "/ai-bondhu/calculator", Icon: FlaskConical, label: "সার হিসাব", desc: "সারের পরিমাণ হিসাব", tone: "bg-teal-50 text-teal-700" },
  { href: "/ai-bondhu/soil", Icon: Activity, label: "মাটি পরীক্ষা", desc: "মাটির পুষ্টি বিশ্লেষণ", tone: "bg-sky-50 text-sky-700" },
  { href: "/ask-officer", Icon: MessageSquareText, label: "কর্মকর্তাকে প্রশ্ন", desc: "বিশেষজ্ঞের পরামর্শ নিন", tone: "bg-emerald-50 text-emerald-700" },
  { href: "/ai-bondhu/calendar", Icon: CalendarDays, label: "চাষের ক্যালেন্ডার", desc: "এলাকার চাষের সময়সূচি", tone: "bg-amber-50 text-amber-700" },
  { href: "/organic-fertilizer", Icon: Recycle, label: "জৈব কর্নার", desc: "নিজেই জৈব সার বানান", tone: "bg-lime-50 text-lime-700" },
  { href: "/govt-support", Icon: Landmark, label: "সরকারি সহায়তা", desc: "কার্ড, প্রণোদনা, ঋণ", tone: "bg-yellow-50 text-yellow-700" },
  { href: "/agri-shops", Icon: Store, label: "কাছের দোকান", desc: "সার, বীজ, কীটনাশক", tone: "bg-orange-50 text-orange-700" },
  { href: "/krishok-barta", Icon: Newspaper, label: "কৃষক বার্তা", desc: "পুরনো সব সংবাদ", tone: "bg-blue-50 text-blue-700" },
  { href: "/exchange", Icon: ArrowLeftRight, label: "বিনিময়", desc: "বীজ ও পণ্য অদলবদল", tone: "bg-cyan-50 text-cyan-700" },
] as const;

function QuickActionsSection() {
  const [showAll, setShowAll] = useState(false);
  return (
    <section className="mt-6 px-4 sm:px-6">
      <SectionHeader title="সব সেবা" />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
        {TOOLS.map((t, i) => (
          <Link
            key={t.href}
            to={t.href as never}
            className={`home-pressable group items-start gap-2.5 rounded-2xl border border-gray-100 bg-white p-3 shadow-[var(--shadow-card)] transition hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${i >= 8 && !showAll ? "hidden md:flex" : "flex"}`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.tone}`}>
              <t.Icon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold leading-tight text-gray-900">{t.label}</span>
              <span className="mt-0.5 block text-xs leading-snug text-gray-600">{t.desc}</span>
            </span>
          </Link>
        ))}
      </div>
      <button
        type="button"
        data-guest-allow
        onClick={() => setShowAll((v) => !v)}
        aria-expanded={showAll}
        className="mt-2.5 flex h-11 w-full items-center justify-center gap-1 rounded-2xl border border-gray-100 bg-white text-sm font-semibold text-primary shadow-[var(--shadow-card)] hover:bg-primary/5 md:hidden"
      >
        {showAll ? "কম দেখুন" : `আরও ${TOOLS.length - 8}টি সেবা`}
        <ChevronDown className={`h-4 w-4 transition ${showAll ? "rotate-180" : ""}`} />
      </button>
    </section>
  );
}

function TodayBrief({ onCreatePost }: { onCreatePost: () => void }) {
  const navigate = useNavigate();

  return (
    <section className="relative z-10 mt-6 px-4 sm:px-6">
      <SectionHeader title="আজকের কাজ" action={{ label: "প্ল্যান", to: "/crop-guide" }} />
      <div className="rounded-3xl border border-gray-100 bg-white p-4 shadow-[var(--shadow-card)]">
        <button
          type="button"
          onClick={() => navigate({ to: "/crop-guide" })}
          className="flex w-full items-center gap-3 rounded-2xl bg-primary/5 p-3 text-left transition hover:bg-primary/10"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CircleCheck className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-gray-900">ফসল পরিকল্পনার কাজ</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-gray-600">
              আজ কী করবেন দেখুন, শেষ হলে টিক দিন
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-primary" />
        </button>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/weather" })}
            className="home-pressable flex items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left transition hover:border-primary/30 hover:bg-primary/5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <CloudRain className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-gray-900">আবহাওয়া</span>
              <span className="block text-xs text-gray-600">৭ দিনের পূর্বাভাস</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onCreatePost}
            className="home-pressable flex items-center gap-3 rounded-2xl border border-gray-100 p-3 text-left transition hover:border-primary/30 hover:bg-primary/5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-gray-900">শেয়ার করুন</span>
              <span className="block text-xs text-gray-600">অভিজ্ঞতা বা প্রশ্ন</span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── SECTION 5 ──────────────────────────── */

function CommunityFeedSection({
  userName,
  onCompose,
}: {
  userName: string | null;
  onCompose: () => void;
}) {
  const { data: mutedIds = NO_MUTED_IDS } = useMutedIds();
  const queryClient = useQueryClient();
  const feedKey = useMemo(() => ["dashboard-feed", mutedIds.join(",")], [mutedIds]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const { data: posts = [], isLoading } = useQuery({
    queryKey: feedKey,
    queryFn: async () => {
      let q = supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(5);
      if (mutedIds.length > 0) q = q.not("user_id", "in", `(${mutedIds.join(",")})`);
      const { data } = await q;
      return (data as Post[]) ?? [];
    },
    staleTime: 60_000,
  });
  const { data: authorAvatars = {} } = useAuthorAvatars(posts.map((post) => post.user_id));
  useEffect(() => {
    setSavedIds(readSavedPostIds());
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel(realtimeTopic("dashboard-community-feed"))
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, (payload) => {
        queryClient.setQueryData<Post[]>(feedKey, (current = []) => {
          if (payload.eventType === "DELETE")
            return current.filter((post) => post.id !== (payload.old as { id: string }).id);
          const incoming = payload.new as Post;
          if (mutedIds.includes(incoming.user_id)) return current;
          const exists = current.some((post) => post.id === incoming.id);
          if (exists) return current.map((post) => (post.id === incoming.id ? incoming : post));
          if (payload.eventType !== "INSERT") return current;
          return [incoming, ...current].slice(0, 5);
        });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [feedKey, mutedIds, queryClient]);

  const updatePost = (postId: string, patch: Partial<Post>) => {
    queryClient.setQueryData<Post[]>(feedKey, (current) =>
      (current ?? []).map((post) => (post.id === postId ? { ...post, ...patch } : post)),
    );
  };

  const toggleSave = (post: Post) => {
    setSavedIds((current) => {
      const saved = current.includes(post.id);
      const next = saved ? current.filter((id) => id !== post.id) : [post.id, ...current];
      writeSavedPostIds(next);
      toast.success(saved ? "সংরক্ষণ থেকে সরানো হয়েছে" : "পোস্ট সংরক্ষণ হয়েছে");
      return next;
    });
  };

  const share = async (post: Post) => {
    const text = `${post.user_name} (${post.district ?? ""}): ${post.content}`;
    try {
      if (navigator.share)
        await navigator.share({ title: "কৃষক বন্ধু পোস্ট", text, url: window.location.href });
      else {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        toast.success("পোস্টের লিংক কপি হয়েছে");
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <section className="mx-auto mt-6 max-w-[760px] px-4 pb-8 sm:px-6">
      <SectionHeader title="কমিউনিটি" action={{ label: "সব পোস্ট", to: "/feed" }} />

      <button
        type="button"
        onClick={onCompose}
        className="home-pressable flex w-full items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 text-left shadow-[var(--shadow-card)] transition hover:border-primary/30"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2D6A4F] font-bold text-white">
          {userName?.[0] ?? "ক"}
        </div>
        <span className="min-w-0 flex-1 truncate text-sm text-gray-500">আজ কী শেয়ার করবেন?</span>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F0FFF4] text-[#2D6A4F]">
          <Camera className="h-4 w-4" />
        </div>
      </button>

      <div className="mt-4 space-y-3">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-gray-100 bg-white p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
                  <div className="h-2.5 w-1/4 animate-pulse rounded bg-gray-100" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          ))
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
            এখনো কোনো পোস্ট নেই — প্রথম পোস্টটি আপনিই করুন!
          </div>
        ) : (
          posts.map((post, i) => (
            <div
              key={post.id}
              className="animate-fade-in"
              style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
            >
              <MiniPostCard
                post={post}
                avatarUrl={authorAvatars[post.user_id]}
                visiblePostIds={posts.map((item) => item.id)}
                saved={savedIds.includes(post.id)}
                commentsOpen={openComments === post.id}
                onSave={() => toggleSave(post)}
                onShare={() => share(post)}
                onComment={() =>
                  setOpenComments((current) => (current === post.id ? null : post.id))
                }
                onCommentAdded={() =>
                  updatePost(post.id, { comments_count: post.comments_count + 1 })
                }
              />
            </div>
          ))
        )}
      </div>

      <Link
        to="/feed"
        className="home-pressable mt-4 inline-flex h-12 w-full items-center justify-center gap-1 rounded-2xl border border-[#2D6A4F]/20 bg-white text-sm font-bold text-[#2D6A4F]"
      >
        আরো পোস্ট দেখুন <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
      </Link>
    </section>
  );
}

function MiniPostCard({
  post,
  avatarUrl,
  visiblePostIds,
  saved,
  commentsOpen,
  onSave,
  onShare,
  onComment,
  onCommentAdded,
}: {
  post: Post;
  avatarUrl?: string | null;
  visiblePostIds: string[];
  saved: boolean;
  commentsOpen: boolean;
  onSave: () => void;
  onShare: () => void;
  onComment: () => void;
  onCommentAdded: () => void;
}) {
  const {
    counts: reactionCounts,
    mine: myReaction,
    setReaction,
  } = usePostReactions(post.id, visiblePostIds);
  const [photoOpen, setPhotoOpen] = useState(false);
  const handleReaction = async (reaction: Parameters<typeof setReaction>[0]) => {
    const result = await setReaction(reaction);
    if (!result.ok) {
      toast.error(
        result.reason === "unauthenticated"
          ? "প্রতিক্রিয়া দিতে লগইন করুন"
          : "প্রতিক্রিয়া সংরক্ষণ করা যায়নি",
      );
    }
  };

  return (
    <article className="home-pressable min-w-0 rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="p-4">
        <div className="flex min-w-0 items-start gap-3">
          <Link
            to="/u/$userId"
            params={{ userId: post.user_id }}
            aria-label={`${post.user_name}-এর প্রোফাইল`}
          >
            <Avatar className="h-10 w-10 bg-primary/15">
              <AvatarImage
                src={avatarUrl ?? undefined}
                alt={`${post.user_name}-এর প্রোফাইল ছবি`}
                className="object-cover"
              />
              <AvatarFallback className="bg-primary/15 font-bold text-primary">
                {post.user_name?.[0] ?? "ক"}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              to="/u/$userId"
              params={{ userId: post.user_id }}
              className="block truncate text-sm font-semibold text-gray-900 hover:underline"
            >
              {post.user_name}
            </Link>
            <p className="truncate text-[11px] text-gray-500">
              {post.upazila ? `${post.upazila}, ${post.district ?? "—"}` : (post.district ?? "—")}
            </p>
          </div>
          <span className="shrink-0 text-[10px] text-gray-400">কমিউনিটি</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800 line-clamp-3">
          {newsPostPreview(post)?.summary || post.content}
        </p>
      </div>
      {newsPostPreview(post) ? <NewsLinkPreview post={post} /> : post.image_url && (
        <button
          type="button"
          data-guest-allow
          aria-label="ছবি বড় করে দেখুন"
          className="block w-full"
          onClick={() => setPhotoOpen(true)}
        >
        <img
          src={post.image_url}
          alt=""
          loading="lazy"
          className="block aspect-[4/3] w-full bg-gray-100 object-cover"
        />
        </button>
      )}
      {post.image_url && photoOpen && (
        <PostPhotoViewer
          src={post.image_url}
          open={photoOpen}
          onOpenChange={setPhotoOpen}
          caption={post.content}
          authorName={post.user_name}
          subtitle={post.upazila ? `${post.upazila}, ${post.district ?? ""}` : (post.district ?? undefined)}
        >
          <PostSocialActions
            myReaction={myReaction}
            reactionCounts={reactionCounts}
            commentsCount={post.comments_count}
            saved={saved}
            commentOpen
            onReact={(reaction) => void handleReaction(reaction)}
            onComment={() => {}}
            onSave={onSave}
            onShare={onShare}
          />
          <div className="px-4">
            <CommentsSection postId={post.id} onCommentAdded={onCommentAdded} />
          </div>
        </PostPhotoViewer>
      )}
      <PostSocialActions
        myReaction={myReaction}
        reactionCounts={reactionCounts}
        commentsCount={post.comments_count}
        saved={saved}
        commentOpen={commentsOpen}
        onReact={(reaction) => void handleReaction(reaction)}
        onComment={onComment}
        onSave={onSave}
        onShare={onShare}
      />
      {commentsOpen && (
        <div className="px-4 pb-4">
          <CommentsSection postId={post.id} onCommentAdded={onCommentAdded} />
        </div>
      )}
      <Link
        to="/feed"
        className="block border-t border-gray-100 px-4 py-2.5 text-center text-xs font-bold text-[#2D6A4F]"
      >
        পোস্টটি খুলে আরও দেখুন
      </Link>
    </article>
  );
}
