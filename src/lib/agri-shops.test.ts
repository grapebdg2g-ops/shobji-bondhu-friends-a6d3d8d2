import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { distanceKm, mapsLink, sortByDistance } from "./agri-shops";

describe("agri shop helpers", () => {
  it("measures Dhaka to Gazipur at roughly 30 km", () => {
    const km = distanceKm({ lat: 23.8103, lng: 90.4125 }, { lat: 23.9999, lng: 90.4203 });
    assert.ok(km > 18 && km < 25, String(km));
  });
  it("puts nearest shops first and unknown locations last", () => {
    const shops = [
      { id: "none", lat: null, lng: null },
      { id: "far", lat: 24.5, lng: 90.4 },
      { id: "near", lat: 23.82, lng: 90.41 },
    ];
    const sorted = sortByDistance(shops, { lat: 23.81, lng: 90.41 });
    assert.deepEqual(
      sorted.map((s) => s.id),
      ["near", "far", "none"],
    );
  });
  it("keeps the original order without a location", () => {
    const shops = [
      { id: "a", lat: 24, lng: 90 },
      { id: "b", lat: null, lng: null },
    ];
    assert.deepEqual(
      sortByDistance(shops, null).map((s) => s.km),
      [null, null],
    );
  });
  it("links to directions when coordinates exist, otherwise a search", () => {
    assert.match(
      mapsLink({ lat: 23.8, lng: 90.4, name: "x", address: null, upazila: null, district: "ঢাকা" }),
      /dir\/\?api=1&destination=23.8,90.4/,
    );
    assert.match(
      mapsLink({
        lat: null,
        lng: null,
        name: "রহিম ট্রেডার্স",
        address: null,
        upazila: "সাভার",
        district: "ঢাকা",
      }),
      /search\/\?api=1&query=/,
    );
  });
});
