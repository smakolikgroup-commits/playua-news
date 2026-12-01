import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GAME_COVERS = [
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
];

export async function GET() {
  try {
    const query = encodeURIComponent("game OR steam OR playstation OR nintendo OR xbox");
    const url = `https://algolia.com{query}&tags=story&hitsPerPage=14`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ items: [], error: `HTTP ${res.status}` });
    }
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];

    const items = hits
      .filter((h: Record<string, unknown>) => h && typeof h.title === "string" && h.url)
      .slice(0, 10)
      .map((h: Record<string, unknown>, idx: number) => {
        const rawUrl = String(h.url || "");
        let domain = "Gaming News";
        try {
          domain = new URL(rawUrl).hostname.replace(/^www\./, "");
        } catch {
          // ignore
        }

        return {
          title: String(h.title).trim(),
          link: rawUrl,
          description: `Свіжий інфопривід із видання ${domain}. Натисніть «Імпортувати», щоб ШІ переклав новину на всі 7 мов.`,
          image: GAME_COVERS.at(idx % GAME_COVERS.length) || GAME_COVERS.at(0)!,
          source: domain,
        };
      });

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json({
      items: [],
      error: err instanceof Error ? err.message : "Fetch error",
    });
  }
}