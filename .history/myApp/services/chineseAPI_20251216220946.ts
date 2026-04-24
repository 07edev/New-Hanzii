import { Character } from '@/types/character';
import hanziDict from '@/data/hanzi_dict.json';

/**
 * Service để tìm kiếm chữ Hán từ CC-CEDICT
 * Dữ liệu local được parse từ cedict_ts.u8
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

      const searchTerm = query.trim().toLowerCase();
      const results: { entry: CCDictEntry; score: number }[] = [];
      
      // Kiểm tra xem search term có phải tiếng Anh không (không có chữ Hán)
      const isEnglishSearch = !/[\u4e00-\u9fa5]/.test(query);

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
        
        // Nếu search bằng tiếng Anh, CHỈ tìm trong MEANING
        if (isEnglishSearch && !matched) {
          const meaning = entry.meaning.toLowerCase();
          const words = meaning.split(/[\s;,\/\(\)]+/).filter(w => w.length > 0);
          
          // Match exact word - ưu tiên cao nhất
          if (words.includes(searchTerm)) {
            score = 900 - entry.meaning.length / 20;
            matched = true;
          }
          // Match từ bắt đầu bằng search term
          else if (words.some(w => w.startsWith(searchTerm) && w.length <= searchTerm.length + 3)) {
            score = 800 - entry.meaning.length / 20;
            matched = true;
          }
          // Match substring
          else if (meaning.includes(searchTerm)) {
            score = 500 - entry.meaning.length / 30;
            matched = true;
          }
        }
        
        // Tìm theo Pinyin (CHỈ khi KHÔNG phải English search)
        if (!isEnglishSearch && !matched) {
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

      // Lấy top 30 kết quả
      return results.slice(0, 30).map(r => ({
        id: r.entry.id,
        character: r.entry.simplified,
        pinyin: r.entry.pinyin,
        meaning: r.entry.meaning,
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
