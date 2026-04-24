import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { deckService, DeckWord } from '@/services/deckService';
import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation';

export default function DeckWritingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [words, setWords] = useState<DeckWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [wordIndex, setWordIndex] = useState(0);
  const [isWriting, setIsWriting] = useState(false);

  useEffect(() => {
    deckService.getDeckWords(id).then(w => {
      setWords(w);
      setLoading(false);
    });
  }, [id]);

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <ActivityIndicator color="#667eea" size="large" />
    </View>
  );

  if (words.length === 0) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <Text style={{ color: '#fff', fontSize: 16 }}>Sổ tay chưa có từ nào</Text>
      <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
        <Text style={{ color: '#667eea' }}>Quay lại</Text>
      </TouchableOpacity>
    </View>
  );

  const current = words[wordIndex];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tập viết</Text>
        <Text style={styles.progress}>{wordIndex + 1}/{words.length}</Text>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} scrollEnabled={!isWriting}>
        {/* Word info */}
        <View style={styles.wordInfo}>
          <Text style={styles.hanzi}>{current.word.hanzi}</Text>
          <Text style={styles.pinyin}>{current.word.pinyin}</Text>
          <Text style={styles.vietnamese}>{current.word.vietnamese}</Text>
        </View>

        {/* Stroke animation component */}
        <StrokeOrderAnimation character={current.word.hanzi} onQuizModeChange={setIsWriting} />

        {/* Word navigation */}
        <View style={styles.nav}>
          <TouchableOpacity
            style={[styles.navBtn, wordIndex === 0 && { opacity: 0.3 }]}
            onPress={() => setWordIndex(i => i - 1)}
            disabled={wordIndex === 0}
          >
            <Text style={styles.navBtnText}>‹ Từ trước</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navBtn, wordIndex === words.length - 1 && { opacity: 0.3 }]}
            onPress={() => setWordIndex(i => i + 1)}
            disabled={wordIndex === words.length - 1}
          >
            <Text style={styles.navBtnText}>Từ tiếp ›</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 60, paddingHorizontal: 24, paddingBottom: 12,
  },
  backIcon: { fontSize: 36, color: '#fff' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  progress: { fontSize: 15, color: '#8e8e93', fontWeight: '600' },

  wordInfo: {
    alignItems: 'center', paddingVertical: 24, paddingHorizontal: 24,
  },
  hanzi: { fontSize: 64, fontWeight: 'bold', color: '#fff' },
  pinyin: { fontSize: 20, color: '#667eea', marginTop: 4 },
  vietnamese: { fontSize: 16, color: '#8e8e93', marginTop: 4 },

  nav: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 8,
  },
  navBtn: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 20,
  },
  navBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
