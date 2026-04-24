import { Character } from '@/types/character';
import hanziDict from '@/data/hanzi_dict.json';
import enViMapping from '@/data/en-vi-mapping.json';

/**
 * Service để tìm kiếm chữ Hán từ CC-CEDICT
 * Dữ liệu local được parse từ cedict_ts.u8
 * Tự động dịch nghĩa sang tiếng Việt cho từ phổ biến
 */

interface CCDictEntry {
  id: string;
  simplified: string;
  traditional: string;
  pinyin: string;
  pinyin_plain: string;
  meaning: string;
}

const dictionary: CCDictEntry[] = hanziDict as CCDictEntry[];
const translations: { [key: string]: string } = enViMapping;

// Tạo reverse mapping: Vietnamese → English
const viToEnMapping: { [key: string]: string[] } = {};
for (const [english, vietnamese] of Object.entries(translations)) {
  // Tách các từ tiếng Việt (có thể có nhiều từ cách nhau bởi dấu phẩy)
  const viWords = vietnamese.split(',').map(w => w.trim().toLowerCase());
  for (const viWord of viWords) {
    if (!viToEnMapping[viWord]) {
      viToEnMapping[viWord] = [];
    }
    viToEnMapping[viWord].push(english);
  }
}

/**
 * Kiểm tra xem chuỗi có phải tiếng Việt không
 */
function isVietnamese(text: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text);
}

/**
 * Dịch từ tiếng Việt sang tiếng Anh (để tìm kiếm)
 */
function translateViToEn(vietnameseQuery: string): string[] {
  const queryLower = vietnameseQuery.trim().toLowerCase();
  const matches: string[] = [];
  
  // Tìm exact match toàn bộ cụm
  if (viToEnMapping[queryLower]) {
    matches.push(...viToEnMapping[queryLower]);
  }
  
  // Tách thành các từ riêng lẻ và tìm từng từ
  const words = queryLower.split(/\s+/);
  for (const word of words) {
    if (viToEnMapping[word]) {
      matches.push(...viToEnMapping[word]);
    }
  }
  
  // Tìm partial match (từ tiếng Việt chứa query hoặc query chứa từ)
  for (const [viWord, enWords] of Object.entries(viToEnMapping)) {
    if (viWord.includes(queryLower) || queryLower.includes(viWord)) {
      matches.push(...enWords);
    }
  }
  
  // Remove duplicates và return
  return [...new Set(matches)];
}

/**
 * Dịch nghĩa từ tiếng Anh sang tiếng Việt
 */
function translateMeaning(englishMeaning: string): string {
  // Tách các từ/cụm từ trong nghĩa
  const parts = englishMeaning.split(/[;\/]/);
  const translatedParts: string[] = [];

  for (let part of parts) {
    part = part.trim().toLowerCase();
    
    // Tìm trong mapping
    if (translations[part]) {
      translatedParts.push(translations[part]);
    } else {
      // Thử tìm các từ riêng lẻ
      const words = part.split(/\s+/);
      const translatedWords: string[] = [];
      let hasTranslation = false;
      
      for (const word of words) {
        const cleanWord = word.replace(/[()]/g, '');
        if (translations[cleanWord]) {
          translatedWords.push(translations[cleanWord]);
          hasTranslation = true;
        } else {
          translatedWords.push(cleanWord);
        }
      }
      
      if (hasTranslation) {
        translatedParts.push(translatedWords.join(' '));
      } else {
        translatedParts.push(part);
      }
    }
  }

  // Nếu có ít nhất 1 từ được dịch, dùng bản dịch
  const translated = translatedParts.join('; ');
  const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(translated);
  
  if (hasVietnamese) {
    return translated;
  }
  
  // Nếu không dịch được, giữ nguyên tiếng Anh
  return englishMeaning;
}

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo từ khóa
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) {
        return [];
      }

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 300));

      let searchTerm = query.trim().toLowerCase();
      const results: { entry: CCDictEntry; score: number }[] = [];
      
      // Kiểm tra loại search
      const isChinese = /[\u4e00-\u9fa5]/.test(query);
      const isVietnameseSearch = isVietnamese(query);
      const isEnglishSearch = !isChinese && !isVietnameseSearch;
      
      // Nếu là tiếng Việt, dịch sang tiếng Anh trước
      let englishTerms: string[] = [];
      if (isVietnameseSearch) {
        englishTerms = translateViToEn(searchTerm);
        console.log(`Vietnamese "${searchTerm}" → English:`, englishTerms);
      }

      for (const entry of dictionary) {
        let score = 0;
        let matched = false;

        // Tìm theo chữ Hán (ưu tiên cao nhất)
        if (entry.simplified === query || entry.traditional === query) {
          score = 1000;
          matched = true;
        } else if (entry.simplified.includes(query) || entry.traditional.includes(query)) {
          score = 900 - entry.simplified.length;
          matched = true;
        }
        
        // Nếu search bằng tiếng Anh HOẶC tiếng Việt, tìm trong MEANING
        if ((isEnglishSearch || isVietnameseSearch) && !matched) {
          const meaning = entry.meaning.toLowerCase();
          const words = meaning.split(/[\s;,\/\(\)]+/).filter(w => w.length > 0);
          
          // Nếu là tiếng Việt, tìm theo các English terms đã dịch
          const termsToSearch = isVietnameseSearch ? englishTerms : [searchTerm];
          
          for (const term of termsToSearch) {
            const termLower = term.toLowerCase();
            
            // Match exact word - ưu tiên cao nhất
            if (words.includes(termLower)) {
              score = Math.max(score, 900 - entry.meaning.length / 20);
              matched = true;
              break;
            }
            // Match từ bắt đầu bằng search term
            else if (words.some(w => w.startsWith(termLower) && w.length <= termLower.length + 3)) {
              score = Math.max(score, 800 - entry.meaning.length / 20);
              matched = true;
              break;
            }
            // Match substring
            else if (meaning.includes(termLower)) {
              score = Math.max(score, 500 - entry.meaning.length / 30);
              matched = true;
            }
          }
        }
        
        // Tìm theo Pinyin (CHỈ khi KHÔNG phải English/Vietnamese search)
        if (!isEnglishSearch && !isVietnameseSearch && !matched) {
          if (entry.pinyin.toLowerCase() === searchTerm) {
            score = 800;
            matched = true;
          } else if (entry.pinyin_plain.toLowerCase() === searchTerm) {
            score = 700;
            matched = true;
          } else if (entry.pinyin.toLowerCase().includes(searchTerm) || 
                     entry.pinyin_plain.toLowerCase().includes(searchTerm)) {
            score = 600 - entry.pinyin.length;
            matched = true;
          }
        }

        if (matched) {
          results.push({ entry, score });
        }

        // Giới hạn tìm kiếm để tối ưu performance
        if (results.length >= 500) {
          break;
        }
      }

      // Sắp xếp theo score giảm dần
      results.sort((a, b) => b.score - a.score);

      // Lấy top 30 kết quả và dịch sang tiếng Việt
      return results.slice(0, 30).map(r => ({
        id: r.entry.id,
        character: r.entry.simplified,
        pinyin: r.entry.pinyin,
        meaning: translateMeaning(r.entry.meaning), // Dịch sang tiếng Việt
        example: r.entry.traditional !== r.entry.simplified 
          ? `Phồn thể: ${r.entry.traditional}` 
          : undefined,
      }));
    } catch (error) {
      console.error('Error searching CC-CEDICT:', error);
      return [];
    }
  },

  /**
   * Lấy thông tin chi tiết của 1 chữ Hán
   */
  async getCharacterDetail(character: string): Promise<Character | null> {
    try {
      const results = await this.searchCharacter(character);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      console.error('Error fetching character detail:', error);
      return null;
    }
  },

  /**
   * Lấy tổng số entries trong dictionary
   */
  getTotalEntries(): number {
    return dictionary.length;
  }
};
