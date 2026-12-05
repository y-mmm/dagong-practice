import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const normalized = (items: string[]) => [...new Set(items)].sort();

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { deviceId?: string; questionId?: string; selected?: string[] } | null;
  if (!body?.deviceId || !body.questionId || !Array.isArray(body.selected) || !body.selected.length) return NextResponse.json({ error: "请选择答案后再提交。" }, { status: 400 });
  const question = await prisma.innovationQuestion.findUnique({ where: { id: body.questionId } });
  if (!question || question.source !== "马原题库") return NextResponse.json({ error: "题目不存在。" }, { status: 404 });
  const selected = normalized(body.selected);
  const correctAnswers = normalized(question.correctAnswers as string[]);
  const isCorrect = selected.length === correctAnswers.length && selected.every((item, index) => item === correctAnswers[index]);
  await prisma.innovationAttempt.create({ data: { deviceId: body.deviceId, questionId: question.id, selected, isCorrect } });
  if (!isCorrect) await prisma.mistakeDismissal.deleteMany({ where: { deviceId: body.deviceId, scope: "mayuan", targetId: question.id, targetKind: "" } });
  return NextResponse.json({ isCorrect, correctAnswers, explanation: `${question.sourceName} · 第 ${question.chapter} 章 · 第 ${question.position} 题${question.selectionMode === "MULTIPLE" ? " · 多选题" : " · 单选题"}` });
}
