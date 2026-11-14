import type { CourseQuestion, Vocabulary } from "@prisma/client";

export const questionKinds = ["WRITING", "READING", "KATAKANA"] as const;
export type QuestionKindValue = (typeof questionKinds)[number];

export type PracticeQuestion = {
  vocabularyId?: string;
  courseQuestionId?: string;
  source: "AUTO" | "COURSE";
  lesson: number;
  kind: QuestionKindValue;
  prompt: string;
  stem: string;
  options: string[];
};

const shuffle = <T,>(items: T[]) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

function candidatesFor(word: Vocabulary, all: Vocabulary[], kind: QuestionKindValue) {
  const field = kind === "WRITING" ? "surface" : kind === "READING" ? "reading" : "meaning";
  const eligible = all.filter((item) => {
    if (item.id === word.id || !item[field] || item[field] === word[field]) return false;
    if (kind !== "KATAKANA" && !item.hasKanji) return false;
    return true;
  });
  const sameCategory = eligible.filter((item) => item.category === word.category);
  const pool = sameCategory.length >= 3 ? sameCategory : eligible;
  const target = String(word[field]);
  // 仿照课前小测：读音题优先使用长度、首音或字形更接近的干扰项，
  // 而不是完全无关的其他单词；同分项再随机，避免固定答案位置。
  const likeness = (value: string) => {
    const shared = [...new Set(value)].filter((char) => target.includes(char)).length;
    const sameStart = value[0] === target[0] ? 2 : 0;
    return shared * 4 + sameStart - Math.abs(value.length - target.length);
  };
  const ranked = pool
    .map((item) => ({ item, score: likeness(String(item[field])) + Math.random() }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(12, pool.length))
    .map(({ item }) => item);
  return shuffle(ranked).slice(0, 3);
}

export function createQuestion(word: Vocabulary, all: Vocabulary[], kind: QuestionKindValue): PracticeQuestion {
  const distractors = candidatesFor(word, all, kind);
  const field = kind === "WRITING" ? "surface" : kind === "READING" ? "reading" : "meaning";
  const options = shuffle([word[field], ...distractors.map((item) => item[field])]);

  if (kind === "WRITING") {
    return {
      vocabularyId: word.id,
      source: "AUTO",
      lesson: word.lesson,
      kind,
      prompt: "次のことばを漢字で書くとき、最もよいものを一つ選びなさい。",
      stem: `「${word.reading}」`,
      options,
    };
  }
  if (kind === "READING") {
    return {
      vocabularyId: word.id,
      source: "AUTO",
      lesson: word.lesson,
      kind,
      prompt: "次のことばの読み方として、最もよいものを一つ選びなさい。",
      stem: `「${word.surface}」`,
      options,
    };
  }
  return {
    vocabularyId: word.id,
    source: "AUTO",
    lesson: word.lesson,
    kind,
    prompt: "次のカタカナのことばとして、最もよいものを一つ選びなさい。",
    stem: `「${word.surface}」`,
    options,
  };
}

export function createCourseQuestion(question: CourseQuestion): PracticeQuestion {
  return {
    courseQuestionId: question.id,
    source: "COURSE",
    lesson: question.lesson,
    kind: question.questionKind as QuestionKindValue,
    prompt: question.prompt,
    stem: question.stem,
    options: question.options as string[],
  };
}

export function expectedAnswer(word: Vocabulary, kind: QuestionKindValue) {
  if (kind === "WRITING") return word.surface;
  if (kind === "READING") return word.reading;
  return word.meaning;
}
