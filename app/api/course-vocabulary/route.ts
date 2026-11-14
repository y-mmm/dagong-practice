import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await prisma.courseQuestion.findMany({
    where: { focusTerm: { not: null } },
    select: { id: true, lesson: true, position: true, focusTerm: true, focusReading: true, focusMeaning: true },
    orderBy: [{ lesson: "asc" }, { position: "asc" }],
  });
  return NextResponse.json({ items });
}
