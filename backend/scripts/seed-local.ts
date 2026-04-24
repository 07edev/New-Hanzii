/**
 * Seed 700 từ từ viet-han.json (local data) vào PostgreSQL
 * Dùng để test ngay mà không cần tải CC-CEDICT
 *
 * Chạy: npx ts-node scripts/seed-local.ts
 */

import { PrismaClient } from '@prisma/client';
import path from 'path';
import data from '../../myApp/data/viet-han.json';

const prisma = new PrismaClient();

async function main() {
  console.log(`Seeding ${data.length} từ từ viet-han.json...`);

  const words = (data as any[]).map(item => ({
    hanzi: item.character,
    pinyin: item.pinyin,
    vietnamese: item.vietnamese,
    hskLevel: null,
    strokeCount: null,
    radical: null,
  }));

  await prisma.word.createMany({ data: words, skipDuplicates: true });

  console.log(`✅ Seeded ${words.length} từ`);
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
