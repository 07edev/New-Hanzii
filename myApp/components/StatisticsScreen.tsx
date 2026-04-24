import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './themed-text';
import { statisticsService, Statistics, QuizResult } from '@/services/statisticsService';

interface StatisticsScreenProps {
  onBack: () => void;
  totalWords: number;
}

export function StatisticsScreen({ onBack, totalWords }: StatisticsScreenProps) {
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const data = await statisticsService.getStats();
    setStats(data);
    setLoading(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return '#28a745';
    if (percentage >= 60) return '#ffc107';
    return '#dc3545';
  };

  if (loading || !stats) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradientBg} />
        <View style={styles.loadingContainer}>
          <ThemedText style={styles.loadingText}>Đang tải...</ThemedText>
        </View>
      </View>
    );
  }

  const averageScore = statisticsService.getAverageScore();
  const progressPercent = totalWords > 0 
    ? Math.round((stats.wordsLearned.length / totalWords) * 100) 
    : 0;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradientBg} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <View style={styles.backButtonInner}>
            <ThemedText style={styles.backIcon}>←</ThemedText>
          </View>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <ThemedText style={styles.headerTitle}>📊 Thống kê</ThemedText>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Streak */}
        <View style={styles.streakCard}>
          <LinearGradient
            colors={['#f093fb', '#f5576c']}
            style={styles.streakGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <ThemedText style={styles.streakEmoji}>🔥</ThemedText>
            <View style={styles.streakInfo}>
              <Text style={styles.streakNumber}>{stats.streakDays}</Text>
              <ThemedText style={styles.streakLabel}>ngày liên tiếp</ThemedText>
            </View>
          </LinearGradient>
        </View>

        {/* Tổng quan */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>📈 Tổng quan</ThemedText>
          <View style={styles.overviewGrid}>
            <View style={styles.overviewItem}>
              <LinearGradient colors={['#11998e', '#38ef7d']} style={styles.overviewGradient}>
                <Text style={styles.overviewNumber}>{stats.wordsLearned.length}</Text>
                <ThemedText style={styles.overviewLabel}>Từ đã học</ThemedText>
              </LinearGradient>
            </View>
            <View style={styles.overviewItem}>
              <LinearGradient colors={['#fc4a1a', '#f7b733']} style={styles.overviewGradient}>
                <Text style={styles.overviewNumber}>{stats.totalSearches}</Text>
                <ThemedText style={styles.overviewLabel}>Lần tra cứu</ThemedText>
              </LinearGradient>
            </View>
            <View style={styles.overviewItem}>
              <LinearGradient colors={['#667eea', '#764ba2']} style={styles.overviewGradient}>
                <Text style={styles.overviewNumber}>{stats.totalQuizzes}</Text>
                <ThemedText style={styles.overviewLabel}>Lần làm Quiz</ThemedText>
              </LinearGradient>
            </View>
            <View style={styles.overviewItem}>
              <LinearGradient colors={['#00c6ff', '#0072ff']} style={styles.overviewGradient}>
                <Text style={styles.overviewNumber}>{progressPercent}%</Text>
                <ThemedText style={styles.overviewLabel}>Tiến độ</ThemedText>
              </LinearGradient>
            </View>
          </View>
        </View>

        {/* Thống kê Quiz */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>❓ Thống kê Quiz</ThemedText>
          <View style={styles.quizStatsCard}>
            <View style={styles.quizStatRow}>
              <ThemedText style={styles.quizStatLabel}>Tổng câu hỏi:</ThemedText>
              <Text style={styles.quizStatValue}>{stats.totalQuestions}</Text>
            </View>
            <View style={styles.quizStatRow}>
              <ThemedText style={styles.quizStatLabel}>Trả lời đúng:</ThemedText>
              <Text style={[styles.quizStatValue, { color: '#28a745' }]}>
                {stats.totalCorrectAnswers}
              </Text>
            </View>
            <View style={styles.quizStatRow}>
              <ThemedText style={styles.quizStatLabel}>Điểm trung bình:</ThemedText>
              <Text style={[styles.quizStatValue, { color: getScoreColor(averageScore) }]}>
                {averageScore}%
              </Text>
            </View>
          </View>
        </View>

        {/* Lịch sử Quiz */}
        {stats.quizHistory.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>📝 Lịch sử Quiz gần đây</ThemedText>
            {stats.quizHistory.slice(0, 10).map((quiz: QuizResult) => (
              <View key={quiz.id} style={styles.historyItem}>
                <View style={styles.historyLeft}>
                  <ThemedText style={styles.historyCategory}>{quiz.categoryName}</ThemedText>
                  <ThemedText style={styles.historyDate}>{formatDate(quiz.date)}</ThemedText>
                </View>
                <View style={styles.historyRight}>
                  <Text style={[styles.historyScore, { color: getScoreColor(quiz.percentage) }]}>
                    {quiz.score}/{quiz.total}
                  </Text>
                  <View style={[styles.historyBadge, { backgroundColor: getScoreColor(quiz.percentage) }]}>
                    <ThemedText style={styles.historyPercent}>{quiz.percentage}%</ThemedText>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Empty state */}
        {stats.quizHistory.length === 0 && stats.totalSearches === 0 && (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyEmoji}>📚</ThemedText>
            <ThemedText style={styles.emptyTitle}>Chưa có dữ liệu</ThemedText>
            <ThemedText style={styles.emptyText}>
              Hãy bắt đầu tra cứu và làm Quiz để xem thống kê của bạn!
            </ThemedText>
          </View>
        )}
      </ScrollView>
    </View>
  );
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
  },
  backButtonInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: 'bold',
    lineHeight: 28,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 32,
  },
  placeholder: {
    width: 44,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  streakCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
  },
  streakGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  streakEmoji: {
    fontSize: 48,
    lineHeight: 56,
    marginRight: 16,
  },
  streakInfo: {
    flex: 1,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 56,
  },
  streakLabel: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    lineHeight: 24,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  overviewItem: {
    width: '50%',
    padding: 6,
  },
  overviewGradient: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  overviewNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 40,
  },
  overviewLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    lineHeight: 18,
  },
  quizStatsCard: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 16,
  },
  quizStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  quizStatLabel: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 20,
  },
  quizStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  historyItem: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyLeft: {
    flex: 1,
  },
  historyCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  historyDate: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
    lineHeight: 16,
  },
  historyRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyScore: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 10,
    lineHeight: 22,
  },
  historyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  historyPercent: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    lineHeight: 72,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 26,
  },
  emptyText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});
