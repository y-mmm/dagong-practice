import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const kindLabel: Record<string, string> = { READING: "汉字 → 平假名", WRITING: "平假名 → 汉字", KATAKANA: "片假名习题", MEANING: "词义辨析" };
const key = (scope: string, targetId: string, targetKind = "") => `${scope}:${targetId}:${targetKind}`;

function automaticQuestion(word: { surface: string; reading: string }, kind: string) {
  if (kind === "WRITING") return { prompt: "次のことばを漢字で書くとき、最もよいものを一つ選びなさい。", stem: `「${word.reading}」` };
  if (kind === "READING") return { prompt: "次のことばの読み方として、最もよいものを一つ選びなさい。", stem: `「${word.surface}」` };
  return { prompt: "次のカタカナのことばとして、最もよいものを一つ選びなさい。", stem: `「${word.surface}」` };
}

export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("deviceId");
  const grammarOnly = request.nextUrl.searchParams.get("category") === "grammar";
  if (!deviceId) return NextResponse.json({ items: [] });
  const [history, courseHistory, dismissals] = await Promise.all([
    prisma.practiceAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, include: { vocabulary: true } }),
    prisma.courseQuestionAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, include: { courseQuestion: true } }),
    prisma.mistakeDismissal.findMany({ where: { deviceId, scope: { in: ["vocabulary", "course"] } } }),
  ]);
  const dismissed = new Set(dismissals.map((item) => key(item.scope, item.targetId, item.targetKind)));
  const vocabularyWrong = new Map<string, { attempt: (typeof history)[number]; wrongCount: number }>();
  for (const attempt of history) if (!attempt.isCorrect) {
    const attemptKey = `${attempt.vocabularyId}:${attempt.questionKind}`;
    const current = vocabularyWrong.get(attemptKey);
    vocabularyWrong.set(attemptKey, { attempt: current?.attempt ?? attempt, wrongCount: (current?.wrongCount ?? 0) + 1 });
  }
  const vocabularyItems = [...vocabularyWrong.values()].filter(({ attempt }) => !dismissed.has(key("vocabulary", attempt.vocabularyId, attempt.questionKind))).map(({ attempt, wrongCount }) => {
    const word = attempt.vocabulary; const question = automaticQuestion(word, attempt.questionKind);
    const correctAnswer = attempt.questionKind === "WRITING" ? word.surface : attempt.questionKind === "READING" ? word.reading : word.meaning;
    return { id: key("vocabulary", word.id, attempt.questionKind), scope: "vocabulary", targetId: word.id, targetKind: attempt.questionKind, lesson: word.lesson, kindLabel: kindLabel[attempt.questionKind], prompt: question.prompt, stem: question.stem, options: null, selected: attempt.selected, correctAnswer, wrongCount, attemptedAt: attempt.attemptedAt };
  });
  const courseWrong = new Map<string, { attempt: (typeof courseHistory)[number]; wrongCount: number }>();
  for (const attempt of courseHistory) if (!attempt.isCorrect) {
    const current = courseWrong.get(attempt.courseQuestionId);
    courseWrong.set(attempt.courseQuestionId, { attempt: current?.attempt ?? attempt, wrongCount: (current?.wrongCount ?? 0) + 1 });
  }
  const courseItems = [...courseWrong.values()].filter(({ attempt }) => attempt.courseQuestionId.startsWith("grammar-") === grammarOnly && !dismissed.has(key("course", attempt.courseQuestionId))).map(({ attempt, wrongCount }) => ({
    id: key("course", attempt.courseQuestionId), scope: "course", targetId: attempt.courseQuestionId, targetKind: "", lesson: attempt.courseQuestion.lesson, kindLabel: `${kindLabel[attempt.courseQuestion.questionKind]} · 学习通小测`, prompt: attempt.courseQuestion.prompt, stem: attempt.courseQuestion.stem, options: attempt.courseQuestion.options as string[], selected: attempt.selected, correctAnswer: attempt.courseQuestion.correctAnswer, wrongCount, attemptedAt: attempt.attemptedAt,
  }));
  return NextResponse.json({ items: [...courseItems, ...(grammarOnly ? [] : vocabularyItems)].sort((a, b) => b.attemptedAt.getTime() - a.attemptedAt.getTime()) });
}

export async function DELETE(request: NextRequest) {
  const body = await request.json().catch(() => null) as { deviceId?: string; scope?: string; targetId?: string; targetKind?: string } | null;
  if (!body?.deviceId || !body.targetId || !["vocabulary", "course"].includes(body.scope ?? "")) return NextResponse.json({ error: "删除参数不完整。" }, { status: 400 });
  await prisma.mistakeDismissal.upsert({
    where: { deviceId_scope_targetId_targetKind: { deviceId: body.deviceId, scope: body.scope!, targetId: body.targetId, targetKind: body.targetKind ?? "" } },
    update: { dismissedAt: new Date() },
    create: { deviceId: body.deviceId, scope: body.scope!, targetId: body.targetId, targetKind: body.targetKind ?? "" },
  });
  return NextResponse.json({ ok: true });
}
