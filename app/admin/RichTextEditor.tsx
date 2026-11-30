"use client";

import { useEffect, useRef, useState } from "react";

interface RichTextEditorProps {
  name?: string;
  defaultValue?: string;
  placeholder?: string;
}

function markdownToHtml(text: string): string {
  if (!text) return "";
  if (/<(p|h2|h3|strong|b|em|i|ul|ol|li|blockquote|a|br|div)\b/i.test(text)) {
    return text;
  }
  return text
    .split(/\r?\n/)
    .map((line) => {
      const t = line.trim();
      if (!t) return "<p><br></p>";
      let html = t
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
      if (html.startsWith("## ")) return `<h2>${html.slice(3)}</h2>`;
      if (html.startsWith("### ")) return `<h3>${html.slice(4)}</h3>`;
      if (html.startsWith("> ")) return `<blockquote>${html.slice(2)}</blockquote>`;
      if (html.startsWith("- ")) return `<ul><li>${html.slice(2)}</li></ul>`;
      return `<p>${html}</p>`;
    })
    .join("");
}

export function RichTextEditor({
  name = "content",
  defaultValue = "",
  placeholder = "Почніть писати статтю тут...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [htmlValue, setHtmlValue] = useState(() => markdownToHtml(defaultValue));

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && defaultValue) {
      editorRef.current.innerHTML = markdownToHtml(defaultValue);
    }
  }, [defaultValue]);

  const syncContent = () => {
    if (editorRef.current) {
      setHtmlValue(editorRef.current.innerHTML);
    }
  };

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncContent();
  };

  const handleLink = () => {
    editorRef.current?.focus();
    const url = window.prompt("Вставте посилання (URL):", "https://");
    if (url && url.trim() && url !== "https://") {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        const label = window.prompt("Текст посилання:", url) || url;
        document.execCommand(
          "insertHTML",
          false,
          `<a href="${url.trim()}" target="_blank" rel="noopener noreferrer">${label}</a>`
        );
      } else {
        document.execCommand("createLink", false, url.trim());
      }
      syncContent();
    }
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 px-3 py-2 border-b border-slate-200">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("formatBlock", "H2");
          }}
          className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Великий підзаголовок H2"
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("formatBlock", "H3");
          }}
          className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Середній підзаголовок H3"
        >
          H3
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("formatBlock", "P");
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Звичайний текст"
        >
          Звичайний
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("bold");
          }}
          className="px-2.5 py-1 text-xs font-black rounded bg-white border border-slate-200 text-slate-900 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Жирний шрифт"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("italic");
          }}
          className="px-2.5 py-1 text-xs italic font-semibold rounded bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Курсив"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("underline");
          }}
          className="px-2.5 py-1 text-xs underline font-semibold rounded bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Підкреслений"
        >
          U
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("formatBlock", "BLOCKQUOTE");
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Цитата"
        >
          ❝ Цитата
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("insertUnorderedList");
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Список"
        >
          • Список
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleLink();
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
          title="Додати посилання"
        >
          🔗 Лінк
        </button>
      </div>

      <div className="relative">
        {!htmlValue.replace(/<[^>]*>/g, "").trim() && (
          <div className="pointer-events-none absolute top-4 left-4 text-slate-400 text-base">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncContent}
          onBlur={syncContent}
          className="wysiwyg-content min-h-[340px] w-full p-4 text-slate-800 text-base leading-relaxed focus:outline-none [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-slate-950 [&_h2]:my-2 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:my-1.5 [&_strong]:font-extrabold [&_b]:font-extrabold [&_em]:italic [&_i]:italic [&_u]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-amber-50/80 [&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_a]:text-amber-600 [&_a]:underline"
        />
      </div>

      <input type="hidden" name={name} value={htmlValue} required />
    </div>
  );
}