import { PrismaClient } from "@prisma/client";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { vocabulary } from "../data/vocabulary";
import { chaoxingVocabularyPoints, chaoxingVocabularyQuestions } from "../data/chaoxing-vocabulary-questions";
import { innovationQuestions } from "../data/innovation-questions";
import { lesson44Grammar } from "../data/grammar-lesson44";
import { lesson45Grammar } from "../data/grammar-lesson45";
import { lesson46Grammar } from "../data/grammar-lesson46";
import { lesson47Grammar } from "../data/grammar-lesson47";
import { lesson48Grammar } from "../data/grammar-lesson48";
import { lesson49Grammar } from "../data/grammar-lesson49";
import { lesson50Grammar } from "../data/grammar-lesson50";
import { grammarHomework } from "../data/grammar-homework";
import { reviewQuestions } from "../data/grammar-review";
import { extraReviewQuestions } from "../data/grammar-review-extra";

const prisma = new PrismaClient();

type ImportedQuestion = { number: number; mode: "SINGLE" | "MULTIPLE"; answer: string; stem: string; options: [string, string][] };

const clean = (value: string) => value.replace(/[\s、，,。！？!?（）()“”"'·]/g, "").toLowerCase();
const bigrams = (value: string) => Array.from({ length: Math.max(0, value.length - 1) }, (_, index) => value.slice(index, index + 2));
const similarity = (left: string, right: string) => {
  const a = bigrams(clean(left)); const b = bigrams(clean(right));
  if (!a.length || !b.length) return 0;
  const remaining = new Map<string, number>();
  for (const item of a) remaining.set(item, (remaining.get(item) ?? 0) + 1);
  let common = 0;
  for (const item of b) { const count = remaining.get(item) ?? 0; if (count) { common += 1; remaining.set(item, count - 1); } }
  return (2 * common) / (a.length + b.length);
};

function chapterFor(question: string) {
  if (/头脑风暴/.test(question)) return 5;
  if (/奥斯本|和田|设问|检核表|问题与创新/.test(question)) return 6;
  if (/思维导图/.test(question)) return 7;
  if (/列举/.test(question)) return 8;
  if (/组合法|组合型|形态分析|信息交合|元件组合|主体附加|同类组合|异类组合/.test(question)) return 9;
  if (/六顶|思考帽/.test(question)) return 10;
  if (/类比|原型启发|移植法|仿生/.test(question)) return 11;
  if (/TRIZ|矛盾|专利等级|活动机翼/.test(question)) return 12;
  if (/发散|收敛|正向|逆向|方向性/.test(question)) return 3;
  if (/想象|联想|灵感|直觉|形象思维/.test(question)) return 4;
  if (/创造性|创新型人才|赫曼|创造力和智力|第二创造|创造过程|创新是推动/.test(question)) return 1;
  return 2;
}

function loadImportedInnovationQuestions() {
  const file = path.join(process.cwd(), "work", "innovation-question-bank.json");
  if (!existsSync(file)) return [];
  const rows = JSON.parse(readFileSync(file, "utf8")) as ImportedQuestion[];
  return rows.map((row) => {
    const isJudgement = row.answer === "正确" || row.answer === "错误";
    const options = isJudgement ? ["正确", "错误"] : row.options.map(([, value]) => value);
    const correctAnswers = isJudgement ? [row.answer] : row.answer.split("").map((letter) => row.options.find(([key]) => key === letter)?.[1]).filter((value): value is string => Boolean(value));
    const combined = `${row.stem} ${options.join(" ")}`;
    return { id: `innovation-bank-${row.number}`, source: "最新题库", sourceName: "2023 最新题库", chapter: chapterFor(combined), position: row.number, selectionMode: row.mode, stem: row.stem, options, correctAnswers };
  }).filter((question) => question.options.length >= 2 && question.correctAnswers.length);
}

async function main() {
  for (const group of [...reviewQuestions, ...extraReviewQuestions]) for (const [number, stem, options, correctAnswer] of group.questions) {
    const sourceIndex = ({ "総復習": 0, "復習L": 1, "復習K": 2, "復習J": 3 } as Record<string, number>)[group.source];
    if (sourceIndex === undefined) throw new Error(`Unknown review source: ${group.source}`);
    const baseSource = `grammar-review-${sourceIndex}`;
    const source = group.source === "総復習" && number >= 100 ? `${baseSource}-part-${number}` : baseSource;
    const adapted = (group.source === "復習K" && number <= 41) || (group.source === "復習L" && number <= 21) || (group.source === "復習J" && number <= 35) || (group.source === "総復習" && number > 26);
    const position = group.source === "総復習" && number >= 100 ? Math.floor(number / 10) : number;
    const data = { id: `${baseSource}-${number}`, lesson: 0, source, sourceName: `学习通 · ${group.source}${adapted ? "（改编）" : ""}`, position, questionKind: "MEANING" as const, prompt: "请选择一个最合适的答案。", stem, options, correctAnswer };
    await prisma.courseQuestion.upsert({ where: { id: data.id }, update: data, create: data });
  }
  const grammarLessons = [lesson44Grammar, lesson45Grammar, lesson46Grammar.filter(q => !('needsReview' in q && q.needsReview)), lesson47Grammar, lesson48Grammar, lesson49Grammar, lesson50Grammar];
  for (const [index, questions] of grammarLessons.entries()) for (const q of questions) {
    const lesson = index + 44;
    const data = { id: `grammar-${lesson}-${q.number}`, lesson, source: `grammar-${lesson}`, sourceName: "学习通语法小测", position: q.number, questionKind: "MEANING" as const, prompt: "请选择一个最合适的答案。", stem: q.stem, options: q.options, correctAnswer: q.answer };
    await prisma.courseQuestion.upsert({ where: { id: data.id }, update: data, create: data });
  }
  for (const q of grammarHomework) {
    // Each option fills every blank in order. The incorrect choices deliberately
    // use non-particle forms, so accepted particle alternatives are never distractors.
    const chosen = q.answers.map((variants, i) => q.lesson === 45 && q.number === 3 && i === 1 ? "を" : variants[0]);
    const correctAnswer = chosen.join(" / ");
    const options = [correctAnswer, ...["です", "ます", "でした"].map(wrong => [wrong, ...chosen.slice(1)].join(" / "))];
    const data = { id: `grammar-homework-${q.lesson}-${q.number}`, lesson: q.lesson, source: `grammar-homework-${q.lesson}`, sourceName: `学习通 · ${q.source}`, position: q.number, questionKind: "MEANING" as const, prompt: "按顺序选择填入各空的答案。", stem: q.stem, options, correctAnswer };
    await prisma.courseQuestion.upsert({ where: { id: data.id }, update: data, create: data });
  }
  // Supabase free-tier session pooler has a small connection limit. 逐条写入可避免
  // 首次部署时几百个并发 upsert 同时耗尽连接池。
  for (const word of vocabulary) {
    await prisma.vocabulary.upsert({
      where: { lesson_surface: { lesson: word.lesson, surface: word.surface } },
      update: word,
      create: word,
    });
  }
  // 早期词库中这三项的写法与用户提供的课本不一致。
  // 迁移作答记录后再删除旧词条，避免校正词表时丢失练习记录。
  const corrections = [
    { lesson: 44, from: "一倍", to: "倍" },
    { lesson: 45, from: "一位", to: "位" },
    { lesson: 46, from: "帰ってきます", to: "帰って来ます" },
  ];
  for (const correction of corrections) {
    const [legacy, canonical] = await Promise.all([
      prisma.vocabulary.findUnique({ where: { lesson_surface: { lesson: correction.lesson, surface: correction.from } } }),
      prisma.vocabulary.findUnique({ where: { lesson_surface: { lesson: correction.lesson, surface: correction.to } } }),
    ]);
    if (legacy && canonical) {
      await prisma.practiceAttempt.updateMany({ where: { vocabularyId: legacy.id }, data: { vocabularyId: canonical.id } });
      await prisma.vocabulary.delete({ where: { id: legacy.id } });
    }
  }
  for (const question of chaoxingVocabularyQuestions) {
    const data = { ...question, ...chaoxingVocabularyPoints[question.id] };
    await prisma.courseQuestion.upsert({
      where: { id: question.id },
      update: data,
      create: data,
    });
  }
  for (const question of innovationQuestions) {
    await prisma.innovationQuestion.upsert({
      where: { id: question.id },
      update: question,
      create: question,
    });
  }
  const importedQuestions = loadImportedInnovationQuestions();
  const chapterQuestions = await prisma.innovationQuestion.findMany({ where: { source: "章节作业" } });
  const novelImportedQuestions = importedQuestions.filter((candidate) => !chapterQuestions.some((existing) => {
    const existingOptions = existing.options as string[];
    const existingCorrect = existing.correctAnswers as string[];
    const candidateOptions = candidate.options;
    const sharedCorrect = candidate.correctAnswers.some((answer) => existingCorrect.includes(answer));
    const sameOptions = candidateOptions.length === existingOptions.length && candidateOptions.every((option) => existingOptions.includes(option));
    const stemSimilarity = similarity(candidate.stem, existing.stem);
    return (sameOptions && sharedCorrect && stemSimilarity >= 0.3) || (sharedCorrect && stemSimilarity >= 0.62);
  }));
  await prisma.innovationQuestion.deleteMany({ where: { source: "最新题库", id: { notIn: novelImportedQuestions.map((question) => question.id) } } });
  for (const question of novelImportedQuestions) {
    await prisma.innovationQuestion.upsert({
      where: { id: question.id },
      update: question,
      create: question,
    });
  }
  const mayuanQuestions = JSON.parse(readFileSync("data/mayuan-bank.json", "utf8")) as Array<{id:string;chapter:number;position:number;selectionMode:"SINGLE"|"MULTIPLE";stem:string;options:string[];correctAnswers:string[];sourceName:string}>;
  for (const q of mayuanQuestions) {
    const data = {...q, source: "马原题库"};
    await prisma.innovationQuestion.upsert({where:{id:q.id},update:data,create:data});
  }
  console.log(`题库已写入 ${vocabulary.length} 个词条、${chaoxingVocabularyQuestions.length} 道学习通词汇题和 ${innovationQuestions.length + novelImportedQuestions.length} 道创新方法题（最新题库新增 ${novelImportedQuestions.length} 道，已过滤 ${importedQuestions.length - novelImportedQuestions.length} 道重复题）。`);
}

main()
  .finally(async () => prisma.$disconnect());
