import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { LANGUAGES, LangCode, getDict } from "@/lib/i18n";
import { FormattedContent } from "@/lib/FormattedContent";
import { ShareButton } from "./ShareButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await db.post.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!post) {
    return { title: "Статтю не знайдено | PLAYUA" };
  }

  const url = `https://vercel.app{post.slug}`;
  const description = post.content.replace(/\s+/g, " ").trim().slice(0, 160);

  return {
    title: `${post.title} — PLAYUA`,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: post.title,
      description,
      url,
      type: "article",
      publishedTime: post.createdAt.toISOString(),
      section: post.category.name,
      images: [{ url: post.image, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [post.image],
    },
  };
}

export default async function NewsPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const post = await db.post.findUnique({
    where: { slug },
    include: {
      category: true,
      comments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!post) {
    notFound();
  }

  // Збільшуємо лічильник переглядів
  await db.post.update({
    where: { id: post.id },
    data: { views: { increment: 1 } },
  });

  const currentLang = (LANGUAGES.some((l) => l.code === post.lang)
    ? post.lang
    : "uk") as LangCode;
  const dict = getDict(currentLang);

  // Знаходимо всі переклади цієї статті (якщо вони є в базі)
  const siblings = await db.post.findMany({ where: { image: post.image }, select: { lang: true, slug: true } });

  const translationMap = new Map(siblings.map((s) => [s.lang, s.slug]));

  // Схожі матеріали тієї ж мови
  const relatedPosts = await db.post.findMany({
    where: {
      lang: currentLang,
      id: { not: post.id },
    },
    include: { category: true },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  const categories = await db.category.findMany();

  const wordsCount = post.content.trim().split(/\s+/).length;
  const readTimeMin = Math.max(1, Math.round(wordsCount / 180));

  async function addComment(formData: FormData) {
    "use server";
    const author = String(formData.get("author") || "").trim() || "Гість";
    const text = String(formData.get("text") || "").trim();
    if (!text) return;

    await db.comment.create({
      data: {
        author,
        text,
        postId: post!.id,
      },
    });

    revalidatePath(`/news/${slug}`);
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-900 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: post.title,
            image: [post.image],
            datePublished: post.createdAt.toISOString(),
            dateModified: post.createdAt.toISOString(),
            inLanguage: post.lang,
            author: [{ "@type": "Organization", name: "PLAYUA" }],
          }),
        }}
      />

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href={`/?lang=${currentLang}`} className="flex items-center gap-2 font-black text-2xl tracking-tight text-slate-950">
              <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md">PLAY</span>
              <span>UA</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-slate-600">
              <Link href={`/?lang=${currentLang}`} className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 transition">
                {dict.t.all}
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/?lang=${currentLang}&category=${cat.slug}`}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    cat.id === post.categoryId
                      ? "bg-amber-100 text-amber-900 font-bold"
                      : "hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              {LANGUAGES.map((l) => {
                const targetSlug = translationMap.get(l.code);
                const isActive = l.code === currentLang;
                const href = targetSlug ? `/news/${targetSlug}` : `/?lang=${l.code}`;
                return (
                  <Link
                    key={l.code}
                    href={href}
                    className={`px-2 py-1 text-xs font-extrabold rounded-lg transition ${
                      isActive
                        ? "bg-amber-400 text-slate-950 shadow-2xs"
                        : targetSlug
                        ? "text-slate-700 hover:bg-white hover:text-slate-950"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </div>

            <Link href="/admin" className="hidden sm:inline-flex text-xs font-bold px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition">
              Адмінка
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 mb-5">
          <Link href={`/?lang=${currentLang}`} className="hover:text-amber-600 transition">
            ← На головну
          </Link>
          <span>/</span>
          <Link href={`/?lang=${currentLang}&category=${post.category.slug}`} className="text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full hover:bg-amber-200/70 transition">
            {post.category.name}
          </Link>
          <span>•</span>
          <time dateTime={post.createdAt.toISOString()}>
            {new Date(post.createdAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}
          </time>
          <span>•</span>
          <span>⏱ {readTimeMin} хв читання</span>
          <span>•</span>
          <span>👁 {post.views + 1}</span>
        </div>

        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-10 pb-0 sm:pb-0">
            <h1 className="text-3xl sm:text-4xl font-black text-slate-950 leading-tight tracking-tight mb-6">
              {post.title}
            </h1>

            {siblings.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 mb-6 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
                <span className="font-bold text-slate-600">🌐 Мова матеріалу:</span>
                {LANGUAGES.filter((l) => translationMap.has(l.code)).map((l) => {
                  const isCurrent = l.code === currentLang;
                  return (
                    <Link
                      key={l.code}
                      href={`/news/${translationMap.get(l.code)}`}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        isCurrent ? "bg-amber-400 text-slate-950" : "bg-white border border-slate-200 text-slate-700 hover:border-amber-400"
                      }`}
                    >
                      {l.name}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-6 sm:px-10">
            <div className="relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
              <img src={post.image} alt={post.title} className="w-full max-h-[500px] object-cover" />
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <FormattedContent content={post.content} />

            <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-400 text-slate-950 font-black text-sm">
                  UA
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-900">Редакція PLAYUA</div>
                  <div className="text-xs text-slate-500">Ігрове та гік-медіа</div>
                </div>
              </div>

              <ShareButton title={post.title} />
            </div>
          </div>
        </article>

{/* Блок «Читайте також» */}
        {relatedPosts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-black text-slate-950 mb-4">Читайте також</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedPosts.map((item) => (
                <Link key={item.id} href={`/news/${item.slug}`} className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md hover:border-amber-400 transition flex flex-col">
                  <div className="h-36 overflow-hidden bg-slate-100">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">{item.category.name}</span>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-600 transition line-clamp-2 mt-1">{item.title}</h3>
                    </div>
                    <div className="text-xs text-slate-400 mt-3">👁 {item.views}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Секція коментарів у світлому стилі */}
        <section className="mt-10 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <h2 className="text-xl font-black text-slate-950 mb-6">Коментарі ({post.comments.length})</h2>
          <form action={addComment} className="space-y-4 mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input type="text" name="author" placeholder="Ваше ім'я або нікнейм" className="sm:col-span-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-400 focus:outline-none" />
            </div>
            <textarea name="text" required rows={3} placeholder="Поділіться враженнями від новини..." className="w-full rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-900 focus:bg-white focus:border-amber-400 focus:outline-none" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm hover:bg-amber-500 transition cursor-pointer">Надіслати коментар</button>
          </form>
          {post.comments.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Поки що немає коментарів. Будьте першим!</p>
          ) : (
            <div className="space-y-4">
              {post.comments.map((comment) => (
                <div key={comment.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-sm text-slate-900">{comment.author}</span>
                    <span className="text-xs text-slate-400">{new Date(comment.createdAt).toLocaleDateString("uk-UA")}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{comment.text}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}