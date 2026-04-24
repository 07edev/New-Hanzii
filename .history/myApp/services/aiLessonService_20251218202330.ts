import AsyncStorage from '@react-native-async-storage/async-storage';
import { groqService } from './groqService';
import { chineseAPI } from './chineseAPI';

// Interfaces
export interface VocabularyItem {
  id: string;
  hanzi: string;
  pinyin: string;
  sinoVietnamese: string;
  meaning: string;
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
}

const AI_LESSON_KEY = '@hanzii_ai_lessons';

// Gợi ý chủ đề (dựa trên categories có sẵn trong database - đã mở rộng 500 từ)
export const suggestedTopics = [
  { topic: 'Đồ ăn', icon: '🍜', learners: 6234, wordCount: 61 },
  { topic: 'Số đếm', icon: '🔢', learners: 6789, wordCount: 48 },
  { topic: 'Động vật', icon: '🐾', learners: 5420, wordCount: 40 },
  { topic: 'Thời gian', icon: '⏰', learners: 3982, wordCount: 34 },
  { topic: 'Cảm xúc', icon: '😊', learners: 4567, wordCount: 34 },
  { topic: 'Cơ thể', icon: '🫀', learners: 4123, wordCount: 32 },
  { topic: 'Học tập', icon: '📖', learners: 5432, wordCount: 28 },
  { topic: 'Địa điểm', icon: '🏠', learners: 3886, wordCount: 26 },
  { topic: 'Thiên nhiên', icon: '🌳', learners: 3456, wordCount: 24 },
  { topic: 'Gia đình', icon: '👨‍👩‍👧‍👦', learners: 5123, wordCount: 23 },
  { topic: 'Nghề nghiệp', icon: '👨‍💼', learners: 4234, wordCount: 20 },
  { topic: 'Quần áo', icon: '👕', learners: 3567, wordCount: 20 },
  { topic: 'Sở thích', icon: '⚽', learners: 4890, wordCount: 20 },
  { topic: 'Công nghệ', icon: '📱', learners: 5678, wordCount: 20 },
  { topic: 'Mua sắm', icon: '🛒', learners: 5234, wordCount: 20 },
  { topic: 'Màu sắc', icon: '🎨', learners: 4891, wordCount: 18 },
  { topic: 'Giao thông', icon: '🚗', learners: 3456, wordCount: 16 },
  { topic: 'Sinh hoạt', icon: '🏡', learners: 4890, wordCount: 12 },
  { topic: 'Sức khỏe', icon: '🏥', learners: 4567, wordCount: 10 },
];

class AILessonService {
  private history: AILessonHistory = {
    lessons: [],
  };
  private loaded = false;

  async load(): Promise<AILessonHistory> {
    try {
      const data = await AsyncStorage.getItem(AI_LESSON_KEY);
      if (data) {
        this.history = JSON.parse(data);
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

  // Tạo bài học mới - lấy từ vựng từ database, AI tạo câu
  async generateLesson(topic: string, level: 'beginner' | 'intermediate' | 'advanced'): Promise<AILesson | null> {
    if (!this.loaded) await this.load();

    const levelNames = {
      beginner: 'Sơ cấp',
      intermediate: 'Trung cấp',
      advanced: 'Cao cấp',
    };

    // 1. Lọc từ vựng từ database có sẵn theo chủ đề
    let vocabulary = this.searchVocabularyFromDatabase(topic);
    let isAIGeneratedVocab = false;
    
    // Nếu database không có → gọi AI tạo từ vựng
    if (vocabulary.length === 0 && groqService.isConfigured()) {
      console.log('Database không có từ vựng phù hợp, gọi AI tạo từ vựng...');
      const aiVocab = await groqService.generateVocabulary(topic, level, 10);
      
      if (aiVocab && aiVocab.vocabulary.length > 0) {
        vocabulary = aiVocab.vocabulary.map((v, i) => ({
          id: `ai_vocab_${Date.now()}_${i}`,
          hanzi: v.hanzi,
          pinyin: v.pinyin,
          sinoVietnamese: '',
          meaning: v.meaning,
        }));
        isAIGeneratedVocab = true;
      }
    }
    
    if (vocabulary.length === 0) {
      console.log('Không thể tạo từ vựng cho chủ đề:', topic);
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
      sentencePatterns = this.generateDefaultPatterns(topic);
      tips = this.generateDefaultTips(topic);
      dialogues = this.generateDefaultDialogues(topic);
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
  private searchVocabularyFromDatabase(topic: string): VocabularyItem[] {
    const allChars = chineseAPI.getAllCharacters();
    const searchTerm = topic.toLowerCase().trim();
    
    // Mapping chủ đề tiếng Việt sang category ID (đã mở rộng với 500 từ)
    const topicToCategoryMap: Record<string, string> = {
      // Động vật
      'động vật': 'animal',
      'con vật': 'animal',
      'thú': 'animal',
      // Màu sắc
      'màu sắc': 'color',
      'màu': 'color',
      // Ăn uống
      'đồ ăn': 'food',
      'ăn uống': 'food',
      'thức ăn': 'food',
      'món ăn': 'food',
      // Cảm xúc
      'cảm xúc': 'emotion',
      'tình cảm': 'emotion',
      // Thời gian
      'thời gian': 'time',
      'giờ giấc': 'time',
      'mùa': 'time',
      // Thiên nhiên
      'thiên nhiên': 'nature',
      'tự nhiên': 'nature',
      // Địa điểm
      'địa điểm': 'place',
      'nơi chốn': 'place',
      // Gia đình
      'gia đình': 'family',
      'người thân': 'family',
      // Nghề nghiệp
      'nghề nghiệp': 'job',
      'công việc': 'job',
      // Quần áo
      'quần áo': 'clothing',
      'trang phục': 'clothing',
      'đồ mặc': 'clothing',
      // Sở thích
      'sở thích': 'hobby',
      'thể thao': 'hobby',
      'giải trí': 'hobby',
      // Công nghệ
      'công nghệ': 'technology',
      'điện tử': 'technology',
      'thiết bị': 'technology',
      // Giao thông
      'giao thông': 'transport',
      'phương tiện': 'transport',
      'xe cộ': 'transport',
      // Cơ thể
      'cơ thể': 'body',
      'bộ phận cơ thể': 'body',
      'thân thể': 'body',
      // Học tập
      'học tập': 'study',
      'giáo dục': 'study',
      'trường học': 'study',
      'môn học': 'study',
      // Số đếm
      'số đếm': 'number',
      'con số': 'number',
      'số': 'number',
      'phương hướng': 'number',
      // Sức khỏe
      'sức khỏe': 'health',
      'bệnh': 'health',
      'y tế': 'health',
      'khám bệnh': 'health',
      // Mua sắm
      'mua sắm': 'shopping',
      'mua bán': 'shopping',
      'tiền': 'shopping',
      'chi tiêu': 'shopping',
      // Sinh hoạt
      'sinh hoạt': 'daily',
      'cuộc sống': 'daily',
      'hàng ngày': 'daily',
      'hoạt động': 'daily',
    };

    // Thử tìm theo category trước
    const categoryId = topicToCategoryMap[searchTerm];
    if (categoryId) {
      const chars = chineseAPI.getCharactersByCategory(categoryId);
      console.log('Found chars from category:', categoryId, chars.slice(0, 3));
      return chars.slice(0, 15).map((char, i) => ({
        id: `vocab_${char.id}_${i}`,
        hanzi: char.character,
        pinyin: char.pinyin,
        sinoVietnamese: '',
        meaning: char.vietnamese,
      }));
    }

    // Tìm kiếm theo từ khóa trong vietnamese
    const results = allChars.filter(char => {
      const vietnamese = (char.vietnamese || '').toLowerCase();
      return vietnamese.includes(searchTerm) || searchTerm.includes(vietnamese);
    });

    if (results.length > 0) {
      return results.slice(0, 12).map((char, i) => ({
        id: `vocab_${char.id}_${i}`,
        hanzi: char.character,
        pinyin: char.pinyin,
        sinoVietnamese: '',
        meaning: char.vietnamese,
      }));
    }

    // Fallback: lấy random từ database
    const shuffled = [...allChars].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 10).map((char, i) => ({
      id: `vocab_${char.id}_${i}`,
      hanzi: char.character,
      pinyin: char.pinyin,
      sinoVietnamese: '',
      meaning: char.vietnamese || '',
    }));
  }

  // Default patterns khi AI không hoạt động
  private generateDefaultPatterns(topic: string): SentencePattern[] {
    return [
      {
        id: 'default_sp1',
        pattern: '我喜欢...',
        pinyin: 'Wǒ xǐhuān...',
        meaning: 'Tôi thích...',
        examples: [
          { chinese: '我喜欢学习', pinyin: 'Wǒ xǐhuān xuéxí', vietnamese: 'Tôi thích học' },
        ]
      },
    ];
  }

  private generateDefaultTips(topic: string): Tip[] {
    return [
      {
        id: 'default_tip1',
        title: `Mẹo học ${topic}`,
        content: 'Hãy luyện tập mỗi ngày và sử dụng từ vựng trong câu để nhớ lâu hơn!'
      },
    ];
  }

  private generateDefaultDialogues(topic: string): Dialogue[] {
    return [
      {
        id: 'default_dlg1',
        title: `Hội thoại về ${topic}`,
        lines: [
          { speaker: 'A', chinese: '你好！', pinyin: 'Nǐ hǎo!', vietnamese: 'Xin chào!' },
          { speaker: 'B', chinese: '你好！', pinyin: 'Nǐ hǎo!', vietnamese: 'Xin chào!' },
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
