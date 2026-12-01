"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { translateArticleWithAI } from "@/lib/aiTranslate";
import { LANGUAGES, LangCode } from "@/lib/i18n";

function makeSlug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base || "gaming-news"}-${suffix}`;
}

export async function importRssArticleAction(formData: FormData) {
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