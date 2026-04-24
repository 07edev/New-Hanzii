import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, interpolate,
} from 'react-native-reanimated';
import * as Speech from 'expo-speech';
import { getHskDeck, HskWord } from '@/data/hsk';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

export default function HskFlashcardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [words, setWords] = useState<HskWord[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const rotation = useSharedValue(0);
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  useEffect(() => {
    const deck = getHskDeck(id ?? '');
    if (deck) setWords([...deck.words].sort(() => Math.random() - 0.5));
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
    rotation.value = withTiming(flipped ? 0 : 1, { duration: 300 });
    setFlipped(f => !f);
  };

  const next = () => {
    rotation.value = 0;
    setFlipped(false);
    if (index + 1 >= words.length) setDone(true);
    else setIndex(i => i + 1);
  };

  const speak = () => {
    if (!words[index]) return;
    Speech.stop();
    Speech.speak(words[index].hanzi, { language: 'zh-CN' });
  };

  if (words.length === 0) return null;

  if (done) {
    return (
      <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ fontSize: 60 }}>🎉</Text>
        <Text style={s.doneText}>Hoàn thành {words.length} thẻ!</Text>
        <TouchableOpacity style={s.doneBtn} onPress={() => router.back()}>
          <Text style={s.doneBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const word = words[index];

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={s.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Flashcard</Text>
        <Text style={s.progress}>{index + 1}/{words.length}</Text>
      </LinearGradient>

      <View style={s.cardArea}>
        <TouchableOpacity activeOpacity={0.9} onPress={flip} style={s.cardWrapper}>
          <Animated.View style={[s.card, frontStyle]}>
            <LinearGradient colors={[colors[0], colors[1]]} style={s.cardGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Text style={s.hanzi}>{word.hanzi}</Text>
              <Text style={s.pinyin}>{word.pinyin}</Text>
              <Text style={s.tapHint}>Nhấn để lật</Text>
            </LinearGradient>
          </Animated.View>
          <Animated.View style={[s.card, backStyle]}>
            <View style={[s.cardBack]}>
              <Text style={s.hanziSmall}>{word.hanzi}</Text>
              <Text style={s.meaning}>{word.vietnamese}</Text>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </View>

      <View style={s.actions}>
        <TouchableOpacity style={s.speakBtn} onPress={speak}>
          <MaterialIcons name="volume-up" size={24} color={colors[0]} />
        </TouchableOpacity>
        <TouchableOpacity style={[s.nextBtn, { backgroundColor: colors[0] }]} onPress={next}>
          <Text style={s.nextBtnText}>{index + 1 >= words.length ? 'Hoàn thành' : 'Tiếp theo'}</Text>
          <MaterialIcons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 20,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: '#fff' },
  progress: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },

  cardArea: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  cardWrapper: { width: '100%', height: 280 },
  card: { width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden' },
  cardGrad: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardBack: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 24,
  },
  hanzi: { fontSize: 72, fontWeight: '800', color: '#fff' },
  pinyin: { fontSize: 22, color: 'rgba(255,255,255,0.85)', marginTop: 8 },
  tapHint: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 20 },
  hanziSmall: { fontSize: 48, fontWeight: '700', color: '#fff', marginBottom: 12 },
  meaning: { fontSize: 22, color: '#c8c8d4', textAlign: 'center', paddingHorizontal: 24 },

  actions: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, paddingBottom: 40, gap: 12,
  },
  speakBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#1c1c2e', justifyContent: 'center', alignItems: 'center',
  },
  nextBtn: {
    flex: 1, height: 52, borderRadius: 26,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  nextBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  doneText: { fontSize: 22, fontWeight: '700', color: '#fff', marginTop: 16, marginBottom: 32 },
  doneBtn: {
    backgroundColor: '#667eea', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 20,
  },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
