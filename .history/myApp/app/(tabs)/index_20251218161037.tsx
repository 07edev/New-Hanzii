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
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  listContainer: {
    padding: 15,
  },
  card: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardContent: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  characterContainer: {
    minWidth: 60,
    height: 60,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
  },
  character: {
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

