import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, interpolate } from 'react-native-reanimated';
import * as Speech from 'expo-speech';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDueCards, recordAnswer, LEVEL_LABELS, LEVEL_COLORS, SrsLevel } from '@/services/srsService';
import { HSK_DATA } from '@/data/hsk';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

interface ReviewWord {
  hanzi: string;
  pinyin: string;
  vietnamese: string;
  level: SrsLevel;
}

// Tra cứu thông tin từ trong toàn bộ HSK data
function lookupWord(hanzi: string): { pinyin: string; vietnamese: string } | null {
  for (const deck of HSK_DATA) {
    const w = deck.words.find(w => w.hanzi === hanzi);
    if (w) return { pinyin: w.pinyin, vietnamese: w.vietnamese };
  }
  return null;
}

export default function SrsReviewScreen() {
  const insets = useSafeAreaInsets();
  const [words, setWords] = useState<ReviewWord[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [done, setDone] = useState(false);
  const rotation = useSharedValue(0);

  useEffect(() => {
    (async () => {
      const cards = await getDueCards(30);
      const list: ReviewWord[] = [];
      for (const card of cards) {
        const info = lookupWord(card.hanzi);
        if (info) list.push({ hanzi: card.hanzi, pinyin: info.pinyin, vietnamese: info.vietnamese, level: card.level });
      }
      setWords(list);
      setSessionTotal(list.length);
      setLoading(false);
    })();
  }, []);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(rotation.value, [0, 1], [0, 180])}deg` }],
    backfaceVisibility: 'hidden', position: 'absolute', width: '100%', height: '100%',
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(rotation.value, [0, 1], [180, 360])}deg` }],
    backfaceVisibility: 'hidden', position: 'absolute', width: '100%', height: '100%',
  }));

  const flip = () => {
    if (!flipped) {
      rotation.value = withTiming(1, { duration: 300 });
      setFlipped(true);
    }
  };

  const advance = async (remembered: boolean) => {
    const word = words[index];
    await recordAnswer(word.hanzi, remembered);
    if (remembered) setSessionCorrect(c => c + 1);
    rotation.value = 0;
    setFlipped(false);
    if (index + 1 >= words.length) {
      setDone(true);
    } else {
      setIndex(i => i + 1);
    }
  };

  if (loading) return (
    <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <ActivityIndicator color="#667eea" size="large" />
      <Text style={{ color: '#8e8e93', marginTop: 12 }}>Đang tải từ cần ôn...</Text>
    </View>
  );

  if (words.length === 0) return (
    <View style={[s.container, { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }]}>
      <Text style={{ fontSize: 64 }}>✅</Text>
      <Text style={s.emptyTitle}>Không có từ nào cần ôn!</Text>
      <Text style={s.emptySub}>Bạn đã ôn tập tốt. Quay lại sau nhé.</Text>
      <TouchableOpacity style={s.backBtn2} onPress={() => router.back()}>
        <Text style={s.backBtn2Text}>Quay lại</Text>
      </TouchableOpacity>
    </View>
  );

  if (done) {
    const pct = Math.round((sessionCorrect / sessionTotal) * 100);
    return (
      <View style={[s.container, { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }]}>
        <Text style={{ fontSize: 64 }}>{pct >= 80 ? '🎉' : '📚'}</Text>
        <Text style={s.doneTitle}>Ôn tập xong!</Text>
        <Text style={s.doneSub}>Nhớ đúng {sessionCorrect}/{sessionTotal} từ ({pct}%)</Text>
        <View style={s.doneStatsRow}>
          <View style={[s.doneStat, { backgroundColor: '#11998e22', borderColor: '#11998e' }]}>
            <Text style={[s.doneStatNum, { color: '#11998e' }]}>{sessionCorrect}</Text>
            <Text style={s.doneStatLabel}>Nhớ rồi</Text>
          </View>
          <View style={[s.doneStat, { backgroundColor: '#eb334922', borderColor: '#eb3349' }]}>
            <Text style={[s.doneStatNum, { color: '#eb3349' }]}>{sessionTotal - sessionCorrect}</Text>
            <Text style={s.doneStatLabel}>Chưa nhớ</Text>
          </View>
        </View>
        <TouchableOpacity style={s.doneBtn} onPress={() => router.back()}>
          <Text style={s.doneBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const word = words[index];
  const levelColor = LEVEL_COLORS[word.level];
  const levelLabel = LEVEL_LABELS[word.level];

  return (
    <View style={s.container}>
      {/* Header */}
      <LinearGradient colors={['#667eea', '#764ba2']} style={[s.header, { paddingTop: insets.top + 12 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Ôn tập hôm nay</Text>
          <Text style={s.headerSub}>{index + 1}/{words.length} từ</Text>
        </View>
        <View style={[s.levelBadge, { backgroundColor: levelColor + '33', borderColor: levelColor }]}>
          <Text style={[s.levelBadgeText, { color: levelColor }]}>{levelLabel}</Text>
        </View>
      </LinearGradient>

      {/* Progress bar */}
      <View style={s.progressBg}>
        <View style={[s.progressFill, { width: `${(index / words.length) * 100}%` as any }]} />
      </View>

      {/* Card */}
      <View style={s.cardArea}>
        <TouchableOpacity activeOpacity={0.9} onPress={flip} style={s.cardWrapper}>
          <Animated.View style={[s.card, frontStyle]}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={s.cardGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Text style={s.hanzi}>{word.hanzi}</Text>
              <Text style={s.pinyin}>{word.pinyin}</Text>
              <Text style={s.tapHint}>Nhấn để xem nghĩa</Text>
            </LinearGradient>
          </Animated.View>
          <Animated.View style={[s.card, backStyle]}>
            <View style={s.cardBack}>
              <Text style={s.hanziSmall}>{word.hanzi}</Text>
              <Text style={s.meaning}>{word.vietnamese}</Text>
              <View style={[s.cardLevelTag, { backgroundColor: levelColor + '22', borderColor: levelColor }]}>
                <Text style={[s.cardLevelTagText, { color: levelColor }]}>Mức {word.level} — {levelLabel}</Text>
              </View>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Actions */}
      <View style={s.actions}>
        <TouchableOpacity style={s.speakBtn} onPress={() => { Speech.stop(); Speech.speak(word.hanzi, { language: 'zh-CN' }); }}>
          <MaterialIcons name="volume-up" size={24} color="#667eea" />
        </TouchableOpacity>

        {!flipped ? (
          <TouchableOpacity style={s.flipBtn} onPress={flip}>
            <Text style={s.flipBtnText}>Lật thẻ</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.answerRow}>
            <TouchableOpacity style={s.forgetBtn} onPress={() => advance(false)}>
              <MaterialIcons name="close" size={20} color="#fff" />
              <Text style={s.forgetBtnText}>Chưa nhớ</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.rememberBtn} onPress={() => advance(true)}>
              <MaterialIcons name="check" size={20} color="#fff" />
              <Text style={s.rememberBtnText}>Nhớ rồi</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  levelBadgeText: { fontSize: 11, fontWeight: '700' },

  progressBg: { height: 3, backgroundColor: '#1c1c2e' },
  progressFill: { height: 3, backgroundColor: '#667eea', borderRadius: 2 },

  cardArea: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  cardWrapper: { width: '100%', height: 300 },
  card: { width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden' },
  cardGrad: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardBack: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1c1c2e', borderRadius: 24, gap: 8 },
  hanzi: { fontSize: 80, fontWeight: '800', color: '#fff' },
  pinyin: { fontSize: 22, color: 'rgba(255,255,255,0.85)', marginTop: 8 },
  tapHint: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 20 },
  hanziSmall: { fontSize: 52, fontWeight: '700', color: '#fff' },
  meaning: { fontSize: 22, color: '#c8c8d4', textAlign: 'center', paddingHorizontal: 24 },
  cardLevelTag: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  cardLevelTagText: { fontSize: 12, fontWeight: '600' },

  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12, gap: 12 },
  speakBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#1c1c2e', justifyContent: 'center', alignItems: 'center' },
  flipBtn: { flex: 1, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#667eea' },
  flipBtnText: { fontSize: 16, fontWeight: '700', color: '#667eea' },
  answerRow: { flex: 1, flexDirection: 'row', gap: 10 },
  forgetBtn: { flex: 1, height: 52, borderRadius: 26, backgroundColor: '#eb3349', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  forgetBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  rememberBtn: { flex: 1, height: 52, borderRadius: 26, backgroundColor: '#11998e', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  rememberBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#fff', marginTop: 16, textAlign: 'center' },
  emptySub: { fontSize: 15, color: '#8e8e93', marginTop: 8, textAlign: 'center' },
  backBtn2: { marginTop: 32, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 20, backgroundColor: '#1c1c2e' },
  backBtn2Text: { color: '#fff', fontSize: 16, fontWeight: '600' },

  doneTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 16, textAlign: 'center' },
  doneSub: { fontSize: 15, color: '#8e8e93', marginTop: 8, textAlign: 'center', marginBottom: 24 },
  doneStatsRow: { flexDirection: 'row', gap: 16, marginBottom: 32, width: '100%' },
  doneStat: { flex: 1, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1 },
  doneStatNum: { fontSize: 36, fontWeight: '800' },
  doneStatLabel: { fontSize: 13, color: '#8e8e93', marginTop: 6, textAlign: 'center' },
  doneBtn: { paddingHorizontal: 40, paddingVertical: 14, borderRadius: 20, backgroundColor: '#667eea' },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
