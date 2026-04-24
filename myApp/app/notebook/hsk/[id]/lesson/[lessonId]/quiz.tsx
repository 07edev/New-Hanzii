import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getHskLesson, getHskLessons, HskWord } from '@/data/hsk';
import { recordAnswer } from '@/services/srsService';
import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const GROQ_API_KEY = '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';
const TARGET_QUESTIONS = 20;  // tổng số câu cuối cùng (bao gồm fill_blank)

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

type QType = 'mc_hanzi_vi' | 'mc_vi_hanzi' | 'type_pinyin' | 'stroke' | 'fill_blank';

interface Question {
  type: QType;
  word: HskWord;
  options?: HskWord[];
  sentence?: string;   // cho fill_blank
  blank?: string;      // từ bị xóa
}

function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

function buildBaseQuestions(words: HskWord[], count: number = TARGET_QUESTIONS): Question[] {
  const pool: Question[] = [];
  const shuffled = shuffle(words);

  for (const word of shuffled) {
    const wrong = shuffle(words.filter(w => w.hanzi !== word.hanzi)).slice(0, 3);
    pool.push({ type: 'mc_hanzi_vi', word, options: shuffle([word, ...wrong]) });
    pool.push({ type: 'mc_vi_hanzi', word, options: shuffle([word, ...wrong]) });
    pool.push({ type: 'type_pinyin', word });
    pool.push({ type: 'stroke', word });
  }

  // Đủ 20 câu: lấy đa dạng từ pool
  const result: Question[] = [];
  const types: QType[] = ['mc_hanzi_vi', 'mc_vi_hanzi', 'type_pinyin', 'stroke'];
  let ti = 0;
  const byType: Record<QType, Question[]> = {
    mc_hanzi_vi: pool.filter(q => q.type === 'mc_hanzi_vi'),
    mc_vi_hanzi: pool.filter(q => q.type === 'mc_vi_hanzi'),
    type_pinyin: pool.filter(q => q.type === 'type_pinyin'),
    stroke: pool.filter(q => q.type === 'stroke'),
    fill_blank: [],
  };
  const used: Record<QType, number> = { mc_hanzi_vi: 0, mc_vi_hanzi: 0, type_pinyin: 0, stroke: 0, fill_blank: 0 };

  while (result.length < count) {
    const type = types[ti % types.length];
    const arr = byType[type];
    const idx = used[type] % arr.length;
    if (arr[idx]) result.push(arr[idx]);
    used[type]++;
    ti++;
  }
  return result;
}

async function genFillBlankQuestions(words: HskWord[], n: number): Promise<Question[]> {
  const sample = shuffle(words).slice(0, Math.min(n, words.length));
  const prompt = `Tạo ${sample.length} câu tiếng Trung ngắn (5-10 chữ), mỗi câu dùng đúng 1 từ sau đây. Trả về JSON array, mỗi phần tử: {"hanzi":"từ","sentence":"câu đầy đủ tiếng Trung"}. Từ: ${sample.map(w => w.hanzi).join(', ')}. Chỉ trả JSON, không giải thích.`;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
      body: JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }], max_tokens: 600, temperature: 0.7 }),
    });
    const data = await res.json();
    let raw = data.choices?.[0]?.message?.content ?? '';
    raw = raw.replace(/```json|```/g, '').trim();
    const arr: { hanzi: string; sentence: string }[] = JSON.parse(raw);
    return arr.map(item => {
      const word = words.find(w => w.hanzi === item.hanzi) ?? sample[0];
      const sentence = item.sentence.replace(word.hanzi, '___');
      return { type: 'fill_blank' as QType, word, sentence, blank: word.hanzi };
    });
  } catch { return []; }
}

export default function LessonQuizScreen() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const insets = useSafeAreaInsets();
  const lesson = getHskLesson(lessonId ?? '');
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);  // số câu sai
  const [answered, setAnswered] = useState<string | null>(null); // hanzi đã chọn
  const [typedAnswer, setTypedAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [strokeDone, setStrokeDone] = useState(false);
  const [strokeAllDone, setStrokeAllDone] = useState(false);
  const [doneModal, setDoneModal] = useState(false);
  const [perfect, setPerfect] = useState(false);
  const nextLesson = lesson ? getHskLessons(id ?? '').find(l => l.lesson === lesson.lesson + 1) : null;

  useEffect(() => {
    if (!lesson) return;
    (async () => {
      setLoading(true);
      const fills = await genFillBlankQuestions(lesson.words, 3);
      const base = buildBaseQuestions(lesson.words, TARGET_QUESTIONS - fills.length);
      // Chèn fill_blank vào các vị trí ngẫu nhiên trong base
      const all = [...base];
      fills.forEach(f => {
        const pos = Math.floor(Math.random() * (all.length + 1));
        all.splice(pos, 0, f);
      });
      setQuestions(all);
      setLoading(false);
    })();
  }, [lessonId]);

  const currentQ = questions[index];

  const advanceOrFinish = useCallback((isCorrect: boolean) => {
    const newWrong = isCorrect ? wrongCount : wrongCount + 1;
    if (!isCorrect) setWrongCount(newWrong);

    // Ghi nhận kết quả SRS cho từ hiện tại
    if (currentQ) recordAnswer(currentQ.word.hanzi, isCorrect);

    const delay = isCorrect ? 700 : 1200;

    if (index + 1 >= questions.length) {
      const isPerfect = newWrong === 0;
      setPerfect(isPerfect);
      const saveAndShow = async () => {
        if (isPerfect) {
          const key = `@hsk_done_${id}`;
          const val = await AsyncStorage.getItem(key);
          const set: string[] = val ? JSON.parse(val) : [];
          if (!set.includes(lessonId!)) {
            set.push(lessonId!);
            await AsyncStorage.setItem(key, JSON.stringify(set));
          }
        }
        setDoneModal(true);
      };
      setTimeout(() => { saveAndShow(); }, delay);
    } else {
      setTimeout(() => {
        setIndex(i => i + 1);
        setAnswered(null);
        setTypedAnswer('');
        setShowResult(false);
        setStrokeDone(false);
        setStrokeAllDone(false);
      }, delay);
    }
  }, [index, questions.length, wrongCount]);

  // MC select
  const handleMC = useCallback((hanzi: string) => {
    if (answered) return;
    setAnswered(hanzi);
    advanceOrFinish(hanzi === currentQ.word.hanzi);
  }, [answered, currentQ, advanceOrFinish]);

  // Pinyin submit
  const handlePinyin = () => {
    if (showResult) return;
    const normalized = typedAnswer.trim().toLowerCase().replace(/\s+/g, '');
    const correct = currentQ.word.pinyin.toLowerCase().replace(/\s+/g, '');
    // Chấp nhận cả có dấu và không dấu
    const isOk = normalized === correct || stripTones(normalized) === stripTones(correct);
    setShowResult(true);
    advanceOrFinish(isOk);
  };

  // Fill blank submit
  const handleFill = () => {
    if (showResult) return;
    const isOk = typedAnswer.trim() === currentQ.blank;
    setShowResult(true);
    advanceOrFinish(isOk);
  };

  // Stroke done
  const handleStrokeDone = () => {
    if (strokeDone) return;
    setStrokeDone(true);
    advanceOrFinish(true); // vẽ nét tính là đúng nếu hoàn thành
  };

  if (!lesson || loading) return (
    <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <ActivityIndicator color={colors[0]} size="large" />
      <Text style={{ color: '#8e8e93', marginTop: 12 }}>Đang tạo câu hỏi...</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <LinearGradient colors={[colors[0], colors[1]]} style={[s.header, { paddingTop: insets.top + 12 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Kiểm tra · Bài {lesson.lesson}</Text>
          <Text style={s.headerSub}>{currentQ ? getTypeLabel(currentQ.type) : ''}</Text>
        </View>
        <Text style={s.progress}>{index + 1}/{questions.length}</Text>
      </LinearGradient>

      {/* Progress bar */}
      <View style={s.progressBar}>
        <View style={[s.progressFill, { width: `${((index) / questions.length) * 100}%` as any, backgroundColor: colors[0] }]} />
      </View>

      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {currentQ && renderQuestion(currentQ, { answered, typedAnswer, setTypedAnswer, showResult, strokeDone, strokeAllDone, setStrokeAllDone, colors, handleMC, handlePinyin, handleFill, handleStrokeDone })}
      </ScrollView>

      {/* Done modal */}
      <Modal visible={doneModal} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <Text style={s.modalEmoji}>{perfect ? '🎉' : '📚'}</Text>
            {perfect ? (
              <>
                <Text style={s.modalTitle}>Hoàn thành xuất sắc!</Text>
                <Text style={s.modalSub}>Bạn đã hoàn thành tốt Bài {lesson.lesson}</Text>
                <Text style={[s.modalSub, { color: colors[0], fontWeight: '700', marginTop: 4 }]}>100% chính xác 🌟</Text>
              </>
            ) : (
              <>
                <Text style={s.modalTitle}>Chưa đạt 100%</Text>
                <Text style={s.modalSub}>Bạn trả lời sai {wrongCount} câu</Text>
                <Text style={s.modalSub}>Cần đạt 100% để hoàn thành bài!</Text>
              </>
            )}
            <View style={s.modalBtns}>
              {!perfect && (
                <TouchableOpacity style={s.modalBtnRetry} onPress={() => {
                  setDoneModal(false);
                  setIndex(0); setWrongCount(0); setAnswered(null);
                  setTypedAnswer(''); setShowResult(false); setStrokeDone(false);
                }}>
                  <Text style={s.modalBtnRetryText} numberOfLines={1} adjustsFontSizeToFit>Làm lại</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[s.modalBtnNext, { backgroundColor: colors[0] }]}
                onPress={() => {
                  setDoneModal(false);
                  if (perfect && nextLesson) router.replace(`/notebook/hsk/${id}/lesson/${nextLesson.id}` as any);
                  else router.back();
                }}
              >
                <Text style={s.modalBtnNextText} numberOfLines={1} adjustsFontSizeToFit>
                  {perfect && nextLesson ? `Học Bài ${lesson.lesson + 1} →` : 'Quay lại'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function getTypeLabel(type: QType): string {
  switch (type) {
    case 'mc_hanzi_vi': return 'Chọn nghĩa tiếng Việt';
    case 'mc_vi_hanzi': return 'Chọn chữ Hán đúng';
    case 'type_pinyin': return 'Gõ phiên âm Pinyin';
    case 'stroke': return 'Vẽ nét chữ';
    case 'fill_blank': return 'Điền vào chỗ trống';
  }
}

function stripTones(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, c => {
    const map: Record<string, string> = { 'ā':'a','á':'a','ǎ':'a','à':'a','ē':'e','é':'e','ě':'e','è':'e','ī':'i','í':'i','ǐ':'i','ì':'i','ō':'o','ó':'o','ǒ':'o','ò':'o','ū':'u','ú':'u','ǔ':'u','ù':'u','ǖ':'u','ǘ':'u','ǚ':'u','ǜ':'u' };
    return map[c] ?? c;
  });
}

interface RenderProps {
  answered: string | null;
  typedAnswer: string;
  setTypedAnswer: (v: string) => void;
  showResult: boolean;
  strokeDone: boolean;
  strokeAllDone: boolean;
  setStrokeAllDone: (v: boolean) => void;
  colors: readonly [string, string];
  handleMC: (h: string) => void;
  handlePinyin: () => void;
  handleFill: () => void;
  handleStrokeDone: () => void;
}

function renderQuestion(q: Question, p: RenderProps) {
  const { answered, typedAnswer, setTypedAnswer, showResult, strokeDone, strokeAllDone, setStrokeAllDone, colors, handleMC, handlePinyin, handleFill, handleStrokeDone } = p;

  if (q.type === 'mc_hanzi_vi' || q.type === 'mc_vi_hanzi') {
    return (
      <View>
        <View style={s.qCard}>
          {q.type === 'mc_hanzi_vi' ? (
            <>
              <Text style={s.qHanzi}>{q.word.hanzi}</Text>
              <Text style={s.qPinyin}>{q.word.pinyin}</Text>
              <Text style={s.qHint}>Chọn nghĩa đúng</Text>
            </>
          ) : (
            <>
              <Text style={s.qMeaning}>{q.word.vietnamese}</Text>
              <Text style={s.qHint}>Chọn chữ Hán đúng</Text>
            </>
          )}
        </View>
        <View style={s.options}>
          {q.options!.map((opt, i) => {
            const isC = !!answered && opt.hanzi === q.word.hanzi;
            const isW = answered === opt.hanzi && opt.hanzi !== q.word.hanzi;
            return (
              <TouchableOpacity key={i} style={[s.optBtn, isC && s.optCorrect, isW && s.optWrong]} onPress={() => handleMC(opt.hanzi)} activeOpacity={0.8}>
                <Text style={[s.optText, (isC || isW) && { color: '#fff' }]}>
                  {q.type === 'mc_hanzi_vi' ? opt.vietnamese : opt.hanzi}
                </Text>
                {q.type === 'mc_vi_hanzi' && (isC || isW) && <Text style={s.optPinyin}>{opt.pinyin}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  if (q.type === 'type_pinyin') {
    const normalized = typedAnswer.trim().toLowerCase().replace(/\s+/g, '');
    const correct = q.word.pinyin.toLowerCase().replace(/\s+/g, '');
    const isOk = showResult && (normalized === correct || stripTones(normalized) === stripTones(correct));
    return (
      <View>
        <View style={s.qCard}>
          <Text style={s.qHanzi}>{q.word.hanzi}</Text>
          <Text style={s.qMeaning}>{q.word.vietnamese}</Text>
          <Text style={s.qHint}>Gõ phiên âm Pinyin</Text>
        </View>
        <View style={s.inputRow}>
          <TextInput
            style={[s.textInput, showResult && (isOk ? s.inputOk : s.inputErr)]}
            placeholder="Nhập pinyin... (vd: nǐ hǎo)"
            placeholderTextColor="#555"
            value={typedAnswer}
            onChangeText={setTypedAnswer}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!showResult}
          />
          {!showResult && (
            <TouchableOpacity style={[s.submitBtn, { backgroundColor: colors[0] }]} onPress={handlePinyin}>
              <MaterialIcons name="check" size={22} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
        {showResult && (
          <View style={[s.resultBox, { borderColor: isOk ? '#11998e' : '#eb3349' }]}>
            <Text style={{ color: isOk ? '#11998e' : '#eb3349', fontSize: 15, fontWeight: '700' }}>
              {isOk ? '✓ Chính xác!' : `✗ Đáp án: ${q.word.pinyin}`}
            </Text>
          </View>
        )}
      </View>
    );
  }

  if (q.type === 'fill_blank') {
    const isOk = showResult && typedAnswer.trim() === q.blank;
    return (
      <View>
        <View style={s.qCard}>
          <Text style={s.qHint}>Điền chữ Hán vào chỗ trống</Text>
          <Text style={s.qSentence}>{q.sentence}</Text>
          <Text style={s.qMeaning}>{q.word.vietnamese}</Text>
        </View>
        <View style={s.inputRow}>
          <TextInput
            style={[s.textInput, showResult && (isOk ? s.inputOk : s.inputErr)]}
            placeholder="Nhập chữ Hán..."
            placeholderTextColor="#555"
            value={typedAnswer}
            onChangeText={setTypedAnswer}
            editable={!showResult}
          />
          {!showResult && (
            <TouchableOpacity style={[s.submitBtn, { backgroundColor: colors[0] }]} onPress={handleFill}>
              <MaterialIcons name="check" size={22} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
        {showResult && (
          <View style={[s.resultBox, { borderColor: isOk ? '#11998e' : '#eb3349' }]}>
            <Text style={{ color: isOk ? '#11998e' : '#eb3349', fontSize: 15, fontWeight: '700' }}>
              {isOk ? '✓ Chính xác!' : `✗ Đáp án: ${q.blank}`}
            </Text>
          </View>
        )}
      </View>
    );
  }

  if (q.type === 'stroke') {
    return (
      <View>
        <View style={s.qCard}>
          <Text style={s.qHint}>Bật "Viết tự do" rồi vẽ nét theo thứ tự</Text>
          <Text style={s.qMeaning}>{q.word.hanzi} — {q.word.vietnamese}</Text>
        </View>
        <StrokeOrderAnimation
          character={q.word.hanzi[0]}
          onAllStrokesDone={() => setStrokeAllDone(true)}
        />
        {strokeAllDone && !strokeDone && (
          <TouchableOpacity style={[s.strokeDoneBtn, { backgroundColor: colors[0] }]} onPress={handleStrokeDone}>
            <Text style={s.strokeDoneBtnText}>Đã viết xong ✓</Text>
          </TouchableOpacity>
        )}
        {!strokeAllDone && (
          <View style={s.strokeHint}>
            <MaterialIcons name="info-outline" size={16} color="#8e8e93" />
            <Text style={s.strokeHintText}>Bật "Viết tự do" và vẽ đủ các nét để tiếp tục</Text>
          </View>
        )}
      </View>
    );
  }

  return null;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  progress: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },

  progressBar: { height: 3, backgroundColor: '#1c1c2e' },
  progressFill: { height: 3, borderRadius: 2 },

  body: { padding: 20, paddingBottom: 40 },

  qCard: { backgroundColor: '#1c1c2e', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 20 },
  qHanzi: { fontSize: 64, fontWeight: '800', color: '#fff' },
  qPinyin: { fontSize: 20, color: '#8e8e93', marginTop: 6 },
  qMeaning: { fontSize: 20, fontWeight: '700', color: '#fff', textAlign: 'center', marginTop: 6 },
  qHint: { fontSize: 13, color: '#555', marginTop: 10 },
  qSentence: { fontSize: 26, fontWeight: '700', color: '#fff', textAlign: 'center', marginTop: 12, lineHeight: 36 },

  options: { gap: 12 },
  optBtn: { backgroundColor: '#1c1c2e', borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1.5, borderColor: '#2d2d3f' },
  optCorrect: { backgroundColor: '#11998e', borderColor: '#11998e' },
  optWrong: { backgroundColor: '#eb3349', borderColor: '#eb3349' },
  optText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  optPinyin: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  textInput: {
    flex: 1, backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 18, color: '#fff', borderWidth: 1.5, borderColor: '#2d2d3f',
  },
  inputOk: { borderColor: '#11998e' },
  inputErr: { borderColor: '#eb3349' },
  submitBtn: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },

  resultBox: {
    marginTop: 12, backgroundColor: '#1c1c2e', borderRadius: 12,
    padding: 14, alignItems: 'center', borderWidth: 1.5,
  },

  strokeDoneBtn: {
    marginTop: 16, paddingVertical: 14, borderRadius: 16, alignItems: 'center',
  },
  strokeDoneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  strokeHint: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 16, backgroundColor: '#1c1c2e', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  strokeHintText: { fontSize: 13, color: '#8e8e93', flex: 1 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalBox: {
    backgroundColor: '#1c1c2e', borderRadius: 24, padding: 28,
    alignItems: 'center', marginHorizontal: 24, width: '85%',
  },
  modalEmoji: { fontSize: 60, marginBottom: 12 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#fff', textAlign: 'center' },
  modalSub: { fontSize: 15, color: '#8e8e93', marginTop: 8, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' },
  modalBtnRetry: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#2d2d3f', alignItems: 'center' },
  modalBtnRetryText: { color: '#8e8e93', fontSize: 15, fontWeight: '600' },
  modalBtnNext: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 16, alignItems: 'center' },
  modalBtnNextText: { color: '#fff', fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
