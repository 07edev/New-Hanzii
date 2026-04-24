import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import Slider from '@react-native-community/slider';
import { settingsService, AppSettings } from '@/services/settingsService';
import * as Speech from 'expo-speech';
import { useAuth } from '@/context/AuthContext';

export default function SettingsScreen() {
  const { user, isLoggedIn, logout } = useAuth();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const data = await settingsService.load();
    setSettings(data);
    setLoading(false);
  };

  const updateSetting = async <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
    await settingsService.setSetting(key, value);
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Đặt lại cài đặt',
      'Bạn có chắc muốn khôi phục cài đặt mặc định?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          style: 'destructive',
          onPress: async () => {
            await settingsService.resetToDefaults();
            await loadSettings();
          },
        },
      ]
    );
  };

  const testSpeech = () => {
    Speech.stop();
    Speech.speak('你好，欢迎学习中文', {
      language: 'zh-CN',
      rate: settings?.speechRate || 0.8,
    });
  };

  if (loading || !settings) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cài đặt</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Phát âm */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Phát âm</Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Tự động phát âm khi tra từ</Text>
              <Text style={styles.settingDesc}>Phát âm ngay khi xem chi tiết từ</Text>
            </View>
            <Switch
              value={settings.autoPlaySound}
              onValueChange={(value) => updateSetting('autoPlaySound', value)}
              trackColor={{ false: '#333', true: '#3b82f6' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Tốc độ phát âm</Text>
              <Text style={styles.settingDesc}>
                {settings.speechRate < 0.7 ? 'Chậm' : settings.speechRate > 1.0 ? 'Nhanh' : 'Bình thường'}
              </Text>
            </View>
            <TouchableOpacity style={styles.testButton} onPress={testSpeech}>
              <Text style={styles.testButtonText}>🔊 Thử</Text>
            </TouchableOpacity>
          </View>
          
          <Slider
            style={styles.slider}
            minimumValue={0.5}
            maximumValue={1.2}
            step={0.1}
            value={settings.speechRate}
            onValueChange={(value) => updateSetting('speechRate', value)}
            minimumTrackTintColor="#3b82f6"
            maximumTrackTintColor="#333"
            thumbTintColor="#3b82f6"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>Chậm</Text>
            <Text style={styles.sliderLabel}>Nhanh</Text>
          </View>
        </View>

        {/* Hiển thị */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hiển thị</Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Hiển thị Hán Việt</Text>
              <Text style={styles.settingDesc}>Hiện âm Hán Việt bên cạnh từ</Text>
            </View>
            <Switch
              value={settings.showHanViet}
              onValueChange={(value) => updateSetting('showHanViet', value)}
              trackColor={{ false: '#333', true: '#3b82f6' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Kiểu chữ</Text>
              <Text style={styles.settingDesc}>Giản thể hoặc Phồn thể</Text>
            </View>
            <View style={styles.segmentControl}>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  settings.characterType === 'simplified' && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('characterType', 'simplified')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.characterType === 'simplified' && styles.segmentTextActive,
                  ]}
                >
                  简体
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  settings.characterType === 'traditional' && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('characterType', 'traditional')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.characterType === 'traditional' && styles.segmentTextActive,
                  ]}
                >
                  繁體
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Kiểu phiên âm</Text>
              <Text style={styles.settingDesc}>Bính âm hoặc Chú âm</Text>
            </View>
            <View style={styles.segmentControl}>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  settings.pinyinType === 'pinyin' && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('pinyinType', 'pinyin')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.pinyinType === 'pinyin' && styles.segmentTextActive,
                  ]}
                >
                  Pinyin
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.segmentButton,
                  settings.pinyinType === 'zhuyin' && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('pinyinType', 'zhuyin')}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.pinyinType === 'zhuyin' && styles.segmentTextActive,
                  ]}
                >
                  注音
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Học tập */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Học tập</Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Mục tiêu hàng ngày</Text>
              <Text style={styles.settingDesc}>{settings.dailyGoal} từ mới mỗi ngày</Text>
            </View>
          </View>
          
          <View style={styles.goalButtons}>
            {[5, 10, 15, 20, 30].map((goal) => (
              <TouchableOpacity
                key={goal}
                style={[
                  styles.goalButton,
                  settings.dailyGoal === goal && styles.goalButtonActive,
                ]}
                onPress={() => updateSetting('dailyGoal', goal)}
              >
                <Text
                  style={[
                    styles.goalButtonText,
                    settings.dailyGoal === goal && styles.goalButtonTextActive,
                  ]}
                >
                  {goal}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Thông tin */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin</Text>
          
          <TouchableOpacity style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phiên bản</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số từ vựng</Text>
            <Text style={styles.infoValue}>700 từ</Text>
          </TouchableOpacity>
        </View>

        {/* Tài khoản */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tài khoản</Text>
          {isLoggedIn ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Đang đăng nhập</Text>
                <Text style={styles.infoValue}>{user?.displayName || user?.username}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{user?.email}</Text>
              </View>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={() => {
                  if (Platform.OS === 'web') {
                    if (window.confirm('Bạn muốn đăng xuất?')) logout();
                  } else {
                    Alert.alert('Đăng xuất', 'Bạn muốn đăng xuất?', [
                      { text: 'Hủy', style: 'cancel' },
                      { text: 'Đăng xuất', style: 'destructive', onPress: () => logout() },
                    ]);
                  }
                }}
              >
                <Text style={styles.logoutText}>Đăng xuất</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/auth/login')}>
              <Text style={styles.loginButtonText}>Đăng nhập / Đăng ký</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Reset */}
        <TouchableOpacity style={styles.resetButton} onPress={handleResetSettings}>
          <Text style={styles.resetButtonText}>Khôi phục cài đặt mặc định</Text>
        </TouchableOpacity>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 32,
    color: '#fff',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 2,
  },
  settingDesc: {
    fontSize: 13,
    color: '#666',
  },
  testButton: {
    backgroundColor: '#1a1a2e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  testButtonText: {
    color: '#3b82f6',
    fontSize: 13,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -8,
  },
  sliderLabel: {
    fontSize: 12,
    color: '#666',
  },
  segmentControl: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 2,
  },
  segmentButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  segmentButtonActive: {
    backgroundColor: '#3b82f6',
  },
  segmentText: {
    fontSize: 14,
    color: '#888',
  },
  segmentTextActive: {
    color: '#fff',
    fontWeight: '500',
  },
  goalButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  goalButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    alignItems: 'center',
  },
  goalButtonActive: {
    backgroundColor: '#3b82f6',
  },
  goalButtonText: {
    fontSize: 16,
    color: '#888',
    fontWeight: '500',
  },
  goalButtonTextActive: {
    color: '#fff',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 16,
    color: '#fff',
  },
  infoValue: {
    fontSize: 15,
    color: '#666',
  },
  resetButton: {
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 14,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 10,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '500',
  },
  loginButton: {
    marginTop: 12,
    paddingVertical: 14,
    backgroundColor: '#667eea',
    borderRadius: 12,
    alignItems: 'center',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 12,
    paddingVertical: 14,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '500',
  },
  bottomPadding: {
    height: 40,
  },
});
