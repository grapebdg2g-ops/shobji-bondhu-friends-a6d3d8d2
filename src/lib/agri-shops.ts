export const SHOP_CATEGORIES = {
  fertilizer: "সার",
  seed: "বীজ",
  pesticide: "কীটনাশক",
  machinery: "যন্ত্রপাতি",
  nursery: "নার্সারি",
  other: "অন্যান্য",
} as const;
export type ShopCategory = keyof typeof SHOP_CATEGORIES;

/** Great-circle distance in kilometres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Shops with coordinates sorted nearest first; shops without coordinates keep their order at the end. */
export function sortByDistance<T extends { lat: number | null; lng: number | null }>(
  shops: T[],
  from: { lat: number; lng: number } | null,
): (T & { km: number | null })[] {
  const withKm = shops.map((s) => ({
    ...s,
    km:
      from && s.lat !== null && s.lng !== null
        ? distanceKm(from, { lat: s.lat, lng: s.lng })
        : null,
  }));
  if (!from) return withKm;
  return withKm
    .map((s, i) => ({ s, i }))
    .sort((x, y) => {
      if (x.s.km === null && y.s.km === null) return x.i - y.i;
      if (x.s.km === null) return 1;
      if (y.s.km === null) return -1;
      return x.s.km - y.s.km;
    })
    .map(({ s }) => s);
}

export function mapsLink(shop: {
  lat: number | null;
  lng: number | null;
  name: string;
  address: string | null;
  upazila: string | null;
  district: string;
}) {
  if (shop.lat !== null && shop.lng !== null)
    return `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`;
  const q = [shop.name, shop.address, shop.upazila, shop.district].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Fallback when the directory has no shops yet: search Google Maps around the farmer. */
export function nearbySearchLink(from: { lat: number; lng: number } | null, place: string | null) {
  const what = "সার বীজ কীটনাশকের দোকান";
  if (from)
    return `https://www.google.com/maps/search/${encodeURIComponent(what)}/@${from.lat},${from.lng},14z`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${what} ${place ?? ""}`.trim())}`;
}
