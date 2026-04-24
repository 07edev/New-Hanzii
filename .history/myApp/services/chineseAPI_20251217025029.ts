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

    // Phân loại theo từ khóa trong tiếng Việt
    const keywords: { [key: string]: string[] } = {
      people: ['người', 'ta', 'tôi', 'bạn', 'ngươi', 'ai', 'ông', 'bà', 'anh', 'chị', 'em', 'dân', 'sinh', 'sống'],
      family: ['cha', 'mẹ', 'con', 'bố', 'má', 'ba', 'vợ', 'chồng', 'gia đình', 'anh em'],
      time: ['ngày', 'tháng', 'năm', 'giờ', 'thời gian', 'sáng', 'tối', 'trưa', 'chiều', 'hôm', 'mai', 'tuần', 'phút', 'giây', 'khắc', 'nửa', 'lâu', 'thường', 'mỗi', 'lần', 'sớm', 'muộn', 'mùa'],
      number: ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'trăm', 'nghìn', 'thứ'],
      nature: ['trời', 'đất', 'núi', 'sông', 'nước', 'cây', 'hoa', 'mây', 'gió', 'mưa', 'nắng', 'biển', 'rừng', 'cỏ', 'tre', 'trúc', 'xuân', 'hè', 'thu', 'đông'],
      food: ['cơm', 'ăn', 'uống', 'trà', 'rượu', 'thịt', 'rau', 'bánh', 'gạo', 'mì', 'canh', 'đường', 'muối', 'dầu', 'sữa', 'đậu', 'dưa', 'quả', 'táo', 'nho', 'đào', 'lê', 'chuối', 'trứng', 'ngọt', 'chua', 'cay', 'mặn', 'đắng', 'thơm'],
      emotion: ['yêu', 'thích', 'vui', 'buồn', 'tốt', 'xấu', 'đẹp', 'sung sướng', 'hạnh phúc', 'sợ', 'lo', 'khóc', 'cười', 'mệt', 'lười', 'chăm'],
      animal: ['mèo', 'chó', 'chim', 'cá', 'ngựa', 'bò', 'trâu', 'cừu', 'dê', 'lợn', 'heo', 'gà', 'vịt', 'rắn', 'rồng', 'hổ', 'thỏ', 'khỉ', 'voi', 'gấu', 'côn trùng'],
      color: ['đỏ', 'vàng', 'xanh', 'trắng', 'đen', 'xám', 'hồng', 'tím', 'cam', 'nâu', 'màu'],
      place: ['nhà', 'phòng', 'cửa', 'bàn', 'ghế', 'giường', 'đèn', 'bếp', 'thành phố', 'làng', 'thôn', 'nông', 'viện', 'hàng', 'ngân hàng'],
      body: ['tay', 'chân', 'đầu', 'mắt', 'tai', 'mũi', 'miệng', 'tim', 'bụng', 'lưng', 'răng', 'tóc'],
    };

    const categoryKeywords = keywords[categoryId] || [];
    
    return dictionary.filter(char => {
      const vietnamese = char.vietnamese.toLowerCase();
      return categoryKeywords.some(keyword => 
        vietnamese.includes(keyword)
      );
    });
  }
};
