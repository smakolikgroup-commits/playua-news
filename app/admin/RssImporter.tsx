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

export function RssImporter() {
  const [items, setItems] = useState<RssArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [importingIdx, setImportingIdx] = useState<number | null>(null);
  const [importedTitles, setImportedTitles] = useState<Record<string, boolean>>({});
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");

  const loadFeeds = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/rss", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.error) setErrorMsg(data.error);
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Помилка завантаження");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeeds();
  }, []);

  const openReader = (item: RssArticle, idx: number) => {
    setSelectedIdx(idx);
    setEditTitle(item.title);
    setEditBody(item.description);
  };

  const handleImport = async (
    title: string,
    description: string,
    image: string,
    source: string,
    idx: number
  ) => {
    if (importingIdx !== null) return;
    setImportingIdx(idx);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      fd.append("image", image);
      fd.append("source", source);
      await importRssArticleAction(fd);
      setImportedTitles((prev) => ({ ...prev, [title]: true }));
      setSelectedIdx(null);
    } finally {
      setImportingIdx(null);
    }
  };

  const activeItem = selectedIdx !== null ? items.at(selectedIdx) : null;

  return (
    <section className="mt-10 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-950">
            📡 Свіжі ігрові інфоприводи ({items.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Натисніть на будь-яку картку, щоб прочитати статтю повністю або одразу опублікувати на 7 мовах
          </p>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => !loading && loadFeeds()}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer select-none"
        >
          {loading ? "⏳ Генерація..." : "🔄 Нові теми"}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 animate-pulse py-6">
          Генеруємо свіжі ігрові новини українською мовою...
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-400 italic">
          Стрічка порожня {errorMsg ? `(${errorMsg})` : ""}. Натисніть «Нові теми».
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item, idx) => {
            const isDone = Boolean(importedTitles[item.title]);
            const isWorking = importingIdx === idx;

            return (
              <article
                key={idx}
                className="group flex flex-col justify-between rounded-2xl bg-slate-50 border border-slate-200/90 overflow-hidden hover:border-amber-400 hover:shadow-md transition"
              >
                <div
                  onClick={() => openReader(item, idx)}
                  className="cursor-pointer flex-1 flex flex-col"
                >
                  <div className="relative h-40 w-full bg-slate-200 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[11px] font-bold">
                      {item.source}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="text-base font-extrabold text-slate-950 group-hover:text-amber-600 transition line-clamp-2 leading-snug mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center gap-2">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openReader(item, idx)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer shrink-0 select-none"
                  >
                    📖 Читати
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      !isWorking &&
                      !isDone &&
                      handleImport(
                        item.title,
                        item.description,
                        item.image,
                        item.source,
                        idx
                      )
                    }
                    className={`flex-1 py-2 px-3 rounded-xl text-center text-xs font-bold transition cursor-pointer truncate select-none ${
                      isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 text-white hover:bg-amber-400 hover:text-slate-950"
                    }`}
                  >
                    {isDone
                      ? "✅ Опубліковано"
                      : isWorking
                      ? "⏳ Переклад..."
                      : "✨ На 7 мов"}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeItem && selectedIdx !== null && (
        <div
          onClick={() => setSelectedIdx(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="relative h-56 w-full bg-slate-100">
              <img
                src={activeItem.image}
                alt={editTitle}
                className="w-full h-full object-cover"
              />
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelectedIdx(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-950/80 text-white font-bold flex items-center justify-center hover:bg-amber-400 hover:text-slate-950 transition cursor-pointer select-none"
              >
                ✕
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-amber-700">
                <span>Джерело: {activeItem.source}</span>
                <span className="text-slate-400">Можна відредагувати перед публікацією</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  Заголовок статті
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-base font-extrabold text-slate-950 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  Текст статті
                </label>
                <textarea
                  rows={8}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-4 text-sm text-slate-800 leading-relaxed focus:border-amber-400 focus:outline-none"
                />
              </div>

<div
role="button"
tabIndex={0}
onClick={() => setSelectedIdx(null)}
className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer select-none"
>
Закрити

<div
role="button"
tabIndex={0}
onClick={() =>
handleImport(
editTitle,
editBody,
activeItem.image,
activeItem.source,
selectedIdx
)
}
className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black hover:bg-amber-500 transition cursor-pointer select-none"
>
{importingIdx === selectedIdx
? "⏳ ШІ перекладає на 7 мов..."
: "✨ Опублікувати на всіх 7 мовах"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }