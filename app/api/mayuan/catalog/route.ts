import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export async function GET() {
  const items = await prisma.innovationQuestion.findMany({
    where: { source: "马原题库" },
    select: { id: true, chapter: true, position: true, selectionMode: true, stem: true, options: true, correctAnswers: true, sourceName: true },
    orderBy: [{ chapter: "asc" }, { position: "asc" }],
  });
  return NextResponse.json({ items });
}
