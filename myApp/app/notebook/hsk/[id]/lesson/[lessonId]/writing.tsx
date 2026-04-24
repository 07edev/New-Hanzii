import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { getHskLesson, HskWord } from '@/data/hsk';
import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

export default function LessonWritingScreen() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const lesson = getHskLesson(lessonId ?? '');
  const [wordIndex, setWordIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  if (!lesson) return null;
  const current = lesson.words[wordIndex];

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={s.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Tập viết · Bài {lesson.lesson}</Text>
        <Text style={s.progress}>{wordIndex + 1}/{lesson.words.length}</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.infoCard}>
          <Text style={s.hanzi}>{current.hanzi}</Text>
          <Text style={s.pinyin}>{current.pinyin}</Text>
          {showMeaning
            ? <Text style={s.meaning}>{current.vietnamese}</Text>
            : <TouchableOpacity onPress={() => setShowMeaning(true)} style={s.hintBtn}>
                <Text style={s.hintBtnText}>Xem nghĩa</Text>
              </TouchableOpacity>
          }
        </View>
        <View style={s.strokeCard}>
          <Text style={s.strokeLabel}>Thứ tự nét</Text>
          <StrokeOrderAnimation character={current.hanzi[0]} size={220} />
        </View>
      </ScrollView>

      <View style={s.navRow}>
        <TouchableOpacity
          style={[s.navBtn, wordIndex === 0 && s.navBtnDisabled]}
          onPress={() => { setWordIndex(i => Math.max(0, i - 1)); setShowMeaning(false); }}
          disabled={wordIndex === 0}
        >
          <MaterialIcons name="chevron-left" size={28} color={wordIndex === 0 ? '#333' : '#fff'} />
          <Text style={[s.navBtnText, wordIndex === 0 && { color: '#333' }]}>Trước</Text>
        </TouchableOpacity>
        <Text style={s.navIndex}>{wordIndex + 1} / {lesson.words.length}</Text>
        <TouchableOpacity
          style={[s.navBtn, wordIndex === lesson.words.length - 1 && s.navBtnDisabled]}
          onPress={() => { setWordIndex(i => Math.min(lesson.words.length - 1, i + 1)); setShowMeaning(false); }}
          disabled={wordIndex === lesson.words.length - 1}
        >
          <Text style={[s.navBtnText, wordIndex === lesson.words.length - 1 && { color: '#333' }]}>Tiếp</Text>
          <MaterialIcons name="chevron-right" size={28} color={wordIndex === lesson.words.length - 1 ? '#333' : '#fff'} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 20 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: '#fff' },
  progress: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  body: { padding: 20, gap: 16 },
  infoCard: { backgroundColor: '#1c1c2e', borderRadius: 20, padding: 24, alignItems: 'center' },
  hanzi: { fontSize: 64, fontWeight: '800', color: '#fff' },
  pinyin: { fontSize: 20, color: '#8e8e93', marginTop: 6 },
  meaning: { fontSize: 18, color: '#c8c8d4', marginTop: 12 },
  hintBtn: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 8, backgroundColor: '#2d2d3f', borderRadius: 12 },
  hintBtnText: { color: '#667eea', fontSize: 14, fontWeight: '600' },
  strokeCard: { backgroundColor: '#1c1c2e', borderRadius: 20, padding: 20, alignItems: 'center' },
  strokeLabel: { fontSize: 14, color: '#8e8e93', marginBottom: 12 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12 },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#1c1c2e', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  navBtnDisabled: { backgroundColor: '#111' },
  navBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  navIndex: { fontSize: 14, color: '#8e8e93' },
});
