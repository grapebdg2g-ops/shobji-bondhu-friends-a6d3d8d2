import { afterEach, describe, expect, it } from "bun:test";
import { newsPostPreview, safeNewsUrl } from "./news-preview";
import { extractNewsImage, verifyNewsImage } from "./news-preview.server";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

describe("news source previews", () => {
  it("keeps the source link and news headline from existing কৃষক বার্তা posts", () => {
    expect(newsPostPreview({ user_name: "কৃষক বার্তা", content: "📰 বাজারদর | সবজির দাম\n\nআজকের খবর\nসূত্র: সংবাদ\nhttps://example.com/news" })).toEqual({ url: "https://example.com/news", title: "সবজির দাম", source: "সংবাদ", summary: "আজকের খবর" });
  });
  it("uses the publisher featured image, including relative and entity-encoded URLs", () => {
    expect(extractNewsImage(`<meta content='/photo.jpg?a=1&amp;b=2' property='og:image'>`, "https://example.com/news")).toBe("https://example.com/photo.jpg?a=1&b=2");
  });
  it("rejects private and unsafe image or source URLs", () => {
    for (const url of ["https://127.0.0.1/a", "https://10.0.0.1", "https://localhost", "https://host.internal", "javascript:alert(1)"]) expect(safeNewsUrl(url)).toBeNull();
  });
  it("does not invent an image when the publisher provides none", () => {
    expect(extractNewsImage("<title>News</title>", "https://example.com/news")).toBeNull();
  });
  it("rejects a broken image before choosing a news photograph", async () => {
    globalThis.fetch = Object.assign(async () => new Response("not found", { status: 404 }), { preconnect: realFetch.preconnect });
    expect(await verifyNewsImage("https://example.com/photo.jpg")).toBeNull();
  });
  it("accepts a reachable publisher photograph", async () => {
    globalThis.fetch = Object.assign(async () => new Response(new Uint8Array([255, 216, 255]), { headers: { "content-type": "image/jpeg" } }), { preconnect: realFetch.preconnect });
    expect(await verifyNewsImage("https://example.com/photo.jpg")).toBe("https://example.com/photo.jpg");
  });
  it("does not follow an image redirect to a private address", async () => {
    let calls = 0;
    globalThis.fetch = Object.assign(async () => { calls++; return new Response(null, { status: 302, headers: { location: "https://127.0.0.1/photo" } }); }, { preconnect: realFetch.preconnect });
    expect(await verifyNewsImage("https://example.com/photo.jpg")).toBeNull();
    expect(calls).toBe(1);
  });
});