import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export async function GET() {
  const items = await prisma.courseQuestion.findMany({ where: { id: { startsWith: "grammar-" } }, select: { id: true, lesson: true, position: true, stem: true, options: true, sourceName: true, prompt: true }, orderBy: [{ lesson: "asc" }, { position: "asc" }] });
  return NextResponse.json({ items });
}
