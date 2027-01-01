// محلّل ماركداون صغير للردود: عناوين، تشديد، قوايم، أكواد سطر واحد.
// بيرجّع بلوكات جاهزة للعرض، ومش بيولّد HTML خام أبدًا (مفيش dangerouslySetInnerHTML).

export type Inline =
  | { kind: "text"; value: string }
  | { kind: "bold"; value: string }
  | { kind: "italic"; value: string }
  | { kind: "code"; value: string };

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3; inline: Inline[] }
  | { kind: "list"; ordered: boolean; items: Inline[][] }
  | { kind: "paragraph"; inline: Inline[] };

const BOLD = /\*\*([^*]+)\*\*/g;
const ITALIC = /(^|[^*])\*([^*\n]+)\*/g;
const CODE = /`([^`\n]+)`/g;

/** تقسيم سطر لوحدات: نص عادي، عريض، مائل، كود. أي علامة مش مكتملة تفضل نص. */
export function parseInline(input: string): Inline[] {
  const out: Inline[] = [];
  const tokens: { start: number; end: number; node: Inline }[] = [];
  const collect = (re: RegExp, kind: "bold" | "italic" | "code") => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(input))) {
      const value = kind === "italic" ? m[2] : m[1];
      const offset = kind === "italic" ? m.index + m[1].length : m.index;
      const start = kind === "italic" ? offset : m.index;
      const end = m.index + m[0].length;
      if (tokens.some((t) => start < t.end && end > t.start)) continue;
      tokens.push({ start, end, node: { kind, value } });
    }
  };
  collect(CODE, "code");
  collect(BOLD, "bold");
  collect(ITALIC, "italic");
  tokens.sort((a, b) => a.start - b.start);
  let cursor = 0;
  for (const t of tokens) {
    if (t.start > cursor) out.push({ kind: "text", value: input.slice(cursor, t.start) });
    out.push(t.node);
    cursor = t.end;
  }
  if (cursor < input.length) out.push({ kind: "text", value: input.slice(cursor) });
  return out.length ? out : [{ kind: "text", value: input }];
}

const HEADING = /^\s{0,3}(#{1,3})\s+(.*)$/;
const BULLET = /^\s{0,3}[-*•]\s+(.*)$/;
const NUMBERED = /^\s{0,3}(\d{1,2})[.)]\s+(.*)$/;

/** تحويل نص الرد لبلوكات عرض. */
export function parseMarkdown(text: string): Block[] {
  const lines = (text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ kind: "paragraph", inline: parseInline(paragraph.join(" ").trim()) });
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    blocks.push({ kind: "list", ordered: list.ordered, items: list.items.map((i) => parseInline(i)) });
    list = null;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = line.match(HEADING);
    if (heading) {
      flushParagraph();
      flushList();
      const level = Math.min(3, heading[1].length) as 1 | 2 | 3;
      blocks.push({ kind: "heading", level, inline: parseInline(heading[2].trim()) });
      continue;
    }
    const bullet = line.match(BULLET);
    const numbered = line.match(NUMBERED);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ? bullet[1] : numbered![2]).trim());
      continue;
    }
    flushList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  return blocks;
}
