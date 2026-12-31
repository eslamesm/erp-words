// تشخيص سبب خطأ النطق لكل كلمة، بدون أي خدمة خارجية.
// الهدف: بدل «الكلمة دي غلط»، نقول للمتعلّم أنهي صوت محتاج شغل وإزاي ينطقه.

import { normalizeWord, phoneticKey, wordSimilarity, type WordStatus } from "./pronunciation";

export type HintCode =
  | "missing"
  | "extra"
  | "th"
  | "v"
  | "p"
  | "ed"
  | "silent"
  | "ending"
  | "short"
  | "vowel"
  | "close"
  | "generic";

export interface WordHint {
  code: HintCode;
  ar: string;
  en: string;
}

const SILENT: { re: RegExp; letters: string; ar: string; en: string }[] = [
  { re: /^kn/, letters: "k", ar: "الـ k في أول الكلمة صامتة (know = نُو)", en: "the k is silent (know = noh)" },
  { re: /mb$/, letters: "b", ar: "الـ b في آخر الكلمة صامتة (climb)", en: "the final b is silent (climb)" },
  { re: /^wr/, letters: "w", ar: "الـ w في أول الكلمة صامتة (write)", en: "the w is silent (write)" },
  { re: /^(gh|rh)/, letters: "h", ar: "الـ h صامتة هنا", en: "the h is silent here" },
  { re: /(al|oul)k/, letters: "l", ar: "الـ l صامتة قبل الـ k (walk)", en: "the l is silent before k (walk)" },
  { re: /^ps/, letters: "p", ar: "الـ p في أول الكلمة صامتة (psychology)", en: "the p is silent (psychology)" },
];

function has(word: string, part: string): boolean {
  return word.includes(part);
}

// يشخّص الفرق بين الكلمة المتوقّعة والمسموعة.
export function diagnoseWord(
  expected: string,
  heard: string | null,
  status: WordStatus
): WordHint | null {
  if (status === "good") return null;
  const exp = normalizeWord(expected);

  if (heard === null) {
    return {
      code: "missing",
      ar: `الكلمة «${expected}» مجتش خالص في التسجيل — انطقها لوحدها الأول.`,
      en: `"${expected}" was not heard at all — say it on its own first.`,
    };
  }

  const hrd = normalizeWord(heard);

  if (!hrd) {
    return {
      code: "missing",
      ar: `مسمعناش «${expected}» — قرّب الميك وانطق أوضح.`,
      en: `We did not catch "${expected}" — move closer to the mic.`,
    };
  }

  for (const rule of SILENT) {
    if (rule.re.test(exp)) {
      return { code: "silent", ar: `في «${expected}»: ${rule.ar}.`, en: `In "${expected}": ${rule.en}.` };
    }
  }

  if (has(exp, "th") && !has(hrd, "th")) {
    return {
      code: "th",
      ar: `صوت th في «${expected}» مش موجود في العربي: طرف لسانك بين الأسنان، ومش «ت» ولا «س».`,
      en: `The th in "${expected}" has no Arabic equivalent: tongue tip between the teeth, not t or s.`,
    };
  }

  if (has(exp, "v") && !has(hrd, "v")) {
    return {
      code: "v",
      ar: `صوت v في «${expected}» مش b: السن العلوي فوق الشفة السفلى مع صوت.`,
      en: `The v in "${expected}" is not b: top teeth on the lower lip, voiced.`,
    };
  }

  if (has(exp, "p") && !has(hrd, "p")) {
    return {
      code: "p",
      ar: `صوت p في «${expected}» مش b: الشفتين تنفصلوا بنَفَس من غير صوت.`,
      en: `The p in "${expected}" is not b: lips release with a puff of air, no voice.`,
    };
  }

  if (/ed$/.test(exp) && !/ed$/.test(hrd)) {
    return {
      code: "ed",
      ar: `نهاية ed في «${expected}» بتتقال /d/ أو /t/ أو /ɪd/ حسب الحرف قبلها، مش «إد» واضحة.`,
      en: `The -ed ending in "${expected}" is /d/, /t/ or /ɪd/ — not a separate "ed" syllable.`,
    };
  }

  const lenDiff = exp.length - hrd.length;
  if (lenDiff >= 2 && hrd.length >= 2 && exp.startsWith(hrd.slice(0, Math.max(1, hrd.length - 1)))) {
    return {
      code: "ending",
      ar: `آخر «${expected}» ضاع في التسجيل — انطق نهاية الكلمة بوضوح.`,
      en: `The end of "${expected}" was dropped — finish the word clearly.`,
    };
  }

  if (lenDiff >= 3) {
    return {
      code: "short",
      ar: `«${expected}» اتقالت ناقصة (سمعنا «${heard}») — قسّمها مقاطع وانطقها أبطأ.`,
      en: `"${expected}" came out short (we heard "${heard}") — break it into syllables and slow down.`,
    };
  }

  if (status === "close" || phoneticKey(exp) === phoneticKey(hrd) || wordSimilarity(expected, heard) >= 0.65) {
    return {
      code: "close",
      ar: `قريبة من «${expected}» بس المخارج مش مظبوطة — اسمعها تاني وكرّر ببطء.`,
      en: `Close to "${expected}" but the sounds are off — listen again and repeat slowly.`,
    };
  }

  const vowelsExp = (exp.match(/[aeiou]/g) ?? []).length;
  const vowelsHrd = (hrd.match(/[aeiou]/g) ?? []).length;
  if (Math.abs(vowelsExp - vowelsHrd) >= 2) {
    return {
      code: "vowel",
      ar: `عدد حروف العلة مختلف في «${expected}» — الإنجليزي مش بيتكتب زي ما بيتنطق، اسمعها الأول.`,
      en: `Different vowel count in "${expected}" — English is not read as written; listen first.`,
    };
  }

  return {
    code: "generic",
    ar: `«${expected}» محتاجة شغل — اسمعها ببطء وكرّرها ٣ مرات.`,
    en: `"${expected}" needs work — listen slowly and repeat it three times.`,
  };
}

export interface ItemDiagnosis {
  hints: { word: string; hint: WordHint }[];
  worst: string[];
  summary: { ar: string; en: string } | null;
}

// ملخّص للعنصر كله: أهم صوتين محتاجين شغل.
export function diagnoseItem(
  words: { expected: string; heard: string | null; status: WordStatus }[]
): ItemDiagnosis {
  const hints: { word: string; hint: WordHint }[] = [];
  for (const w of words) {
    const h = diagnoseWord(w.expected, w.heard, w.status);
    if (h) hints.push({ word: w.expected, hint: h });
  }
  const worst = hints.filter((h) => h.hint.code !== "close").map((h) => h.word);
  const list = worst.length > 0 ? worst : hints.map((h) => h.word);
  let summary: { ar: string; en: string } | null = null;
  if (list.length > 0) {
    const shown = list.slice(0, 3).join(" · ");
    summary = {
      ar: `ركّز على: ${shown}`,
      en: `Focus on: ${shown}`,
    };
  }
  return { hints, worst, summary };
}
