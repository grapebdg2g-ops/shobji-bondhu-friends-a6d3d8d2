import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Newspaper, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatBnDate } from "@/lib/bn-date";

export const Route = createFileRoute("/krishok-barta")({
  head: () => ({
    meta: [
      { title: "কৃষক বার্তা আর্কাইভ — কৃষক বন্ধু" },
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

function KrishokBartaArchive() {
  const [input, setInput] = useState("");
  const search = useDebounced(input.trim());
  const [open, setOpen] = useState<string | null>(null);

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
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
  const items = data?.pages.flat() ?? [];

  return (
    <main className="min-h-screen bg-[#F0FFF4] pb-24 md:max-w-[640px] md:mx-auto">
      <header
        className="px-5 pt-8 pb-5 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Link
          to="/feed"
          aria-label="ফিরে যান"
          className="h-11 w-11 rounded-full bg-white/15 inline-flex items-center justify-center mb-3"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold inline-flex items-center gap-2">
          <Newspaper className="h-6 w-6" /> কৃষক বার্তা আর্কাইভ
        </h1>
        <p className="text-sm text-white/80 mt-1">
          প্রতিদিন সকাল ৮টার কৃষি সংবাদ, পুরনো সব এক জায়গায়।
        </p>
        <label className="mt-4 flex items-center gap-2 rounded-full bg-white px-4 py-2">
          <Search className="h-4 w-4 text-gray-400" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="খুঁজুন: পেঁয়াজ, সার, বন্যা…"
            className="flex-1 text-sm text-gray-900 outline-none"
          />
        </label>
      </header>

      <section className="px-5 mt-4 space-y-3">
        {isLoading ? (
          <p className="text-center text-gray-500 py-8">লোড হচ্ছে…</p>
        ) : isError ? (
          <p className="text-center text-rose-600 py-8">আর্কাইভ আনা যায়নি। পরে আবার চেষ্টা করুন।</p>
        ) : items.length === 0 ? (
          <p className="text-center text-gray-500 py-8">
            {search ? "এই শব্দে কোনো সংবাদ পাওয়া যায়নি।" : "এখনো কোনো সংবাদ নেই।"}
          </p>
        ) : (
          items.map((n) => {
            const isOpen = open === n.post_id;
            return (
              <article
                key={n.post_id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm ring-1 ring-emerald-100"
              >
                {n.image_url && (
                  <img
                    src={n.image_url}
                    alt=""
                    loading="lazy"
                    className="w-full h-40 object-cover"
                  />
                )}
                <div className="p-4">
                  <div className="flex items-center gap-2 text-[12px] text-gray-500">
                    {n.tag && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
                        {n.tag}
                      </span>
                    )}
                    <span>{formatBnDate(n.published_at)}</span>
                  </div>
                  <h2 className="mt-1 font-bold text-gray-900">{n.title}</h2>
                  <p
                    className={`mt-1 text-sm text-gray-700 whitespace-pre-wrap ${isOpen ? "" : "line-clamp-3"}`}
                  >
                    {n.content}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[13px]">
                    <button
                      onClick={() => setOpen(isOpen ? null : n.post_id)}
                      className="font-bold text-emerald-700"
                    >
                      {isOpen ? "সংক্ষেপে দেখুন" : "পুরোটা পড়ুন"}
                    </button>
                    <a
                      href={n.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex items-center gap-1 text-sky-700"
                    >
                      {n.source_name || "মূল খবর"} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })
        )}
        {hasNextPage && (
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="w-full py-2.5 rounded-full bg-white text-emerald-700 text-sm font-bold ring-1 ring-emerald-200"
          >
            {isFetchingNextPage ? "লোড হচ্ছে…" : "আরও পুরনো সংবাদ"}
          </button>
        )}
      </section>
    </main>
  );
}
