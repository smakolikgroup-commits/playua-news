"use client";

import { useEffect, useRef, useState } from "react";

interface RichTextEditorProps {
  name?: string;
  defaultValue?: string;
  placeholder?: string;
}

export function RichTextEditor({
  name = "content",
  defaultValue = "",
  placeholder = "Почніть писати статтю тут...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [htmlValue, setHtmlValue] = useState(defaultValue);

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && defaultValue) {
      editorRef.current.innerHTML = defaultValue;
    }
  }, [defaultValue]);

  const syncContent = () => {
    if (editorRef.current) {
      setHtmlValue(editorRef.current.innerHTML);
    }
  };

  const wrapSelectionWithTag = (
    tagName: "strong" | "em" | "u",
    defaultText: string
  ) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;

    const el = document.createElement(tagName); if (tagName === "strong") { el.style.fontWeight = "900"; el.style.color = "#000000"; } if (tagName === "em") { el.style.fontStyle = "italic"; } if (tagName === "u") { el.style.textDecoration = "underline"; }

    if (range.collapsed) {
      el.textContent = defaultText;
      range.insertNode(el);
      const newRange = document.createRange();
      newRange.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(newRange);
    } else {
      const fragment = range.extractContents();
      el.appendChild(fragment);
      range.insertNode(el);
      const newRange = document.createRange();
      newRange.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(newRange);
    }

    syncContent();
  };

  const formatBlock = (tag: "H2" | "H3" | "P" | "BLOCKQUOTE") => {
    editorRef.current?.focus();
    document.execCommand("formatBlock", false, tag);
    syncContent();
  };

  const insertList = () => {
    editorRef.current?.focus();
    document.execCommand("insertUnorderedList", false);
    syncContent();
  };

  const insertLink = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();

    const sel = window.getSelection();
    const savedRange =
      sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;

    const url = window.prompt("Вставте посилання (URL):", "https://");
    if (!url || !url.trim() || url === "https://") return;

    editor.focus();
    if (savedRange && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange);
    }

    const currentSel = window.getSelection();
    const a = document.createElement("a");
    a.href = url.trim();
    a.target = "_blank";
    a.rel = "noopener noreferrer";

    if (currentSel && currentSel.rangeCount > 0 && !currentSel.isCollapsed) {
      const range = currentSel.getRangeAt(0);
      a.appendChild(range.extractContents());
      range.insertNode(a);
    } else {
      const label = window.prompt("Текст посилання:", url.trim()) || url.trim();
      a.textContent = label;
      if (currentSel && currentSel.rangeCount > 0) {
        currentSel.getRangeAt(0).insertNode(a);
      } else {
        editor.appendChild(a);
      }
    }

    syncContent();
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 px-3 py-2 border-b border-slate-200">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            formatBlock("H2");
          }}
          className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            formatBlock("H3");
          }}
          className="px-2.5 py-1 text-xs font-bold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          H3
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            formatBlock("P");
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          Звичайний
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            wrapSelectionWithTag("strong", "жирний текст");
          }}
          className="px-2.5 py-1 text-xs font-black rounded bg-white border border-slate-200 text-slate-900 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            wrapSelectionWithTag("em", "курсив");
          }}
          className="px-2.5 py-1 text-xs italic font-semibold rounded bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            wrapSelectionWithTag("u", "підкреслений текст");
          }}
          className="px-2.5 py-1 text-xs underline font-semibold rounded bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          U
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            formatBlock("BLOCKQUOTE");
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          ❝ Цитата
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            insertList();
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
        >
          • Список
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            insertLink();
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-400 transition cursor-pointer"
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
          className="wysiwyg-content min-h-[340px] w-full p-4 text-slate-800 text-base leading-relaxed focus:outline-none"
        />
      </div>

      <input type="hidden" name={name} value={htmlValue} required />
    </div>
  );
}