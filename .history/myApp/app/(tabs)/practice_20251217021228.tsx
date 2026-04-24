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
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>🎯 Luyện tập</ThemedText>
        <ThemedText style={styles.subtitle}>Chọn phương thức học</ThemedText>

        {/* Flashcard Card */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => setMode('flashcard')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconContainer, { backgroundColor: '#007AFF' }]}>
            <ThemedText style={styles.icon}>🃏</ThemedText>
          </View>
          <View style={styles.cardContent}>
            <ThemedText style={styles.cardTitle}>Flashcard</ThemedText>
            <ThemedText style={styles.cardDescription}>
              Lật thẻ để học chữ Hán và nghĩa. Trượt sang trái/phải để chuyển thẻ.
            </ThemedText>
          </View>
          <ThemedText style={styles.arrow}>›</ThemedText>
        </TouchableOpacity>

        {/* Quiz Card */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => setMode('quiz')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconContainer, { backgroundColor: '#34C759' }]}>
            <ThemedText style={styles.icon}>❓</ThemedText>
          </View>
          <View style={styles.cardContent}>
            <ThemedText style={styles.cardTitle}>Quiz</ThemedText>
            <ThemedText style={styles.cardDescription}>
              Trắc nghiệm chọn nghĩa đúng. Kiểm tra kiến thức của bạn!
            </ThemedText>
          </View>
          <ThemedText style={styles.arrow}>›</ThemedText>
        </TouchableOpacity>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <ThemedText style={styles.statsTitle}>📊 Thống kê</ThemedText>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>150</ThemedText>
              <ThemedText style={styles.statLabel}>Từ vựng</ThemedText>
            </View>
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>-</ThemedText>
              <ThemedText style={styles.statLabel}>Đã học</ThemedText>
            </View>
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>-</ThemedText>
              <ThemedText style={styles.statLabel}>Độ chính xác</ThemedText>
            </View>
          </View>
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 30,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#F5F5F5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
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
