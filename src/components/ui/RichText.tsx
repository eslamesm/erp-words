"use client";

import React from "react";
import { parseMarkdown, type Inline } from "@/lib/markdown";

const LATIN = /([A-Za-z][A-Za-z0-9+.#/_-]*(?:\s+[A-Za-z][A-Za-z0-9+.#/_-]*)*)/g;

/** مصطلحات إنجليزية جوه نص عربي بتتعرض في شريحة صغيرة. */
function splitTerms(value: string, key: string): React.ReactNode[] {
  if (!/[\u0600-\u06FF]/.test(value)) return [<React.Fragment key={key}>{value}</React.Fragment>];
  const parts = value.split(LATIN);
  return parts.map((chunk, i) => {
    if (i % 2 === 1 && chunk.trim().length > 1) {
      return (
        <span className="term" key={`${key}-t${i}`} dir="ltr">
          {chunk}
        </span>
      );
    }
    return <React.Fragment key={`${key}-x${i}`}>{chunk}</React.Fragment>;
  });
}

function renderInline(inline: Inline[], keyPrefix: string): React.ReactNode[] {
  return inline.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.kind === "bold") return <strong key={key}>{part.value}</strong>;
    if (part.kind === "italic") return <em key={key}>{part.value}</em>;
    if (part.kind === "code")
      return (
        <code key={key} style={{ background: "var(--tint)", borderRadius: 6, padding: "1px 5px", fontFamily: "inherit" }}>
          {part.value}
        </code>
      );
    return <React.Fragment key={key}>{splitTerms(part.value, key)}</React.Fragment>;
  });
}

/** عرض رد المساعد كماركداون بسيط: عناوين وتشديد وقوايم، باتجاه سطر تلقائي لكل بلوك. */
export function RichText({ text }: { text: string }) {
  const blocks = parseMarkdown(text);
  return (
    <>
      {blocks.map((block, i) => {
        const prev = i > 0 ? blocks[i - 1] : null;
        const sep = prev && prev.kind !== "heading" && block.kind === "heading" ? <div className="msg__sep" key={`sep${i}`} /> : null;
        if (block.kind === "heading") {
          const size = block.level === 1 ? "1.05rem" : block.level === 2 ? "1rem" : ".95rem";
          return (
            <React.Fragment key={i}>
              {sep}
              <div dir="auto" style={{ fontWeight: 800, fontSize: size, margin: i === 0 ? "0 0 4px" : "10px 0 4px", lineHeight: 1.45 }}>
                {renderInline(block.inline, `h${i}`)}
              </div>
            </React.Fragment>
          );
        }
        if (block.kind === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag
              key={i}
              dir="auto"
              style={{
                margin: "4px 0",
                paddingInlineStart: 20,
                listStyleType: block.ordered ? "decimal" : "disc",
              }}
            >
              {block.items.map((item, j) => (
                <li key={j} style={{ margin: "2px 0" }}>
                  {renderInline(item, `l${i}-${j}`)}
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={i} dir="auto" style={{ margin: "4px 0" }}>
            {renderInline(block.inline, `p${i}`)}
          </p>
        );
      })}
    </>
  );
}
