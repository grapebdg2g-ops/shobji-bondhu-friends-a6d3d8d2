import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  MapPin,
  Cloud,
  CloudFog,
  CloudSun,
  Droplets,
  Umbrella,
  Wind,
  Sun,
  CloudRain,
  CloudLightning,
  Navigation,
  SprayCan,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip } from "recharts";
import { getWeatherForecast } from "@/lib/weather.functions";
import { weatherCodeBn } from "@/lib/weather-rules";
import {
  dailyAdvice,
  sprayNow,
  WEATHER_ADVICE_SOURCES,
  type AdviceLevel,
} from "@/lib/weather-advice";
import { BackButton } from "@/components/krishi/back-button";
import { useUser } from "@/contexts/user-context";
import type { Forecast } from "@/lib/weather-types";
import { NotificationToggle } from "@/components/krishi/notification-toggle";
import { ErrorMessage } from "@/components/krishi/error-message";
import { useGeolocation } from "@/hooks/use-geolocation";
import { toBn } from "@/lib/bn";

export const Route = createFileRoute("/weather")({
  component: WeatherPage,
  head: () => ({
    meta: [
      { title: "আবহাওয়া — কৃষক বন্ধু" },
      { property: "og:title", content: "আবহাওয়া — কৃষক বন্ধু" },
      { property: "og:description", content: "আপনার জেলার আজকের ও আগামী ৭ দিনের আবহাওয়া ও কৃষি পরামর্শ।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content: "আপনার জেলার আজকের ও আগামী ৭ দিনের আবহাওয়া + কৃষি পরামর্শ।",
      },
    ],
  }),
});

function weatherIcon(code: number, className = "h-6 w-6") {
  if (code >= 95) return <CloudLightning className={className} />;
  if (code >= 51) return <CloudRain className={className} />;
  if (code >= 45) return <CloudFog className={className} />;
  if (code === 3) return <Cloud className={className} />;
  if (code >= 1) return <CloudSun className={className} />;
  return <Sun className={className} />;
}

const BN_DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];

const LEVEL_STYLE: Record<AdviceLevel, { dot: string; text: string; bg: string }> = {
  good: { dot: "bg-emerald-500", text: "text-emerald-800", bg: "bg-emerald-50" },
  caution: { dot: "bg-amber-500", text: "text-amber-900", bg: "bg-amber-50" },
  danger: { dot: "bg-red-500", text: "text-red-800", bg: "bg-red-50" },
};

/** "এখন", "সকাল ৬টা", "রাত ১১টা" in Dhaka time. */
function bnHourLabel(iso: string, first: boolean): string {
  if (first) return "এখন";
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Dhaka" }).format(
      new Date(iso),
    ),
  );
  const part =
    h >= 5 && h < 12 ? "সকাল" : h < 15 && h >= 12 ? "দুপুর" : h >= 15 && h < 18 ? "বিকাল" : h >= 18 && h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${toBn(h % 12 || 12)}টা`;
}

function bnDate(iso: string): string {
  return new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
}

function WeatherPage() {
  const { user } = useUser();
  const district = user?.district ?? "ঢাকা";
  const upazila = user?.upazila ?? null;

  const fetchForecast = useServerFn(getWeatherForecast);
  const { pos, status: geoStatus, request: requestGeo } = useGeolocation(true);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["weather-full", district, upazila, pos?.lat ?? null, pos?.lng ?? null],
    queryFn: () =>
      fetchForecast({
        data: { district, upazila, lat: pos?.lat ?? null, lng: pos?.lng ?? null },
      }),
    enabled: !!district,
    staleTime: 15 * 60_000,
  });

  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-12 pt-6 text-white sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <BackButton to="/dashboard" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-tight">আবহাওয়া</h1>
            <p className="flex items-center gap-1 text-xs text-white/80">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {pos ? "আপনার এখনকার জায়গা" : upazila ? `${upazila}, ${district}` : district}
              </span>
            </p>
          </div>
          {!pos && geoStatus !== "loading" && geoStatus !== "unavailable" && (
            <button
              onClick={requestGeo}
              data-guest-allow
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold ring-1 ring-white/25 transition hover:bg-white/25"
            >
              <Navigation className="h-4 w-4" />
              আমার জায়গা
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {isLoading && (
          <div className="-mt-8 space-y-4" aria-label="লোড হচ্ছে">
            <div className="h-44 animate-pulse rounded-2xl bg-card shadow-[var(--shadow-card)]" />
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            <div className="h-64 animate-pulse rounded-2xl bg-muted" />
          </div>
        )}
        {(error || (data && !data.forecast)) && (
          <div className="-mt-8">
            <ErrorMessage
              title="আবহাওয়া তথ্য আনা যায়নি"
              description="ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"
              onRetry={isFetching ? undefined : () => void refetch()}
            />
          </div>
        )}

        {data?.forecast && <WeatherContent forecast={data.forecast} />}

        <NotificationToggle />
      </div>
    </main>
  );
}

function WeatherContent({ forecast }: { forecast: Forecast }) {
  const c = forecast.current;
  const spray = sprayNow(forecast);
  const chartData = forecast.past_rainfall.map((p) => ({
    name: BN_DAYS[new Date(p.date).getDay()],
    rainfall: Math.round(p.rainfall * 10) / 10,
  }));

  return (
    <>
      {/* Current */}
      <section className="-mt-8">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">এখন</p>
              <p className="mt-1 text-5xl font-bold text-foreground">
                {toBn(Math.round(c.temperature))}°
              </p>
              <p className="mt-1 text-sm text-foreground">{weatherCodeBn(c.weather_code)}</p>
            </div>
            <div className="text-primary">{weatherIcon(c.weather_code, "h-16 w-16")}</div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
            <div className="text-center">
              <Umbrella className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">বৃষ্টির সম্ভাবনা</p>
              <p className="text-sm font-bold">{toBn(c.precipitation_prob)}%</p>
            </div>
            <div className="text-center">
              <Wind className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">বাতাস</p>
              <p className="text-sm font-bold">{toBn(Math.round(c.wind_speed))} কিমি/ঘণ্টা</p>
            </div>
            <div className="text-center">
              <Droplets className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">আর্দ্রতা</p>
              <p className="text-sm font-bold">{toBn(Math.round(c.humidity))}%</p>
            </div>
          </div>
          <div
            className={`mt-4 flex items-start gap-3 rounded-xl p-3 ${spray.ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}
          >
            <SprayCan className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">
                {spray.ok ? "এখন স্প্রে করা যাবে" : "এখন স্প্রে করবেন না"}
              </p>
              <p className="text-xs opacity-90">{spray.reason}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Hourly */}
      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">আগামী ২৪ ঘণ্টা</h2>
          <span className="text-xs text-muted-foreground">পাশে সরিয়ে দেখুন</span>
        </div>
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
          {forecast.hourly.map((h, i) => (
            <div
              key={h.time}
              className={`w-[5.5rem] shrink-0 snap-start rounded-xl border p-3 text-center ${i === 0 ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}
            >
              <p className="text-xs font-semibold text-muted-foreground">{bnHourLabel(h.time, i === 0)}</p>
              <div className="my-1.5 flex justify-center text-primary">
                {weatherIcon(h.weather_code, "h-6 w-6")}
              </div>
              <p className="text-sm font-bold">{toBn(Math.round(h.temperature))}°</p>
              <p className="mt-0.5 flex items-center justify-center gap-0.5 text-xs text-blue-700">
                <Umbrella className="h-3 w-3" />
                {toBn(h.precipitation_probability)}%
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 7-day forecast with the day's farm advice */}
      <section className="mt-6">
        <h2 className="mb-2 text-base font-bold text-foreground">৭ দিনের পূর্বাভাস ও কাজের পরামর্শ</h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {forecast.daily.map((d, i) => {
            const day = i === 0 ? "আজ" : BN_DAYS[new Date(d.date).getDay()];
            const advice = dailyAdvice(d);
            const st = LEVEL_STYLE[advice.level];
            return (
              <div key={d.date} className="p-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 shrink-0">
                    <p className="text-sm font-bold">{day}</p>
                    <p className="text-xs text-muted-foreground">{bnDate(d.date)}</p>
                  </div>
                  <div className="text-primary">{weatherIcon(d.weather_code)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">{weatherCodeBn(d.weather_code)}</p>
                    <p className="text-xs text-blue-700">বৃষ্টি {toBn(d.precipitation_probability_max)}%</p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-bold">
                    {toBn(Math.round(d.temp_max))}° / {toBn(Math.round(d.temp_min))}°
                  </span>
                </div>
                <div className={`mt-2 rounded-xl px-3 py-2 ${st.bg} ${st.text}`}>
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${st.dot}`} />
                    {advice.title}
                  </p>
                  {advice.tips.length > 0 && (
                    <ul className="mt-1 space-y-0.5 pl-[18px] text-xs">
                      {advice.tips.map((t) => (
                        <li key={t} className="list-disc">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{WEATHER_ADVICE_SOURCES}</p>
      </section>

      {/* Past 7-day rainfall */}
      {chartData.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-base font-bold text-foreground">গত ৭ দিনের বৃষ্টি (মিমি)</h2>
          <div className="h-48 rounded-2xl border border-border bg-card p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => toBn(v)} width={28} />
                <RTooltip formatter={(v: number) => [`${toBn(v)} মিমি`, "বৃষ্টি"]} />
                <Bar dataKey="rainfall" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </>
  );
}
