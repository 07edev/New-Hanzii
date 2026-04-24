import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { deckService, DeckWord } from '@/services/deckService';

type Mode = 'hanzi_to_vi' | 'vi_to_hanzi';

interface Question {
  word: DeckWord['word'];
  options: DeckWord['word'][];
  mode: Mode;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildQuestions(words: DeckWord[]): Question[] {
  if (words.length < 2) return [];
  const allWords = words.map(w => w.word);
  return shuffle(allWords).map(word => {
    const mode: Mode = Math.random() > 0.5 ? 'hanzi_to_vi' : 'vi_to_hanzi';
    const wrong = shuffle(allWords.filter(w => w.id !== word.id)).slice(0, 3);
    const options = shuffle([word, ...wrong]);
    return { word, options, mode };
  });
}

export default function DeckQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [words, setWords] = useState<DeckWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    deckService.getDeckWords(id).then(w => {
      setWords(w);
      setLoading(false);
      if (w.length >= 2) setQuestions(buildQuestions(w));
    });
  }, [id]);

  const handleSelect = useCallback((optionId: string) => {
    if (selected !== null) return;
    setSelected(optionId);
    if (optionId === questions[index].word.id) setCorrect(c => c + 1);

    setTimeout(() => {
      if (index + 1 >= questions.length) {
        setDone(true);
      } else {
        setIndex(i => i + 1);
        setSelected(null);
      }
    }, 900);
  }, [selected, index, questions]);

  const restart = () => {
    setQuestions(buildQuestions(words));
    setIndex(0);
    setSelected(null);
    setCorrect(0);
    setDone(false);
  };

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <ActivityIndicator color="#667eea" size="large" />
    </View>
  );

  if (words.length < 2) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <Text style={{ color: '#fff', fontSize: 16, textAlign: 'center', paddingHorizontal: 32 }}>
        Cần ít nhất 2 từ để ôn tập
      </Text>
      <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
        <Text style={{ color: '#667eea' }}>Quay lại</Text>
      </TouchableOpacity>
    </View>
  );

  if (done) {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
        <Text style={styles.doneEmoji}>{pct >= 80 ? '🎉' : pct >= 50 ? '👍' : '💪'}</Text>
        <Text style={styles.doneTitle}>Hoàn thành!</Text>
        <Text style={styles.doneScore}>{correct}/{questions.length} câu đúng</Text>
        <View style={styles.donePctBox}>
          <Text style={[styles.donePct, { color: pct >= 80 ? '#38ef7d' : pct >= 50 ? '#ffd700' : '#ff6b6b' }]}>
            {pct}%
          </Text>
        </View>
        <TouchableOpacity style={styles.primaryBtn} onPress={restart}>
          <LinearGradient colors={['#667eea', '#764ba2']} style={styles.primaryBtnGrad}>
            <Text style={styles.primaryBtnText}>Làm lại</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.back()}>
          <Text style={styles.secondaryBtnText}>Quay lại sổ tay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const q = questions[index];
  const isHanziToVi = q.mode === 'hanzi_to_vi';

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.progress}>{index + 1} / {questions.length}</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${((index) / questions.length) * 100}%` }]} />
      </View>

      {/* Question */}
      <View style={styles.questionArea}>
        <Text style={styles.questionLabel}>
          {isHanziToVi ? 'Nghĩa tiếng Việt của từ này là gì?' : 'Chữ Hán nào có nghĩa:'}
        </Text>
        {isHanziToVi ? (
          <View style={styles.hanziCard}>
            <Text style={styles.hanziText}>{q.word.hanzi}</Text>
            <Text style={styles.pinyinText}>{q.word.pinyin}</Text>
          </View>
        ) : (
          <View style={styles.hanziCard}>
            <Text style={styles.vietnameseText}>{q.word.vietnamese}</Text>
          </View>
        )}
      </View>

      {/* Options */}
      <View style={styles.options}>
        {q.options.map(opt => {
          const isCorrectOpt = opt.id === q.word.id;
          const isSelected = selected === opt.id;
          let bg = '#1c1c2e';
          let border = '#2d2d3f';
          if (selected !== null) {
            if (isCorrectOpt) { bg = '#1c2d1c'; border = '#38ef7d'; }
            else if (isSelected) { bg = '#2d1c1c'; border = '#ff4444'; }
          }
          return (
            <TouchableOpacity
              key={opt.id}
              style={[styles.option, { backgroundColor: bg, borderColor: border }]}
              onPress={() => handleSelect(opt.id)}
              activeOpacity={0.8}
              disabled={selected !== null}
            >
              <Text style={styles.optionText}>
                {isHanziToVi ? opt.vietnamese : opt.hanzi}
              </Text>
              {selected !== null && isCorrectOpt && <Text style={styles.optionIcon}>✓</Text>}
              {selected !== null && isSelected && !isCorrectOpt && <Text style={styles.optionIconWrong}>✗</Text>}
            </TouchableOpacity>
          );
        })}
      </View>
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
    height: 3, backgroundColor: '#1c1c2e', marginHorizontal: 24, borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: 3, backgroundColor: '#667eea', borderRadius: 2 },

  questionArea: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  questionLabel: { color: '#8e8e93', fontSize: 14, marginBottom: 20, textAlign: 'center' },
  hanziCard: {
    backgroundColor: '#1c1c2e', borderRadius: 24, padding: 32,
    alignItems: 'center', width: '100%',
  },
  hanziText: { fontSize: 80, fontWeight: 'bold', color: '#fff' },
  pinyinText: { fontSize: 20, color: '#667eea', marginTop: 8 },
  vietnameseText: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center' },

  options: { paddingHorizontal: 24, paddingBottom: 48, gap: 12 },
  option: {
    borderRadius: 14, paddingVertical: 16, paddingHorizontal: 20,
    borderWidth: 1.5, flexDirection: 'row', alignItems: 'center',
  },
  optionText: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '500' },
  optionIcon: { color: '#38ef7d', fontSize: 18, fontWeight: 'bold' },
  optionIconWrong: { color: '#ff4444', fontSize: 18, fontWeight: 'bold' },

  doneEmoji: { fontSize: 72, marginBottom: 16 },
  doneTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  doneScore: { fontSize: 16, color: '#8e8e93', marginBottom: 16 },
  donePctBox: { marginBottom: 40 },
  donePct: { fontSize: 56, fontWeight: 'bold' },
  primaryBtn: { width: '80%', borderRadius: 14, overflow: 'hidden', marginBottom: 16 },
  primaryBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  secondaryBtn: { paddingVertical: 12 },
  secondaryBtnText: { color: '#667eea', fontSize: 15, fontWeight: '600' },
});
