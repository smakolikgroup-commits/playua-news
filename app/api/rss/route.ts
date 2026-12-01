import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SOURCES = [
  { name: "IGN", feed: "https://feedburner.com" },
  { name: "GameSpot", feed: "https://gamespot.com" },
  { name: "Polygon", feed: "https://polygon.com" },
  { name: "Steam News", feed: "https://steampowered.com" },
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
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36",
            Accept: "application/rss+xml, application/xml, text/xml, */*",
          },
        });
        if (!res.ok) return;
        const xml = await res.text();
        const itemBlocks = [...xml.matchAll(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi)].slice(0, 3);

        for (const match of itemBlocks) {
          const block = match.at(0) || "";
          const title = extractTag(block, "title");
          const linkTag = extractTag(block, "link");
          const linkHrefMatch = /<link[^>]+href=["']([^"']+)["']/i.exec(block);
          const link = linkTag || (linkHrefMatch && linkHrefMatch.at(1) ? linkHrefMatch.at(1)! : "");
          const description = (
            extractTag(block, "description") ||
            extractTag(block, "summary") ||
            extractTag(block, "content") ||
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