import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface FeedItem {
  title: string;
  link: string;
  description: string;
  image: string;
  source: string;
}

export async function GET() {
  const items: FeedItem[] = [];

  // 1. Відкриті ігрові новини через JSON API (Reddit r/Games та r/pcgaming)
  const jsonFeeds = [
    { name: "r/Games News", url: "https://reddit.com" },
    { name: "PC Gaming", url: "https://reddit.com" },
  ];

  await Promise.all(
    jsonFeeds.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          cache: "no-store",
          headers: {
            "User-Agent": "web:playua-news-portal:v1.0.0 (by /u/playua_editor)",
            Accept: "application/json",
          },
        });
        if (!res.ok) return;
        const json = await res.json();
        const children = json?.data?.children || [];

        for (const child of children) {
          const d = child?.data;
          if (!d || d.stickied || !d.title) continue;

          const previewImg = d.preview?.images?.at(0)?.source?.url?.replace(/&amp;/g, "&");
          const thumb =
            d.thumbnail && d.thumbnail.startsWith("http") ? d.thumbnail : "";

          items.push({
            title: String(d.title).trim(),
            link: String(d.url || `https://reddit.com${d.permalink}`),
            description: String(
              d.selftext || `Обговорення та деталі новини з ${d.domain || src.name}.`
            )
              .replace(/\s+/g, " ")
              .trim()
              .slice(0, 380),
            image:
              previewImg ||
              thumb ||
              "https://unsplash.com",
            source: d.domain && !d.domain.startsWith("self.") ? d.domain : src.name,
          });
        }
      } catch {
        // skip
      }
    })
  );

  // 2. Резервний відкритий XML-фід Steam News
  if (items.length === 0) {
    try {
      const res = await fetch("https://steampowered.com", {
        cache: "no-store",
      });
      if (res.ok) {
        const xml = await res.text();
        const blocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].slice(0, 8);
        for (const m of blocks) {
          const b = m.at(0) || "";
          const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(b)?.at(1)?.replace(/<!\[CDATA\[|\]\]>|<[^>]+>/g, "").trim();
          const l = /<link[^>]*>([\s\S]*?)<\/link>/i.exec(b)?.at(1)?.trim() || "";
          const desc = /<description[^>]*>([\s\S]*?)<\/description>/i.exec(b)?.at(1)?.replace(/<!\[CDATA\[|\]\]>|<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 380) || "";
          if (t) {
            items.push({
              title: t,
              link: l,
              description: desc,
              image: "https://unsplash.com",
              source: "Steam News",
            });
          }
        }
      }
    } catch {
      // skip
    }
  }

  return NextResponse.json({ items: items.slice(0, 12) });
}