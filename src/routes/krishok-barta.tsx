import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ExternalLink, Search, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatBnDate } from "@/lib/bn-date";
import { toBn } from "@/lib/bn";
import { BackButton } from "@/components/krishi/back-button";
import { ErrorMessage } from "@/components/krishi/error-message";

export const Route = createFileRoute("/krishok-barta")({
  head: () => ({
    meta: [
      { title: "কৃষক বার্তা — কৃষক বন্ধু" },
      { name: "description", content: "প্রতিদিনের বাছাই করা কৃষি সংবাদের পুরনো সব সংখ্যা।" },
    ],
  }),
  component: KrishokBartaArchive,
});

type Item = {
  post_id: string;
  title: string;
  source_url: string;
  source_name: string | null;
  tag: string | null;
  content: string;
  image_url: string | null;
  published_at: string;
};
const PAGE = 20;

function useDebounced(value: string, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Dhaka calendar day, e.g. "2026-12-09", so news groups by the farmer's own date. */
function dhakaDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
}

function dayLabel(day: string, iso: string): string {
  const today = dhakaDay(new Date().toISOString());
  const yesterday = dhakaDay(new Date(Date.now() - 86400000).toISOString());
  if (day === today) return "আজ";
  if (day === yesterday) return "গতকাল";
  return formatBnDate(iso);
}

/** Long enough that three lines would cut it off. */
const isLong = (text: string) => text.length > 160 || text.split("\n").length > 3;

async function shareNews(n: Item) {
  const text = `${n.title}\n\n${n.source_url}\n— কৃষক বন্ধু`;
  try {
    if (navigator.share) {
      await navigator.share({ title: n.title, text: n.title, url: n.source_url });
      return;
    }
    await navigator.clipboard.writeText(text);
    toast.success("খবরের লিংক কপি হয়েছে");
  } catch {
    // The farmer closed the share sheet; nothing to do.
  }
}

function KrishokBartaArchive() {
  const [input, setInput] = useState("");
  const search = useDebounced(input.trim());
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["krishok-barta-archive", search],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        const { data, error } = await supabase.rpc("get_krishok_barta_archive", {
          p_search: search || undefined,
          p_before: pageParam ?? undefined,
          p_limit: PAGE,
        });
        if (error) throw error;
        return (data ?? []) as Item[];
      },
      getNextPageParam: (last) =>
        last.length === PAGE ? last[last.length - 1].published_at : null,
    });
  const items = useMemo(() => data?.pages.flat() ?? [], [data]);
  const groups = useMemo(() => {
    const out: { day: string; label: string; items: Item[] }[] = [];
    for (const n of items) {
      const day = dhakaDay(n.published_at);
      const last = out[out.length - 1];
      if (last && last.day === day) last.items.push(n);
      else out.push({ day, label: dayLabel(day, n.published_at), items: [n] });
    }
    return out;
  }, [items]);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.history.back();
    else navigate({ to: "/dashboard" });
  };

  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-5 pt-6 text-white sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3">
            <BackButton onClick={goBack} />
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">কৃষক বার্তা</h1>
              <p className="text-xs text-white/80">প্রতিদিন সকাল ৮টার কৃষি খবর</p>
            </div>
          </div>
          <label className="mt-4 flex h-12 items-center gap-2 rounded-2xl bg-white px-4 shadow-lg shadow-black/10">
            <Search className="h-5 w-5 shrink-0 text-gray-400" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="খুঁজুন: পেঁয়াজ, সার, বন্যা…"
              aria-label="খবর খুঁজুন"
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput("")}
                aria-label="লেখা মুছুন"
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
        </div>
      </header>

      <section className="mx-auto mt-4 max-w-3xl space-y-3 px-4 sm:px-6">
        {search && !isLoading && !isError && (
          <p className="px-1 text-xs text-muted-foreground">
            "{search}" দিয়ে {toBn(items.length)}{hasNextPage ? "+" : ""}টি খবর পাওয়া গেছে
          </p>
        )}
        {isLoading ? (
          <div className="space-y-3" aria-label="লোড হচ্ছে">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2 rounded-2xl bg-card p-4 ring-1 ring-border">
                <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorMessage
            title="খবর আনা যায়নি"
            description="ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"
            onRetry={() => void refetch()}
          />
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            {search ? "এই শব্দে কোনো খবর পাওয়া যায়নি।" : "এখনো কোনো খবর নেই।"}
          </p>
        ) : (
          groups.map((g) => (
            <div key={g.day} className="space-y-3">
              <h2 className="px-1 pt-2 text-sm font-bold text-foreground">{g.label}</h2>
              {g.items.map((n) => {
                const isOpen = open === n.post_id;
                const long = isLong(n.content);
                return (
                  <article
                    key={n.post_id}
                    className="overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)] ring-1 ring-border/70"
                  >
                    {n.image_url && (
                      <img src={n.image_url} alt="" loading="lazy" className="h-40 w-full object-cover" />
                    )}
                    <div className="p-4">
                      {n.tag && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                          {n.tag}
                        </span>
                      )}
                      <h3 className="mt-1.5 font-bold leading-snug text-gray-900">{n.title}</h3>
                      <p
                        className={`mt-1 whitespace-pre-wrap text-sm text-gray-700 ${isOpen || !long ? "" : "line-clamp-3"}`}
                      >
                        {n.content}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-sm">
                        {long && (
                          <button
                            onClick={() => setOpen(isOpen ? null : n.post_id)}
                            data-guest-allow
                            className="font-bold text-primary"
                          >
                            {isOpen ? "সংক্ষেপে দেখুন" : "পুরোটা পড়ুন"}
                          </button>
                        )}
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            onClick={() => void shareNews(n)}
                            data-guest-allow
                            aria-label="শেয়ার করুন"
                            className="flex h-9 items-center gap-1 rounded-full px-3 font-semibold text-gray-600 hover:bg-muted"
                          >
                            <Share2 className="h-4 w-4" /> শেয়ার
                          </button>
                          <a
                            href={n.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-9 items-center gap-1 rounded-full px-3 font-semibold text-primary hover:bg-primary/5"
                          >
                            {n.source_name || "মূল খবর"} <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ))
        )}
        {hasNextPage && (
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            data-guest-allow
            className="w-full rounded-full bg-card py-3 text-sm font-bold text-primary ring-1 ring-primary/30"
          >
            {isFetchingNextPage ? "লোড হচ্ছে…" : "আরও পুরনো খবর"}
          </button>
        )}
      </section>
    </main>
  );
}
