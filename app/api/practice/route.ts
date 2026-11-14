import { NextRequest, NextResponse } from "next/server";
import { createCourseQuestion, createQuestion, questionKinds, type QuestionKindValue } from "@/lib/questions";
import { QuestionKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function validKind(value: string): value is QuestionKindValue {
  return questionKinds.includes(value as QuestionKindValue);
}

function hasKatakana(value: string) {
  return /[ァ-ヶー]/.test(value);
}

function supportsKind(word: { hasKanji: boolean; surface: string }, kind: QuestionKindValue) {
  if (kind === "KATAKANA") return hasKatakana(word.surface);
  return word.hasKanji;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const lessons = (searchParams.get("lessons") ?? "44,45,46,47,48,49,50")
    .split(",")
    .map(Number)
    .filter((lesson) => Number.isInteger(lesson) && lesson >= 44 && lesson <= 50);
  const kinds = (searchParams.get("kinds") ?? questionKinds.join(","))
    .split(",")
    .filter(validKind);
  const countParam = searchParams.get("count");
  const count = countParam === "all" ? null : Math.min(Math.max(Number(countParam) || 10, 1), 1_000);
  const deviceId = searchParams.get("deviceId");
  const mistakesOnly = searchParams.get("mode") === "mistakes";

  if (!lessons.length || !kinds.length) {
    return NextResponse.json({ error: "请至少选择一个课次和题型。" }, { status: 400 });
  }

  const all = await prisma.vocabulary.findMany({
    where: { lesson: { in: lessons } },
    orderBy: [{ lesson: "asc" }, { surface: "asc" }],
  });
  const eligible = all.filter((word) => kinds.some((kind) => supportsKind(word, kind)));
  const courseQuestions = await prisma.courseQuestion.findMany({
    where: { lesson: { in: lessons }, questionKind: { in: kinds as QuestionKind[] } },
    orderBy: [{ lesson: "asc" }, { position: "asc" }],
  });
  if (!eligible.length && !courseQuestions.length) return NextResponse.json({ error: "当前筛选没有可出题的词条。" }, { status: 404 });

  const [history, courseHistory, dismissals] = deviceId
    ? await Promise.all([
      prisma.practiceAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, select: { vocabularyId: true, questionKind: true, isCorrect: true } }),
      prisma.courseQuestionAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, select: { courseQuestionId: true, isCorrect: true } }),
      prisma.mistakeDismissal.findMany({ where: { deviceId, scope: { in: ["vocabulary", "course"] } }, select: { scope: true, targetId: true, targetKind: true } }),
    ])
    : [[], [], []];
  const latestByPair = new Map<string, boolean>();
  for (const attempt of history) {
    const pairKey = `${attempt.vocabularyId}:${attempt.questionKind}`;
    if (!latestByPair.has(pairKey)) latestByPair.set(pairKey, attempt.isCorrect);
  }
  const latestByCourseQuestion = new Map<string, boolean>();
  for (const attempt of courseHistory) {
    if (!latestByCourseQuestion.has(attempt.courseQuestionId)) latestByCourseQuestion.set(attempt.courseQuestionId, attempt.isCorrect);
  }
  const pairs = eligible.flatMap((word) => kinds
    .filter((kind) => supportsKind(word, kind))
    .map((kind) => ({ word, kind })));
  const wrongPairs = new Set(history.filter((item) => !item.isCorrect).map((item) => `${item.vocabularyId}:${item.questionKind}`));
  const wrongCourseQuestions = new Set(courseHistory.filter((item) => !item.isCorrect).map((item) => item.courseQuestionId));
  const dismissed = new Set(dismissals.map((item) => `${item.scope}:${item.targetId}:${item.targetKind}`));
  const selectablePairs = mistakesOnly
    ? pairs.filter(({ word, kind }) => wrongPairs.has(`${word.id}:${kind}`) && !dismissed.has(`vocabulary:${word.id}:${kind}`))
    : pairs;
  const selectableCourseQuestions = mistakesOnly
    ? courseQuestions.filter((question) => wrongCourseQuestions.has(question.id) && !dismissed.has(`course:${question.id}:`))
    : courseQuestions;
  if (!selectablePairs.length && !selectableCourseQuestions.length && mistakesOnly) {
    return NextResponse.json({ error: "当前筛选中没有错题。" }, { status: 404 });
  }
  const unseen = selectablePairs.filter(({ word, kind }) => !latestByPair.has(`${word.id}:${kind}`)).sort(() => Math.random() - 0.5);
  const seen = selectablePairs.filter(({ word, kind }) => latestByPair.has(`${word.id}:${kind}`)).sort(() => Math.random() - 0.5);
  const unseenCourse = selectableCourseQuestions.filter((question) => !latestByCourseQuestion.has(question.id));
  const seenCourse = selectableCourseQuestions.filter((question) => latestByCourseQuestion.has(question.id)).sort(() => Math.random() - 0.5);
  // 课程小测先出：它们保留真实例句和同形近读音干扰项；自动题用于补全所有课后生词。
  const allQuestions = [
    ...unseenCourse.map(createCourseQuestion),
    ...seenCourse.map(createCourseQuestion),
    ...unseen.map(({ word, kind }) => createQuestion(word, all, kind)),
    ...seen.map(({ word, kind }) => createQuestion(word, all, kind)),
  ];
  const questions = allQuestions.slice(0, count ?? allQuestions.length);

  return NextResponse.json({ questions, available: selectablePairs.length + selectableCourseQuestions.length });
}
