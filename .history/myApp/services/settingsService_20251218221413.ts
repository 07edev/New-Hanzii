import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = '@hanzii_settings';

export interface AppSettings {
  autoPlaySound: boolean;      // Tự động phát âm khi tra từ
  showHanViet: boolean;        // Hiển thị Hán Việt
  characterType: 'simplified' | 'traditional'; // Giản thể / Phồn thể
  pinyinType: 'pinyin' | 'zhuyin';  // Bính âm / Chú âm
  speechRate: number;          // Tốc độ phát âm (0.5 - 1.5)
  dailyGoal: number;           // Mục tiêu từ vựng/ngày
}

const defaultSettings: AppSettings = {
  autoPlaySound: false,
  showHanViet: true,
  characterType: 'simplified',
  pinyinType: 'pinyin',
  speechRate: 0.8,
  dailyGoal: 10,
};

class SettingsService {
  private settings: AppSettings = { ...defaultSettings };
  private loaded = false;

  async load(): Promise<AppSettings> {
    if (this.loaded) return this.settings;
    
    try {
      const data = await AsyncStorage.getItem(SETTINGS_KEY);
      if (data) {
        this.settings = { ...defaultSettings, ...JSON.parse(data) };
      }
      this.loaded = true;
    } catch (error) {
      console.error('Error loading settings:', error);
    }
    return this.settings;
  }

  async save(): Promise<void> {
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  getSettings(): AppSettings {
    return this.settings;
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<void> {
    this.settings = { ...this.settings, ...updates };
    await this.save();
  }

  async setSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]): Promise<void> {
    this.settings[key] = value;
    await this.save();
  }

  getSetting<K extends keyof AppSettings>(key: K): AppSettings[K] {
    return this.settings[key];
  }

  async resetToDefaults(): Promise<void> {
    this.settings = { ...defaultSettings };
    await this.save();
  }
}

export const settingsService = new SettingsService();
