import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const chapters = Array.from({ length: 6 }, (_, index) => index);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const selectedChapters = (params.get("chapters") ?? chapters.join(",")).split(",").map(Number).filter((chapter) => chapters.includes(chapter));
  const countParam = params.get("count");
  const count = countParam === "all" ? null : Math.min(Math.max(Number(countParam) || 10, 1), 500);
  const deviceId = params.get("deviceId");
  const mistakesOnly = params.get("mistakes") === "1";
  if (!selectedChapters.length) return NextResponse.json({ error: "请至少选择一个章节。" }, { status: 400 });

  const allQuestions = await prisma.innovationQuestion.findMany({ where: { source: "马原题库", chapter: { in: selectedChapters } }, orderBy: [{ chapter: "asc" }, { source: "asc" }, { position: "asc" }] });
  const [history, dismissals] = deviceId ? await Promise.all([
    prisma.innovationAttempt.findMany({ where: { deviceId, question: { source: "马原题库" } }, orderBy: { attemptedAt: "desc" }, select: { questionId: true, isCorrect: true } }),
    prisma.mistakeDismissal.findMany({ where: { deviceId, scope: "mayuan" }, select: { targetId: true } }),
  ]) : [[], []] as const;
  const latest = new Map<string, boolean>();
  for (const item of history) if (!latest.has(item.questionId)) latest.set(item.questionId, item.isCorrect);
  const wrongQuestions = new Set(history.filter((item) => !item.isCorrect).map((item) => item.questionId));
  const dismissed = new Set(dismissals.map((item) => item.targetId));
  const questions = mistakesOnly ? allQuestions.filter((question) => wrongQuestions.has(question.id) && !dismissed.has(question.id)) : allQuestions;
  const attempted = new Set(history.map((item) => item.questionId));
  const unseen = questions.filter((item) => !attempted.has(item.id)).sort(() => Math.random() - 0.5);
  const seen = questions.filter((item) => attempted.has(item.id)).sort(() => Math.random() - 0.5);
  const items = [...unseen, ...seen].slice(0, count ?? questions.length).map((question) => ({
    id: question.id, source: question.source, sourceName: question.sourceName, chapter: question.chapter, position: question.position, selectionMode: question.selectionMode,
    stem: question.stem, options: question.options as string[],
  }));
  return NextResponse.json({ items, available: questions.length });
}
