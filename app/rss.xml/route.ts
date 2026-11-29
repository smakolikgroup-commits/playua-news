import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { LANGUAGES, LangCode } from "@/lib/i18n";

export const dynamic = "force-dynamic";

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(request: NextRequest) {
  const baseUrl = "https://vercel.app";
  const langParam = request.nextUrl.searchParams.get("lang");
  const validLang = LANGUAGES.some((l) => l.code === langParam)
    ? (langParam as LangCode)
    : undefined;

  const posts = await db.post.findMany({
    where: validLang ? { lang: validLang } : undefined,
    include: { category: true },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const channelTitle = validLang
    ? `PLAYUA — Ігрове та гік-медіа (${validLang.toUpperCase()})`
    : "PLAYUA — Ігрове та гік-медіа";

  const itemsXml = posts
    .map((post) => {
      const postUrl = `${baseUrl}/news/${post.slug}`;
      const cleanDescription = post.content
        .replace(/[#>*`]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 320);

      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${post.createdAt.toUTCString()}</pubDate>
      <category>${escapeXml(post.category.name)}</category>
      <description>${escapeXml(cleanDescription)}...</description>
      <enclosure url="${escapeXml(post.image)}" type="image/jpeg" />
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://w3.org">
  <channel>
    <title>${escapeXml(channelTitle)}</title>
    <link>${baseUrl}</link>
    <description>Свіжі новини ігрової індустрії, огляди ігор, кіберспорт та кіно.</description>
    <language>${validLang || "uk"}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(
      `${baseUrl}/rss.xml${validLang ? `?lang=${validLang}` : ""}`
    )}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(rssXml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
