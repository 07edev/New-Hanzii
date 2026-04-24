import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Flashcard } from '@/components/Flashcard';
import { Quiz } from '@/components/Quiz';

export default function PracticeScreen() {
  const [mode, setMode] = useState<'menu' | 'flashcard' | 'quiz'>('menu');

  if (mode === 'flashcard') {
    return <Flashcard onBack={() => setMode('menu')} />;
  }

  if (mode === 'quiz') {
    return <Quiz onBack={() => setMode('menu')} />;
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBg}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>🎯 Luyện tập</ThemedText>
          <ThemedText style={styles.subtitle}>Chọn phương thức học tập</ThemedText>
        </View>

        {/* Flashcard Card */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => setMode('flashcard')}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#f093fb', '#f5576c']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              <View style={styles.iconContainer}>
                <ThemedText style={styles.icon}>🃏</ThemedText>
              </View>
              <View style={styles.textContainer}>
                <ThemedText style={styles.cardTitle}>Flashcard</ThemedText>
                <ThemedText style={styles.cardDescription}>
                  Lật thẻ để học chữ Hán và nghĩa tiếng Việt
                </ThemedText>
              </View>
              <View style={styles.arrowContainer}>
                <ThemedText style={styles.arrow}>→</ThemedText>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Quiz Card */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => setMode('quiz')}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#11998e', '#38ef7d']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              <View style={styles.iconContainer}>
                <ThemedText style={styles.icon}>❓</ThemedText>
              </View>
              <View style={styles.textContainer}>
                <ThemedText style={styles.cardTitle}>Quiz</ThemedText>
                <ThemedText style={styles.cardDescription}>
                  Trắc nghiệm 10 câu hỏi - Kiểm tra kiến thức
                </ThemedText>
              </View>
              <View style={styles.arrowContainer}>
                <ThemedText style={styles.arrow}>→</ThemedText>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <LinearGradient
            colors={['#FFFFFF', '#f8f9fa']}
            style={styles.statsGradient}
          >
            <View style={styles.statsHeader}>
              <ThemedText style={styles.statsTitle}>📊 Thống kê</ThemedText>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <LinearGradient
                  colors={['#667eea', '#764ba2']}
                  style={styles.statCircle}
                >
                  <ThemedText style={styles.statNumber}>150</ThemedText>
                </LinearGradient>
                <ThemedText style={styles.statLabel}>Từ vựng</ThemedText>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <View style={styles.statCircleGray}>
                  <ThemedText style={styles.statNumberGray}>-</ThemedText>
                </View>
                <ThemedText style={styles.statLabel}>Đã học</ThemedText>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <View style={styles.statCircleGray}>
                  <ThemedText style={styles.statNumberGray}>-</ThemedText>
                </View>
                <ThemedText style={styles.statLabel}>Chính xác</ThemedText>
              </View>
            </View>
          </LinearGradient>
        </View>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 70,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  card: {
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  cardGradient: {
    padding: 24,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  icon: {
    fontSize: 32,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 20,
    fontWeight: '500',
  },
  arrowContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  arrow: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  statsContainer: {
    marginTop: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  statsGradient: {
    padding: 24,
  },
  statsHeader: {
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#e0e0e0',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statCircleGray: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statNumberGray: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#999',
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600' 16,
  },
  icon: {
    fontSize: 28,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    opacity: 0.7,
    lineHeight: 20,
  },
  arrow: {
    fontSize: 32,
    opacity: 0.3,
    marginLeft: 8,
  },
  statsContainer: {
    marginTop: 20,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#F5F5F5',
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
});
