import AsyncStorage from '@react-native-async-storage/async-storage';

export interface QuizResult {
  id: string;
  category: string;
  categoryName: string;
  score: number;
  total: number;
  percentage: number;
  date: string;
}

export interface Statistics {
  totalSearches: number;
  totalQuizzes: number;
  totalCorrectAnswers: number;
  totalQuestions: number;
  wordsLearned: string[]; // IDs của từ đã học
  quizHistory: QuizResult[];
  lastStudyDate: string | null;
  streakDays: number;
  studyMinutes: number; // Tổng số phút học
  weeklyStudyDays: string[]; // Các ngày đã học trong tuần (format: YYYY-MM-DD)
}

const STATS_KEY = '@hanzii_statistics';

const defaultStats: Statistics = {
  totalSearches: 0,
  totalQuizzes: 0,
  totalCorrectAnswers: 0,
  totalQuestions: 0,
  wordsLearned: [],
  quizHistory: [],
  lastStudyDate: null,
  streakDays: 0,
  studyMinutes: 0,
  weeklyStudyDays: [],
};

class StatisticsService {
  private stats: Statistics = { ...defaultStats };
  private loaded = false;
  private sessionStart: Date | null = null;

  async load(): Promise<Statistics> {
    try {
      const data = await AsyncStorage.getItem(STATS_KEY);
      if (data) {
        this.stats = { ...defaultStats, ...JSON.parse(data) };
        
        // Luôn rebuild weeklyStudyDays từ quizHistory để đảm bảo đồng bộ
        if (this.stats.quizHistory.length > 0) {
          this.rebuildWeeklyStudyDays();
        }
      }
      this.loaded = true;
      return this.stats;
    } catch (error) {
      console.error('Error loading statistics:', error);
      return this.stats;
    }
  }

  // Tái tạo weeklyStudyDays từ quizHistory
  private rebuildWeeklyStudyDays(): void {
    const studyDates = new Set<string>();
    const currentYear = new Date().getFullYear();
    
    this.stats.quizHistory.forEach(quiz => {
      // quiz.date có format "HH:mm DD-MM" 
      const dateMatch = quiz.date.match(/(\d{2})-(\d{2})$/);
      if (dateMatch) {
        const day = dateMatch[1];
        const month = dateMatch[2];
        // Format: YYYY-MM-DD
        const dateStr = `${currentYear}-${month}-${day}`;
        studyDates.add(dateStr);
      }
    });
    
    // Thêm ngày hôm nay nếu có lastStudyDate là hôm nay
    const todayStr = new Date().toISOString().split('T')[0];
    if (this.stats.lastStudyDate) {
      const lastDateObj = new Date(this.stats.lastStudyDate);
      if (lastDateObj.toDateString() === new Date().toDateString()) {
        studyDates.add(todayStr);
      }
    }
    
    this.stats.weeklyStudyDays = Array.from(studyDates).sort();
    console.log('Rebuilt weeklyStudyDays:', this.stats.weeklyStudyDays);
    this.save(); // Lưu lại
  }

  private async save(): Promise<void> {
    try {
      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(this.stats));
    } catch (error) {
      console.error('Error saving statistics:', error);
    }
  }

  async getStats(): Promise<Statistics> {
    // Luôn load lại từ storage để đảm bảo data mới nhất
    await this.load();
    return { ...this.stats };
  }

  // Bắt đầu session khi mở app
  startSession(): void {
    this.sessionStart = new Date();
  }

  // Kết thúc session và lưu thời gian
  async endSession(): Promise<void> {
    if (this.sessionStart) {
      const now = new Date();
      const minutesSpent = Math.round((now.getTime() - this.sessionStart.getTime()) / 60000);
      
      if (minutesSpent > 0 && minutesSpent < 300) { // Max 5 giờ để tránh bug
        if (!this.loaded) await this.load();
        this.stats.studyMinutes += minutesSpent;
        await this.save();
      }
      
      this.sessionStart = null;
    }
  }

  // Lấy thời gian session hiện tại (tính bằng phút)
  getCurrentSessionMinutes(): number {
    if (!this.sessionStart) return 0;
    const now = new Date();
    return Math.round((now.getTime() - this.sessionStart.getTime()) / 60000);
  }

  // Lấy tổng thời gian học hôm nay
  getTodayStudyMinutes(): number {
    return this.stats.studyMinutes + this.getCurrentSessionMinutes();
  }

  // Ghi nhận một lần tra cứu
  async recordSearch(wordId?: string): Promise<void> {
    if (!this.loaded) await this.load();
    
    this.stats.totalSearches++;
    
    if (wordId && !this.stats.wordsLearned.includes(wordId)) {
      this.stats.wordsLearned.push(wordId);
    }
    
    this.updateStreak();
    await this.save();
  }

  // Ghi nhận kết quả quiz
  async recordQuizResult(
    category: string,
    categoryName: string,
    score: number,
    total: number
  ): Promise<void> {
    if (!this.loaded) await this.load();

    const result: QuizResult = {
      id: Date.now().toString(),
      category,
      categoryName,
      score,
      total,
      percentage: Math.round((score / total) * 100),
      date: new Date().toISOString(),
    };

    this.stats.totalQuizzes++;
    this.stats.totalCorrectAnswers += score;
    this.stats.totalQuestions += total;
    this.stats.quizHistory.unshift(result); // Thêm vào đầu
    
    // Giữ tối đa 50 kết quả gần nhất
    if (this.stats.quizHistory.length > 50) {
      this.stats.quizHistory = this.stats.quizHistory.slice(0, 50);
    }

    this.updateStreak();
    await this.save();
  }

  // Đánh dấu từ đã học
  async markWordLearned(wordId: string): Promise<void> {
    if (!this.loaded) await this.load();
    
    if (!this.stats.wordsLearned.includes(wordId)) {
      this.stats.wordsLearned.push(wordId);
      await this.save();
    }
  }

  private updateStreak(): void {
    const today = new Date().toDateString();
    const todayDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const lastDate = this.stats.lastStudyDate;

    // Cập nhật weeklyStudyDays
    if (!this.stats.weeklyStudyDays.includes(todayDate)) {
      this.stats.weeklyStudyDays.push(todayDate);
      // Giữ chỉ 7 ngày gần nhất
      if (this.stats.weeklyStudyDays.length > 7) {
        this.stats.weeklyStudyDays = this.stats.weeklyStudyDays.slice(-7);
      }
    }

    // Cập nhật streak
    if (!lastDate) {
      this.stats.streakDays = 1;
    } else if (lastDate === today) {
      // Đã học hôm nay rồi
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastDate === yesterday.toDateString()) {
        this.stats.streakDays++;
      } else {
        this.stats.streakDays = 1;
      }
    }

    this.stats.lastStudyDate = today;
  }

  // Lấy số ngày học trong tuần này
  getWeeklyStudyDays(): number {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday
    
    const weekDays = this.stats.weeklyStudyDays.filter(dateStr => {
      const studyDate = new Date(dateStr);
      return studyDate >= startOfWeek && studyDate <= today;
    });
    
    return weekDays.length;
  }

  // Kiểm tra ngày nào đã học (0 = CN, 1 = T2, ... 6 = T7)
  isDayStudied(dayOfWeek: number): boolean {
    const today = new Date();
    const currentDay = today.getDay();
    const daysToSubtract = currentDay - dayOfWeek;
    
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() - daysToSubtract);
    
    // Format YYYY-MM-DD theo local timezone
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const targetDateStr = `${year}-${month}-${day}`;
    
    console.log(`isDayStudied(${dayOfWeek}): targetDate=${targetDateStr}, weeklyDays=${this.stats.weeklyStudyDays.join(',')}`);
    return this.stats.weeklyStudyDays.includes(targetDateStr);
  }

  // Tính điểm trung bình quiz
  getAverageScore(): number {
    if (this.stats.totalQuestions === 0) return 0;
    return Math.round((this.stats.totalCorrectAnswers / this.stats.totalQuestions) * 100);
  }

  // Lấy lịch sử quiz gần đây
  getRecentQuizzes(count: number = 10): QuizResult[] {
    return this.stats.quizHistory.slice(0, count);
  }

  // Reset thống kê
  async reset(): Promise<void> {
    this.stats = { ...defaultStats };
    await this.save();
  }
}

export const statisticsService = new StatisticsService();
