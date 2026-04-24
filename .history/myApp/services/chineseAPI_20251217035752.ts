import { Character, QuizCategory } from '@/types/character';
import vietHanData from '@/data/viet-han.json';

/**
 * Service đơn giản để tìm kiếm chữ Hán bằng tiếng Việt
 * Dữ liệu tự tạo 100 từ phổ biến nhất
 */

const dictionary: Character[] = vietHanData as Character[];

// Danh sách chủ đề quiz
const quizCategories: QuizCategory[] = [
  { id: 'all', name: 'Tất cả', icon: '📚', color: ['#11998e', '#38ef7d'] },
  { id: 'animal', name: 'Động vật', icon: '🐾', color: ['#ffecd2', '#fcb69f'] },
  { id: 'color', name: 'Màu sắc', icon: '🎨', color: ['#a18cd1', '#fbc2eb'] },
  { id: 'food', name: 'Ăn uống', icon: '🍜', color: ['#ff9a56', '#ff6a88'] },
  { id: 'emotion', name: 'Cảm xúc', icon: '😊', color: ['#a8edea', '#fed6e3'] },
  { id: 'time', name: 'Thời gian', icon: '⏰', color: ['#4facfe', '#00f2fe'] },
  { id: 'nature', name: 'Thiên nhiên', icon: '🌳', color: ['#30cfd0', '#330867'] },
  { id: 'place', name: 'Địa điểm', icon: '🏠', color: ['#84fab0', '#8fd3f4'] },
];

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo tiếng Việt
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) {
        return [];
      }

      // Simulate delay
      await new Promise(resolve => setTimeout(resolve, 200));

      const searchTerm = query.trim().toLowerCase();
      const results: { entry: Character; score: number }[] = [];

      for (const entry of dictionary) {
        let score = 0;
        let matched = false;

        // Tìm theo chữ Hán
        if (entry.character === query) {
          score = 1000;
          matched = true;
        } else if (entry.character.includes(query)) {
          score = 900;
          matched = true;
        }
        
        // Tìm theo tiếng Việt
        if (!matched) {
          const vietnamese = entry.vietnamese.toLowerCase();
          const viWords = vietnamese.split(/[,;]/).map(w => w.trim());
          
          // Exact match
          if (viWords.includes(searchTerm)) {
            score = 950;
            matched = true;
          }
          // Starts with
          else if (viWords.some(w => w.startsWith(searchTerm))) {
            score = 900;
            matched = true;
          }
          // Contains
          else if (vietnamese.includes(searchTerm)) {
            score = 850;
            matched = true;
          }
        }
        
        // Tìm theo Pinyin
        if (!matched) {
          const pinyin = entry.pinyin.toLowerCase().replace(/\s+/g, '');
          const pinyinSpaced = entry.pinyin.toLowerCase();
          
          if (pinyin === searchTerm || pinyinSpaced === searchTerm) {
            score = 800;
            matched = true;
          } else if (pinyin.includes(searchTerm) || pinyinSpaced.includes(searchTerm)) {
            score = 750;
            matched = true;
          }
        }

        if (matched) {
          results.push({ entry, score });
        }
      }

      // Sắp xếp theo score
      results.sort((a, b) => b.score - a.score);

      return results.map(r => r.entry);
    } catch (error) {
      console.error('Error searching:', error);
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
   * Lấy tất cả chữ Hán (cho trang Home)
   */
  getAllCharacters(): Character[] {
    return dictionary;
  },

  /**
   * Lấy tổng số từ
   */
  getTotalEntries(): number {
    return dictionary.length;
  },

  /**
   * Lấy danh sách chủ đề quiz
   */
  getQuizCategories(): QuizCategory[] {
    return quizCategories;
  },

  /**
   * Lấy chữ Hán theo category
   */
  getCharactersByCategory(categoryId: string): Character[] {
    if (categoryId === 'all') {
      return dictionary;
    }

    // Mapping ID từ điển -> category (đã kiểm tra chính xác)
    const categoryMapping: { [key: string]: string[] } = {
      // Động vật: mèo, chó, chim, cá, ngựa, bò, cừu, lợn, gà, vịt, rắn, rồng, hổ, thỏ, khỉ, voi, gấu
      animal: ['205', '206', '207', '208', '210', '211', '212', '213', '214', '215', '216', '217', '218', '219', '220', '221', '222'],
      
      // Màu sắc: đỏ, vàng, trắng, đen, xám, hồng, tím, cam, nâu
      color: ['95', '96', '97', '98', '172', '186', '187', '190', '191', '192', '193', '194', '195', '196'],
      
      // Ăn uống: cơm, gạo, mì, thịt, trứng, canh, muối, dầu, rượu, trà, sữa, đậu, dưa, táo, nho, đào, lê, chuối
      food: ['17', '236', '237', '238', '240', '241', '242', '244', '245', '246', '247', '248', '249', '250', '252', '253', '254', '255', '256', '257'],
      
      // Cảm xúc: yêu, thích, vui, buồn, sợ, khóc, cười, mệt, lười, bận, rảnh, đói, khát
      emotion: ['4', '89', '90', '148', '149', '150', '151', '179', '272', '273', '274', '276', '277', '278', '279', '281'],
      
      // Thời gian: ngày, tháng, năm, giờ, phút, giây, sáng, tối, trưa, chiều, tuần
      time: ['9', '36', '51', '53', '54', '55', '105', '283', '284', '285', '286', '287', '288', '289'],
      
      // Thiên nhiên: trời, đất, núi, sông, nước, cây, hoa, mây, gió, mưa, nắng, biển, rừng, cỏ, tre
      nature: ['9', '11', '16', '55', '162', '169', '170', '232', '233', '234', '235', '251'],
      
      // Địa điểm: nhà, phòng, cửa, bàn, ghế, giường, đèn, thành phố, làng, viện
      place: ['45', '108', '155', '156', '159', '258', '259', '260', '261', '262', '263', '264', '266'],
    };

    const ids = categoryMapping[categoryId] || [];
    
    if (ids.length > 0) {
      return dictionary.filter(char => ids.includes(char.id));
    }

    return [];
  }
};
