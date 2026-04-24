import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Service quản lý lịch sử tìm kiếm
 * Lưu trữ các từ khóa đã tìm kiếm
 */

const SEARCH_HISTORY_KEY = '@hanzii_search_history';
const MAX_HISTORY_ITEMS = 20;

export interface SearchHistoryItem {
  query: string;
  timestamp: number;
}

export const searchHistoryService = {
  /**
   * Lấy lịch sử tìm kiếm
   */
  async getHistory(): Promise<SearchHistoryItem[]> {
    try {
      const history = await AsyncStorage.getItem(SEARCH_HISTORY_KEY);
      if (history) {
        return JSON.parse(history);
      }
      return [];
    } catch (error) {
      console.error('Error getting search history:', error);
      return [];
    }
  },

  /**
   * Thêm từ khóa vào lịch sử
   */
  async addToHistory(query: string): Promise<void> {
    try {
      if (!query.trim()) return;

      const history = await this.getHistory();

      // Xóa từ khóa cũ nếu đã tồn tại
      const filteredHistory = history.filter(
        item => item.query.toLowerCase() !== query.toLowerCase()
      );

      // Thêm từ khóa mới lên đầu
      const newHistory: SearchHistoryItem[] = [
        {
          query: query.trim(),
          timestamp: Date.now(),
        },
        ...filteredHistory,
      ];

      // Giới hạn số lượng
      const limitedHistory = newHistory.slice(0, MAX_HISTORY_ITEMS);

      await AsyncStorage.setItem(
        SEARCH_HISTORY_KEY,
        JSON.stringify(limitedHistory)
      );
    } catch (error) {
      console.error('Error adding to search history:', error);
    }
  },

  /**
   * Xóa 1 item khỏi lịch sử
   */
  async removeFromHistory(query: string): Promise<void> {
    try {
      const history = await this.getHistory();
      const filteredHistory = history.filter(
        item => item.query !== query
      );
      await AsyncStorage.setItem(
        SEARCH_HISTORY_KEY,
        JSON.stringify(filteredHistory)
      );
    } catch (error) {
      console.error('Error removing from search history:', error);
    }
  },

  /**
   * Xóa toàn bộ lịch sử
   */
  async clearHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch (error) {
      console.error('Error clearing search history:', error);
    }
  },

  /**
   * Lấy các từ khóa gợi ý (recent searches)
   */
  async getSuggestions(query: string): Promise<string[]> {
    try {
      if (!query.trim()) {
        const history = await this.getHistory();
        return history.slice(0, 5).map(item => item.query);
      }

      const history = await this.getHistory();
      const filtered = history.filter(item =>
        item.query.toLowerCase().includes(query.toLowerCase())
      );

      return filtered.slice(0, 5).map(item => item.query);
    } catch (error) {
      console.error('Error getting suggestions:', error);
      return [];
    }
  }
};
