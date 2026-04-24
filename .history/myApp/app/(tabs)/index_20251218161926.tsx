import React, { useState, useCallback } from 'react';
import { StyleSheet, TouchableOpacity, Text, ScrollView, View, Image } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import { statisticsService, Statistics } from '@/services/statisticsService';

/**
 * Màn hình Trang chủ - Home
 * Giao diện học tập hiện đại
 */
export default function HomeScreen() {
  const [stats, setStats] = useState<Statistics | null>(null);
  const totalWords = chineseAPI.getAllCharacters().length;

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const loadStats = async () => {
    const data = await statisticsService.getStats();
    setStats(data);
  };

  const wordsLearned = stats?.wordsLearned.length || 0;
  const progressPercent = totalWords > 0 
    ? Math.round((wordsLearned / totalWords) * 100) 
    : 0;
  const streakDays = stats?.streakDays || 0;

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
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>🎅</Text>
            </View>
            <View>
              <Text style={styles.greeting}>Xin chào!</Text>
              <Text style={styles.subtitle}>Hãy học tiếng Trung hôm nay</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <TouchableOpacity 
          style={styles.searchBar}
          onPress={() => router.push('/(tabs)/explore')}
          activeOpacity={0.8}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>Nhập tiếng Việt</Text>
          <View style={styles.languageSwitch}>
            <Text style={styles.langText}>cn</Text>
            <Text style={styles.langDivider}>|</Text>
            <Text style={[styles.langText, styles.langActive]}>vi</Text>
          </View>
        </TouchableOpacity>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionIconCircle}>
              <Text style={styles.actionEmoji}>📷</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionIconCircle}>
              <Text style={styles.actionEmoji}>🎤</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionIconCircle}>
              <Text style={styles.actionEmoji}>✏️</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionIconCircle}>
              <Text style={styles.actionEmoji}>🧩</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Christmas Banner */}
        <View style={styles.bannerContainer}>
          <LinearGradient
            colors={['#dc3545', '#ff6b6b']}
            style={styles.christmasBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.bannerLeft}>
              <Text style={styles.bannerTitle}>🎄 Giáng Sinh Vui Vẻ!</Text>
              <Text style={styles.bannerSubtitle}>Giảm giá đặc biệt 10%</Text>
              <View style={styles.bannerButton}>
                <Text style={styles.bannerButtonText}>Nhận ngay!</Text>
              </View>
            </View>
            <View style={styles.bannerRight}>
              <Text style={styles.bannerEmoji}>🎅</Text>
            </View>
          </LinearGradient>
          <View style={styles.bannerDots}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>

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
            <TouchableOpacity style={styles.aiButton}>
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
                <Text style={styles.streakDesc}>Bạn đã online 2 phút</Text>
              </View>
              <View style={styles.giftIcon}>
                <Text style={styles.giftEmoji}>🎁</Text>
              </View>
            </View>

            {/* Level Progress */}
            <View style={styles.levelContainer}>
              <View style={styles.levelItem}>
                <View style={styles.levelCircle}>
                  <Text style={styles.levelText}>T2</Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={styles.levelCircle}>
                  <Text style={styles.levelText}>T3</Text>
                </View>
              </View>
              <View style={[styles.levelItem, styles.levelActive]}>
                <View style={[styles.levelCircle, styles.levelCircleActive]}>
                  <Text style={styles.levelCheckmark}>✓</Text>
                </View>
              </View>
              <View style={[styles.levelItem, styles.levelActive]}>
                <View style={[styles.levelCircle, styles.levelCircleActive]}>
                  <Text style={styles.levelCheckmark}>✓</Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={styles.levelCircle}>
                  <Text style={styles.levelText}>T6</Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={styles.levelCircle}>
                  <Text style={styles.levelText}>T7</Text>
                </View>
              </View>
              <View style={styles.levelItem}>
                <View style={styles.levelCircle}>
                  <Text style={styles.levelText}>CN</Text>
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
    backgroundColor: '#f8f9fa',
  },
  gradientBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 250,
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
    paddingBottom: 20,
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
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: {
    fontSize: 24,
    lineHeight: 28,
  },
  greeting: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 18,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsIcon: {
    fontSize: 24,
    lineHeight: 28,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  actionButton: {
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  actionEmoji: {
    fontSize: 30,
    lineHeight: 36,
  },
  actionLabel: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
    lineHeight: 16,
  },
  progressCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  progressGradient: {
    padding: 24,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  progressSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
    lineHeight: 20,
  },
  progressCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercent: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
    lineHeight: 16,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    lineHeight: 24,
  },
  seeAll: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
    lineHeight: 20,
  },
  lessonCard: {
    marginBottom: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  lessonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  lessonIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  lessonEmoji: {
    fontSize: 32,
    lineHeight: 38,
  },
  lessonContent: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
    lineHeight: 24,
  },
  lessonDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.95)',
    lineHeight: 20,
  },
  lessonArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: 'bold',
    lineHeight: 24,
  },
  tipsCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    backgroundColor: '#fff3cd',
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tipIcon: {
    fontSize: 20,
    marginRight: 8,
    lineHeight: 24,
  },
  tipTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#856404',
    lineHeight: 20,
  },
  tipText: {
    fontSize: 13,
    color: '#856404',
    lineHeight: 19,
  },
});

