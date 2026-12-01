import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { translateArticleWithAI } from "@/lib/aiTranslate";
import { LANGUAGES, LangCode } from "@/lib/i18n";

interface RssItem {
  title: string;
  link: string;
  description: string;
  image: string;
  source: string;
}

const FEEDS = [
  { name: "PC Gamer", url: "https://pcgamer.com" },
  { name: "Eurogamer", url: "https://eurogamer.net" },
  { name: "Rock Paper Shotgun", url: "https://rockpapershotgun.com" },
  { name: "Kotaku", url: "https://kotaku.com" },
];

function cleanText(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function makeSlug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base || "gaming-news"}-${suffix}`;
}

async function fetchRssFeed(name: string, url: string): Promise<RssItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

    return itemMatches.slice(0, 3).map((raw) => {
      const tMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const lMatch = raw.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const dMatch =
        raw.match(/<description[^>]*>([\s\S]*?)<\/description>/i) ||
        raw.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i);

      const imgMatch =
        raw.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
        raw.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
        raw.match(/<enclosure[^>]+url=["']([^"']+)["']/i) ||
        raw.match(/<img[^>]+src=["']([^"']+)["']/i);

      const title = tMatch && tMatch[1] ? cleanText(tMatch[1]) : "Gaming News";
      const link = lMatch && lMatch[1] ? cleanText(lMatch[1]) : "";
      const description =
        dMatch && dMatch[1] ? cleanText(dMatch[1]).slice(0, 420) : "";
      const image =
        imgMatch && imgMatch[1]
          ? imgMatch[1].replace(/&amp;/g, "&")
          : "https://unsplash.com";

      return { title, link, description, image, source: name };
    });
  } catch {
    return [];
  }
}

export async function RssImporter() {
  const results = await Promise.all(
    FEEDS.map((f) => fetchRssFeed(f.name, f.url))
  );
  const items = results.flat().filter((i) => i.title !== "Gaming News");

  async function importAndPublish(formData: FormData) {
    "use server";
    const rawTitle = String(formData.get("title") || "").trim();
    const rawDesc = String(formData.get("description") || "").trim();
    const image =
      String(formData.get("image") || "").trim() ||
      "https://unsplash.com";
    const source = String(formData.get("source") || "RSS").trim();

    if (!rawTitle) return;

    const firstCategory =
      (await db.category.findFirst({ where: { slug: "novyny" } })) ||
      (await db.category.findFirst());

    if (!firstCategory) return;

    const sourceContent = `${rawDesc}\n\nДжерело: ${source}`;
    const translations = await translateArticleWithAI(
      rawTitle,
      sourceContent,
      "en"
    );

    const enTitle = translations.en?.title || rawTitle;

    for (const langObj of LANGUAGES) {
      const code = langObj.code as LangCode;
      const itemData = translations[code] || {
        title: rawTitle,
        content: sourceContent,
      };

      await db.post.create({
        data: {
          title: itemData.title,
          slug: `${makeSlug(enTitle)}-${code}`,
          content: itemData.content,
          image,
          lang: code,
          categoryId: firstCategory.id,
        },
      });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/sitemap.xml");
    revalidatePath("/rss.xml");
  }

  return (
    <section className="mt-10 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-950">
            📡 Свіжі інфоприводи з ігрових RSS-джерел ({items.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            PC Gamer • Eurogamer • Rock Paper Shotgun • Kotaku — імпорт та ШІ-переклад на всі 7 мов у 1 клік
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 italic">
          Не вдалося завантажити RSS-стрічки. Оновіть сторінку трохи пізніше.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-amber-400 transition"
            >
              <div className="flex gap-3.5">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-24 h-20 rounded-xl object-cover shrink-0 bg-slate-200 border border-slate-200"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                      {item.source}
                    </span>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-slate-700 underline"
                      >
                        Оригінал ↗
                      </a>
                    )}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </div>

              <form action={importAndPublish} className="pt-1">
                <input type="hidden" name="title" value={item.title} />
                <input
                  type="hidden"
                  name="description"
                  value={item.description}
                />
                <input type="hidden" name="image" value={item.image} />
                <input type="hidden" name="source" value={item.source} />
                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer"
                >
                  ✨ Імпортувати та перекласти на 7 мов
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}