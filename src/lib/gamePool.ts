// مجموعة الكلمات اللي الألعاب بتشتغل عليها: بتبدأ من درس المستخدم الحالي في المسار،
// بعدين كلماته الضعيفة، وبعدين باقي الكلمات — عشان اللعبة تخدم المنهج مش تكون عشوائية.
import { MODULES } from "@/data/modules";
import { WORDS } from "@/data/words";
import { buildPath, currentStage, stageStates, type StageRecords } from "@/lib/learningPath";
import { isMistake } from "@/lib/reviewStrength";
import type { Word, WordProgress } from "@/types";

export interface GamePoolInput {
  progress?: Record<string, WordProgress>;
  pathDone?: StageRecords;
  /** مستوى المستخدم (يُستخدم لو مفيش مرحلة حالية في المسار). */
  level?: Word["level"];
  /** أقصى عدد كلمات في المجموعة (الافتراضي 60). */
  limit?: number;
}

export interface GamePool {
  words: Word[];
  /** اسم الوحدة اللي بتتدرّب، لو المستخدم واقف في مرحلة. */
  unitLabel?: string;
  stageLabel?: string;
}

function playable(list: Word[]): Word[] {
  return list.filter((w) => w.arabic.trim().length > 0 && w.english.trim().length > 1);
}

export function gamePool(input: GamePoolInput = {}): GamePool {
  const limit = input.limit ?? 60;
  const all = playable(WORDS);
  const byId = new Map(all.map((w) => [w.id, w]));

  const path = buildPath(WORDS, MODULES);
  const states = stageStates(path, input.pathDone ?? {});
  const stage = currentStage(path, states);

  const stageWords: Word[] = (stage?.wordIds ?? [])
    .map((id) => byId.get(id))
    .filter((w): w is Word => Boolean(w));

  // مستوى المستخدم الحالي: مستوى درسه في المسار، وإلا أعلى مستوى عنده كلمات.
  const level = stageWords[0]?.level ?? input.level;
  const weak: Word[] = all.filter(
    (w) => isMistake(input.progress?.[w.id]) && (!level || w.level === level)
  );
  const used = new Set<string>();
  const out: Word[] = [];
  const push = (list: Word[]) => {
    for (const w of list) {
      if (out.length >= limit) return;
      if (used.has(w.id)) continue;
      used.add(w.id);
      out.push(w);
    }
  };

  push(stageWords);
  push(weak);
  // نفس مستوى المستخدم الأول، وبعدها باقي المستويات لو لسه محتاجين كلمات.
  if (level) push(all.filter((w) => w.level === level));
  push(all.filter((w) => !used.has(w.id)));

  // اسم الوحدة من المسار (لو موجود) عشان نعرضه في الهَب.
  let unitLabel: string | undefined;
  if (stage) {
    for (const lvl of path) {
      const u = lvl.units.find((unit) => unit.stages.some((s) => s.id === stage.id));
      if (u) {
        unitLabel = `${u.icon} ${u.labelAr}`;
        break;
      }
    }
  }

  return { words: out, unitLabel, stageLabel: stage?.label };
}
