import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Speech from 'expo-speech';
import { getHskLesson } from '@/data/hsk';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

const MODES = [
  { key: 'flashcard', label: 'Flashcard',  icon: 'style' as const },
  { key: 'writing',   label: 'Tập viết',   icon: 'edit' as const },
  { key: 'listen',    label: 'Phát âm',    icon: 'mic' as const },
  { key: 'quiz',      label: 'Kiểm tra',   icon: 'quiz' as const },
];

export default function HskLessonDetailScreen() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const insets = useSafeAreaInsets();
  const lesson = getHskLesson(lessonId ?? '');
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  if (!lesson) return null;

  const navigate = (mode: string) => {
    if (mode === 'flashcard') router.push(`/notebook/hsk/${id}/lesson/${lessonId}/flashcard` as any);
    else if (mode === 'writing') router.push(`/notebook/hsk/${id}/lesson/${lessonId}/writing` as any);
    else if (mode === 'listen') router.push(`/notebook/hsk/${id}/lesson/${lessonId}/pronunciation` as any);
    else if (mode === 'quiz') router.push(`/notebook/hsk/${id}/lesson/${lessonId}/quiz` as any);
  };

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={[s.header, { paddingTop: insets.top + 12 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerLesson}>Bài {lesson.lesson}</Text>
          <Text style={s.headerTitle}>{lesson.title}</Text>
          <Text style={s.headerSub}>{lesson.titleVi}</Text>
        </View>
        <Text style={s.headerCount}>{lesson.words.length} từ</Text>
      </LinearGradient>

      {/* Chế độ học */}
      <View style={s.modesRow}>
        {MODES.map(mode => (
          <TouchableOpacity key={mode.key} style={s.modeBtn} onPress={() => navigate(mode.key)} activeOpacity={0.7}>
            <LinearGradient colors={[colors[0], colors[1]]} style={s.modeBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <MaterialIcons name={mode.icon} size={22} color="#fff" />
            </LinearGradient>
            <Text style={s.modeBtnLabel}>{mode.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Danh sách từ */}
      <FlatList
        data={lesson.words}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={s.wordCard}
            activeOpacity={0.7}
            onPress={() => router.push(`/character/${item.hanzi}` as any)}
          >
            <View style={[s.wordNum, { backgroundColor: colors[0] + '33' }]}>
              <Text style={[s.wordNumText, { color: colors[0] }]}>{index + 1}</Text>
            </View>
            <View style={s.wordBody}>
              <Text style={s.hanzi}>{item.hanzi}</Text>
              <Text style={s.pinyin}>{item.pinyin}</Text>
            </View>
            <Text style={s.vietnamese} numberOfLines={2}>{item.vietnamese}</Text>
            <TouchableOpacity
              style={s.speakBtn}
              onPress={() => { Speech.stop(); Speech.speak(item.hanzi, { language: 'zh-CN' }); }}
            >
              <MaterialIcons name="volume-up" size={18} color={colors[0]} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 20,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  headerLesson: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '600', textTransform: 'uppercase' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginTop: 2 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  headerCount: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },

  modesRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: 16, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: '#1c1c2e',
  },
  modeBtn: { alignItems: 'center', gap: 6 },
  modeBtnGrad: { width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  modeBtnLabel: { fontSize: 11, color: '#8e8e93', fontWeight: '500' },

  list: { padding: 16, gap: 8 },
  wordCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
  },
  wordNum: {
    width: 28, height: 28, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  wordNumText: { fontSize: 12, fontWeight: '700' },
  wordBody: { width: 90, marginRight: 8 },
  hanzi: { fontSize: 20, fontWeight: '700', color: '#fff' },
  pinyin: { fontSize: 12, color: '#8e8e93', marginTop: 1 },
  vietnamese: { flex: 1, fontSize: 13, color: '#c8c8d4', lineHeight: 18 },
  speakBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#2d2d3f', justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
});
