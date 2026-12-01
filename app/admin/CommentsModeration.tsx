import Link from "next/link";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

export async function CommentsModeration() {
  const comments = await db.comment.findMany({
    include: {
      post: {
        select: { title: true, slug: true, lang: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  async function deleteComment(formData: FormData) {
    "use server";
    const id = String(formData.get("id") || "");
    const slug = String(formData.get("slug") || "");
    if (!id) return;

    await db.comment.delete({ where: { id } });

    revalidatePath("/admin");
    if (slug) {
      revalidatePath(`/news/${slug}`);
    }
  }

  return (
    <section className="mt-10 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-black text-slate-950">
            💬 Модерація коментарів ({comments.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Останні 50 коментарів читачів з усіх мовних версій порталу
          </p>
        </div>
      </div>

      {comments.length === 0 ? (
        <p className="text-sm text-slate-400 italic">
          Поки що немає жодного коментаря для модерації.
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-extrabold text-slate-900">
                    {comment.author}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500">
                    {new Date(comment.createdAt).toLocaleString("uk-UA", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span className="text-slate-400">•</span>
                  <Link
                    href={`/news/${comment.post.slug}`}
                    target="_blank"
                    className="text-amber-600 hover:text-amber-700 font-semibold underline truncate max-w-xs sm:max-w-md"
                  >
                    {comment.post.title} ({comment.post.lang.toUpperCase()})
                  </Link>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed break-words">
                  {comment.text}
                </p>
              </div>

              <form action={deleteComment} className="shrink-0">
                <input type="hidden" name="id" value={comment.id} />
                <input type="hidden" name="slug" value={comment.post.slug} />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-bold hover:bg-red-600 hover:text-white transition cursor-pointer"
                >
                  🗑️ Видалити
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}