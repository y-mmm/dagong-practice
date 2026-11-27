import { NextRequest, NextResponse } from "next/server";
import { QuestionKind } from "@prisma/client";
import { expectedAnswer, questionKinds, type QuestionKindValue } from "@/lib/questions";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as {
    deviceId?: string; vocabularyId?: string; courseQuestionId?: string; kind?: string; selected?: string;
  } | null;
  if (!body?.deviceId || !body.selected || (!body.vocabularyId && !body.courseQuestionId)) {
    return NextResponse.json({ error: "提交内容不完整。" }, { status: 400 });
  }

  if (body.courseQuestionId) {
    const question = await prisma.courseQuestion.findUnique({ where: { id: body.courseQuestionId } });
    if (!question) return NextResponse.json({ error: "题目不存在。" }, { status: 404 });
    const isCorrect = body.selected === question.correctAnswer;
    await prisma.courseQuestionAttempt.create({
      data: { deviceId: body.deviceId, courseQuestionId: question.id, selected: body.selected, isCorrect },
    });
    if (!isCorrect) await prisma.mistakeDismissal.deleteMany({ where: { deviceId: body.deviceId, scope: "course", targetId: question.id, targetKind: "" } });
    return NextResponse.json({
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: `${question.sourceName} · ${question.lesson === 0 ? "综合复习" : `第 ${question.lesson} 课`} · 第 ${question.position} 题`,
    });
  }

  if (!body.vocabularyId || !body.kind || !questionKinds.includes(body.kind as QuestionKindValue)) {
    return NextResponse.json({ error: "提交内容不完整。" }, { status: 400 });
  }

  const word = await prisma.vocabulary.findUnique({ where: { id: body.vocabularyId } });
  if (!word) return NextResponse.json({ error: "词条不存在。" }, { status: 404 });

  const kind = body.kind as QuestionKindValue;
  const correctAnswer = expectedAnswer(word, kind);
  const isCorrect = body.selected === correctAnswer;
  await prisma.practiceAttempt.create({
    data: {
      deviceId: body.deviceId,
      vocabularyId: word.id,
      questionKind: kind as QuestionKind,
      selected: body.selected,
      isCorrect,
    },
  });
  if (!isCorrect) await prisma.mistakeDismissal.deleteMany({ where: { deviceId: body.deviceId, scope: "vocabulary", targetId: word.id, targetKind: kind } });

  return NextResponse.json({
    isCorrect,
    correctAnswer,
    explanation: `第 ${word.lesson} 课 · ${word.category} · ${word.surface}（${word.reading}）：${word.meaning}`,
  });
}
