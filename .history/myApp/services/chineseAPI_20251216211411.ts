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
      const results: Character[] = [];

      for (const entry of dictionary) {
        // Tìm theo: simplified, traditional, pinyin, pinyin_plain, meaning
        if (
          entry.simplified.includes(query) ||
          entry.traditional.includes(query) ||
          entry.pinyin.toLowerCase().includes(searchTerm) ||
          entry.pinyin_plain.toLowerCase().includes(searchTerm) ||
          entry.meaning.toLowerCase().includes(searchTerm)
        ) {
          results.push({
            id: entry.id,
            character: entry.simplified,
            pinyin: entry.pinyin,
            meaning: entry.meaning,
            example: entry.traditional !== entry.simplified 
              ? `Phồn thể: ${entry.traditional}` 
              : undefined,
          });

          // Giới hạn 30 kết quả
          if (results.length >= 30) {
            break;
          }
        }
      }

      return results;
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
