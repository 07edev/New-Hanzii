import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, interpolate,
} from 'react-native-reanimated';
import * as Speech from 'expo-speech';
import { deckService, DeckWord } from '@/services/deckService';

export default function DeckFlashcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [words, setWords] = useState<DeckWord[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [results, setResults] = useState<{ wordId: string; quality: 1 | 3 | 5 }[]>([]);
  const [done, setDone] = useState(false);

  const rotation = useSharedValue(0);

  useEffect(() => {
    deckService.getDeckWords(id).then(w => {
      setWords(w);
      setLoading(false);
    });
  }, [id]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(rotation.value, [0, 1], [0, 180])}deg` }],
    backfaceVisibility: 'hidden',
    position: 'absolute', width: '100%', height: '100%',
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(rotation.value, [0, 1], [180, 360])}deg` }],
    backfaceVisibility: 'hidden',
    position: 'absolute', width: '100%', height: '100%',
  }));

  const flip = () => {
    const toValue = flipped ? 0 : 1;
    rotation.value = withTiming(toValue, { duration: 400 });
    setFlipped(!flipped);
    if (!flipped) {
      Speech.stop();
      Speech.speak(words[index].word.hanzi, { language: 'zh-CN', rate: 0.8 });
    }
  };

  const goToNext = (quality: 1 | 3 | 5) => {
    const current = words[index];
    const newResults = [...results, { wordId: current.wordId, quality }];
    setResults(newResults);

    if (index >= words.length - 1) {
      // Submit tất cả kết quả rồi kết thúc
      setReviewing(true);
      Promise.all(newResults.map(r => deckService.reviewWord(r.wordId, r.quality))).then(() => {
        setReviewing(false);
        setDone(true);
      });
      return;
    }

    rotation.value = withTiming(0, { duration: 200 });
    setFlipped(false);
    setTimeout(() => setIndex(i => i + 1), 200);
  };

  const prev = () => {
    if (index === 0) return;
    rotation.value = withTiming(0, { duration: 200 });
    setFlipped(false);
    setTimeout(() => {
      setIndex(i => i - 1);
      setResults(r => r.slice(0, -1));
    }, 200);
  };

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

  if (done) {
    const known = results.filter(r => r.quality >= 3).length;
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
        <Text style={styles.doneEmoji}>🎉</Text>
        <Text style={styles.doneTitle}>Hoàn thành!</Text>
        <Text style={styles.doneSubtitle}>Đã biết: {known}/{words.length} từ</Text>
        <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
          <LinearGradient colors={['#667eea', '#764ba2']} style={styles.doneBtnGrad}>
            <Text style={styles.doneBtnText}>Quay lại sổ tay</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.retryBtn} onPress={() => {
          setIndex(0); setFlipped(false); setResults([]); setDone(false);
          rotation.value = 0;
        }}>
          <Text style={styles.retryBtnText}>Ôn lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (reviewing) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <ActivityIndicator color="#667eea" size="large" />
      <Text style={{ color: '#8e8e93', marginTop: 16 }}>Đang lưu kết quả...</Text>
    </View>
  );

  const current = words[index].word;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.progress}>{index + 1} / {words.length}</Text>
        <TouchableOpacity onPress={() => Speech.speak(current.hanzi, { language: 'zh-CN', rate: 0.8 })}>
          <Text style={{ fontSize: 22 }}>🔊</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${((index + 1) / words.length) * 100}%` }]} />
      </View>

      {/* Card */}
      <View style={styles.cardArea}>
        <TouchableOpacity onPress={flip} activeOpacity={1} style={styles.cardWrapper}>
          {/* Front */}
          <Animated.View style={[styles.card, frontStyle]}>
            <LinearGradient colors={['#1c1c2e', '#2d2d3f']} style={styles.cardGrad}>
              <Text style={styles.cardHint}>Nhấn để xem nghĩa</Text>
              <Text style={styles.cardHanzi}>{current.hanzi}</Text>
              <Text style={styles.cardPinyin}>{current.pinyin}</Text>
            </LinearGradient>
          </Animated.View>
          {/* Back */}
          <Animated.View style={[styles.card, backStyle]}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.cardGrad}>
              <Text style={styles.cardHint}>Nghĩa tiếng Việt</Text>
              <Text style={styles.cardVietnamese}>{current.vietnamese}</Text>
              <Text style={styles.cardHanziSmall}>{current.hanzi}</Text>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Review buttons — hiện sau khi lật thẻ */}
      {flipped ? (
        <View style={styles.reviewBtns}>
          <TouchableOpacity style={styles.againBtn} onPress={() => goToNext(1)}>
            <Text style={styles.againBtnText}>😕 Chưa biết</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.hardBtn} onPress={() => goToNext(3)}>
            <Text style={styles.hardBtnText}>🤔 Khó</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.easyBtn} onPress={() => goToNext(5)}>
            <Text style={styles.easyBtnText}>✅ Đã biết</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.nav}>
          <TouchableOpacity
            style={[styles.navBtn, index === 0 && { opacity: 0.3 }]}
            onPress={prev} disabled={index === 0}
          >
            <Text style={styles.navBtnText}>‹ Trước</Text>
          </TouchableOpacity>
          <Text style={styles.flipHint}>Nhấn thẻ để lật</Text>
          <View style={{ width: 90 }} />
        </View>
      )}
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
  progress: { fontSize: 16, color: '#8e8e93', fontWeight: '600' },

  progressBar: {
    height: 3, backgroundColor: '#1c1c2e',
    marginHorizontal: 24, borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: 3, backgroundColor: '#667eea', borderRadius: 2 },

  cardArea: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  cardWrapper: { width: '100%', height: 300 },
  card: { borderRadius: 24, overflow: 'hidden' },
  cardGrad: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    padding: 32, borderRadius: 24,
  },
  cardHint: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 20 },
  cardHanzi: { fontSize: 80, fontWeight: 'bold', color: '#fff' },
  cardPinyin: { fontSize: 22, color: 'rgba(255,255,255,0.8)', marginTop: 12 },
  cardVietnamese: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
  cardHanziSmall: { fontSize: 20, color: 'rgba(255,255,255,0.6)', marginTop: 12 },

  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingBottom: 48,
  },
  navBtn: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 24,
  },
  navBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  flipHint: { color: '#555', fontSize: 13 },

  reviewBtns: {
    flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 48, gap: 10,
  },
  againBtn: {
    flex: 1, backgroundColor: '#2d1c1c', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#ff4444',
  },
  againBtnText: { color: '#ff6b6b', fontSize: 14, fontWeight: '600' },
  hardBtn: {
    flex: 1, backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#555',
  },
  hardBtnText: { color: '#aaa', fontSize: 14, fontWeight: '600' },
  easyBtn: {
    flex: 1, backgroundColor: '#1c2d1c', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#38ef7d',
  },
  easyBtnText: { color: '#38ef7d', fontSize: 14, fontWeight: '600' },

  doneEmoji: { fontSize: 72, marginBottom: 16 },
  doneTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  doneSubtitle: { fontSize: 16, color: '#8e8e93', marginBottom: 40 },
  doneBtn: { width: '80%', borderRadius: 14, overflow: 'hidden', marginBottom: 16 },
  doneBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  retryBtn: { paddingVertical: 12, paddingHorizontal: 32 },
  retryBtnText: { color: '#667eea', fontSize: 15, fontWeight: '600' },
});
