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
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradientBg}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.3 }}
      />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>👤</Text>
            </View>
            <View>
              <ThemedText style={styles.greeting}>Xin chào!</ThemedText>
              <ThemedText style={styles.subtitle}>Hãy học tiếng Trung hôm nay</ThemedText>
            </View>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/explore')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionEmoji}>🔍</Text>
            </View>
            <ThemedText style={styles.actionLabel}>Tra cứu</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/practice')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionEmoji}>🎴</Text>
            </View>
            <ThemedText style={styles.actionLabel}>Flashcard</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/practice')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionEmoji}>❓</Text>
            </View>
            <ThemedText style={styles.actionLabel}>Quiz</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/favorite')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionEmoji}>❤️</Text>
            </View>
            <ThemedText style={styles.actionLabel}>Yêu thích</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Progress Card */}
        <TouchableOpacity 
          style={styles.progressCard}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#f093fb', '#f5576c']}
            style={styles.progressGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.progressHeader}>
              <View>
                <ThemedText style={styles.progressTitle}>Tiến độ học tập</ThemedText>
                <ThemedText style={styles.progressSubtitle}>
                  {wordsLearned}/{totalWords} từ
                </ThemedText>
              </View>
              <View style={styles.progressCircle}>
                <Text style={styles.progressPercent}>{progressPercent}%</Text>
              </View>
            </View>
            
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            </View>
            
            <View style={styles.progressStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats?.totalSearches || 0}</Text>
                <ThemedText style={styles.statLabel}>Tra cứu</ThemedText>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats?.totalQuizzes || 0}</Text>
                <ThemedText style={styles.statLabel}>Quiz</ThemedText>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{streakDays}</Text>
                <ThemedText style={styles.statLabel}>Streak 🔥</ThemedText>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Learning Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>📚 Học hôm nay</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/explore')}>
              <ThemedText style={styles.seeAll}>Xem tất cả →</ThemedText>
            </TouchableOpacity>
          </View>

          {/* Daily Lesson Card */}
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
                <ThemedText style={styles.lessonTitle}>Bài học hàng ngày</ThemedText>
                <ThemedText style={styles.lessonDesc}>
                  Ôn tập từ vựng và làm bài tập
                </ThemedText>
              </View>
              <View style={styles.lessonArrow}>
                <Text style={styles.arrowText}>→</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Vocabulary Card */}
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
                <ThemedText style={styles.lessonTitle}>Từ điển {totalWords} từ</ThemedText>
                <ThemedText style={styles.lessonDesc}>
                  Tra cứu và học từ vựng mới
                </ThemedText>
              </View>
              <View style={styles.lessonArrow}>
                <Text style={styles.arrowText}>→</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Tips Section */}
        <View style={styles.tipsCard}>
          <View style={styles.tipHeader}>
            <Text style={styles.tipIcon}>💡</Text>
            <ThemedText style={styles.tipTitle}>Mẹo học tập</ThemedText>
          </View>
          <ThemedText style={styles.tipText}>
            Học đều đặn mỗi ngày 15-30 phút sẽ giúp bạn nhớ lâu hơn so với học dồn nhiều giờ một lúc!
          </ThemedText>
        </View>

        <View style={{ height: 20 }} />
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
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  actionEmoji: {
    fontSize: 26,
    lineHeight: 32,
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
    padding: 20,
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
    padding: 18,
  },
  lessonIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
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
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 18,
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

    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  infoContainer: {
    flex: 1,
    gap: 4,
  },
  pinyin: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  meaning: {
    fontSize: 14,
    color: '#666',
  },
});

