import { Character, QuizCategory } from '@/types/character';
import vietHanData from '@/data/viet-han.json';

/**
 * Service đơn giản để tìm kiếm chữ Hán bằng tiếng Việt
 * Dữ liệu tự tạo 100 từ phổ biến nhất
 */

const dictionary: Character[] = vietHanData as Character[];

// Danh sách chủ đề quiz (đã mở rộng với 500 từ)
const quizCategories: QuizCategory[] = [
  { id: 'all', name: 'Tất cả', icon: '📚', color: ['#11998e', '#38ef7d'] },
  { id: 'animal', name: 'Động vật', icon: '🐾', color: ['#ffecd2', '#fcb69f'] },
  { id: 'color', name: 'Màu sắc', icon: '🎨', color: ['#a18cd1', '#fbc2eb'] },
  { id: 'food', name: 'Ăn uống', icon: '🍜', color: ['#ff9a56', '#ff6a88'] },
  { id: 'emotion', name: 'Cảm xúc', icon: '😊', color: ['#a8edea', '#fed6e3'] },
  { id: 'time', name: 'Thời gian', icon: '⏰', color: ['#4facfe', '#00f2fe'] },
  { id: 'nature', name: 'Thiên nhiên', icon: '🌳', color: ['#30cfd0', '#330867'] },
  { id: 'place', name: 'Địa điểm', icon: '🏠', color: ['#84fab0', '#8fd3f4'] },
  { id: 'family', name: 'Gia đình', icon: '👨‍👩‍👧‍👦', color: ['#f093fb', '#f5576c'] },
  { id: 'job', name: 'Nghề nghiệp', icon: '👨‍💼', color: ['#4776e6', '#8e54e9'] },
  { id: 'clothing', name: 'Quần áo', icon: '👕', color: ['#ee9ca7', '#ffdde1'] },
  { id: 'hobby', name: 'Sở thích', icon: '⚽', color: ['#56ab2f', '#a8e063'] },
  { id: 'technology', name: 'Công nghệ', icon: '📱', color: ['#667eea', '#764ba2'] },
  { id: 'transport', name: 'Giao thông', icon: '🚗', color: ['#f2994a', '#f2c94c'] },
  { id: 'body', name: 'Cơ thể', icon: '🫀', color: ['#eb3349', '#f45c43'] },
  { id: 'study', name: 'Học tập', icon: '📖', color: ['#2193b0', '#6dd5ed'] },
  { id: 'number', name: 'Số đếm', icon: '🔢', color: ['#834d9b', '#d04ed6'] },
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

    // Mapping ID từ điển -> category (đã cập nhật với 500 từ)
    const categoryMapping: { [key: string]: string[] } = {
      // Động vật: mèo, chó, chim, cá, ngựa, bò, cừu, lợn, gà, vịt, rắn, rồng, hổ, thỏ, khỉ, voi, gấu + sói, hươu, cáo, đại bàng, bồ câu, bướm, ong, kiến, nhện, rùa, tôm
      animal: ['205', '206', '207', '208', '210', '211', '212', '213', '214', '215', '216', '217', '218', '219', '220', '221', '222', '301', '302', '303', '304', '305', '306', '307', '308', '309', '310', '436', '437', '438'],
      
      // Màu sắc: đỏ, vàng, trắng, đen, xám, hồng, tím, cam, nâu + xanh dương, xanh lá, vàng kim, bạc
      color: ['95', '96', '97', '98', '172', '186', '187', '190', '191', '192', '193', '194', '195', '196', '311', '312', '313', '314'],
      
      // Ăn uống: cơm, gạo, mì, thịt, trứng, canh, muối, dầu, rượu, trà, sữa + cháo, sủi cảo, bánh bao, đường, giấm, tương, hành, gừng, tỏi, ớt, trái cây, dưa hấu, cam, nho, chuối, dâu, cà phê, bia
      food: ['17', '236', '237', '238', '240', '241', '242', '244', '245', '246', '247', '248', '249', '250', '252', '253', '254', '255', '256', '257', '315', '316', '317', '318', '319', '320', '321', '322', '323', '324', '325', '326', '327', '328', '329', '330', '433', '434', '435', '439', '440', '441', '442', '443', '444', '445', '446', '447', '448', '449', '450'],
      
      // Cảm xúc: yêu, thích, vui, buồn, sợ, khóc, cười, mệt + giận, kinh ngạc, xấu hổ, phiền, cô đơn, căng thẳng, thoải mái, hài lòng
      emotion: ['4', '89', '90', '148', '149', '150', '151', '179', '272', '273', '274', '276', '277', '278', '279', '281', '331', '332', '333', '334', '335', '336', '337', '338'],
      
      // Thời gian: ngày, tháng, năm, giờ, phút, giây, sáng, tối, trưa, chiều, tuần + xuân, hạ, thu, đông, hôm qua, ngày mai, cuối tuần
      time: ['9', '36', '51', '53', '54', '55', '105', '283', '284', '285', '286', '287', '288', '289', '339', '340', '341', '342', '343', '344', '345', '346', '347', '348'],
      
      // Thiên nhiên: trời, đất, núi, sông, nước, cây, hoa, mây, gió, mưa + đá, cát, hồ, đảo, cỏ, tre, thông, lá, tuyết, băng, sấm, chớp
      nature: ['9', '11', '16', '55', '162', '169', '170', '232', '233', '234', '235', '251', '349', '350', '351', '352', '353', '354', '355', '356', '357', '358', '359', '360'],
      
      // Địa điểm: nhà, phòng, cửa, bàn, ghế, giường, đèn + bệnh viện, trường học, cửa hàng, nhà hàng, bến xe, sân bay, công viên, phòng khách, nhà bếp, nhà vệ sinh, cửa sổ, tường
      place: ['45', '108', '155', '156', '159', '258', '259', '260', '261', '262', '263', '264', '266', '361', '362', '363', '364', '365', '366', '367', '368', '369', '370', '371', '372', '432'],
      
      // Gia đình (chủ đề mới)
      family: ['373', '374', '375', '376', '377', '378', '379', '380', '381', '382', '383', '384', '385'],
      
      // Nghề nghiệp (chủ đề mới)
      job: ['386', '387', '388', '389', '390', '391', '392', '393', '394', '395'],
      
      // Quần áo (chủ đề mới)
      clothing: ['396', '397', '398', '399', '400', '401', '402', '403', '404', '405'],
      
      // Thể thao & Sở thích (chủ đề mới)
      hobby: ['406', '407', '408', '409', '410', '411', '412', '413', '414', '415'],
      
      // Công nghệ (chủ đề mới)
      technology: ['416', '417', '418', '419', '420', '421', '422', '423', '424', '425'],
      
      // Giao thông (chủ đề mới)
      transport: ['426', '427', '428', '429', '430', '431'],
      
      // Cơ thể (chủ đề mới)
      body: ['451', '452', '453', '454', '455', '456', '457', '458', '459', '460', '461', '462', '463', '464', '465'],
      
      // Học tập (chủ đề mới)
      study: ['466', '467', '468', '469', '470', '471', '472', '473', '474', '475', '476', '477', '478', '479', '480'],
      
      // Số đếm (chủ đề mới)
      number: ['481', '482', '483', '484', '485', '486', '487', '488', '489', '490', '491', '492', '493', '494', '495', '496', '497', '498', '499', '500'],
    };

    const ids = categoryMapping[categoryId] || [];
    
    if (ids.length > 0) {
      return dictionary.filter(char => ids.includes(char.id));
    }

    return [];
  }
};
