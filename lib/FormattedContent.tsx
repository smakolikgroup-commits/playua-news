import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-600 underline hover:text-amber-700 font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

export function FormattedContent({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <div className="space-y-4 text-slate-800 text-lg leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return null;

        if (line.startsWith("## ")) {
          return (
            <h2
              key={index}
              className="text-2xl font-extrabold text-slate-900 pt-4 pb-1 border-b border-slate-200"
            >
              {renderInline(line.slice(3))}
            </h2>
          );
        }

        if (line.startsWith("### ")) {
          return (
            <h3 key={index} className="text-xl font-bold text-slate-900 pt-3">
              {renderInline(line.slice(4))}
            </h3>
          );
        }

        if (line.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="border-l-4 border-amber-500 bg-amber-50/80 px-5 py-3.5 italic text-slate-700 rounded-r-xl my-4"
            >
              {renderInline(line.slice(2))}
            </blockquote>
          );
        }

        if (line.startsWith("- ")) {
          return (
            <div key={index} className="flex items-start gap-3 pl-2">
              <span className="text-amber-500 font-black mt-0.5">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }

        return <p key={index}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
