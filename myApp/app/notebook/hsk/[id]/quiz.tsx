import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { getHskDeck, HskWord } from '@/data/hsk';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type Mode = 'hanzi_to_vi' | 'vi_to_hanzi';

interface Question {
  word: HskWord;
  options: HskWord[];
  mode: Mode;
}

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildQuestions(words: HskWord[]): Question[] {
  if (words.length < 4) return [];
  return shuffle(words).map(word => {
    const mode: Mode = Math.random() > 0.5 ? 'hanzi_to_vi' : 'vi_to_hanzi';
    const wrong = shuffle(words.filter(w => w.hanzi !== word.hanzi)).slice(0, 3);
    return { word, options: shuffle([word, ...wrong]), mode };
  });
}

export default function HskQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  useEffect(() => {
    const deck = getHskDeck(id ?? '');
    if (deck) setQuestions(buildQuestions(deck.words));
  }, [id]);

  const handleSelect = useCallback((hanzi: string) => {
    if (selected) return;
    setSelected(hanzi);
    if (hanzi === questions[index].word.hanzi) setCorrect(c => c + 1);
    setTimeout(() => {
      if (index + 1 >= questions.length) setDone(true);
      else { setIndex(i => i + 1); setSelected(null); }
    }, 800);
  }, [selected, index, questions]);

  if (questions.length === 0) return null;

  if (done) {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ fontSize: 56 }}>{pct >= 70 ? '🎉' : '📚'}</Text>
        <Text style={s.doneTitle}>{correct}/{questions.length} câu đúng</Text>
        <Text style={s.doneSubtitle}>{pct}% chính xác</Text>
        <TouchableOpacity style={[s.doneBtn, { backgroundColor: colors[0] }]} onPress={() => router.back()}>
          <Text style={s.doneBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const q = questions[index];
  const isCorrect = (hanzi: string) => selected && hanzi === q.word.hanzi;
  const isWrong = (hanzi: string) => selected === hanzi && hanzi !== q.word.hanzi;

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={s.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Kiểm tra</Text>
        <Text style={s.progress}>{index + 1}/{questions.length}</Text>
      </LinearGradient>

      <View style={s.body}>
        <View style={s.questionCard}>
          {q.mode === 'hanzi_to_vi' ? (
            <>
              <Text style={s.questionHanzi}>{q.word.hanzi}</Text>
              <Text style={s.questionPinyin}>{q.word.pinyin}</Text>
              <Text style={s.questionHint}>Chọn nghĩa đúng</Text>
            </>
          ) : (
            <>
              <Text style={s.questionMeaning}>{q.word.vietnamese}</Text>
              <Text style={s.questionHint}>Chọn chữ Hán đúng</Text>
            </>
          )}
        </View>

        <View style={s.optionsGrid}>
          {q.options.map((opt, i) => (
            <TouchableOpacity
              key={i}
              style={[
                s.optionBtn,
                isCorrect(opt.hanzi) && s.optionCorrect,
                isWrong(opt.hanzi) && s.optionWrong,
              ]}
              onPress={() => handleSelect(opt.hanzi)}
              activeOpacity={0.8}
            >
              <Text style={[s.optionText, (isCorrect(opt.hanzi) || isWrong(opt.hanzi)) && { color: '#fff' }]}>
                {q.mode === 'hanzi_to_vi' ? opt.vietnamese : opt.hanzi}
              </Text>
              {q.mode === 'vi_to_hanzi' && (isCorrect(opt.hanzi) || isWrong(opt.hanzi)) && (
                <Text style={s.optionPinyin}>{opt.pinyin}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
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

  body: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },

  questionCard: {
    backgroundColor: '#1c1c2e', borderRadius: 20,
    padding: 28, alignItems: 'center', marginBottom: 28,
  },
  questionHanzi: { fontSize: 64, fontWeight: '800', color: '#fff' },
  questionPinyin: { fontSize: 20, color: '#8e8e93', marginTop: 6 },
  questionMeaning: { fontSize: 24, fontWeight: '700', color: '#fff', textAlign: 'center' },
  questionHint: { fontSize: 13, color: '#555', marginTop: 12 },

  optionsGrid: { gap: 12 },
  optionBtn: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    padding: 16, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#2d2d3f',
  },
  optionCorrect: { backgroundColor: '#11998e', borderColor: '#11998e' },
  optionWrong: { backgroundColor: '#eb3349', borderColor: '#eb3349' },
  optionText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  optionPinyin: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  doneTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginTop: 16 },
  doneSubtitle: { fontSize: 16, color: '#8e8e93', marginTop: 8, marginBottom: 32 },
  doneBtn: { paddingHorizontal: 36, paddingVertical: 14, borderRadius: 20 },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
