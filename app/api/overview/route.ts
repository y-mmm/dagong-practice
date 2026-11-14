import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("deviceId");
  const total = await prisma.vocabulary.count();
  if (!deviceId) return NextResponse.json({ total, covered: 0, correct: 0, attempts: 0, mistakes: 0 });

  const [covered, attempts, correct, history, courseAttempts, courseCorrect, courseHistory, dismissals] = await Promise.all([
    prisma.practiceAttempt.findMany({ where: { deviceId }, distinct: ["vocabularyId"], select: { vocabularyId: true } }),
    prisma.practiceAttempt.count({ where: { deviceId } }),
    prisma.practiceAttempt.count({ where: { deviceId, isCorrect: true } }),
    prisma.practiceAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, select: { vocabularyId: true, questionKind: true, isCorrect: true } }),
    prisma.courseQuestionAttempt.count({ where: { deviceId } }),
    prisma.courseQuestionAttempt.count({ where: { deviceId, isCorrect: true } }),
    prisma.courseQuestionAttempt.findMany({ where: { deviceId }, orderBy: { attemptedAt: "desc" }, select: { courseQuestionId: true, isCorrect: true } }),
    prisma.mistakeDismissal.findMany({ where: { deviceId, scope: { in: ["vocabulary", "course"] } }, select: { scope: true, targetId: true, targetKind: true } }),
  ]);
  const dismissed = new Set(dismissals.map((item) => `${item.scope}:${item.targetId}:${item.targetKind}`));
  const wrongVocabulary = new Set(history.filter((attempt) => !attempt.isCorrect).map((attempt) => `${attempt.vocabularyId}:${attempt.questionKind}`));
  const wrongCourse = new Set(courseHistory.filter((attempt) => !attempt.isCorrect).map((attempt) => attempt.courseQuestionId));
  const mistakes = [...wrongVocabulary].filter((item) => !dismissed.has(`vocabulary:${item}`)).length + [...wrongCourse].filter((item) => !dismissed.has(`course:${item}:`)).length;
  return NextResponse.json({ total, covered: covered.length, correct: correct + courseCorrect, attempts: attempts + courseAttempts, mistakes });
}
