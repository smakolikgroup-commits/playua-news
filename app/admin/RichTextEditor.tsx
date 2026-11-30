"use client";
import { FormattedContent } from "@/lib/FormattedContent";
import { useRef, useState } from "react";

interface RichTextEditorProps {
  name?: string;
  defaultValue?: string;
  placeholder?: string;
}

export function RichTextEditor({
  name = "content",
  defaultValue = "",
  placeholder = "Напишіть текст новини або огляду...",
}: RichTextEditorProps) {
  const [value, setValue] = useState(defaultValue);
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (before: string, after = "", placeholderText = "текст") => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || placeholderText;
    const updated =
      value.slice(0, start) + before + selected + after + value.slice(end);

    setValue(updated);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length
      );
    });
  };

  const applyLinePrefix = (prefix: string, fallback = "Заголовок") => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const lineEndIdx = value.indexOf("\n", end);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
    const currentLine = value.slice(lineStart, lineEnd) || fallback;

    const updated =
      value.slice(0, lineStart) + prefix + currentLine + value.slice(lineEnd);
    setValue(updated);
    requestAnimationFrame(() => {
      el.focus();
    });
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-100 px-3 py-2 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => applyLinePrefix("## ", "Підзаголовок розділу")}
            className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Підзаголовок H2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => applyLinePrefix("### ", "Малий підзаголовок")}
            className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Підзаголовок H3"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => applyFormat("**", "**", "жирний текст")}
            className="px-2.5 py-1 text-xs font-black rounded bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Жирний шрифт"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => applyFormat("*", "*", "курсив")}
            className="px-2.5 py-1 text-xs italic font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Курсив"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => applyLinePrefix("> ", "Цитата розробників або джерела")}
            className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Цитата"
          >
            ❝ Цитата
          </button>
          <button
            type="button"
            onClick={() => applyLinePrefix("- ", "Пункт списку")}
            className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Маркований список"
          >
            • Список
          </button>
          <button
            type="button"
            onClick={() => applyFormat("[", "](https://)", "назва посилання")}
            className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition"
            title="Вставити посилання"
          >
            🔗 Лінк
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className={`px-3 py-1 text-xs font-semibold rounded transition ${
            preview
              ? "bg-amber-500 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-200"
          }`}
        >
          {preview ? "✏️ Редагувати" : "👁 Попередній перегляд"}
        </button>
      </div>

      <textarea
        ref={textareaRef}
        name={name}
        required
        rows={14}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className={`w-full p-4 text-slate-800 text-base leading-relaxed focus:outline-none ${
          preview ? "hidden" : "block"
        }`}
      />

      {preview && (<div className="p-5 min-h-[340px] bg-slate-50">{value.trim() ? <FormattedContent content={value} /> : <p className="text-slate-400 italic">Поки що порожньо...</p>}</div>)}
    </div>
  );
}
