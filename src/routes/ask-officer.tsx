import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  MessageSquareText,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { GuestPrompt } from "@/components/krishi/guest-prompt";
import { ErrorMessage } from "@/components/krishi/error-message";
import { useRole } from "@/hooks/use-role";
import { MASTER_CROP_LABELS } from "@/lib/crop-options";
import { uploadOptimizedImage } from "@/lib/upload-image";
import { formatBnDate } from "@/lib/bn-date";
import { toBn } from "@/lib/bn";

type Search = { q?: string };

export const Route = createFileRoute("/ask-officer")({
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s.q === "string" && /^[0-9a-f-]{36}$/i.test(s.q) ? { q: s.q } : {},
  head: () => ({ meta: [{ title: "কৃষি কর্মকর্তাকে প্রশ্ন — কৃষক বন্ধু" }] }),
  component: AskOfficerPage,
});

type Question = {
  id: string;
  user_id: string;
  asker_name: string;
  crop: string | null;
  district: string | null;
  title: string;
  body: string;
  image_url: string | null;
  status: "open" | "answered";
  answers_count: number;
  created_at: string;
};
type Answer = {
  id: string;
  question_id: string;
  user_id: string;
  answerer_name: string;
  answerer_title: string | null;
  body: string;
  created_at: string;
};
type Filter = "all" | "open" | "mine";

const PAGE = 30;

function AskOfficerPage() {
  const { user } = useUser();
  const { isExpert, isAdmin, isStaff } = useRole();
  const canAnswer = isExpert || isAdmin;
  const { q: openId } = Route.useSearch();
  const navigate = useNavigate({ from: "/ask-officer" });
  const [filter, setFilter] = useState<Filter>(canAnswer ? "open" : "all");
  const [asking, setAsking] = useState(false);

  const {
    data: questions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["expert-questions", filter, user?.id],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase
        .from("expert_questions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(PAGE);
      if (filter === "open") q = q.eq("status", "open");
      if (filter === "mine") q = q.eq("user_id", user!.id);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Question[];
    },
  });

  const { data: linked } = useQuery({
    queryKey: ["expert-question", openId],
    enabled: !!user && !!openId && !questions.some((q) => q.id === openId),
    queryFn: async () => {
      const { data } = await supabase
        .from("expert_questions")
        .select("*")
        .eq("id", openId!)
        .maybeSingle();
      return (data as Question | null) ?? null;
    },
  });
  const list = useMemo(
    () =>
      linked && !questions.some((q) => q.id === linked.id) ? [linked, ...questions] : questions,
    [linked, questions],
  );

  const toggle = (id: string) =>
    navigate({ search: openId === id ? {} : { q: id }, replace: true });

  return (
    <main className="min-h-screen bg-[#F0FFF4] pb-24 md:max-w-[640px] md:mx-auto">
      <header
        className="px-5 pt-8 pb-5 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Link
          to="/dashboard"
          aria-label="ফিরে যান"
          className="h-11 w-11 rounded-full bg-white/15 inline-flex items-center justify-center mb-3"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold">কৃষি কর্মকর্তাকে প্রশ্ন করুন</h1>
        <p className="text-sm text-white/80 mt-1">
          ফসলের সমস্যা লিখুন, ছবি দিন। যাচাইকৃত কৃষি কর্মকর্তা ও বিশেষজ্ঞরা উত্তর দেবেন।
        </p>
        <button
          onClick={() => setAsking(true)}
          className="mt-4 w-full rounded-full bg-white py-2.5 text-sm font-extrabold text-[#1B4332]"
        >
          + নতুন প্রশ্ন করুন
        </button>
      </header>

      <div className="px-5 mt-4 flex gap-2">
        {(
          [
            ["all", "সব প্রশ্ন"],
            ["open", "উত্তর বাকি"],
            ["mine", "আমার প্রশ্ন"],
          ] as [Filter, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            aria-pressed={filter === k}
            className={`min-h-10 px-3.5 py-1.5 rounded-full text-[13px] font-bold ring-1 ${
              filter === k
                ? "bg-emerald-600 text-white ring-emerald-600"
                : "bg-white text-gray-700 ring-emerald-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {canAnswer && (
        <p className="px-5 mt-3 text-[13px] text-emerald-800">
          আপনি বিশেষজ্ঞ হিসেবে উত্তর দিতে পারবেন। কৃষক উত্তর পেলে নোটিফিকেশন পাবেন।
        </p>
      )}

      <section className="px-5 mt-3 space-y-3">
        {!user ? (
          <GuestPrompt text="প্রশ্ন ও উত্তর দেখতে লগইন করুন।" />
        ) : isLoading ? (
          <p className="text-center text-gray-500 py-8" role="status">লোড হচ্ছে…</p>
        ) : isError ? (
          <ErrorMessage title="প্রশ্নগুলো আনা যায়নি" onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-gray-500 ring-1 ring-emerald-100">
            {filter === "mine" ? "আপনি এখনো কোনো প্রশ্ন করেননি।" : "এখানে কোনো প্রশ্ন নেই।"}
          </div>
        ) : (
          list.map((q) => (
            <QuestionCard
              key={q.id}
              q={q}
              open={openId === q.id}
              onToggle={() => toggle(q.id)}
              canAnswer={canAnswer}
              canModerate={isStaff}
              myId={user?.id ?? null}
            />
          ))
        )}
      </section>

      {asking && user && <AskSheet userId={user.id} onClose={() => setAsking(false)} />}
    </main>
  );
}

function QuestionCard({
  q,
  open,
  onToggle,
  canAnswer,
  canModerate,
  myId,
}: {
  q: Question;
  open: boolean;
  onToggle: () => void;
  canAnswer: boolean;
  canModerate: boolean;
  myId: string | null;
}) {
  const qc = useQueryClient();
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const { data: answers = [] } = useQuery({
    queryKey: ["expert-answers", q.id],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expert_answers")
        .select("*")
        .eq("question_id", q.id)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Answer[];
    },
  });

  async function sendAnswer() {
    const body = reply.trim();
    if (body.length < 2) return;
    setSending(true);
    const { error } = await supabase
      .from("expert_answers")
      .insert({ question_id: q.id, body } as never);
    setSending(false);
    if (error) return toast.error("উত্তর পাঠানো যায়নি");
    setReply("");
    toast.success("উত্তর পাঠানো হয়েছে");
    qc.invalidateQueries({ queryKey: ["expert-answers", q.id] });
    qc.invalidateQueries({ queryKey: ["expert-questions"] });
  }

  async function removeQuestion() {
    if (!window.confirm("প্রশ্নটি মুছে ফেলবেন?")) return;
    const { error } = await supabase.from("expert_questions").delete().eq("id", q.id);
    if (error) return toast.error("মোছা যায়নি");
    qc.invalidateQueries({ queryKey: ["expert-questions"] });
  }

  async function removeAnswer(id: string) {
    if (!window.confirm("উত্তরটি মুছে ফেলবেন?")) return;
    const { error } = await supabase.from("expert_answers").delete().eq("id", id);
    if (error) return toast.error("মোছা যায়নি");
    qc.invalidateQueries({ queryKey: ["expert-answers", q.id] });
    qc.invalidateQueries({ queryKey: ["expert-questions"] });
  }

  return (
    <article className="bg-white rounded-2xl p-4 shadow-sm ring-1 ring-emerald-100">
      <button onClick={onToggle} className="w-full text-left">
        <div className="flex items-center gap-2 text-[12px] text-gray-500">
          {q.status === "answered" ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> উত্তর {toBn(q.answers_count)}টি
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
              <Clock className="h-3.5 w-3.5" /> উত্তরের অপেক্ষায়
            </span>
          )}
          {q.crop && <span className="rounded-full bg-emerald-50 px-2 py-0.5">{q.crop}</span>}
          <span className="ml-auto">{formatBnDate(q.created_at)}</span>
        </div>
        <h2 className="mt-1.5 font-bold text-gray-900">{q.title}</h2>
        <p className="text-[12px] text-gray-500">
          {q.asker_name}
          {q.district ? ` · ${q.district}` : ""}
        </p>
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {q.body && <p className="text-sm text-gray-800 whitespace-pre-wrap">{q.body}</p>}
          {q.image_url && (
            <img
              src={q.image_url}
              alt="প্রশ্নের ছবি"
              loading="lazy"
              className="w-full max-h-80 object-cover rounded-xl"
            />
          )}
          {(q.user_id === myId || canModerate) && (
            <button
              onClick={removeQuestion}
              className="inline-flex items-center gap-1 text-[12px] text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" /> প্রশ্ন মুছুন
            </button>
          )}

          <div className="space-y-2">
            {answers.map((a) => (
              <div key={a.id} className="rounded-xl bg-emerald-50 p-3">
                <p className="text-[13px] font-bold text-emerald-900 inline-flex items-center gap-1">
                  <BadgeCheck className="h-4 w-4" /> {a.answerer_name}
                </p>
                {a.answerer_title && (
                  <p className="text-[11px] text-emerald-800">{a.answerer_title}</p>
                )}
                <p className="mt-1 text-sm text-gray-800 whitespace-pre-wrap">{a.body}</p>
                <div className="mt-1 flex items-center text-[11px] text-gray-500">
                  {formatBnDate(a.created_at)}
                  {(a.user_id === myId || canModerate) && (
                    <button onClick={() => removeAnswer(a.id)} className="ml-auto text-rose-600">
                      মুছুন
                    </button>
                  )}
                </div>
              </div>
            ))}
            {answers.length === 0 && !canAnswer && (
              <p className="text-[13px] text-gray-500">
                এখনো উত্তর আসেনি। উত্তর এলে আপনাকে নোটিফিকেশন দেওয়া হবে।
              </p>
            )}
          </div>

          {canAnswer && (
            <div className="flex gap-2 items-end">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={3}
                maxLength={5000}
                placeholder="পরামর্শ লিখুন: কারণ, করণীয়, ওষুধের নাম ও মাত্রা…"
                className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <button
                onClick={sendAnswer}
                disabled={sending || reply.trim().length < 2}
                aria-label="উত্তর পাঠান"
                className="h-10 w-10 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function AskSheet({ userId, onClose }: { userId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [crop, setCrop] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (title.trim().length < 5) return toast.error("প্রশ্নটি আরেকটু বিস্তারিত লিখুন");
    setSaving(true);
    try {
      let image_url: string | null = null;
      if (file) {
        image_url = await uploadOptimizedImage({
          file,
          userId,
          bucket: "feed-images",
          prefix: "question",
          type: "post",
        });
      }
      const { error } = await supabase.from("expert_questions").insert({
        title: title.trim(),
        body: body.trim(),
        crop: crop || null,
        image_url,
      } as never);
      if (error) throw error;
      toast.success("প্রশ্ন পাঠানো হয়েছে। উত্তর এলে জানানো হবে।");
      qc.invalidateQueries({ queryKey: ["expert-questions"] });
      onClose();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "প্রশ্ন পাঠানো যায়নি");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center">
      <div className="w-full md:max-w-[520px] bg-white rounded-t-3xl md:rounded-3xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold inline-flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-emerald-600" /> নতুন প্রশ্ন
          </h2>
          <button onClick={onClose} aria-label="বন্ধ করুন">
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="block text-[13px] text-gray-600">
          ফসল
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 text-sm"
          >
            <option value="">বাছাই করুন (ঐচ্ছিক)</option>
            {MASTER_CROP_LABELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[13px] text-gray-600">
          প্রশ্ন (সংক্ষেপে)
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="যেমন: টমেটোর পাতা হলুদ হয়ে কুঁকড়ে যাচ্ছে, কী করব?"
            className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 text-sm"
          />
        </label>
        <label className="block text-[13px] text-gray-600">
          বিস্তারিত (কবে থেকে, কতটুকু জমিতে, কী দিয়েছেন)
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            maxLength={3000}
            className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-[13px] text-gray-700 cursor-pointer">
          <Camera className="h-4 w-4 text-emerald-600" />
          {file ? file.name : "ছবি যোগ করুন (ঐচ্ছিক)"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <button
          onClick={submit}
          disabled={saving}
          className="w-full py-2.5 rounded-full bg-emerald-600 text-white text-sm font-bold disabled:opacity-60"
        >
          {saving ? "পাঠানো হচ্ছে…" : "প্রশ্ন পাঠান"}
        </button>
      </div>
    </div>
  );
}
