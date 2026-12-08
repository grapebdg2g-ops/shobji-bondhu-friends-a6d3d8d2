import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dailyAdvice, sprayNow } from "./weather-advice";
import type { DailyPoint, Forecast } from "./weather-types";

const day = (o: Partial<DailyPoint> = {}): DailyPoint => ({
  date: "2026-12-09",
  temp_max: 27,
  temp_min: 16,
  precipitation_sum: 0,
  precipitation_probability_max: 5,
  weather_code: 1,
  ...o,
});

const forecast = (o: { wind?: number; rain?: number; code?: number } = {}): Forecast => ({
  current: {
    temperature: 25,
    weather_code: o.code ?? 1,
    precipitation_prob: 0,
    wind_speed: o.wind ?? 6,
    humidity: 60,
    is_day: true,
    time: "",
  },
  hourly: Array.from({ length: 24 }, (_, i) => ({
    time: String(i),
    temperature: 24,
    precipitation_probability: i === 3 ? (o.rain ?? 0) : 0,
    weather_code: 1,
  })),
  daily: [],
  past_rainfall: [],
});

describe("daily weather advice", () => {
  it("calls a clear day good", () => assert.equal(dailyAdvice(day()).level, "good"));
  it("puts a storm above everything", () =>
    assert.equal(dailyAdvice(day({ weather_code: 95, temp_min: 8 })).level, "danger"));
  it("treats 44 mm as heavy rain", () =>
    assert.equal(dailyAdvice(day({ precipitation_sum: 44, weather_code: 63 })).level, "danger"));
  it("warns against spraying when rain is likely", () => {
    const a = dailyAdvice(day({ precipitation_probability_max: 75 }));
    assert.equal(a.level, "caution");
    assert.match(a.title, /স্প্রে/);
  });
  it("protects seedbeds at 13 °C", () => assert.match(dailyAdvice(day({ temp_min: 13 })).title, /বীজতলা/));
  it("does not raise cold advice at 14 °C", () => assert.equal(dailyAdvice(day({ temp_min: 14 })).level, "good"));
  it("flags fog", () => assert.match(dailyAdvice(day({ weather_code: 45 })).title, /কুয়াশা/));
  it("flags heat from 36 °C", () => assert.match(dailyAdvice(day({ temp_max: 36 })).title, /গরম/));
});

describe("spray now", () => {
  it("allows spraying in calm dry weather", () => assert.equal(sprayNow(forecast()).ok, true));
  it("blocks spraying when rain is coming within 6 hours", () =>
    assert.equal(sprayNow(forecast({ rain: 60 })).ok, false));
  it("blocks spraying above 15 km/h wind", () => assert.equal(sprayNow(forecast({ wind: 16 })).ok, false));
  it("blocks spraying in a thunderstorm", () => assert.equal(sprayNow(forecast({ code: 95 })).ok, false));
});
