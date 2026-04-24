import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/themed-text';
import { Flashcard } from '@/components/Flashcard';
import { Quiz } from '@/components/Quiz';
import { StatisticsScreen } from '@/components/StatisticsScreen';
import { statisticsService, Statistics } from '@/services/statisticsService';
import { chineseAPI } from '@/services/chineseAPI';
import { useFocusEffect } from 'expo-router';

type PracticeMode = 'menu' | 'flashcard' | 'quiz' | 'statistics';

export default function PracticeScreen() {
  const [mode, setMode] = useState<PracticeMode>('menu');
  const [stats, setStats] = useState<Statistics | null>(null);
  const totalWords = chineseAPI.getAllCharacters().length;

  // Load stats khi màn hình được focus
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const loadStats = async () => {
    const data = await statisticsService.getStats();
    setStats(data);
  };

  const handleBackFromQuiz = () => {
    setMode('menu');
    loadStats(); // Reload stats sau khi làm quiz
  };

  const renderMenu = () => {
    const wordsLearned = stats?.wordsLearned.length || 0;
    const progressPercent = totalWords > 0 
      ? Math.round((wordsLearned / totalWords) * 100) 
      : 0;

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.gradientBg}
        />
        
        <View style={styles.header}>
          <ThemedText style={styles.headerEmoji}>📚</ThemedText>
          <ThemedText style={styles.headerTitle}>Luyện tập</ThemedText>
          <ThemedText style={styles.headerSubtitle}>
            Chọn hình thức luyện tập bạn muốn
          </ThemedText>
        </View>

        <ScrollView style={styles.menuScroll} contentContainerStyle={styles.menuContent}>
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => setMode('flashcard')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#f093fb', '#f5576c']}
              style={styles.cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.cardIconContainer}>
                <ThemedText style={styles.cardIcon}>🎴</ThemedText>
              </View>
              <View style={styles.cardTextContainer}>
                <ThemedText style={styles.cardTitle}>Flashcard</ThemedText>
                <ThemedText style={styles.cardDescription}>
                  Lật thẻ để học từ vựng
                </ThemedText>
              </View>
              <View style={styles.cardArrow}>
                <ThemedText style={styles.arrowText}>→</ThemedText>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => setMode('quiz')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#11998e', '#38ef7d']}
              style={styles.cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.cardIconContainer}>
                <ThemedText style={styles.cardIcon}>❓</ThemedText>
              </View>
              <View style={styles.cardTextContainer}>
                <ThemedText style={styles.cardTitle}>Quiz</ThemedText>
                <ThemedText style={styles.cardDescription}>
                  Trắc nghiệm nghĩa của từ
                </ThemedText>
              </View>
              <View style={styles.cardArrow}>
                <ThemedText style={styles.arrowText}>→</ThemedText>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statsContainer}
            onPress={() => setMode('statistics')}
            activeOpacity={0.8}
          >
            <View style={styles.statsHeader}>
              <ThemedText style={styles.statsTitle}>📊 Thống kê</ThemedText>
              <ThemedText style={styles.statsMore}>Xem chi tiết →</ThemedText>
            </View>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{totalWords}</Text>
                <ThemedText style={styles.statLabel}>Từ vựng</ThemedText>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{wordsLearned}</Text>
                <ThemedText style={styles.statLabel}>Đã học</ThemedText>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{progressPercent}%</Text>
                <ThemedText style={styles.statLabel}>Tiến độ</ThemedText>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.tipsContainer}>
            <View style={styles.tipItem}>
              <ThemedText style={styles.tipIcon}>💡</ThemedText>
              <ThemedText style={styles.tipText}>
                Mẹo: Học đều đặn mỗi ngày để nhớ lâu hơn!
              </ThemedText>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  };

  if (mode === 'flashcard') {
    return <Flashcard onBack={() => setMode('menu')} />;
  }

  if (mode === 'quiz') {
    return <Quiz onBack={handleBackFromQuiz} />;
  }

  if (mode === 'statistics') {
    return <StatisticsScreen onBack={() => setMode('menu')} totalWords={totalWords} />;
  }

  return renderMenu();
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  header: {
    alignItems: 'center',
    paddingTop: 70,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerEmoji: {
    fontSize: 48,
    marginBottom: 12,
    lineHeight: 56,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 40,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    lineHeight: 22,
  },
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  menuCard: {
    marginBottom: 16,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  cardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  cardIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardIcon: {
    fontSize: 32,
    lineHeight: 40,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 28,
  },
  cardDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 20,
  },
  cardArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: 'bold',
    lineHeight: 26,
  },
  statsContainer: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    padding: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  statsMore: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 36,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    lineHeight: 16,
  },
  tipsContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipIcon: {
    fontSize: 24,
    marginRight: 12,
    lineHeight: 32,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 20,
  },
});
