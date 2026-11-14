import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const hasKatakana = (value: string) => /[ァ-ヶー]/.test(value);

export async function GET() {
  const words = await prisma.vocabulary.findMany({ orderBy: [{ lesson: "asc" }, { surface: "asc" }] });
  const items = words.map((word) => ({
    id: word.id,
    lesson: word.lesson,
    surface: word.surface,
    reading: word.reading,
    meaning: word.meaning,
    category: word.category,
    questionTypes: {
      writing: word.hasKanji,
      reading: word.hasKanji,
      katakana: hasKatakana(word.surface),
    },
  }));
  return NextResponse.json({ items, total: items.length });
}
