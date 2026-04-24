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
  { id: 'people', name: 'Con người', icon: '👤', color: ['#667eea', '#764ba2'] },
  { id: 'family', name: 'Gia đình', icon: '👨‍👩‍👧', color: ['#f093fb', '#f5576c'] },
  { id: 'time', name: 'Thời gian', icon: '⏰', color: ['#4facfe', '#00f2fe'] },
  { id: 'number', name: 'Số đếm', icon: '🔢', color: ['#fa709a', '#fee140'] },
  { id: 'nature', name: 'Thiên nhiên', icon: '🌳', color: ['#30cfd0', '#330867'] },
  { id: 'food', name: 'Ăn uống', icon: '🍜', color: ['#ff9a56', '#ff6a88'] },
  { id: 'emotion', name: 'Cảm xúc', icon: '😊', color: ['#a8edea', '#fed6e3'] },
  { id: 'animal', name: 'Động vật', icon: '🐾', color: ['#ffecd2', '#fcb69f'] },
  { id: 'color', name: 'Màu sắc', icon: '🎨', color: ['#a18cd1', '#fbc2eb'] },
  { id: 'place', name: 'Địa điểm', icon: '🏠', color: ['#84fab0', '#8fd3f4'] },
  { id: 'body', name: 'Cơ thể', icon: '🫀', color: ['#ff6b6b', '#feca57'] },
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

    // Mapping ID từ điển -> category (thủ công chính xác hơn)
    const categoryMapping: { [key: string]: string[] } = {
      // Con người: 你我他她们谁人民
      people: ['1', '2', '39', '40', '41', '42', '6', '161'],
      
      // Gia đình: 爸妈父母儿女哥姐弟妹家
      family: ['43', '44', '45', '46', '47', '48', '49', '50', '51', '52', '53'],
      
      // Thời gian: 年月日时分秒今明昨天周星期早晚午春夏秋冬
      time: ['54', '55', '56', '57', '58', '59', '60', '61', '62', '63', '223', '224', '225', '226', '283', '284', '285', '286', '287', '288', '289', '290', '291', '292', '293', '294', '295', '296', '297', '298', '299', '300'],
      
      // Số đếm: 一二三四五六七八九十百千万零
      number: ['64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75', '76', '77'],
      
      // Thiên nhiên: 天地山水火风云雨雪花草树林森竹
      nature: ['78', '79', '80', '81', '82', '83', '84', '85', '86', '87', '169', '170', '171', '231', '232', '233', '234', '235'],
      
      // Ăn uống: 吃喝饭菜肉鱼蛋汤茶酒奶米面糖盐油果瓜
      food: ['88', '89', '236', '237', '238', '239', '240', '241', '242', '243', '244', '245', '246', '247', '248', '249', '250', '251', '252', '253', '254', '255', '256', '197', '198', '199', '200', '201', '202', '203', '204'],
      
      // Cảm xúc: 爱好想喜欢高兴快乐难过哭笑怕累懒忙
      emotion: ['4', '3', '90', '91', '92', '93', '94', '95', '96', '149', '150', '272', '273', '274', '275', '276', '277', '278', '279', '280', '281', '282'],
      
      // Động vật: 猫狗鸟鱼马牛羊猪鸡鸭蛇龙虎兔猴象熊虫
      animal: ['205', '206', '207', '208', '209', '210', '211', '212', '213', '214', '215', '216', '217', '218', '219', '220', '221', '222'],
      
      // Màu sắc: 红黄蓝绿白黑灰粉紫橙棕色
      color: ['185', '186', '187', '188', '189', '190', '191', '192', '193', '194', '195', '196'],
      
      // Địa điểm: 家房间门窗桌椅床灯店市城村院厅厨
      place: ['53', '156', '157', '158', '159', '160', '162', '163', '164', '165', '166', '167', '168', '258', '259', '260', '261', '262', '263', '264', '265', '266', '267', '268'],
      
      // Cơ thể: 头眼耳口鼻手脚心身体
      body: ['97', '98', '99', '100', '101', '102', '103', '104', '105', '106'],
    };

    const ids = categoryMapping[categoryId] || [];
    
    if (ids.length > 0) {
      return dictionary.filter(char => ids.includes(char.id));
    }

    // Fallback: dùng keyword matching nếu không có mapping
    const keywords: { [key: string]: string[] } = {
      people: ['người'],
      family: ['cha', 'mẹ', 'con', 'bố', 'vợ', 'chồng'],
      time: ['ngày', 'tháng', 'giờ', 'phút', 'mùa'],
      number: ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'],
      nature: ['trời', 'đất', 'núi', 'sông', 'cây', 'hoa'],
      food: ['ăn', 'uống', 'cơm', 'thịt', 'rau'],
      emotion: ['yêu', 'vui', 'buồn', 'sợ'],
      animal: ['mèo', 'chó', 'chim', 'ngựa', 'bò'],
      color: ['màu', 'đỏ', 'xanh', 'vàng', 'trắng', 'đen'],
      place: ['nhà', 'phòng', 'cửa'],
      body: ['tay', 'chân', 'đầu', 'mắt'],
    };

    const categoryKeywords = keywords[categoryId] || [];
    
    return dictionary.filter(char => {
      const vietnamese = char.vietnamese.toLowerCase();
      const words = vietnamese.split(/[,;，；\s]+/).map(w => w.trim());
      return categoryKeywords.some(keyword => 
        words.some(word => word === keyword || word.startsWith(keyword))
      );
    });
  }
};
