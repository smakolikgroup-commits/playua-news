import React from "react";

export function FormattedContent({ content }: { content: string }) {
  const hasHtmlTags = /<(p|h2|h3|strong|b|em|i|u|ul|ol|li|blockquote|a|br|div)\b/i.test(content);

  if (hasHtmlTags) {
    return (
      <div
        className="wysiwyg-content space-y-4 text-slate-800 text-lg leading-relaxed [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-slate-950 [&_h2]:pt-4 [&_h2]:pb-1 [&_h2]:border-b [&_h2]:border-slate-200 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:pt-3 [&_strong]:font-extrabold [&_strong]:text-slate-950 [&_b]:font-extrabold [&_b]:text-slate-950 [&_em]:italic [&_i]:italic [&_u]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-amber-50/80 [&_blockquote]:px-5 [&_blockquote]:py-3.5 [&_blockquote]:italic [&_blockquote]:text-slate-700 [&_blockquote]:rounded-r-xl [&_blockquote]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-amber-600 [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-amber-700"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  const lines = content.split(/\r?\n/);
  return (
    <div className="wysiwyg-content space-y-4 text-slate-800 text-lg leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return null;
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}