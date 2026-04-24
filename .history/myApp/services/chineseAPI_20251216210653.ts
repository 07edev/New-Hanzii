import { Character } from '@/types/character';

/**
 * Service để lấy dữ liệu chữ Hán từ API
 * Sử dụng Hanzi API - API miễn phí cho chữ Hán
 */

// API dự phòng - nếu không có API thật, tạo mock data
const MOCK_DATABASE: { [key: string]: Character[] } = {
  '你': [{
    id: 'api-你',
    character: '你',
    pinyin: 'nǐ',
    meaning: 'Bạn, ngươi',
    example: '你好 (nǐ hǎo) - Xin chào'
  }],
  '好': [{
    id: 'api-好',
    character: '好',
    pinyin: 'hǎo',
    meaning: 'Tốt, hay',
    example: '很好 (hěn hǎo) - Rất tốt'
  }],
  '我': [{
    id: 'api-我',
    character: '我',
    pinyin: 'wǒ',
    meaning: 'Tôi, ta',
    example: '我是学生 (wǒ shì xuéshēng) - Tôi là sinh viên'
  }],
  '是': [{
    id: 'api-是',
    character: '是',
    pinyin: 'shì',
    meaning: 'Là, phải',
    example: '这是书 (zhè shì shū) - Đây là sách'
  }],
  '爱': [{
    id: 'api-爱',
    character: '爱',
    pinyin: 'ài',
    meaning: 'Yêu, thương',
    example: '我爱你 (wǒ ài nǐ) - Anh yêu em'
  }],
};

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo từ khóa
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) {
        return [];
      }

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      const results: Character[] = [];

      // Tìm kiếm trong mock database
      Object.keys(MOCK_DATABASE).forEach(char => {
        const charData = MOCK_DATABASE[char][0];
        if (
          char.includes(query) ||
          charData.pinyin.toLowerCase().includes(query.toLowerCase()) ||
          charData.meaning.toLowerCase().includes(query.toLowerCase())
        ) {
          results.push(charData);
        }
      });

      return results;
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
      await new Promise(resolve => setTimeout(resolve, 300));

      if (MOCK_DATABASE[character]) {
        return MOCK_DATABASE[character][0];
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
