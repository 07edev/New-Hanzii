import AsyncStorage from '@react-native-async-storage/async-storage';
import { groqService } from './groqService';
import { chineseAPI } from './chineseAPI';

// Interfaces
export interface VocabularyItem {
  id: string;
  hanzi: string;
  pinyin: string;
  sinoVietnamese: string; // Âm Hán Việt
  meaning: string;
  example?: string;
}

export interface SentencePattern {
  id: string;
  pattern: string;
  pinyin: string;
  meaning: string;
  examples: {
    chinese: string;
    pinyin: string;
    vietnamese: string;
  }[];
}

export interface Tip {
  id: string;
  title: string;
  content: string;
}

export interface Dialogue {
  id: string;
  title: string;
  lines: {
    speaker: string;
    chinese: string;
    pinyin: string;
    vietnamese: string;
  }[];
}

export interface AILesson {
  id: string;
  topic: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  levelName: string;
  createdAt: string;
  vocabulary: VocabularyItem[];
  sentencePatterns: SentencePattern[];
  tips: Tip[];
  dialogues: Dialogue[];
}

export interface AILessonHistory {
  lessons: AILesson[];
  freeUsageRemaining: number;
  lastResetDate: string;
}

const AI_LESSON_KEY = '@hanzii_ai_lessons';
const FREE_USAGE_PER_DAY = 3;

// Database từ vựng theo chủ đề
const vocabularyDatabase: Record<string, VocabularyItem[]> = {
  'gia đình': [
    { id: 'gd1', hanzi: '家', pinyin: 'jiā', sinoVietnamese: 'GIA', meaning: 'Nhà, gia đình' },
    { id: 'gd2', hanzi: '爸爸', pinyin: 'bàba', sinoVietnamese: 'BA BA', meaning: 'Ba, bố' },
    { id: 'gd3', hanzi: '妈妈', pinyin: 'māmā', sinoVietnamese: 'MA MA', meaning: 'Mẹ' },
    { id: 'gd4', hanzi: '哥哥', pinyin: 'gēge', sinoVietnamese: 'CA CA', meaning: 'Anh trai' },
    { id: 'gd5', hanzi: '姐姐', pinyin: 'jiějie', sinoVietnamese: 'THƯ THƯ', meaning: 'Chị gái' },
    { id: 'gd6', hanzi: '弟弟', pinyin: 'dìdi', sinoVietnamese: 'ĐỆ ĐỆ', meaning: 'Em trai' },
    { id: 'gd7', hanzi: '妹妹', pinyin: 'mèimei', sinoVietnamese: 'MUỘI MUỘI', meaning: 'Em gái' },
    { id: 'gd8', hanzi: '爷爷', pinyin: 'yéye', sinoVietnamese: 'DA DA', meaning: 'Ông nội' },
    { id: 'gd9', hanzi: '奶奶', pinyin: 'nǎinai', sinoVietnamese: 'NÃI NÃI', meaning: 'Bà nội' },
    { id: 'gd10', hanzi: '外公', pinyin: 'wàigōng', sinoVietnamese: 'NGOẠI CÔNG', meaning: 'Ông ngoại' },
  ],
  'trường học': [
    { id: 'th1', hanzi: '学校', pinyin: 'xuéxiào', sinoVietnamese: 'HỌC HIỆU', meaning: 'Trường học' },
    { id: 'th2', hanzi: '老师', pinyin: 'lǎoshī', sinoVietnamese: 'LÃO SƯ', meaning: 'Giáo viên' },
    { id: 'th3', hanzi: '学生', pinyin: 'xuéshēng', sinoVietnamese: 'HỌC SINH', meaning: 'Học sinh' },
    { id: 'th4', hanzi: '教室', pinyin: 'jiàoshì', sinoVietnamese: 'GIÁO THẤT', meaning: 'Phòng học' },
    { id: 'th5', hanzi: '书', pinyin: 'shū', sinoVietnamese: 'THƯ', meaning: 'Sách' },
    { id: 'th6', hanzi: '笔', pinyin: 'bǐ', sinoVietnamese: 'BÚT', meaning: 'Bút' },
    { id: 'th7', hanzi: '作业', pinyin: 'zuòyè', sinoVietnamese: 'TÁC NGHIỆP', meaning: 'Bài tập' },
    { id: 'th8', hanzi: '考试', pinyin: 'kǎoshì', sinoVietnamese: 'KHẢO THÍ', meaning: 'Thi cử' },
    { id: 'th9', hanzi: '课', pinyin: 'kè', sinoVietnamese: 'KHÓA', meaning: 'Bài học, tiết học' },
    { id: 'th10', hanzi: '黑板', pinyin: 'hēibǎn', sinoVietnamese: 'HẮC BẢN', meaning: 'Bảng đen' },
  ],
  'đồ ăn': [
    { id: 'da1', hanzi: '米饭', pinyin: 'mǐfàn', sinoVietnamese: 'MỄ PHẠN', meaning: 'Cơm' },
    { id: 'da2', hanzi: '面条', pinyin: 'miàntiáo', sinoVietnamese: 'DIỆN ĐIỀU', meaning: 'Mì' },
    { id: 'da3', hanzi: '饺子', pinyin: 'jiǎozi', sinoVietnamese: 'GIẢO TỬ', meaning: 'Sủi cảo' },
    { id: 'da4', hanzi: '包子', pinyin: 'bāozi', sinoVietnamese: 'BAO TỬ', meaning: 'Bánh bao' },
    { id: 'da5', hanzi: '鸡肉', pinyin: 'jīròu', sinoVietnamese: 'KÊ NHỤC', meaning: 'Thịt gà' },
    { id: 'da6', hanzi: '牛肉', pinyin: 'niúròu', sinoVietnamese: 'NGƯU NHỤC', meaning: 'Thịt bò' },
    { id: 'da7', hanzi: '鱼', pinyin: 'yú', sinoVietnamese: 'NGƯ', meaning: 'Cá' },
    { id: 'da8', hanzi: '蔬菜', pinyin: 'shūcài', sinoVietnamese: 'SƠ THÁI', meaning: 'Rau củ' },
    { id: 'da9', hanzi: '水果', pinyin: 'shuǐguǒ', sinoVietnamese: 'THỦY QUẢ', meaning: 'Trái cây' },
    { id: 'da10', hanzi: '茶', pinyin: 'chá', sinoVietnamese: 'TRÀ', meaning: 'Trà' },
  ],
  'công việc': [
    { id: 'cv1', hanzi: '工作', pinyin: 'gōngzuò', sinoVietnamese: 'CÔNG TÁC', meaning: 'Công việc' },
    { id: 'cv2', hanzi: '公司', pinyin: 'gōngsī', sinoVietnamese: 'CÔNG TY', meaning: 'Công ty' },
    { id: 'cv3', hanzi: '办公室', pinyin: 'bàngōngshì', sinoVietnamese: 'BIỆN CÔNG THẤT', meaning: 'Văn phòng' },
    { id: 'cv4', hanzi: '经理', pinyin: 'jīnglǐ', sinoVietnamese: 'KINH LÝ', meaning: 'Giám đốc' },
    { id: 'cv5', hanzi: '同事', pinyin: 'tóngshì', sinoVietnamese: 'ĐỒNG SỰ', meaning: 'Đồng nghiệp' },
    { id: 'cv6', hanzi: '会议', pinyin: 'huìyì', sinoVietnamese: 'HỘI NGHỊ', meaning: 'Cuộc họp' },
    { id: 'cv7', hanzi: '工资', pinyin: 'gōngzī', sinoVietnamese: 'CÔNG TƯ', meaning: 'Lương' },
    { id: 'cv8', hanzi: '休息', pinyin: 'xiūxi', sinoVietnamese: 'HƯU TỨC', meaning: 'Nghỉ ngơi' },
    { id: 'cv9', hanzi: '加班', pinyin: 'jiābān', sinoVietnamese: 'GIA BAN', meaning: 'Làm thêm giờ' },
    { id: 'cv10', hanzi: '辞职', pinyin: 'cízhí', sinoVietnamese: 'TỪ CHỨC', meaning: 'Từ chức' },
  ],
  'du lịch': [
    { id: 'dl1', hanzi: '旅游', pinyin: 'lǚyóu', sinoVietnamese: 'LỮ DU', meaning: 'Du lịch' },
    { id: 'dl2', hanzi: '机场', pinyin: 'jīchǎng', sinoVietnamese: 'CƠ TRƯỜNG', meaning: 'Sân bay' },
    { id: 'dl3', hanzi: '酒店', pinyin: 'jiǔdiàn', sinoVietnamese: 'TỬU ĐIẾM', meaning: 'Khách sạn' },
    { id: 'dl4', hanzi: '护照', pinyin: 'hùzhào', sinoVietnamese: 'HỘ CHIẾU', meaning: 'Hộ chiếu' },
    { id: 'dl5', hanzi: '签证', pinyin: 'qiānzhèng', sinoVietnamese: 'THIÊM CHỨNG', meaning: 'Visa' },
    { id: 'dl6', hanzi: '行李', pinyin: 'xíngli', sinoVietnamese: 'HÀNH LÝ', meaning: 'Hành lý' },
    { id: 'dl7', hanzi: '景点', pinyin: 'jǐngdiǎn', sinoVietnamese: 'CẢNH ĐIỂM', meaning: 'Điểm tham quan' },
    { id: 'dl8', hanzi: '地图', pinyin: 'dìtú', sinoVietnamese: 'ĐỊA ĐỒ', meaning: 'Bản đồ' },
    { id: 'dl9', hanzi: '导游', pinyin: 'dǎoyóu', sinoVietnamese: 'ĐẠO DU', meaning: 'Hướng dẫn viên' },
    { id: 'dl10', hanzi: '纪念品', pinyin: 'jìniànpǐn', sinoVietnamese: 'KỶ NIỆM PHẨM', meaning: 'Quà lưu niệm' },
  ],
};

// Mẫu câu theo chủ đề
const sentencePatternsDatabase: Record<string, SentencePattern[]> = {
  'gia đình': [
    {
      id: 'sp_gd1',
      pattern: '我家有...口人',
      pinyin: 'Wǒ jiā yǒu ... kǒu rén',
      meaning: 'Gia đình tôi có ... người',
      examples: [
        { chinese: '我家有四口人', pinyin: 'Wǒ jiā yǒu sì kǒu rén', vietnamese: 'Gia đình tôi có 4 người' },
      ]
    },
    {
      id: 'sp_gd2',
      pattern: '这是我的...',
      pinyin: 'Zhè shì wǒ de ...',
      meaning: 'Đây là ... của tôi',
      examples: [
        { chinese: '这是我的爸爸', pinyin: 'Zhè shì wǒ de bàba', vietnamese: 'Đây là ba của tôi' },
      ]
    },
  ],
  'trường học': [
    {
      id: 'sp_th1',
      pattern: '我在...学习',
      pinyin: 'Wǒ zài ... xuéxí',
      meaning: 'Tôi học ở ...',
      examples: [
        { chinese: '我在大学学习', pinyin: 'Wǒ zài dàxué xuéxí', vietnamese: 'Tôi học ở đại học' },
      ]
    },
  ],
  'đồ ăn': [
    {
      id: 'sp_da1',
      pattern: '我想吃...',
      pinyin: 'Wǒ xiǎng chī ...',
      meaning: 'Tôi muốn ăn ...',
      examples: [
        { chinese: '我想吃饺子', pinyin: 'Wǒ xiǎng chī jiǎozi', vietnamese: 'Tôi muốn ăn sủi cảo' },
      ]
    },
  ],
};

// Tips theo chủ đề
const tipsDatabase: Record<string, Tip[]> = {
  'gia đình': [
    {
      id: 'tip_gd1',
      title: 'Cách xưng hô trong gia đình',
      content: 'Người Trung Quốc phân biệt rõ họ hàng bên nội và bên ngoại. Ông bà nội: 爷爷/奶奶, Ông bà ngoại: 外公/外婆'
    },
    {
      id: 'tip_gd2',
      title: 'Thứ tự sinh',
      content: 'Anh/chị/em được phân biệt theo giới tính và thứ tự: 哥哥 (anh trai), 姐姐 (chị gái), 弟弟 (em trai), 妹妹 (em gái)'
    },
  ],
  'trường học': [
    {
      id: 'tip_th1',
      title: 'Hệ thống giáo dục Trung Quốc',
      content: '小学 (Tiểu học) → 初中 (THCS) → 高中 (THPT) → 大学 (Đại học)'
    },
  ],
};

// Hội thoại theo chủ đề
const dialoguesDatabase: Record<string, Dialogue[]> = {
  'gia đình': [
    {
      id: 'dlg_gd1',
      title: 'Giới thiệu gia đình',
      lines: [
        { speaker: 'A', chinese: '你家有几口人？', pinyin: 'Nǐ jiā yǒu jǐ kǒu rén?', vietnamese: 'Gia đình bạn có mấy người?' },
        { speaker: 'B', chinese: '我家有四口人。', pinyin: 'Wǒ jiā yǒu sì kǒu rén.', vietnamese: 'Gia đình tôi có 4 người.' },
        { speaker: 'A', chinese: '都有谁？', pinyin: 'Dōu yǒu shéi?', vietnamese: 'Gồm những ai?' },
        { speaker: 'B', chinese: '爸爸、妈妈、姐姐和我。', pinyin: 'Bàba, māma, jiějie hé wǒ.', vietnamese: 'Ba, mẹ, chị gái và tôi.' },
      ]
    },
  ],
  'trường học': [
    {
      id: 'dlg_th1',
      title: 'Ở trường học',
      lines: [
        { speaker: 'A', chinese: '你在哪儿学习？', pinyin: 'Nǐ zài nǎr xuéxí?', vietnamese: 'Bạn học ở đâu?' },
        { speaker: 'B', chinese: '我在北京大学学习。', pinyin: 'Wǒ zài Běijīng Dàxué xuéxí.', vietnamese: 'Tôi học ở Đại học Bắc Kinh.' },
      ]
    },
  ],
};

// Gợi ý chủ đề
export const suggestedTopics = [
  { topic: 'Lịch sử kháng chiến', learners: 3886 },
  { topic: 'Quân đội', learners: 3892 },
  { topic: 'Gia đình', learners: 5420 },
  { topic: 'Trường học', learners: 4891 },
  { topic: 'Đồ ăn', learners: 6234 },
  { topic: 'Du lịch', learners: 4567 },
  { topic: 'Công việc', learners: 3982 },
  { topic: 'Mua sắm', learners: 3456 },
];

class AILessonService {
  private history: AILessonHistory = {
    lessons: [],
    freeUsageRemaining: FREE_USAGE_PER_DAY,
    lastResetDate: new Date().toDateString(),
  };
  private loaded = false;

  async load(): Promise<AILessonHistory> {
    try {
      const data = await AsyncStorage.getItem(AI_LESSON_KEY);
      if (data) {
        this.history = JSON.parse(data);
        
        // Reset free usage nếu qua ngày mới
        const today = new Date().toDateString();
        if (this.history.lastResetDate !== today) {
          this.history.freeUsageRemaining = FREE_USAGE_PER_DAY;
          this.history.lastResetDate = today;
          await this.save();
        }
      }
      this.loaded = true;
      return this.history;
    } catch (error) {
      console.error('Error loading AI lessons:', error);
      return this.history;
    }
  }

  private async save(): Promise<void> {
    try {
      await AsyncStorage.setItem(AI_LESSON_KEY, JSON.stringify(this.history));
    } catch (error) {
      console.error('Error saving AI lessons:', error);
    }
  }

  async getHistory(): Promise<AILessonHistory> {
    if (!this.loaded) await this.load();
    return { ...this.history };
  }

  getFreeUsageRemaining(): number {
    return this.history.freeUsageRemaining;
  }

  // Tạo bài học mới
  async generateLesson(topic: string, level: 'beginner' | 'intermediate' | 'advanced'): Promise<AILesson | null> {
    if (!this.loaded) await this.load();

    const levelNames = {
      beginner: 'Sơ cấp',
      intermediate: 'Trung cấp',
      advanced: 'Cao cấp',
    };

    // 1. Lọc từ vựng từ database có sẵn theo chủ đề
    const vocabulary = await this.searchVocabularyFromDatabase(topic);
    
    if (vocabulary.length === 0) {
      console.log('Không tìm thấy từ vựng phù hợp với chủ đề:', topic);
      return null;
    }

    let sentencePatterns: SentencePattern[] = [];
    let tips: Tip[] = [];
    let dialogues: Dialogue[] = [];

    // 2. Gọi AI để tạo mẫu câu và hội thoại từ từ vựng đã lọc
    if (groqService.isConfigured()) {
      console.log('Calling Groq AI to generate sentences from vocabulary...');
      
      const vocabForAI = vocabulary.map(v => ({
        hanzi: v.hanzi,
        pinyin: v.pinyin,
        meaning: v.meaning,
      }));
      
      const aiContent = await groqService.generateContentFromVocabulary(topic, vocabForAI, level);
      
      if (aiContent) {
        sentencePatterns = aiContent.sentencePatterns.map((sp, i) => ({
          id: `ai_sp_${Date.now()}_${i}`,
          ...sp,
        }));
        
        tips = aiContent.tips.map((t, i) => ({
          id: `ai_tip_${Date.now()}_${i}`,
          ...t,
        }));
        
        dialogues = aiContent.dialogues.map((d, i) => ({
          id: `ai_dlg_${Date.now()}_${i}`,
          ...d,
        }));
      }
    }

    // 3. Fallback nếu AI không hoạt động
    if (sentencePatterns.length === 0) {
      sentencePatterns = this.generateGenericPatterns(topic);
      tips = this.generateGenericTips(topic);
      dialogues = this.generateGenericDialogues(topic);
    }

    const lesson: AILesson = {
      id: `lesson_${Date.now()}`,
      topic,
      level,
      levelName: levelNames[level],
      createdAt: new Date().toISOString(),
      vocabulary,
      sentencePatterns,
      tips,
      dialogues,
    };

    // Lưu vào lịch sử
    this.history.lessons.unshift(lesson);
    await this.save();

    return lesson;
  }

  // Tìm từ vựng từ database theo chủ đề
  private async searchVocabularyFromDatabase(topic: string): Promise<VocabularyItem[]> {
    const allChars = chineseAPI.getAllCharacters();
    const searchTerm = topic.toLowerCase().trim();
    
    // Mapping chủ đề phổ biến sang category
    const topicToCategoryMap: Record<string, string> = {
      'động vật': 'animal',
      'con vật': 'animal',
      'thú': 'animal',
      'màu sắc': 'color',
      'màu': 'color',
      'đồ ăn': 'food',
      'ăn uống': 'food',
      'thức ăn': 'food',
      'cảm xúc': 'emotion',
      'tình cảm': 'emotion',
      'thời gian': 'time',
      'giờ giấc': 'time',
      'thiên nhiên': 'nature',
      'tự nhiên': 'nature',
      'địa điểm': 'place',
      'nơi chốn': 'place',
    };

    // Thử tìm theo category trước
    const categoryId = topicToCategoryMap[searchTerm];
    if (categoryId) {
      const chars = chineseAPI.getCharactersByCategory(categoryId);
      return chars.slice(0, 12).map((char, i) => ({
        id: `vocab_${char.id}_${i}`,
        hanzi: char.character,
        pinyin: char.pinyin,
        sinoVietnamese: char.sinoVietnamese || '',
        meaning: char.meaning,
      }));
    }

    // Tìm kiếm theo từ khóa trong meaning/vietnamese
    const results = allChars.filter(char => {
      const meaning = char.meaning.toLowerCase();
      const vietnamese = (char.vietnamese || '').toLowerCase();
      return meaning.includes(searchTerm) || vietnamese.includes(searchTerm) || searchTerm.includes(meaning);
    });

    if (results.length > 0) {
      return results.slice(0, 12).map((char, i) => ({
        id: `vocab_${char.id}_${i}`,
        hanzi: char.character,
        pinyin: char.pinyin,
        sinoVietnamese: char.sinoVietnamese || '',
        meaning: char.meaning,
      }));
    }

    // Fallback: lấy random từ database
    const shuffled = [...allChars].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 10).map((char, i) => ({
      id: `vocab_${char.id}_${i}`,
      hanzi: char.character,
      pinyin: char.pinyin,
      sinoVietnamese: char.sinoVietnamese || '',
      meaning: char.meaning,
    }));
  }
      tips,
      dialogues,
    };

    // Lưu vào lịch sử
    this.history.lessons.unshift(lesson);
    await this.save();

    return lesson;
  }

  // Tạo từ vựng generic cho chủ đề không có sẵn
  private generateGenericVocabulary(topic: string): VocabularyItem[] {
    return [
      { id: 'gen1', hanzi: '学习', pinyin: 'xuéxí', sinoVietnamese: 'HỌC TẬP', meaning: 'Học tập' },
      { id: 'gen2', hanzi: '了解', pinyin: 'liǎojiě', sinoVietnamese: 'LIỄU GIẢI', meaning: 'Hiểu, tìm hiểu' },
      { id: 'gen3', hanzi: '知识', pinyin: 'zhīshi', sinoVietnamese: 'TRI THỨC', meaning: 'Kiến thức' },
      { id: 'gen4', hanzi: '重要', pinyin: 'zhòngyào', sinoVietnamese: 'TRỌNG YẾU', meaning: 'Quan trọng' },
      { id: 'gen5', hanzi: '发展', pinyin: 'fāzhǎn', sinoVietnamese: 'PHÁT TRIỂN', meaning: 'Phát triển' },
    ];
  }

  private generateGenericPatterns(topic: string): SentencePattern[] {
    return [
      {
        id: 'gen_sp1',
        pattern: '我想学习...',
        pinyin: 'Wǒ xiǎng xuéxí ...',
        meaning: 'Tôi muốn học ...',
        examples: [
          { chinese: `我想学习${topic}`, pinyin: `Wǒ xiǎng xuéxí ${topic}`, vietnamese: `Tôi muốn học ${topic}` },
        ]
      },
    ];
  }

  private generateGenericTips(topic: string): Tip[] {
    return [
      {
        id: 'gen_tip1',
        title: `Mẹo học ${topic}`,
        content: 'Hãy học từng bước, luyện tập mỗi ngày và đừng ngại mắc lỗi!'
      },
    ];
  }

  private generateGenericDialogues(topic: string): Dialogue[] {
    return [
      {
        id: 'gen_dlg1',
        title: `Hội thoại về ${topic}`,
        lines: [
          { speaker: 'A', chinese: '你对这个话题感兴趣吗？', pinyin: 'Nǐ duì zhège huàtí gǎn xìngqù ma?', vietnamese: 'Bạn có hứng thú với chủ đề này không?' },
          { speaker: 'B', chinese: '是的，我很感兴趣。', pinyin: 'Shì de, wǒ hěn gǎn xìngqù.', vietnamese: 'Có, tôi rất hứng thú.' },
        ]
      },
    ];
  }

  // Lấy bài học theo ID
  getLessonById(id: string): AILesson | undefined {
    return this.history.lessons.find(l => l.id === id);
  }

  // Xóa bài học
  async deleteLesson(id: string): Promise<void> {
    this.history.lessons = this.history.lessons.filter(l => l.id !== id);
    await this.save();
  }

  // Cấu hình API key
  setGroqApiKey(key: string): void {
    groqService.setApiKey(key);
  }

  // Kiểm tra AI đã được cấu hình chưa
  isAIConfigured(): boolean {
    return groqService.isConfigured();
  }
}

export const aiLessonService = new AILessonService();
