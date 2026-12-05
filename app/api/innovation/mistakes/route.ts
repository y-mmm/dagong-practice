import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("deviceId");
  if (!deviceId) return NextResponse.json({ items: [] });
  const [attempts, dismissals] = await Promise.all([
    prisma.innovationAttempt.findMany({ where: { deviceId, question: { source: { not: "马原题库" } } }, orderBy: { attemptedAt: "desc" }, include: { question: true } }),
    prisma.mistakeDismissal.findMany({ where: { deviceId, scope: "innovation" } }),
  ]);
  const dismissed = new Set(dismissals.map((item) => item.targetId));
  const wrong = new Map<string, { attempt: (typeof attempts)[number]; wrongCount: number }>();
  for (const attempt of attempts) if (!attempt.isCorrect) {
    const current = wrong.get(attempt.questionId);
    wrong.set(attempt.questionId, { attempt: current?.attempt ?? attempt, wrongCount: (current?.wrongCount ?? 0) + 1 });
  }
  const items = [...wrong.values()].filter(({ attempt }) => !dismissed.has(attempt.questionId)).map(({ attempt, wrongCount }) => ({
    id: attempt.question.id, targetId: attempt.question.id, source: attempt.question.sourceName, chapter: attempt.question.chapter, position: attempt.question.position, selectionMode: attempt.question.selectionMode, stem: attempt.question.stem, options: attempt.question.options as string[], selected: attempt.selected as string[], correctAnswers: attempt.question.correctAnswers as string[], wrongCount, attemptedAt: attempt.attemptedAt,
  })).sort((a, b) => b.attemptedAt.getTime() - a.attemptedAt.getTime());
  return NextResponse.json({ items });
}

export async function DELETE(request: NextRequest) {
  const body = await request.json().catch(() => null) as { deviceId?: string; targetId?: string } | null;
  if (!body?.deviceId || !body.targetId) return NextResponse.json({ error: "删除参数不完整。" }, { status: 400 });
  await prisma.mistakeDismissal.upsert({
    where: { deviceId_scope_targetId_targetKind: { deviceId: body.deviceId, scope: "innovation", targetId: body.targetId, targetKind: "" } },
    update: { dismissedAt: new Date() },
    create: { deviceId: body.deviceId, scope: "innovation", targetId: body.targetId, targetKind: "" },
  });
  return NextResponse.json({ ok: true });
}
