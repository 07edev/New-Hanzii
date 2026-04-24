import { Character } from '@/types/character';

/**
 * Service để lấy dữ liệu chữ Hán từ API
 * Sử dụng CC-CEDICT API
 */

const API_BASE_URL = 'https://ccdb.hemiola.com';

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo từ khóa
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) {
        return [];
      }

      // Gọi API tìm kiếm
      const response = await fetch(
        `${API_BASE_URL}/characters/string/${encodeURIComponent(query)}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        console.warn('API response not OK:', response.status);
        return [];
      }

      const data = await response.json();

      // Chuyển đổi dữ liệu API sang format của app
      const characters: Character[] = [];
      
      if (data && Array.isArray(data)) {
        data.forEach((item: any, index: number) => {
          if (item.character) {
            characters.push({
              id: `api-${item.character}-${index}`,
              character: item.character,
              pinyin: item.pinyin || item.reading || '',
              meaning: this.extractMeaning(item),
              example: item.example || undefined,
            });
          }
        });
      }

      return characters;
    } catch (error) {
      console.error('Error fetching from API:', error);
      return [];
    }
  },

  /**
   * Lấy thông tin chi tiết của 1 chữ Hán
   */
  async getCharacterDetail(character: string): Promise<Character | null> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/characters/string/${encodeURIComponent(character)}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        return null;
      }

      const data = await response.json();

      if (data && Array.isArray(data) && data.length > 0) {
        const item = data[0];
        return {
          id: `api-${item.character}`,
          character: item.character,
          pinyin: item.pinyin || item.reading || '',
          meaning: this.extractMeaning(item),
          example: item.example || undefined,
        };
      }

      return null;
    } catch (error) {
      console.error('Error fetching character detail:', error);
      return null;
    }
  },

  /**
   * Trích xuất nghĩa từ response API
   */
  extractMeaning(item: any): string {
    if (item.meaning) {
      return item.meaning;
    }
    if (item.english) {
      return item.english;
    }
    if (item.definitions && Array.isArray(item.definitions)) {
      return item.definitions.join('; ');
    }
    if (item.definition) {
      return item.definition;
    }
    return 'Không có nghĩa';
  }
};
