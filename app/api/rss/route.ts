import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SOURCES = [
  { name: "PC Gamer", feed: "https://pcgamer.com" },
  { name: "Eurogamer", feed: "https://eurogamer.net" },
  { name: "GameSpot", feed: "https://gamespot.com" },
  { name: "Rock Paper Shotgun", feed: "https://rockpapershotgun.com" },
];

function clean(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = re.exec(block);
  return m && m.at(1) ? clean(m.at(1)!) : "";
}

function extractImage(block: string): string {
  const patterns = [
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["']/i,
    /<img[^>]+src=["']([^"']+)["']/i,
  ];
  for (const re of patterns) {
    const m = re.exec(block);
    if (m && m.at(1)) {
      return m.at(1)!.replace(/&amp;/g, "&");
    }
  }
  return "https://unsplash.com";
}

export async function GET() {
  const allItems: Array<{
    title: string;
    link: string;
    description: string;
    image: string;
    source: string;
  }> = [];

  await Promise.all(
    SOURCES.map(async (src) => {
      try {
        const res = await fetch(src.feed, {
          cache: "no-store",
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; PlayUA-Bot/1.0)",
            Accept: "application/rss+xml, application/xml, text/xml, */*",
          },
        });
        if (!res.ok) return;
        const xml = await res.text();
        const itemBlocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].slice(0, 3);

        for (const match of itemBlocks) {
          const block = match.at(0) || "";
          const title = extractTag(block, "title");
          const link = extractTag(block, "link");
          const description = (
            extractTag(block, "description") ||
            extractTag(block, "content:encoded")
          ).slice(0, 420);

          if (title) {
            allItems.push({
              title,
              link,
              description,
              image: extractImage(block),
              source: src.name,
            });
          }
        }
      } catch {
        // ignore failed feed
      }
    })
  );

  return NextResponse.json({ items: allItems });
}