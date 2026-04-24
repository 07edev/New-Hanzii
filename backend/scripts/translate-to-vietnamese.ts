/**
 * Dịch 5000 từ phổ biến nhất từ tiếng Anh sang tiếng Việt bằng Groq
 * Chạy: npx ts-node --transpile-only scripts/translate-to-vietnamese.ts
 */

import path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
dotenv.config({ path: path.join(__dirname, '../.env') });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as any);

const GROQ_API_KEY = process.env.GROQ_API_KEY!;
const BATCH_SIZE = 20;
const TOTAL = 5000;
const DELAY_MS = 1200;

async function translateBatch(words: { id: string; hanzi: string; english: string }[]): Promise<Record<string, string>> {
  const prompt = words.map((w, i) => `${i + 1}. ${w.hanzi} — ${w.english}`).join('\n');

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      messages: [
        {
          role: 'system',
          content: `Bạn là từ điển Hán-Việt chuyên nghiệp. Nhiệm vụ: dịch nghĩa tiếng Anh của từ tiếng Trung sang tiếng Việt.
Quy tắc:
- Ngắn gọn, tối đa 10 từ tiếng Việt mỗi nghĩa
- Giữ các nghĩa khác nhau, ngăn cách bằng "; "
- Trả về JSON object: {"1": "nghĩa việt", "2": "nghĩa việt", ...}
- Chỉ trả JSON thuần, không markdown, không giải thích`,
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error ${res.status}: ${err}`);
  }

  const data = await res.json() as any;
  const content = data.choices?.[0]?.message?.content || '{}';

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {}
  return {};
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log(`🚀 Bắt đầu dịch ${TOTAL} từ phổ biến nhất sang tiếng Việt...`);

  const words = await prisma.word.findMany({
    take: TOTAL,
    orderBy: [{ frequency: 'asc' }, { id: 'asc' }],
    select: { id: true, hanzi: true, english: true, vietnamese: true },
  });

  // Chỉ dịch những từ chưa có tiếng Việt thật (vietnamese == english hoặc null)
  const needTranslate = words.filter(w =>
    w.english && (!w.vietnamese || w.vietnamese === w.english)
  );

  console.log(`📋 Cần dịch: ${needTranslate.length} từ`);
  if (needTranslate.length === 0) {
    console.log('✅ Tất cả đã được dịch!');
    await prisma.$disconnect();
    return;
  }

  let done = 0;
  let failed = 0;

  for (let i = 0; i < needTranslate.length; i += BATCH_SIZE) {
    const batch = needTranslate.slice(i, i + BATCH_SIZE);

    try {
      const translations = await translateBatch(
        batch.map(w => ({ id: w.id, hanzi: w.hanzi, english: w.english! }))
      );

      const updates = batch
        .map((w, idx) => {
          const viText = translations[String(idx + 1)];
          if (!viText) return null;
          return prisma.word.update({
            where: { id: w.id },
            data: { vietnamese: viText },
          });
        })
        .filter(Boolean) as any[];

      await Promise.all(updates);
      done += updates.length;
    } catch (err: any) {
      failed += batch.length;
      console.error(`\n❌ Lỗi batch ${i}: ${err.message}`);
      await sleep(3000); // chờ lâu hơn nếu lỗi
    }

    process.stdout.write(`\r  ✅ ${done}/${needTranslate.length} từ | ❌ ${failed} lỗi`);
    await sleep(DELAY_MS);
  }

  console.log(`\n\n🎉 Hoàn thành! Đã dịch ${done} từ sang tiếng Việt`);
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
