// فحص قواعد الكتابة الحرة: بيرصد أخطاء التركيب اللي التصحيح الشكلي ما بيمسكهاش —
// فعل be مع المصدر، مطابقة he/she/it، الفعل الناقص مع الصفة، أداة التعريف، الماضي، والجمع.
// كل قاعدة بترجّع المقطع الغلط + التصحيح + سبب عربي في سطر + مثال، عشان تتعرض بنفس شكل رد المدرّب.

export interface GrammarFix {
  /** نوع الخطأ — نفس المفاتيح بتتستخدم في writingCoach. */
  type: string;
  /** المقطع الغلط زي ما اتكتب. */
  snippet: string;
  /** المقطع بعد التصحيح. */
  corrected: string;
  /** رسالة قصيرة فيها الغلط والصح. */
  message: string;
  /** القاعدة في سطر. */
  rule: string;
  /** مثال إنجليزي قصير. */
  example: string;
}

// أفعال شائعة في إنجليزي العمل — بتتستخدم في أكتر من قاعدة.
const BASE_VERBS = new Set([
  "work", "make", "do", "go", "come", "take", "give", "send", "check", "create",
  "manage", "support", "need", "want", "like", "use", "write", "read", "speak",
  "help", "fix", "call", "order", "invoice", "post", "approve", "review",
  "prepare", "update", "delete", "add", "run", "start", "finish", "close",
  "open", "print", "deliver", "plan", "test", "install", "configure", "train",
  "report", "pay", "receive", "ship", "buy", "sell", "track", "book", "follow",
  "handle", "process", "enter", "record", "reconcile", "count", "verify",
  "confirm", "cancel", "return", "replace", "adjust", "allocate", "transfer",
  "know", "think", "see", "get", "find", "have", "ask", "tell", "show", "keep",
  "agree", "attend", "join", "reply", "confirm", "explain", "organize",
]);

const MODALS = new Set([
  "can", "could", "will", "would", "shall", "should", "may", "might", "must",
  "do", "does", "did", "has", "have", "had", "is", "was", "are", "were", "am",
  "be", "been", "being", "not", "also", "only", "already", "still", "never",
]);

// أفعال الماضي (شاذة + قياسية) عشان قاعدة الزمن.
const PAST: Record<string, string> = {
  make: "made", go: "went", send: "sent", write: "wrote", take: "took",
  give: "gave", buy: "bought", do: "did", have: "had", get: "got", see: "saw",
  come: "came", find: "found", pay: "paid", sell: "sold", tell: "told",
  think: "thought", bring: "brought", keep: "kept", leave: "left", meet: "met",
  run: "ran", say: "said", begin: "began", break: "broke", choose: "chose",
  drive: "drove", eat: "ate", fall: "fell", feel: "felt", hear: "heard",
  hold: "held", know: "knew", lose: "lost", mean: "meant", put: "put",
  read: "read", speak: "spoke", spend: "spent", teach: "taught",
  understand: "understood", wear: "wore", win: "won", work: "worked",
  check: "checked", create: "created", post: "posted", approve: "approved",
  review: "reviewed", prepare: "prepared", update: "updated", add: "added",
  start: "started", finish: "finished", close: "closed", open: "opened",
  print: "printed", deliver: "delivered", plan: "planned", test: "tested",
  install: "installed", train: "trained", report: "reported", receive: "received",
  ship: "shipped", track: "tracked", book: "booked", follow: "followed",
  handle: "handled", process: "processed", enter: "entered", record: "recorded",
  count: "counted", verify: "verified", confirm: "confirmed", cancel: "canceled",
  return: "returned", replace: "replaced", adjust: "adjusted",
  allocate: "allocated", transfer: "transferred", fix: "fixed", call: "called",
  help: "helped", use: "used", need: "needed", want: "wanted", like: "liked",
  manage: "managed", support: "supported", invoice: "invoiced", order: "ordered",
  delete: "deleted", configure: "configured", reconcile: "reconciled",
};

const ADJECTIVES = [
  "good", "bad", "ready", "clear", "wrong", "right", "easy", "hard",
  "difficult", "important", "useful", "fast", "slow", "expensive", "cheap",
  "new", "old", "big", "small", "open", "closed", "available", "correct",
  "complete", "late", "early", "broken", "missing", "busy", "free", "simple",
];

const COUNTABLE = [
  "invoice", "report", "order", "payment", "entry", "ticket", "quote",
  "delivery", "receipt", "journal entry", "credit note", "purchase order",
  "sales order", "meeting", "email", "customer", "client", "supplier",
  "employee", "product", "screen", "field", "step", "task", "document",
];

const NUMBER_WORDS = [
  "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "many", "several", "few", "multiple",
];

const PAST_MARKERS = /\b(yesterday|last night|last week|last month|last year|two days ago|three days ago|a week ago)\b/i;

function esc(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function thirdPerson(verb: string): string {
  if (/(s|x|z|ch|sh|o)$/.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

interface RuleOutcome {
  text: string;
  fix: Omit<GrammarFix, "type" | "rule" | "example">;
}

interface GrammarRule {
  type: string;
  rule: string;
  example: string;
  apply: (text: string) => RuleOutcome | null;
}

/** حدود المقطع اللي فيه موضع معيّن: علامة ترقيم أو حرف ربط بيقفله. */
function clauseBounds(text: string, index: number): [number, number] {
  const stops = /[.!?;]/;
  const conj = /\b(?:and|but|then|so|because)\b/gi;
  let start = 0;
  for (let i = index - 1; i >= 0; i--) {
    if (stops.test(text[i])) {
      start = i + 1;
      break;
    }
  }
  let m: RegExpExecArray | null;
  while ((m = conj.exec(text))) {
    if (m.index + m[0].length <= index && m.index >= start) start = m.index + m[0].length;
  }
  let end = text.length;
  for (let i = index; i < text.length; i++) {
    if (stops.test(text[i])) {
      end = i;
      break;
    }
  }
  conj.lastIndex = 0;
  while ((m = conj.exec(text))) {
    if (m.index >= index && m.index < end) {
      end = m.index;
      break;
    }
  }
  return [start, end];
}

const RULES: GrammarRule[] = [
  // ٠) i → I (ضمير المتكلم دايمًا بحرف كبير)
  {
    type: "capital-i",
    rule: "كلمة I في الإنجليزي دايمًا بحرف كبير، حتى في وسط الجملة.",
    example: "I posted the invoice yesterday.",
    apply(text) {
      const m = /\bi\b/.exec(text);
      if (!m) return null;
      return {
        text: text.slice(0, m.index) + "I" + text.slice(m.index + 1),
        fix: { snippet: "i", corrected: "I", message: "كلمة I بتتكتب بحرف كبير دايمًا." },
      };
    },
  },

  // ١) I am work → I work (فعل be + مصدر)
  {
    type: "be-base-verb",
    rule: "الفعل في المضارع البسيط بييجي من غير am/is/are — «I work» مش «I am work».",
    example: "I work in the support team.",
    apply(text) {
      const re = /\b(am|is|are)\s+([a-z]+)\b/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const verb = m[2].toLowerCase();
        if (!BASE_VERBS.has(verb)) continue;
        const snippet = m[0];
        const corrected = m[2];
        return {
          text: text.slice(0, m.index) + corrected + text.slice(m.index + snippet.length),
          fix: {
            snippet,
            corrected,
            message: `«${snippet}» مش صيغة إنجليزية — الفعل بييجي لوحده: «${corrected}».`,
          },
        };
      }
      return null;
    },
  },

  // ٢) He dont know → He doesn't know
  {
    type: "third-person-dont",
    rule: "مع he/she/it بنستخدم doesn't مش don't.",
    example: "He doesn't know the system.",
    apply(text) {
      const re = /\b(he|she|it)\s+(don't|dont|do not)\b/i;
      const m = re.exec(text);
      if (!m) return null;
      const replacement = `${m[1]} ${m[2].toLowerCase() === "do not" ? "does not" : "doesn't"}`;
      return {
        text: text.slice(0, m.index) + replacement + text.slice(m.index + m[0].length),
        fix: {
          snippet: m[0],
          corrected: replacement,
          message: `«${m[0]}» غلط — مع ${m[1]} بنقول «${replacement}».`,
        },
      };
    },
  },

  // ٣) He know → He knows
  {
    type: "third-person-s",
    rule: "مع he/she/it الفعل في المضارع بياخد s (knows, works, goes).",
    example: "She checks the report every day.",
    apply(text) {
      const re = /\b(he|she|it)\s+([a-z]+)\b/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const verb = m[2].toLowerCase();
        if (!BASE_VERBS.has(verb) || MODALS.has(verb)) continue;
        const inflected = thirdPerson(verb);
        const corrected = `${m[1]} ${inflected}`;
        return {
          text: text.slice(0, m.index) + corrected + text.slice(m.index + m[0].length),
          fix: {
            snippet: m[0],
            corrected,
            message: `«${m[0]}» ناقصة s — الصح «${corrected}».`,
          },
        };
      }
      return null;
    },
  },

  // ٤) the system good → the system is good
  {
    type: "missing-be",
    rule: "الجملة الاسمية في الإنجليزي محتاجة فعل be: «the system is good».",
    example: "The system is ready.",
    apply(text) {
      const re = new RegExp(
        `\\b(it|he|she|they|we|the|this|that|my|our|their|his|her|its|your)\\s+([a-z]+)\\s+(${ADJECTIVES.join("|")})\\b`,
        "i"
      );
      const m = re.exec(text);
      if (!m) return null;
      const pronoun = /^(it|he|she|they|we)$/i.test(m[1]);
      const be = pronoun
        ? /^(they|we)$/i.test(m[1]) ? "are" : /^it$/i.test(m[1]) ? "is" : "is"
        : "is";
      const corrected = `${m[1]} ${m[2]} ${be} ${m[3]}`;
      return {
        text: text.slice(0, m.index) + corrected + text.slice(m.index + m[0].length),
        fix: {
          snippet: m[0],
          corrected,
          message: `«${m[0]}» ناقصة فعل — الصح «${corrected}».`,
        },
      };
    },
  },

  // ٥) make invoice → make an invoice
  {
    type: "missing-article",
    rule: "الاسم المفرد المعدود محتاج أداة: a/an للعموم، وthe لو المقصود معروف.",
    example: "I made an invoice for the customer.",
    apply(text) {
      const verbs = ["make", "makes", "made", "create", "creates", "created", "send", "sends", "sent",
        "post", "posts", "posted", "check", "checks", "checked", "open", "opens", "opened",
        "close", "closes", "closed", "approve", "approves", "approved", "review", "reviews",
        "reviewed", "prepare", "prepares", "prepared", "write", "writes", "wrote", "add",
        "adds", "added", "print", "prints", "printed", "deliver", "delivers", "delivered",
        "process", "processes", "processed", "enter", "enters", "entered", "record",
        "records", "recorded"];
      const re = new RegExp(
        `\\b(${verbs.join("|")})\\s+((?!a\\b|an\\b|the\\b|this\\b|that\\b|my\\b|our\\b|their\\b|his\\b|her\\b|its\\b|your\\b|some\\b|any\\b|each\\b|every\\b)(?:${COUNTABLE.map(esc).join("|")}))\\b`,
        "i"
      );
      const m = re.exec(text);
      if (!m) return null;
      const noun = m[2];
      const corrected = `${m[1]} ${article(noun)} ${noun}`;
      return {
        text: text.slice(0, m.index) + corrected + text.slice(m.index + m[0].length),
        fix: {
          snippet: m[0],
          corrected,
          message: `«${m[0]}» ناقصة أداة — «${corrected}» (أو the لو المقصود معروف).`,
        },
      };
    },
  },

  // ٦) two invoice → two invoices
  {
    type: "plural-after-number",
    rule: "بعد الأرقام وكلمات الكمية الاسم بيبقى جمع (invoices, reports).",
    example: "I sent three invoices yesterday.",
    apply(text) {
      const re = new RegExp(
        `\\b(${NUMBER_WORDS.join("|")})\\s+(${COUNTABLE.map(esc).join("|")})\\b`,
        "i"
      );
      const m = re.exec(text);
      if (!m) return null;
      const noun = m[2];
      const plural = /(s|x|z|ch|sh)$/i.test(noun) ? `${noun}es` : /[^aeiou]y$/i.test(noun) ? `${noun.slice(0, -1)}ies` : `${noun}s`;
      const corrected = `${m[1]} ${plural}`;
      return {
        text: text.slice(0, m.index) + corrected + text.slice(m.index + m[0].length),
        fix: {
          snippet: m[0],
          corrected,
          message: `«${m[0]}» — بعد ${m[1]} الاسم بيبقى جمع: «${corrected}».`,
        },
      };
    },
  },

  // ٧) I make ... yesterday → I made ...
  {
    type: "past-tense",
    rule: "لو الحدث حصل في وقت ماضي (yesterday, last week, ago) الفعل يبقى ماضي.",
    example: "I posted the invoice yesterday.",
    apply(text) {
      const marker = PAST_MARKERS.exec(text);
      if (!marker) return null;
      const [clauseStart, clauseEnd] = clauseBounds(text, marker.index);
      const clause = text.slice(clauseStart, clauseEnd);

      // لازم يكون فيه فاعل ضمير قبل الفعل — عشان ما نغيّرش اسم زي «support» أو «invoice».
      const re = /\b(i|we|they|you|he|she|it)\s+([a-z]+)\b/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(clause))) {
        const word = m[2].toLowerCase();
        const past = PAST[word];
        if (!past || past === word) continue;
        const at = clauseStart + m.index + m[0].length - m[2].length;
        return {
          text: text.slice(0, at) + past + text.slice(at + m[2].length),
          fix: {
            snippet: m[2],
            corrected: past,
            message: `«${m[1]} ${m[2]}» مع وقت ماضي — الصح «${m[1]} ${past}».`,
          },
        };
      }
      return null;
    },
  },
];

/** بيرجّع كل أخطاء القواعد في النص، مع التصحيح المقترح لكل واحد. */
export function checkGrammar(text: string): GrammarFix[] {
  return applyGrammarFixes(text).fixes;
}

/** بيمشي على القواعد بالترتيب وبيرجّع النص المصلَّح + الأخطاء اللي اتصلحت. */
export function applyGrammarFixes(text: string): { corrected: string; fixes: GrammarFix[] } {
  let current = text;
  const fixes: GrammarFix[] = [];
  for (const rule of RULES) {
    let guard = 0;
    // كل قاعدة بتتطبق على أول مقطع غلط، وبتلف تاني لو لسه فيه نفس النوع في النص.
    for (;;) {
      const out = rule.apply(current);
      if (!out) break;
      current = out.text;
      fixes.push({ type: rule.type, rule: rule.rule, example: rule.example, ...out.fix });
      guard += 1;
      if (guard >= 4) break;
    }
  }
  return { corrected: current, fixes };
}
