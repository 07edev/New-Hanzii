import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, TouchableOpacity, Text, ScrollView, View, Image } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { chineseAPI } from '@/services/chineseAPI';
import { statisticsService, Statistics } from '@/services/statisticsService';
import { settingsService } from '@/services/settingsService';
import { useAuth } from '@/context/AuthContext';

/**
 * Màn hình Trang chủ - Home
 * Giao diện học tập hiện đại
 */
type LangMode = 'cn' | 'vi';

export default function HomeScreen() {
  const { user, isLoggedIn } = useAuth();
  const [stats, setStats] = useState<Statistics | null>(null);
  const [currentMinutes, setCurrentMinutes] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(10);
  const totalWords = chineseAPI.getAllCharacters().length;

  const [langMode, setLangMode] = useState<LangMode>('vi');

  useFocusEffect(
    useCallback(() => {
      loadStats();
      loadSettings();
    }, [])
  );

  // Cập nhật số phút học mỗi phút
  useEffect(() => {
    const updateMinutes = () => {
      setCurrentMinutes(statisticsService.getTodayStudyMinutes());
    };
    
    updateMinutes(); // Cập nhật ngay lập tức
    
    const interval = setInterval(updateMinutes, 60000); // Cập nhật mỗi phút
    
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    const data = await statisticsService.getStats();
    setStats(data);
    setCurrentMinutes(statisticsService.getTodayStudyMinutes());
  };

  const loadSettings = async () => {
    const settings = await settingsService.load();
    setDailyGoal(settings.dailyGoal);
  };

  const wordsLearned = stats?.wordsLearned.length || 0;
  const progressPercent = totalWords > 0 
    ? Math.round((wordsLearned / totalWords) * 100) 
    : 0;
  const streakDays = stats?.streakDays || 0;
  const studyMinutes = currentMinutes;
  const weeklyDays = stats ? statisticsService.getWeeklyStudyDays() : 0;
  
  // Tính tiến độ mục tiêu hôm nay (dùng tổng từ đã học làm proxy)
  const dailyProgress = Math.min(100, Math.round((wordsLearned / dailyGoal) * 100));

  return (
    <View style={styles.container}>
      {/* Christmas Background */}
      <LinearGradient
        colors={['#1a2332', '#2d3e50']}
        style={styles.gradientBg}
      />
      
      {/* Snowflakes decoration */}
      <View style={styles.snowContainer}>
        <Text style={styles.snowflake}>❄️</Text>
        <Text style={[styles.snowflake, { left: 100, top: 30 }]}>❄️</Text>
        <Text style={[styles.snowflake, { left: 250, top: 60 }]}>❄️</Text>
        <Text style={[styles.snowflake, { left: 320, top: 20 }]}>❄️</Text>
      </View>
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Christmas theme */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => router.push(isLoggedIn ? '/account' : '/auth/login' as any)}>
              <View style={styles.avatar}>
                {isLoggedIn && user?.avatarUrl
                  ? <Image source={{ uri: user.avatarUrl }} style={styles.avatarImg} />
                  : <Text style={styles.avatarText}>{isLoggedIn ? '🐼' : '🎅'}</Text>
                }
              </View>
            </TouchableOpacity>
            <View>
              <Text style={styles.greeting}>
                {isLoggedIn ? `Xin chào, ${user?.displayName || user?.username}!` : 'Xin chào!'}
              </Text>
              {isLoggedIn
                ? <Text style={styles.subtitle}>Hãy học tiếng Trung hôm nay</Text>
                : <TouchableOpacity onPress={() => router.push('/auth/login')}>
                    <Text style={styles.loginHint}>Đăng nhập để lưu tiến độ →</Text>
                  </TouchableOpacity>
              }
            </View>
          </View>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => router.push('/settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar — tap to open explore */}
        <TouchableOpacity
          style={styles.searchBarWrap}
          onPress={() => router.push('/(tabs)/explore')}
          activeOpacity={0.8}
        >
          <View style={styles.searchRow}>
            <MaterialIcons name="search" size={22} color="#555" style={{ marginLeft: 14, marginRight: 8 }} />
            <Text style={styles.searchPlaceholder}>
              {langMode === 'vi' ? 'Nhập tiếng Việt' : '输入汉字或拼音'}
            </Text>
            <View style={styles.langToggle}>
              <TouchableOpacity
                style={[styles.langToggleBtn, langMode === 'cn' && styles.langToggleBtnActive]}
                onPress={(e) => { e.stopPropagation?.(); setLangMode('cn'); }}
              >
                <Text style={[styles.langToggleText, langMode === 'cn' && styles.langToggleTextActive]}>cn</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.langToggleBtn, langMode === 'vi' && styles.langToggleBtnActive]}
                onPress={(e) => { e.stopPropagation?.(); setLangMode('vi'); }}
              >
                <Text style={[styles.langToggleText, langMode === 'vi' && styles.langToggleTextActive]}>vi</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={(e) => { e.stopPropagation?.(); router.push('/(tabs)/translate'); }}>
              <MaterialIcons name="photo-camera" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={(e) => { e.stopPropagation?.(); router.push('/(tabs)/explore'); }}>
              <MaterialIcons name="mic" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={(e) => { e.stopPropagation?.(); router.push('/(tabs)/explore'); }}>
              <MaterialIcons name="edit" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={(e) => { e.stopPropagation?.(); router.push('/(tabs)/explore'); }}>
              <MaterialIcons name="extension" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* AI Learning Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bài học AI ✨</Text>
          <View style={styles.aiCard}>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.aiGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.aiContent}>
                <Text style={styles.aiTitle}>Chủ đề không giới hạn</Text>
                <Text style={styles.aiDesc}>Bật chế độ học siêu tốc!{'\n'}Học là ghiền với AI cực xịn ⚡</Text>
              </View>
              <View style={styles.aiIllustration}>
                <Text style={styles.aiEmoji}>🤖</Text>
              </View>
            </LinearGradient>
            <TouchableOpacity style={styles.aiButton} onPress={() => router.push('/ai-lesson')}>
              <Text style={styles.aiButtonText}>Tạo bài học ✨</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Personal Progress */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cá nhân</Text>
          <View style={styles.personalCard}>
            <View style={styles.streakContainer}>
              <View style={styles.streakIcon}>
                <Text style={styles.streakEmoji}>🔥</Text>
                <View style={styles.streakBadge}>
                  <Text style={styles.streakNumber}>1</Text>
                </View>
              </View>
              <View style={styles.streakInfo}>
                <Text style={styles.streakTitle}>Tra từ để giữ chuỗi</Text>
                <Text style={styles.streakDesc}>
                  Bạn đã học {studyMinutes} phút · {weeklyDays} ngày tuần này
                </Text>
              </View>
              <View style={styles.giftIcon}>
                <Text style={styles.giftEmoji}>🎁</Text>
              </View>
            </View>

            {/* Level Progress */}
            <View style={styles.levelContainer}>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(1) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(1) ? '✓' : 'T2'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(2) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(2) ? '✓' : 'T3'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(3) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(3) ? '✓' : 'T4'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(4) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(4) ? '✓' : 'T5'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(5) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(5) ? '✓' : 'T6'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(6) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(6) ? '✓' : 'T7'}
                  </Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={[styles.levelCircle, statisticsService.isDayStudied(0) && styles.levelCircleActive]}>
                  <Text style={styles.levelText}>
                    {statisticsService.isDayStudied(0) ? '✓' : 'CN'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Learning Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📚 Học hôm nay</Text>
          
          <TouchableOpacity 
            style={styles.lessonCard}
            onPress={() => router.push('/(tabs)/practice')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#11998e', '#38ef7d']}
              style={styles.lessonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.lessonIcon}>
                <Text style={styles.lessonEmoji}>🎯</Text>
              </View>
              <View style={styles.lessonContent}>
                <Text style={styles.lessonTitle}>Bài học hàng ngày</Text>
                <Text style={styles.lessonDesc}>Ôn tập từ vựng và làm bài tập</Text>
              </View>
              <View style={styles.lessonArrow}>
                <Text style={styles.arrowText}>→</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.lessonCard}
            onPress={() => router.push('/(tabs)/explore')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.lessonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.lessonIcon}>
                <Text style={styles.lessonEmoji}>📖</Text>
              </View>
              <View style={styles.lessonContent}>
                <Text style={styles.lessonTitle}>Từ điển {totalWords} từ</Text>
                <Text style={styles.lessonDesc}>Tra cứu và học từ vựng mới</Text>
              </View>
              <View style={styles.lessonArrow}>
                <Text style={styles.arrowText}>→</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
  },
  gradientBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 300,
  },
  snowContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  snowflake: {
    position: 'absolute',
    fontSize: 20,
    color: '#fff',
    opacity: 0.6,
    left: 50,
    top: 50,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 28,
    lineHeight: 32,
  },
  avatarImg: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  greeting: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  subtitle: {
    fontSize: 13,
    color: '#b4b4b4',
    lineHeight: 18,
  },
  loginHint: {
    fontSize: 13,
    color: '#667eea',
    lineHeight: 18,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2d2d2d',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsIcon: {
    fontSize: 24,
    lineHeight: 28,
  },
  searchBarWrap: {
    backgroundColor: '#1c1c2e', borderRadius: 18,
    marginHorizontal: 16, marginBottom: 8, paddingBottom: 12,
  },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', height: 52,
  },
  searchInput: { flex: 1, fontSize: 16, color: '#fff', height: '100%' },
  searchPlaceholder: { flex: 1, fontSize: 16, color: '#555' },
  langToggle: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2d2d3f', borderRadius: 20,
    marginRight: 12, padding: 2,
  },
  langToggleBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 18 },
  langToggleBtnActive: { backgroundColor: '#667eea' },
  langToggleText: { fontSize: 13, fontWeight: '600', color: '#666' },
  langToggleTextActive: { color: '#fff' },
  actionRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: 12, paddingTop: 4,
  },
  actionBtn: {
    flex: 1, marginHorizontal: 4,
    backgroundColor: '#2d2d3f', borderRadius: 14,
    paddingVertical: 11, alignItems: 'center',
  },
  searchResults: {
    backgroundColor: '#1c1c2e', borderRadius: 16,
    marginHorizontal: 16, marginBottom: 12, overflow: 'hidden',
  },
  searchResultItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#2d2d3f',
  },
  searchResultHanziBox: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: '#2d2d3f', justifyContent: 'center',
    alignItems: 'center', marginRight: 12,
  },
  searchResultHanzi: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  searchResultPinyin: { fontSize: 14, fontWeight: '600', color: '#667eea', marginBottom: 2 },
  searchResultMeaning: { fontSize: 12, color: '#8e8e93' },
  searchMoreBtn: { paddingVertical: 12, alignItems: 'center' },
  searchMoreText: { color: '#667eea', fontSize: 14, fontWeight: '600' },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    lineHeight: 24,
  },
  aiCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 16,
    overflow: 'hidden',
  },
  aiGradient: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiContent: {
    flex: 1,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 22,
  },
  aiDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 19,
  },
  aiIllustration: {
    marginLeft: 16,
  },
  aiEmoji: {
    fontSize: 60,
    lineHeight: 70,
  },
  aiButton: {
    backgroundColor: '#5e5ce6',
    paddingVertical: 14,
    alignItems: 'center',
  },
  aiButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  personalCard: {
    backgroundColor: '#1c1c1e',
    borderRadius: 16,
    padding: 16,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  streakIcon: {
    position: 'relative',
    marginRight: 12,
  },
  streakEmoji: {
    fontSize: 48,
    lineHeight: 56,
  },
  streakBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    lineHeight: 16,
  },
  streakInfo: {
    flex: 1,
  },
  streakTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 20,
  },
  streakDesc: {
    fontSize: 13,
    color: '#8e8e93',
    lineHeight: 18,
  },
  giftIcon: {
    marginLeft: 12,
  },
  giftEmoji: {
    fontSize: 40,
    lineHeight: 48,
  },
  levelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelItem: {
    alignItems: 'center',
  },
  levelCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2d2d2d',
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelCircleActive: {
    backgroundColor: '#3a3a3c',
  },
  levelText: {
    fontSize: 12,
    color: '#8e8e93',
    fontWeight: '600',
    lineHeight: 16,
  },
  levelCheckmark: {
    fontSize: 18,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  levelActive: {
    opacity: 1,
  },
  lessonCard: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  lessonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
  },
  lessonIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  lessonEmoji: {
    fontSize: 28,
    lineHeight: 34,
  },
  lessonContent: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 22,
  },
  lessonDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 18,
  },
  lessonArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
    lineHeight: 20,
  },
});

