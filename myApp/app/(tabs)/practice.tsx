import React, { useState, useCallback } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Text } from 'react-native';
import { Flashcard } from '@/components/Flashcard';
import { Quiz } from '@/components/Quiz';
import { StatisticsScreen } from '@/components/StatisticsScreen';
import { statisticsService, Statistics } from '@/services/statisticsService';
import { chineseAPI } from '@/services/chineseAPI';
import { useFocusEffect } from 'expo-router';

type PracticeMode = 'menu' | 'flashcard' | 'quiz' | 'statistics';

const MODES = [
  {
    key: 'flashcard',
    icon: '🎴',
    title: 'Flashcard',
    desc: 'Lật thẻ để học từ vựng',
    accent: '#667eea',
  },
  {
    key: 'quiz',
    icon: '❓',
    title: 'Quiz',
    desc: 'Trắc nghiệm nghĩa của từ',
    accent: '#11998e',
  },
] as const;

export default function PracticeScreen() {
  const [mode, setMode] = useState<PracticeMode>('menu');
  const [stats, setStats] = useState<Statistics | null>(null);
  const totalWords = chineseAPI.getAllCharacters().length;

  useFocusEffect(useCallback(() => {
    statisticsService.getStats().then(setStats);
  }, []));

  const handleBack = () => {
    setMode('menu');
    statisticsService.getStats().then(setStats);
  };

  if (mode === 'flashcard') return <Flashcard onBack={handleBack} />;
  if (mode === 'quiz') return <Quiz onBack={handleBack} />;
  if (mode === 'statistics') return <StatisticsScreen onBack={handleBack} totalWords={totalWords} />;

  const wordsLearned = stats?.wordsLearned.length ?? 0;
  const progressPercent = totalWords > 0 ? Math.round((wordsLearned / totalWords) * 100) : 0;
  const streak = stats?.streakDays ?? 0;

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Luyện tập</Text>
          <Text style={s.headerSub}>Chọn hình thức luyện tập</Text>
        </View>

        {/* Streak banner */}
        {streak > 0 && (
          <View style={s.streakBanner}>
            <Text style={s.streakFire}>🔥</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.streakTitle}>{streak} ngày liên tiếp</Text>
              <Text style={s.streakSub}>Tiếp tục duy trì nhé!</Text>
            </View>
            <Text style={s.streakBadge}>{streak}</Text>
          </View>
        )}

        {/* Practice mode cards */}
        {MODES.map(m => (
          <TouchableOpacity
            key={m.key}
            style={s.modeCard}
            onPress={() => setMode(m.key)}
            activeOpacity={0.8}
          >
            <View style={[s.modeIconBox, { backgroundColor: m.accent + '22' }]}>
              <Text style={s.modeIcon}>{m.icon}</Text>
            </View>
            <View style={s.modeText}>
              <Text style={s.modeTitle}>{m.title}</Text>
              <Text style={s.modeDesc}>{m.desc}</Text>
            </View>
            <View style={[s.modeArrow, { backgroundColor: m.accent + '33' }]}>
              <Text style={[s.modeArrowText, { color: m.accent }]}>›</Text>
            </View>
          </TouchableOpacity>
        ))}

        {/* Stats card */}
        <TouchableOpacity style={s.statsCard} onPress={() => setMode('statistics')} activeOpacity={0.8}>
          <View style={s.statsCardHeader}>
            <Text style={s.statsCardTitle}>📊 Thống kê</Text>
            <Text style={s.statsCardMore}>Chi tiết ›</Text>
          </View>
          <View style={s.statsRow}>
            <View style={s.statCol}>
              <Text style={s.statVal}>{totalWords}</Text>
              <Text style={s.statLbl}>Từ vựng</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.statCol}>
              <Text style={s.statVal}>{wordsLearned}</Text>
              <Text style={s.statLbl}>Đã học</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.statCol}>
              <Text style={[s.statVal, { color: '#38ef7d' }]}>{progressPercent}%</Text>
              <Text style={s.statLbl}>Tiến độ</Text>
            </View>
          </View>
          {/* Progress bar */}
          <View style={s.progressBg}>
            <View style={[s.progressFill, { width: `${progressPercent}%` as any }]} />
          </View>
        </TouchableOpacity>

        {/* Tip */}
        <View style={s.tip}>
          <Text style={s.tipIcon}>💡</Text>
          <Text style={s.tipText}>Học đều đặn mỗi ngày để nhớ lâu hơn!</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  header: { paddingTop: 64, paddingBottom: 28 },
  headerTitle: { fontSize: 30, fontWeight: '800', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 14, color: '#555' },

  streakBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 16,
    padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: '#ff6b3522',
  },
  streakFire: { fontSize: 28, marginRight: 12 },
  streakTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  streakSub: { fontSize: 12, color: '#8e8e93', marginTop: 2 },
  streakBadge: {
    fontSize: 22, fontWeight: '800', color: '#ff6b35',
    backgroundColor: '#ff6b3520', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
  },

  modeCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 18,
    padding: 18, marginBottom: 12,
  },
  modeIconBox: {
    width: 54, height: 54, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 16,
  },
  modeIcon: { fontSize: 26 },
  modeText: { flex: 1 },
  modeTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 3 },
  modeDesc: { fontSize: 13, color: '#8e8e93' },
  modeArrow: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  modeArrowText: { fontSize: 22, fontWeight: '600', lineHeight: 26 },

  statsCard: {
    backgroundColor: '#1c1c2e', borderRadius: 18,
    padding: 20, marginBottom: 12, marginTop: 4,
  },
  statsCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 18,
  },
  statsCardTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  statsCardMore: { fontSize: 13, color: '#667eea' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 18 },
  statCol: { alignItems: 'center', flex: 1 },
  statVal: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 4 },
  statLbl: { fontSize: 12, color: '#8e8e93' },
  statDivider: { width: 1, backgroundColor: '#2d2d3f', marginVertical: 4 },
  progressBg: { height: 6, backgroundColor: '#2d2d3f', borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: '#667eea', borderRadius: 3 },

  tip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 14,
    padding: 14,
  },
  tipIcon: { fontSize: 18, marginRight: 10 },
  tipText: { flex: 1, fontSize: 13, color: '#8e8e93', lineHeight: 20 },
});
