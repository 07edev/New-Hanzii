require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const path = require('path');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const data = require(path.join(__dirname, '../../myApp/data/viet-han.json'));

async function main() {
  console.log(`Seeding ${data.length} từ từ viet-han.json...`);

  const words = data.map(item => ({
    hanzi: item.character,
    pinyin: item.pinyin,
    vietnamese: item.vietnamese,
  }));

  const result = await prisma.word.createMany({ data: words, skipDuplicates: true });
  console.log(`✅ Seeded ${result.count} từ thành công!`);
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
