import { PrismaClient } from "@prisma/client";

const source = new PrismaClient();
const origin = process.env.PRACTICE_ORIGIN ?? "https://dagong-practice.onrender.com";
const profile = process.env.PRACTICE_PROFILE;
const japaneseDevice = process.env.LEGACY_JAPANESE_DEVICE;
const innovationDevice = process.env.LEGACY_INNOVATION_DEVICE;

if (!profile || !japaneseDevice || !innovationDevice) {
  throw new Error("需要 PRACTICE_PROFILE、LEGACY_JAPANESE_DEVICE 和 LEGACY_INNOVATION_DEVICE。\n");
}

async function request(path: string, body?: unknown) {
  const response = await fetch(`${origin}${path}`, body ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  } : undefined);
  if (!response.ok) throw new Error(`${path} 返回 ${response.status}。`);
  return response.json();
}

async function inBatches<T>(items: T[], work: (item: T) => Promise<void>) {
  const batchSize = 4;
  for (let index = 0; index < items.length; index += batchSize) {
    await Promise.all(items.slice(index, index + batchSize).map(work));
  }
}

async function main() {
  const remoteVocabulary = await request("/api/vocabulary") as { items: Array<{ id: string; lesson: number; surface: string }> };
  const vocabularyId = new Map(remoteVocabulary.items.map((word) => [`${word.lesson}\u0000${word.surface}`, word.id]));

  const japaneseAttempts = await source.practiceAttempt.findMany({
    where: { deviceId: japaneseDevice }, include: { vocabulary: true }, orderBy: { attemptedAt: "asc" },
  });
  let japaneseImported = 0;
  let japaneseSkipped = 0;
  await inBatches(japaneseAttempts, async (attempt) => {
    // The current Japanese module intentionally supports only its three
    // published practice modes. Old definition/meaning attempts remain in
    // the local archive rather than being mislabeled as a different mode.
    if (!["WRITING", "READING", "KATAKANA"].includes(attempt.questionKind)) {
      japaneseSkipped += 1;
      return;
    }
    const remoteId = vocabularyId.get(`${attempt.vocabulary.lesson}\u0000${attempt.vocabulary.surface}`);
    if (!remoteId) { japaneseSkipped += 1; return; }
    await request("/api/attempts", {
      deviceId: profile, vocabularyId: remoteId, kind: attempt.questionKind, selected: attempt.selected,
    });
    japaneseImported += 1;
  });

  const remoteInnovation = await request("/api/innovation/practice?chapters=1,2,3,4,5,6,7,8,9,10,11,12&count=all") as { items: Array<{ id: string }> };
  const innovationIds = new Set(remoteInnovation.items.map((question) => question.id));
  const innovationAttempts = await source.innovationAttempt.findMany({
    where: { deviceId: innovationDevice }, orderBy: { attemptedAt: "asc" },
  });
  let innovationImported = 0;
  let innovationSkipped = 0;
  await inBatches(innovationAttempts, async (attempt) => {
    if (!innovationIds.has(attempt.questionId)) { innovationSkipped += 1; return; }
    await request("/api/innovation/attempts", {
      deviceId: profile, questionId: attempt.questionId, selected: attempt.selected,
    });
    innovationImported += 1;
  });

  console.log(JSON.stringify({ japaneseImported, japaneseSkipped, innovationImported, innovationSkipped, profile }));
}

main().finally(() => source.$disconnect());
