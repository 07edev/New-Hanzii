import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Speech from 'expo-speech';
import { getHskDeck, HskWord } from '@/data/hsk';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
  hsk5: ['#f2994a', '#f2c94c'],
  hsk6: ['#eb3349', '#f45c43'],
};

const STUDY_MODES = [
  { key: 'flashcard', label: 'Flashcard', icon: 'style' as const },
  { key: 'writing',   label: 'Tập viết',  icon: 'edit' as const },
  { key: 'listen',    label: 'Phát âm',   icon: 'volume-up' as const },
  { key: 'quiz',      label: 'Kiểm tra',  icon: 'quiz' as const },
];

export default function HskDeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deck = getHskDeck(id ?? '');
  const [search, setSearch] = useState('');
  const [speakingWord, setSpeakingWord] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  const filtered = useMemo(() => {
    if (!deck) return [];
    const q = search.trim().toLowerCase();
    if (!q) return deck.words;
    return deck.words.filter(w =>
      w.hanzi.includes(q) ||
      w.pinyin.toLowerCase().includes(q) ||
      w.vietnamese.toLowerCase().includes(q)
    );
  }, [deck, search]);

  const speak = (word: HskWord) => {
    Speech.stop();
    setSpeakingWord(word.hanzi);
    Speech.speak(word.hanzi, {
      language: 'zh-CN',
      onDone: () => setSpeakingWord(null),
      onError: () => setSpeakingWord(null),
    });
  };

  if (!deck) {
    return (
      <View style={s.container}>
        <Text style={{ color: '#fff', textAlign: 'center', marginTop: 40 }}>Không tìm thấy bộ từ</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <LinearGradient colors={[colors[0], colors[1]]} style={[s.header, { paddingTop: insets.top + 12 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerInfo}>
          <Text style={s.headerTitle}>{deck.name}</Text>
          <Text style={s.headerSub}>{deck.words.length} từ vựng</Text>
        </View>
      </LinearGradient>

      {/* Học theo bài */}
      <TouchableOpacity
        style={[s.lessonsBanner, { borderColor: colors[0] }]}
        onPress={() => router.push(`/notebook/hsk/${id}/lessons` as any)}
        activeOpacity={0.8}
      >
        <LinearGradient colors={[colors[0] + '22', colors[1] + '11']} style={s.lessonsBannerInner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <MaterialIcons name="menu-book" size={22} color={colors[0]} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[s.lessonsBannerTitle, { color: colors[0] }]}>Học theo bài</Text>
            <Text style={s.lessonsBannerSub}>Từng chủ đề có cấu trúc rõ ràng</Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors[0]} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Study mode buttons */}
      <View style={s.modesRow}>
        {STUDY_MODES.map(mode => (
          <TouchableOpacity
            key={mode.key}
            style={s.modeBtn}
            onPress={() => {
              if (mode.key === 'flashcard') router.push(`/notebook/hsk/${id}/flashcard` as any);
              else if (mode.key === 'writing') router.push(`/notebook/hsk/${id}/writing` as any);
              else if (mode.key === 'listen') router.push(`/notebook/hsk/${id}/pronunciation` as any);
              else if (mode.key === 'quiz') router.push(`/notebook/hsk/${id}/quiz` as any);
            }}
            activeOpacity={0.7}
          >
            <LinearGradient colors={[colors[0], colors[1]]} style={s.modeBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <MaterialIcons name={mode.icon} size={20} color="#fff" />
            </LinearGradient>
            <Text style={s.modeBtnLabel}>{mode.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search bar */}
      <View style={s.searchBar}>
        <MaterialIcons name="search" size={18} color="#8e8e93" style={{ marginRight: 8 }} />
        <TextInput
          style={s.searchInput}
          placeholder="Tìm từ..."
          placeholderTextColor="#555"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialIcons name="close" size={18} color="#8e8e93" />
          </TouchableOpacity>
        )}
      </View>

      {/* Word list */}
      <FlatList
        data={filtered}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={s.wordCard}
            onPress={() => router.push(`/character/${item.hanzi}` as any)}
            activeOpacity={0.7}
          >
            <View style={s.wordIndex}>
              <Text style={s.wordIndexText}>{index + 1}</Text>
            </View>
            <View style={s.wordBody}>
              <Text style={s.hanzi}>{item.hanzi}</Text>
              <Text style={s.pinyin}>{item.pinyin}</Text>
            </View>
            <Text style={s.vietnamese} numberOfLines={2}>{item.vietnamese}</Text>
            <TouchableOpacity
              style={s.speakBtn}
              onPress={(e) => { e.stopPropagation?.(); speak(item); }}
              activeOpacity={0.7}
            >
              <MaterialIcons
                name={speakingWord === item.hanzi ? 'volume-up' : 'volume-off'}
                size={20}
                color={speakingWord === item.hanzi ? colors[0] : '#555'}
              />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={s.emptyText}>Không tìm thấy từ nào</Text>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },

  modesRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  lessonsBanner: {
    marginHorizontal: 16, marginTop: 16, marginBottom: 8,
    borderRadius: 14, borderWidth: 1, overflow: 'hidden',
  },
  lessonsBannerInner: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
  },
  lessonsBannerTitle: { fontSize: 14, fontWeight: '700' },
  lessonsBannerSub: { fontSize: 12, color: '#8e8e93', marginTop: 2 },

  modeBtn: { alignItems: 'center', gap: 6 },
  modeBtnGrad: {
    width: 52, height: 52, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  modeBtnLabel: { fontSize: 11, color: '#8e8e93', fontWeight: '500' },

  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 12,
    marginHorizontal: 16, marginBottom: 12,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#fff' },

  wordCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
    marginBottom: 8,
  },
  wordIndex: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: '#2d2d3f', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  wordIndexText: { fontSize: 11, color: '#8e8e93', fontWeight: '600' },
  wordBody: { width: 90, marginRight: 8 },
  hanzi: { fontSize: 20, fontWeight: '700', color: '#fff', lineHeight: 26 },
  pinyin: { fontSize: 12, color: '#8e8e93', marginTop: 1 },
  vietnamese: { flex: 1, fontSize: 13, color: '#c8c8d4', lineHeight: 18 },
  speakBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#2d2d3f', justifyContent: 'center', alignItems: 'center',
    marginLeft: 8,
  },

  emptyText: { textAlign: 'center', color: '#555', marginTop: 40, fontSize: 15 },
});
