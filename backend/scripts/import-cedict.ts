/**
 * Import CC-CEDICT dictionary vào PostgreSQL
 *
 * Cách dùng:
 * 1. Tải file cedict_ts.u8 từ: https://www.mdbg.net/chinese/dictionary?page=cc-cedict
 * 2. Giải nén → đặt vào backend/scripts/cedict_ts.u8
 * 3. Chạy: npx ts-node scripts/import-cedict.ts
 */

import fs from 'fs';
import readline from 'readline';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
dotenv.config({ path: path.join(__dirname, '../.env') });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as any);

const CEDICT_PATH = path.join(__dirname, 'cedict_ts.u8');
const BATCH_SIZE = 500;

// HSK 1-9 word lists (rút gọn — trong thực tế load từ file JSON riêng)
// Bạn có thể tải HSK word list tại: https://github.com/micah-prime/hsk-word-list
const HSK_WORDS: Record<number, Set<string>> = {
  1: new Set(['我', '你', '他', '她', '们', '的', '了', '是', '在', '有', '不', '这', '那', '大', '小', '好', '人', '来', '去', '上', '下', '中', '里', '说', '会', '要', '没', '吃', '喝', '看', '听', '做', '知', '能', '想', '学', '叫', '爱', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '百', '千', '万', '块', '年', '月', '日', '时', '分', '号', '今', '明', '昨', '前', '后', '多', '少', '几', '太', '很', '都', '也', '再', '呢', '吗', '啊', '和', '的', '地', '得', '啊', '哦', '嗯', '呀', '哈']),
  2: new Set(['工作', '学习', '朋友', '家', '中国', '老师', '学生', '医院', '商店', '餐厅', '飞机', '火车', '汽车', '地铁', '出租车', '电话', '手机', '电脑', '书', '报纸', '天气', '晴天', '下雨', '刮风', '下雪', '温度', '热', '冷', '暖和', '凉快']),
};

function getHSKLevel(hanzi: string): number | null {
  for (const [level, words] of Object.entries(HSK_WORDS)) {
    if ((words as Set<string>).has(hanzi)) return parseInt(level);
  }
  return null;
}

// Parse 1 dòng CC-CEDICT
// Format: Traditional Simplified [pin1 yin1] /meaning1/meaning2/
function parseLine(line: string): {
  hanziTraditional: string;
  hanzi: string;
  pinyin: string;
  pinyinNumeric: string;
  english: string;
  vietnamese: string;
} | null {
  if (line.startsWith('#') || !line.trim()) return null;

  const match = line.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/\s*$/);
  if (!match) return null;

  const [, traditional, simplified, pinyinRaw, definitionRaw] = match;

  // Convert pinyin number format → dấu thanh điệu
  const pinyin = convertPinyin(pinyinRaw);
  const pinyinNumeric = pinyinRaw.toLowerCase();

  // Lấy nghĩa tiếng Anh (tất cả các nghĩa, ngăn cách bằng "; ")
  const english = definitionRaw.split('/').join('; ');

  // Tạm thời để vietnamese = english (sẽ cần bổ sung sau bằng AI hoặc dataset riêng)
  const vietnamese = english;

  return {
    hanziTraditional: traditional !== simplified ? traditional : '',
    hanzi: simplified,
    pinyin,
    pinyinNumeric,
    english,
    vietnamese,
  };
}

// Chuyển pinyin số → dấu (e.g. "ni3" → "nǐ")
const toneMap: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à', 'a'],
  e: ['ē', 'é', 'ě', 'è', 'e'],
  i: ['ī', 'í', 'ǐ', 'ì', 'i'],
  o: ['ō', 'ó', 'ǒ', 'ò', 'o'],
  u: ['ū', 'ú', 'ǔ', 'ù', 'u'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
  v: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
};

function convertPinyin(raw: string): string {
  return raw
    .split(' ')
    .map(syllable => {
      const tone = parseInt(syllable.slice(-1));
      if (isNaN(tone) || tone < 1 || tone > 5) return syllable;
      const base = syllable.slice(0, -1).toLowerCase();

      for (const [vowel, replacements] of Object.entries(toneMap)) {
        if (base.includes(vowel)) {
          return base.replace(vowel, replacements[tone - 1]);
        }
      }
      return base;
    })
    .join(' ');
}

async function main() {
  if (!fs.existsSync(CEDICT_PATH)) {
    console.error(`❌ Không tìm thấy file: ${CEDICT_PATH}`);
    console.error('Tải CC-CEDICT tại: https://www.mdbg.net/chinese/dictionary?page=cc-cedict');
    process.exit(1);
  }

  console.log('🚀 Bắt đầu import CC-CEDICT...');

  const rl = readline.createInterface({
    input: fs.createReadStream(CEDICT_PATH, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let batch: any[] = [];
  let total = 0;
  let skipped = 0;

  for await (const line of rl) {
    const parsed = parseLine(line);
    if (!parsed) { skipped++; continue; }

    batch.push({
      hanzi: parsed.hanzi,
      hanziTraditional: parsed.hanziTraditional || null,
      pinyin: parsed.pinyin,
      pinyinNumeric: parsed.pinyinNumeric,
      vietnamese: parsed.vietnamese,
      english: parsed.english,
      hskLevel: getHSKLevel(parsed.hanzi),
    });

    if (batch.length >= BATCH_SIZE) {
      await prisma.word.createMany({ data: batch, skipDuplicates: true });
      total += batch.length;
      batch = [];
      process.stdout.write(`\r  Đã import: ${total} từ...`);
    }
  }

  // Flush batch còn lại
  if (batch.length > 0) {
    await prisma.word.createMany({ data: batch, skipDuplicates: true });
    total += batch.length;
  }

  console.log(`\n✅ Hoàn thành! Import ${total} từ (bỏ qua ${skipped} dòng comment)`);
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
