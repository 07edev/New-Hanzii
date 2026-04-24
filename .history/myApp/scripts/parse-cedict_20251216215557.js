/**
 * Script để parse CC-CEDICT thành JSON
 * 
 * Cách sử dụng:
 * 1. Download file cedict_ts.u8 từ: https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz
 * 2. Giải nén và đổi tên thành cedict_ts.u8
 * 3. Đặt file vào thư mục scripts/
 * 4. Chạy: node scripts/parse-cedict.js
 */

const fs = require('fs');
const path = require('path');

const INPUT_FILE = path.join(__dirname, 'cedict_ts.u8.txt');
const OUTPUT_FILE = path.join(__dirname, '../data/hanzi_dict.json');

// Regex pattern để parse CC-CEDICT format
const pattern = /^(.+?)\s(.+?)\s\[(.+?)\]\s\/(.+)\/$/;

function removeTones(pinyin) {
  return pinyin
    .replace(/[āáǎà]/g, 'a')
    .replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u')
    .replace(/[ǖǘǚǜü]/g, 'u')
    .replace(/\d/g, '');
}

function parseFile() {
  console.log('📖 Đang đọc file CC-CEDICT...');
  
  if (!fs.existsSync(INPUT_FILE)) {
    console.error('❌ Không tìm thấy file cedict_ts.u8');
    console.log('\n📥 Hướng dẫn download:');
    console.log('1. Truy cập: https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz');
    console.log('2. Giải nén file .gz');
    console.log('3. Đổi tên thành cedict_ts.u8');
    console.log('4. Đặt vào thư mục scripts/');
    process.exit(1);
  }

  const content = fs.readFileSync(INPUT_FILE, 'utf-8');
  const lines = content.split('\n');
  const entries = [];

  console.log(`📝 Đang parse ${lines.length} dòng...`);

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Bỏ qua comment và dòng trống
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const match = trimmed.match(pattern);
    if (match) {
      const [, trad, simp, pinyin, meaning] = match;
      
      const entry = {
        id: `${pinyin.replace(/\s/g, '_')}_${simp}`,
        simplified: simp,
        traditional: trad,
        pinyin: pinyin,
        pinyin_plain: removeTones(pinyin),
        meaning: meaning.replace(/\//g, '; ').trim()
      };

      entries.push(entry);
    }
  }

  console.log(`✅ Parse thành công ${entries.length} entries`);

  // Tạo thư mục data nếu chưa có
  const dataDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Ghi ra file JSON
  console.log('💾 Đang ghi file JSON...');
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(entries, null, 2), 'utf-8');

  console.log(`✨ Hoàn thành! File được lưu tại: ${OUTPUT_FILE}`);
  console.log(`📊 Tổng số entries: ${entries.length.toLocaleString()}`);
  console.log(`📦 Kích thước file: ${(fs.statSync(OUTPUT_FILE).size / 1024 / 1024).toFixed(2)} MB`);
}

try {
  parseFile();
} catch (error) {
  console.error('❌ Lỗi:', error.message);
  process.exit(1);
}
