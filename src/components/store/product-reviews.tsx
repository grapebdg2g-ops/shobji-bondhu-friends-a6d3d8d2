import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Stars } from "@/components/store/stars";
import { useUser } from "@/contexts/user-context";
import { storeDb } from "@/lib/store";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  user_id: string;
  author_name: string;
  district: string | null;
  rating: number;
  body: string;
  created_at: string;
};

/**
 * Ratings and reviews. Only farmers with a delivered order of this product can
 * write one (checked again by the database). Hidden until drizzle 0037 exists.
 */
export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const { data: reviews } = useQuery({
    queryKey: ["store", "reviews", productId],
    queryFn: async (): Promise<Review[] | null> => {
      const { data, error } = await storeDb
        .from("store_reviews")
        .select("id,user_id,author_name,district,rating,body,created_at")
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) return null;
      return (data ?? []) as Review[];
    },
  });
  const { data: canReview } = useQuery({
    queryKey: ["store", "can-review", productId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await storeDb.rpc("store_has_received", { p_product: productId });
      return !error && data === true;
    },
  });
  const mine = reviews?.find((r) => r.user_id === user?.id);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (mine) {
      setRating(mine.rating);
      setBody(mine.body);
    }
  }, [mine]);

  if (reviews === null || reviews === undefined) return null;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const save = async () => {
    if (rating < 1) return toast.error("কয়টি তারা দেবেন বাছুন");
    setBusy(true);
    const { error } = mine
      ? await storeDb.from("store_reviews").update({ rating, body: body.trim() }).eq("id", mine.id)
      : await storeDb
          .from("store_reviews")
          .insert({ product_id: productId, rating, body: body.trim() });
    setBusy(false);
    if (error) return toast.error("রিভিউ জমা হয়নি, আবার চেষ্টা করুন");
    toast.success("ধন্যবাদ! আপনার রিভিউ জমা হয়েছে");
    qc.invalidateQueries({ queryKey: ["store", "reviews", productId] });
    qc.invalidateQueries({ queryKey: ["store", "products"] });
  };

  return (
    <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-foreground">কৃষকদের রিভিউ</h3>
        {reviews.length > 0 && (
          <span className="flex items-center gap-1.5 text-sm">
            <b>{toBn(avg.toFixed(1))}</b>
            <Stars value={avg} />
            <span className="text-xs text-muted-foreground">({toBn(reviews.length)})</span>
          </span>
        )}
      </div>

      {canReview && (
        <div className="mt-3 space-y-2 rounded-xl bg-muted/50 p-3">
          <p className="text-sm font-bold">
            {mine ? "আপনার রিভিউ বদলান" : "আপনি এটি কিনেছেন। কেমন লাগল?"}
          </p>
          <div className="flex gap-1" role="radiogroup" aria-label="তারা">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={rating === i}
                aria-label={`${i} তারা`}
                onClick={() => setRating(i)}
                className="flex h-11 w-11 items-center justify-center"
              >
                <Star
                  className={cn(
                    "h-7 w-7",
                    i <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/50",
                  )}
                />
              </button>
            ))}
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="কোন ফসলে দিয়েছেন, কাজ কেমন হলো (ঐচ্ছিক)"
            className="w-full rounded-xl border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="button"
            disabled={busy}
            onClick={save}
            className="min-h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "জমা হচ্ছে..." : "রিভিউ দিন"}
          </button>
        </div>
      )}

      {reviews.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">এখনো কোনো রিভিউ নেই।</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {reviews.map((r) => (
            <li key={r.id} className="py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">
                  {r.author_name}
                  {r.district && (
                    <span className="font-normal text-muted-foreground"> · {r.district}</span>
                  )}
                </span>
                <Stars value={r.rating} />
              </div>
              {r.body && <p className="mt-0.5 text-sm text-foreground/90">{r.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
