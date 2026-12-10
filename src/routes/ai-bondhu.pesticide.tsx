import { PageHeader } from "@/components/krishi/page-header";
import { StoreSuggestions } from "@/components/store/store-suggestions";
import { recommendationsFromText } from "@/lib/store-tags";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Search,
  AlertTriangle,
  Leaf,
  FlaskConical,
  ShieldAlert,
  ChevronRight,
  CheckCircle2,
  ImagePlus,
  Share2,
  Camera,
  ImageIcon,
  Loader2,
  RefreshCw,
  ScanSearch,
  X,
  Bug,
  Microscope,
  Pill,
  HardHat,
  Wind,
  Clock,
  Droplets,
  Baby,
  ChevronDown,
  Sprout,
} from "lucide-react";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";
import {
  CROP_PEST_INDEX,
  CROPS_WITH_PEST_GUIDE,
  type CropPestEntry,
} from "@/data/crop-pesticide-index";
import { TRIGGER_LABEL } from "@/data/stage-protection";
import { CropIcon } from "@/components/krishi/crop-icon";
import { analyzeDisease, type DiseaseResult } from "@/lib/disease.functions";
import { toBn } from "@/lib/bn";
import { AI_CROP_LABELS, MASTER_CROP_OPTIONS } from "@/lib/crop-options";

export const Route = createFileRoute("/ai-bondhu/pesticide")({
  component: PesticidePage,
  head: () => ({ meta: [{ title: "কীটনাশক গাইড — কৃষক বন্ধু" }] }),
});

const ALL_CROPS = "সব ফসল";
const ANALYSIS_CROPS = AI_CROP_LABELS;

type PhotoAnalysisStage = "idle" | "preview" | "analyzing" | "result" | "error";

type Severity = "low" | "medium" | "high";
const SEVERITY_LABEL: Record<Severity, string> = {
  low: "হালকা",
  medium: "মাঝারি",
  high: "বেশি",
};

function PesticidePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"insect" | "disease">("insect");
  const [cropFilter, setCropFilter] = useState<string>(ALL_CROPS);
  const [cropQuery, setCropQuery] = useState("");
  const [cropPickerOpen, setCropPickerOpen] = useState(false);
  const [severity, setSeverity] = useState<Severity>("medium");
  const [photoName, setPhotoName] = useState("");
  const [cropContext, setCropContext] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoBase64, setPhotoBase64] = useState("");
  const [photoMimeType, setPhotoMimeType] = useState("");
  const [photoStage, setPhotoStage] = useState<PhotoAnalysisStage>("idle");
  const [photoResult, setPhotoResult] = useState<DiseaseResult | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [selected, setSelected] = useState<CropPestEntry | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const analyzeFn = useServerFn(analyzeDisease);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return CROP_PEST_INDEX.filter((p) => p.type === tab)
      .filter((p) => cropFilter === ALL_CROPS || p.cropList.includes(cropFilter))
      .filter((p) =>
        !s
          ? true
          : p.name.toLowerCase().includes(s) ||
            p.crops.toLowerCase().includes(s) ||
            p.symptoms.toLowerCase().includes(s),
      );
  }, [q, tab, cropFilter]);

  const cropCounts = useMemo(() => {
    const inCrop = CROP_PEST_INDEX.filter(
      (p) => cropFilter === ALL_CROPS || p.cropList.includes(cropFilter),
    );
    return {
      insect: inCrop.filter((p) => p.type === "insect").length,
      disease: inCrop.filter((p) => p.type === "disease").length,
    };
  }, [cropFilter]);

  const cropMatches = useMemo(() => {
    const s = cropQuery.trim().toLowerCase();
    return MASTER_CROP_OPTIONS.filter(
      (c) =>
        CROPS_WITH_PEST_GUIDE.has(c.label) &&
        (!s || c.label.includes(s) || c.nameEn.toLowerCase().includes(s)),
    );
  }, [cropQuery]);

  const handlePhoto = async (file: File) => {
    if (!cropContext) {
      toast.error("AI বিশ্লেষণের আগে ফসল নির্বাচন করুন");
      return;
    }
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      toast.error("JPG, PNG বা WebP ছবি ব্যবহার করুন");
      return;
    }
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1024,
        initialQuality: 0.85,
        useWebWorker: true,
      });
      const base64 = await fileToBase64(compressed);
      setPhotoName(file.name);
      setPhotoDataUrl(`data:${compressed.type};base64,${base64}`);
      setPhotoBase64(base64);
      setPhotoMimeType(compressed.type);
      setPhotoResult(null);
      setPhotoError("");
      setPhotoStage("preview");
    } catch (error) {
      console.error(error);
      toast.error("ছবি প্রক্রিয়া করা যায়নি");
    }
  };

  const onPhotoPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handlePhoto(file);
  };

  const analyzePhoto = async () => {
    if (!photoBase64 || !photoMimeType || !cropContext) {
      toast.error("ফসল ও ছবি নির্বাচন করুন");
      return;
    }
    setPhotoStage("analyzing");
    setPhotoError("");
    try {
      const result = await analyzeFn({
        data: { imageBase64: photoBase64, mimeType: photoMimeType, crop: cropContext },
      });
      setPhotoResult(result);
      setPhotoStage(result.detected ? "result" : "error");
      if (!result.detected) setPhotoError(result.reason || "ছবিতে সমস্যা স্পষ্ট নয়");
    } catch (error) {
      console.error(error);
      const raw = (error as Error).message || "";
      setPhotoError(
        /[\\u0980-\\u09FF]/.test(raw) ? raw : "AI বিশ্লেষণ করা যায়নি, আবার চেষ্টা করুন",
      );
      setPhotoStage("error");
    }
  };

  const clearPhoto = () => {
    setPhotoName("");
    setPhotoDataUrl("");
    setPhotoBase64("");
    setPhotoMimeType("");
    setPhotoResult(null);
    setPhotoError("");
    setPhotoStage("idle");
  };

  if (selected) {
    return (
      <SolutionDetail
        problem={selected}
        severity={severity}
        onSeverity={setSeverity}
        photoName={photoName}
        photoResult={photoResult}
        photoDataUrl={photoDataUrl}
        cropContext={cropContext}
        onBack={() => setSelected(null)}
      />
    );
  }

  const chooseCrop = (crop: string) => {
    setCropFilter(crop);
    setCropPickerOpen(false);
    setCropQuery("");
    if (crop !== ALL_CROPS) {
      setCropContext(crop);
      setPhotoResult(null);
      setPhotoStage(photoDataUrl ? "preview" : "idle");
    }
  };

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        overlap
        title="কীটনাশক গাইড"
        subtitle={`${toBn(CROPS_WITH_PEST_GUIDE.size)}টি ফসলের পোকা ও রোগ, সরকারি সূত্রের ওষুধ`}
        onBack={() => navigate({ to: "/ai-bondhu" })}
      />

      <div className="mx-auto max-w-3xl space-y-3 px-4 sm:px-6 -mt-4">
        {/* Step 1: crop */}
        <section className="rounded-2xl border border-border/70 bg-card p-3 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-gray-500">১. আপনার ফসল</p>
            {cropFilter !== ALL_CROPS && (
              <button
                type="button"
                onClick={() => chooseCrop(ALL_CROPS)}
                className="text-xs font-semibold text-primary"
              >
                সব ফসল দেখুন
              </button>
            )}
          </div>
          {!cropPickerOpen ? (
            <button
              type="button"
              onClick={() => setCropPickerOpen(true)}
              className="mt-2 flex w-full items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-2.5 text-left active:scale-[0.99]"
            >
              <span className="text-[2.25rem] leading-none">
                {cropFilter === ALL_CROPS ? (
                  <span className="flex h-[1.25em] w-[1.25em] items-center justify-center rounded-[28%] bg-white ring-1 ring-black/5">
                    <Sprout className="h-6 w-6 text-primary" />
                  </span>
                ) : (
                  <CropIcon crop={cropFilter} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-gray-900">
                  {cropFilter === ALL_CROPS ? "সব ফসল" : cropFilter}
                </span>
                <span className="block text-xs text-gray-500">
                  {cropFilter === ALL_CROPS
                    ? "ফসল বাছলে শুধু সেই ফসলের সমস্যা দেখাবে"
                    : `${toBn(cropCounts.insect)}টি পোকা · ${toBn(cropCounts.disease)}টি রোগ`}
                </span>
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold text-primary">
                বদলান <ChevronDown className="h-4 w-4" />
              </span>
            </button>
          ) : (
            <div className="mt-2">
              <div className="flex h-11 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 focus-within:ring-2 focus-within:ring-primary/40">
                <Search className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  autoFocus
                  value={cropQuery}
                  onChange={(e) => setCropQuery(e.target.value)}
                  placeholder="ফসলের নাম লিখুন... (যেমন: বেগুন)"
                  aria-label="ফসল খুঁজুন"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  aria-label="বন্ধ করুন"
                  onClick={() => {
                    setCropPickerOpen(false);
                    setCropQuery("");
                  }}
                  className="rounded-full p-1 text-gray-400 hover:bg-gray-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid max-h-80 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
                {cropMatches.map((crop) => (
                  <button
                    key={crop.label}
                    type="button"
                    onClick={() => chooseCrop(crop.label)}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition active:scale-95 ${cropFilter === crop.label ? "border-primary bg-primary/10" : "border-gray-100 bg-white"}`}
                  >
                    <span className="text-[2rem] leading-none">
                      <CropIcon crop={crop.id} />
                    </span>
                    <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-gray-800">
                      {crop.label}
                    </span>
                  </button>
                ))}
                {cropMatches.length === 0 && (
                  <p className="col-span-full py-4 text-center text-xs text-gray-500">
                    এই নামে কোনো ফসল পাওয়া যায়নি
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Step 2: problem type + search */}
        <section className="space-y-2.5">
          <p className="px-1 text-xs font-bold text-gray-500">২. সমস্যা বাছুন</p>
          <div className="flex rounded-2xl bg-white p-1 shadow-sm" role="tablist">
            {(["insect", "disease"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors ${
                  tab === t ? "bg-primary text-primary-foreground shadow-sm" : "text-gray-600"
                }`}
              >
                {t === "insect" ? <Bug className="h-4 w-4" /> : <Microscope className="h-4 w-4" />}
                {t === "insect" ? "পোকামাকড়" : "রোগবালাই"}
                <span
                  className={`rounded-full px-1.5 text-[11px] ${tab === t ? "bg-white/20" : "bg-gray-100"}`}
                >
                  {toBn(t === "insect" ? cropCounts.insect : cropCounts.disease)}
                </span>
              </button>
            ))}
          </div>
          <div className="flex h-11 items-center gap-2 rounded-2xl bg-white px-3 shadow-sm">
            <Search className="h-4 w-4 shrink-0 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="পোকা, রোগ বা লক্ষণ লিখুন..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              aria-label="পোকা, রোগ বা লক্ষণ খুঁজুন"
            />
            {q && (
              <button
                type="button"
                aria-label="মুছুন"
                onClick={() => setQ("")}
                className="rounded-full p-1 text-gray-400"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        <section className="space-y-2.5">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className="flex w-full items-stretch gap-3 overflow-hidden rounded-2xl border border-border/70 bg-card p-2.5 text-left shadow-[var(--shadow-card)] transition active:scale-[0.99]"
            >
              <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-green-50">
                {p.photo ? (
                  <img
                    src={p.photo.src}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[2.5rem]">
                    <CropIcon crop={p.cropList[0]} />
                  </span>
                )}
                {p.photo && cropFilter === ALL_CROPS && (
                  <span className="absolute bottom-1 left-1 text-base">
                    <CropIcon crop={p.cropList[0]} />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1 py-0.5">
                <span className="block font-bold leading-snug text-gray-900">{p.name}</span>
                {cropFilter === ALL_CROPS && (
                  <span className="mt-0.5 block truncate text-xs font-semibold text-primary">
                    {p.crops}
                  </span>
                )}
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-gray-600">
                  {p.symptoms}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1">
                  {p.chemicals.length > 0 ? (
                    [...new Set(p.chemicals.map((c) => c.name.split(" ")[0]))]
                      .slice(0, 2)
                      .map((name) => (
                        <span
                          key={name}
                          className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                        >
                          {name}
                        </span>
                      ))
                  ) : (
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
                      রাসায়নিক ছাড়া দমন
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 self-center text-gray-300" />
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-white px-5 py-8 text-center shadow-sm">
              <p className="text-sm font-bold text-gray-800">মিল পাওয়া যায়নি</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                অন্য ফসল বাছুন বা অন্য লক্ষণ দিয়ে খুঁজুন। গুরুতর হলে নিকটস্থ কৃষি কর্মকর্তার
                পরামর্শ নিন।
              </p>
            </div>
          )}
        </section>

        {/* AI photo check */}
        <section className="rounded-2xl border border-dashed border-primary/40 bg-white p-3 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ImagePlus className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900">চিনতে পারছেন না? ছবি দিন</p>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
                পাতা বা পোকার ছবি দিলে AI সম্ভাব্য সমস্যা দেখাবে। এটি নিশ্চিত রোগ নির্ণয় নয়।
              </p>
              {photoName && (
                <p className="mt-1 truncate text-xs font-semibold text-primary">{photoName}</p>
              )}
            </div>
            {photoDataUrl && (
              <button
                type="button"
                aria-label="ছবি সরান"
                onClick={clearPhoto}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <label className="mt-3 block text-xs font-bold text-gray-700" htmlFor="pesticide-crop-context">
            কোন ফসলের ছবি?
          </label>
          <select
            id="pesticide-crop-context"
            value={cropContext}
            onChange={(event) => {
              setCropContext(event.target.value);
              setPhotoResult(null);
              setPhotoStage(photoDataUrl ? "preview" : "idle");
            }}
            className="mt-1 h-10 w-full rounded-xl bg-primary/5 px-3 text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="">ফসল বাছাই করুন</option>
            {ANALYSIS_CROPS.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>
          {photoDataUrl && (
            <img
              src={photoDataUrl}
              alt="AI বিশ্লেষণের জন্য নির্বাচিত ফসলের ছবি"
              className="mt-3 h-40 w-full rounded-xl object-cover"
            />
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary/10 text-xs font-bold text-primary active:bg-primary/20"
            >
              <Camera className="h-4 w-4" /> ক্যামেরা
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gray-100 text-xs font-bold text-gray-800 active:bg-gray-200"
            >
              <ImageIcon className="h-4 w-4" /> গ্যালারি
            </button>
          </div>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="sr-only"
            onChange={onPhotoPick}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={onPhotoPick}
          />
          {photoStage === "preview" && (
            <button
              type="button"
              disabled={!cropContext}
              onClick={() => void analyzePhoto()}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:bg-gray-300"
            >
              <ScanSearch className="h-4 w-4" /> AI রোগ নির্ণয় শুরু করুন
            </button>
          )}
          {photoStage === "analyzing" && (
            <div className="mt-3 rounded-xl bg-sky-50 p-3 text-center text-xs font-bold text-sky-900">
              <Loader2 className="mx-auto mb-1 h-5 w-5 animate-spin" />
              ছবিটি বিশ্লেষণ করা হচ্ছে...
            </div>
          )}
          {photoStage === "error" && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-bold text-amber-900">{photoError}</p>
              <button
                type="button"
                onClick={() => setPhotoStage("preview")}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-amber-800"
              >
                <RefreshCw className="h-3.5 w-3.5" /> আবার চেষ্টা করুন
              </button>
            </div>
          )}
          {photoStage === "result" && photoResult && (
            <AiResultCard
              result={photoResult}
              cropContext={cropContext}
              imageDataUrl={photoDataUrl}
            />
          )}
        </section>

        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-xs leading-relaxed text-amber-900">
            আগে জৈব পদ্ধতি চেষ্টা করুন। রাসায়নিক দিলে প্যাকেটের লেবেল মেনে চলুন — বেশি মাত্রা
            ফসল, মাটি ও আপনার শরীরের ক্ষতি করে।
          </p>
        </div>
      </div>
    </main>
  );
}

function AiResultCard({
  result,
  cropContext,
  imageDataUrl,
  compact = false,
}: {
  result: DiseaseResult;
  cropContext: string;
  imageDataUrl: string;
  compact?: boolean;
}) {
  const severityColor =
    result.severity === "high"
      ? "text-red-700 bg-red-50"
      : result.severity === "medium"
        ? "text-amber-700 bg-amber-50"
        : "text-emerald-700 bg-emerald-50";
  return (
    <div
      className={`mt-3 rounded-2xl border border-emerald-200 bg-white p-3 ${compact ? "shadow-sm" : ""}`}
    >
      <div className="flex items-start gap-3">
        {imageDataUrl && (
          <img
            src={imageDataUrl}
            alt="বিশ্লেষিত ফসলের ছবি"
            className="h-14 w-14 rounded-xl object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-extrabold text-gray-900">
              সম্ভাব্য ফলাফল: {result.diseaseName}
            </p>
            <span className={`rounded-full px-2 py-1 text-xs font-bold ${severityColor}`}>
              মাত্রা: {SEVERITY_LABEL[result.severity]}
            </span>
            {typeof result.confidence === "number" && (
              <span className="rounded-full bg-sky-50 px-2 py-1 text-xs font-bold text-sky-700">
                নিশ্চয়তা: {toBn(String(result.confidence))}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">ফসল: {cropContext} • AI সহায়ক বিশ্লেষণ</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-gray-700">{result.description}</p>
      {result.treatments.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-emerald-900">প্রথমে যা করতে পারেন</p>
          <ul className="mt-1.5 space-y-1 text-xs text-gray-700">
            {result.treatments.slice(0, 3).map((item, index) => (
              <li key={index} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {result.prevention.length > 0 && (
        <div className="mt-3 rounded-xl bg-sky-50 p-2.5">
          <p className="text-xs font-bold text-sky-900">পরবর্তী প্রতিরোধ</p>
          <p className="mt-1 text-xs leading-relaxed text-sky-800">
            {result.prevention.slice(0, 2).join(" • ")}
          </p>
        </div>
      )}
      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900">
        AI ফলাফল নিশ্চিত রোগ নির্ণয় নয়। রাসায়নিক ব্যবহারের আগে product label, PHI/PPE এবং
        স্থানীয় কৃষি কর্মকর্তার পরামর্শ যাচাই করুন।
      </div>
    </div>
  );
}

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function SolutionDetail({
  problem,
  severity,
  onSeverity,
  photoName,
  photoResult,
  photoDataUrl,
  cropContext,
  onBack,
}: {
  problem: CropPestEntry;
  severity: Severity;
  onSeverity: (s: Severity) => void;
  photoName: string;
  photoResult: DiseaseResult | null;
  photoDataUrl: string;
  cropContext: string;
  onBack: () => void;
}) {
  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        overlap
        title={problem.name}
        subtitle={`ফসল: ${problem.crops}`}
        onBack={onBack}
        icon={<CropIcon crop={problem.cropList[0]} className="text-3xl" />}
      />

      {problem.photo && (
        <figure className="mx-auto -mt-4 max-w-3xl px-4 sm:px-6">
          <img
            src={problem.photo.src}
            alt={problem.name}
            className="aspect-[4/3] w-full rounded-2xl bg-gray-100 object-cover shadow-[var(--shadow-card)]"
          />
          <figcaption className="mt-1 px-1 text-[10px] text-gray-500">
            ছবি:{" "}
            {problem.photo.url ? (
              <a
                href={problem.photo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                {problem.photo.credit}, {problem.photo.license}, Wikimedia Commons
              </a>
            ) : (
              problem.photo.credit
            )}
          </figcaption>
        </figure>
      )}

      {photoResult && cropContext && (
        <section className="px-4 mt-4">
          <AiResultCard
            result={photoResult}
            cropContext={cropContext}
            imageDataUrl={photoDataUrl}
            compact
          />
        </section>
      )}

      <section className="mx-auto max-w-3xl px-4 sm:px-6 mt-4 space-y-3">
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <p className="text-xs font-bold text-gray-500">সম্ভাব্য সমস্যা</p>
          </div>
          <p className="text-sm leading-relaxed text-gray-800">{problem.symptoms}</p>
          <p className="mt-2 text-xs text-gray-600">
            <span className="font-bold">কখন স্প্রে:</span> {TRIGGER_LABEL[problem.trigger]}
            {problem.threshold ? ` — ${problem.threshold}` : ""}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <p className="text-xs font-bold text-gray-700">আক্রমণ কতটা?</p>
            <div className="flex gap-1.5">
              {(Object.keys(SEVERITY_LABEL) as Severity[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onSeverity(level)}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${severity === level ? "bg-primary text-primary-foreground" : "bg-gray-100 text-gray-700"}`}
                >
                  {SEVERITY_LABEL[level]}
                </button>
              ))}
            </div>
          </div>
          {severity === "low" && (
            <p className="mt-2 text-xs text-green-800">
              হালকা আক্রমণে আগে নিচের জৈব পদ্ধতি চেষ্টা করুন; প্রায়ই রাসায়নিক লাগে না।
            </p>
          )}
          {severity === "high" && (
            <p className="mt-2 text-xs text-red-800">
              আক্রমণ বেশি হলে দেরি না করে নিচের সূত্রভিত্তিক ওষুধ লেবেল মেনে দিন ও কৃষি কর্মকর্তাকে জানান।
            </p>
          )}
          {photoName && (
            <p className="mt-2 truncate text-xs text-emerald-700">
              ছবি যোগ করা হয়েছে: {photoName}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
          <p className="text-xs font-bold text-sky-900">৩ ধাপের নিরাপদ পদ্ধতি</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs font-bold text-sky-900">
            <span className="rounded-xl bg-white/80 px-2 py-2">১. সমস্যা মিলান</span>
            <span className="rounded-xl bg-white/80 px-2 py-2">২. জৈব পদ্ধতি</span>
            <span className="rounded-xl bg-white/80 px-2 py-2">৩. লেবেল মেনে চলুন</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 sm:px-6 mt-4">
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Leaf className="h-5 w-5 text-green-700" />
            <h2 className="font-bold text-green-900">জৈব পদ্ধতি (আগে চেষ্টা করুন)</h2>
          </div>
          <ul className="space-y-2">
            {problem.organic.map((o, i) => (
              <li key={i} className="flex gap-2 text-sm text-green-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                <span className="flex-1">{o}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 sm:px-6 mt-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <FlaskConical className="h-5 w-5 text-amber-600" />
            <h2 className="font-bold text-gray-900">রাসায়নিক (শেষ উপায়)</h2>
          </div>
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            নিচের তথ্যটি সাধারণ গাইড। পণ্যের formulation, registration ও label অনুযায়ী dose এবং
            ব্যবহার পদ্ধতি অবশ্যই যাচাই করুন।
          </div>
          {problem.chemicals.length === 0 && (
            <p className="rounded-xl bg-gray-50 p-3 text-sm leading-relaxed text-gray-800">
              {problem.noSprayNote ??
                "সরকারি সূত্রে এই সমস্যার জন্য কোনো রাসায়নিকের মাত্রা দেওয়া নেই — উপরের জৈব পদ্ধতি মেনে চলুন ও কৃষি কর্মকর্তার পরামর্শ নিন।"}
            </p>
          )}
          <div className="space-y-3">
            {problem.chemicals.map((c, i) => (
              <div key={i} className="border border-gray-100 rounded-xl p-3 bg-gray-50">
                <p className="flex items-center gap-1.5 font-bold text-sm text-gray-900">
                  <Pill className="h-4 w-4 shrink-0 text-primary" /> {c.name}
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-gray-500">মাত্রা</p>
                    <p className="text-gray-800 font-medium">{c.dose}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">প্রয়োগ</p>
                    <p className="text-gray-800 font-medium">{c.method}</p>
                  </div>
                </div>
                <a
                  href={c.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-[11px] text-emerald-700 underline underline-offset-2"
                >
                  সূত্র: {c.source.label}
                </a>
              </div>
            ))}
          </div>
          {problem.chemicals.length > 0 && (
            <StoreSuggestions
              className="mt-3"
              surface="pesticide"
              recs={recommendationsFromText(problem.chemicals.map((c) => c.name))}
            />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 sm:px-6 mt-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <h2 className="font-bold text-red-900">নিরাপত্তা সতর্কতা</h2>
          </div>
          <ul className="space-y-1.5 text-sm text-red-900">
            <li className="flex gap-2">
              <HardHat className="mt-0.5 h-4 w-4 shrink-0" /> <span>সুরক্ষা সরঞ্জাম (মাস্ক, গ্লাভস) পরুন</span>
            </li>
            <li className="flex gap-2">
              <Wind className="mt-0.5 h-4 w-4 shrink-0" /> <span>ফুলে মৌমাছি থাকলে এবং বাতাস বেশি হলে স্প্রে এড়িয়ে চলুন</span>
            </li>
            <li className="flex gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {problem.phi
                  ? `ফসল তোলার অন্তত ${problem.phi} আগে স্প্রে বন্ধ রাখুন; label-এর PHI অগ্রাধিকার দিন`
                  : "ফসল তোলার আগে কত দিন স্প্রে বন্ধ রাখতে হবে তা প্যাকেটের লেবেলে (PHI) দেখে মেনে চলুন"}
              </span>
            </li>
            <li className="flex gap-2">
              <Droplets className="mt-0.5 h-4 w-4 shrink-0" /> <span>ব্যবহারের পর হাত-মুখ ভালো করে ধুয়ে নিন এবং পাত্র নিরাপদে নষ্ট করুন</span>
            </li>
            <li className="flex gap-2">
              <Baby className="mt-0.5 h-4 w-4 shrink-0" /> <span>শিশু ও পশু থেকে দূরে রাখুন</span>
            </li>
          </ul>
        </div>
        <div className="text-xs text-gray-500 leading-relaxed px-1 pt-3">
          <p>* তথ্যসূত্র (ফসল পরিকল্পনা ও সবজি গাইডের স্প্রে পরামর্শের সাথে একই):</p>
          <ul className="mt-1 space-y-0.5">
            {problem.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 underline underline-offset-2"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-1">ব্যবহারের পূর্বে স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={async () => {
            const text = `${problem.name} — ${problem.crops}\nলক্ষণ: ${problem.symptoms}\nআক্রান্তি: ${SEVERITY_LABEL[severity]}\n\nকৃষক বন্ধু কীটনাশক গাইড`;
            if (navigator.share) {
              try {
                await navigator.share({ title: problem.name, text });
              } catch {
                /* cancelled */
              }
            } else {
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
            }
          }}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-800 active:bg-gray-50"
        >
          <Share2 className="h-4 w-4" /> শেয়ার
        </button>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-bold text-white active:bg-emerald-800"
        >
          অন্য সমস্যা দেখুন <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </main>
  );
}
