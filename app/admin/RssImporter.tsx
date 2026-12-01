"use client";

import { useEffect, useState } from "react";
import { importRssArticleAction } from "./rssActions";

interface RssArticle {
  title: string;
  link: string;
  description: string;
  image: string;
  source: string;
}

const SOURCES = [
  { name: "PC Gamer", feed: "https://pcgamer.com" },
  { name: "Eurogamer", feed: "https://eurogamer.net" },
  { name: "GameSpot", feed: "https://gamespot.com" },
  { name: "Polygon", feed: "https://polygon.com" },
];

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function RssImporter() {
  const [items, setItems] = useState<RssArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [importingIdx, setImportingIdx] = useState<number | null>(null);
  const [importedTitles, setImportedTitles] = useState<Record<string, boolean>>({});

  const loadFeeds = async () => {
    setLoading(true);
    const loaded: RssArticle[] = [];

    await Promise.all(
      SOURCES.map(async (src) => {
        try {
          const apiUrl = `https://rss2json.com{encodeURIComponent(src.feed)}`;
          const res = await fetch(apiUrl);
          if (!res.ok) return;
          const data = await res.json();
          if (data.status !== "ok" || !Array.isArray(data.items)) return;

          for (const it of data.items.slice(0, 3)) {
            const img =
              it.thumbnail ||
              it.enclosure?.link ||
              "https://unsplash.com";

            loaded.push({
              title: stripHtml(it.title || ""),
              link: it.link || "",
              description: stripHtml(it.description || "").slice(0, 420),
              image: img,
              source: src.name,
            });
          }
        } catch {
          // skip failed source
        }
      })
    );

    setItems(loaded);
    setLoading(false);
  };

  useEffect(() => {
    loadFeeds();
  }, []);

  const handleImport = async (item: RssArticle, idx: number) => {
    setImportingIdx(idx);
    try {
      const fd = new FormData();
      fd.append("title", item.title);
      fd.append("description", item.description);
      fd.append("image", item.image);
      fd.append("source", item.source);
      await importRssArticleAction(fd);
      setImportedTitles((prev) => ({ ...prev, [item.title]: true }));
    } finally {
      setImportingIdx(null);
    }
  };

  return (
    <section className="mt-10 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-950">
            📡 Свіжі інфоприводи з ігрових RSS-джерел ({items.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            PC Gamer • Eurogamer • GameSpot • Polygon — імпорт та ШІ-переклад на всі 7 мов у 1 клік
          </p>
        </div>

        <button
          type="button"
          onClick={loadFeeds}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "⏳ Завантаження..." : "🔄 Оновити стрічку"}
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 animate-pulse">
          Завантажуємо свіжі новини з ігрових видань...
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-400 italic">
          Не вдалося завантажити RSS-стрічки. Натисніть «Оновити стрічку».
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => {
            const isDone = Boolean(importedTitles[item.title]);
            const isWorking = importingIdx === idx;

            return (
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

                <button
                  type="button"
                  disabled={isWorking || isDone}
                  onClick={() => handleImport(item, idx)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 text-white hover:bg-amber-500 hover:text-slate-950 disabled:opacity-60"
                  }`}
                >
                  {isDone
                    ? "✅ Опубліковано на всіх 7 мовах!"
                    : isWorking
                    ? "⏳ ШІ перекладає на 7 мов..."
                    : "✨ Імпортувати та перекласти на 7 мов"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}