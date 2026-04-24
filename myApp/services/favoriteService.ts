import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Service quản lý danh sách yêu thích
 * Sử dụng AsyncStorage để lưu trữ local
 */

const FAVORITES_KEY = '@hanzii_favorites';

export const favoriteService = {
  /**
   * Lấy danh sách ID chữ Hán yêu thích
   */
  async getFavorites(): Promise<string[]> {
    try {
      const favorites = await AsyncStorage.getItem(FAVORITES_KEY);
      return favorites ? JSON.parse(favorites) : [];
    } catch (error) {
      console.error('Error getting favorites:', error);
      return [];
    }
  },

  /**
   * Thêm chữ Hán vào danh sách yêu thích
   */
  async addFavorite(characterId: string): Promise<void> {
    try {
      const favorites = await this.getFavorites();
      if (!favorites.includes(characterId)) {
        favorites.push(characterId);
        await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      }
    } catch (error) {
      console.error('Error adding favorite:', error);
    }
  },

  /**
   * Xóa chữ Hán khỏi danh sách yêu thích
   */
  async removeFavorite(characterId: string): Promise<void> {
    try {
      const favorites = await this.getFavorites();
      const updatedFavorites = favorites.filter(id => id !== characterId);
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updatedFavorites));
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  },

  /**
   * Kiểm tra chữ Hán có trong danh sách yêu thích không
   * Kiểm tra theo cả ID và chữ Hán
   */
  async isFavorite(characterIdOrHanzi: string): Promise<boolean> {
    try {
      const favorites = await this.getFavorites();
      return favorites.includes(characterIdOrHanzi);
    } catch (error) {
      console.error('Error checking favorite:', error);
      return false;
    }
  },

  /**
   * Kiểm tra theo cả ID và chữ Hán
   */
  async isFavoriteByIdOrChar(id: string, character: string): Promise<boolean> {
    try {
      const favorites = await this.getFavorites();
      return favorites.includes(id) || favorites.includes(character);
    } catch (error) {
      console.error('Error checking favorite:', error);
      return false;
    }
  },

  /**
   * Toggle trạng thái yêu thích
   */
  async toggleFavorite(characterId: string): Promise<boolean> {
    try {
      const isFav = await this.isFavorite(characterId);
      if (isFav) {
        await this.removeFavorite(characterId);
        return false;
      } else {
        await this.addFavorite(characterId);
        return true;
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      return false;
    }
  }
};
