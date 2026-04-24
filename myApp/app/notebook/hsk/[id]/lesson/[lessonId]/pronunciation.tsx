import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getHskLesson, HskWord } from '@/data/hsk';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const GROQ_API_KEY = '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';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

async function transcribe(uri: string): Promise<string | null> {
  try {
    const form = new FormData();
    form.append('file', { uri, name: 'rec.m4a', type: 'audio/m4a' } as any);
    form.append('model', 'whisper-large-v3');
    form.append('language', 'zh');
    form.append('response_format', 'json');
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
      body: form,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.text?.trim() ?? null;
  } catch { return null; }
}

function score(transcript: string, hanzi: string): number {
  const t = transcript.replace(/\s/g, '');
  const h = hanzi.replace(/\s/g, '');
  if (t === h) return 100;
  let matched = 0;
  for (const ch of t) { if (h.includes(ch)) matched++; }
  return Math.round((matched / Math.max(h.length, 1)) * 100);
}

export default function LessonPronunciationScreen() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const lesson = getHskLesson(lessonId ?? '');
  const [wordIndex, setWordIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<{ text: string; score: number } | null>(null);
  const recRef = useRef<Audio.Recording | null>(null);
  const waveAnim = useRef(new Animated.Value(1)).current;
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);

  useEffect(() => {
    if (recording) {
      Animated.loop(Animated.sequence([
        Animated.timing(waveAnim, { toValue: 1.3, duration: 400, useNativeDriver: true }),
        Animated.timing(waveAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ])).start();
    } else { waveAnim.stopAnimation(); waveAnim.setValue(1); }
  }, [recording]);

  if (!lesson) return null;
  const current = lesson.words[wordIndex];

  const startRecording = async () => {
    try {
      if (recRef.current) { try { await recRef.current.stopAndUnloadAsync(); } catch { } recRef.current = null; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recRef.current = rec; setRecording(true); setResult(null); setStatus('Đang ghi âm...');
    } catch { setStatus('Không thể ghi âm'); }
  };

  const stopRecording = async () => {
    setRecording(false);
    const rec = recRef.current;
    if (!rec) return;
    setStatus('Đang nhận dạng...');
    await rec.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    const uri = rec.getURI(); recRef.current = null;
    if (!uri) { setStatus('Lỗi ghi âm'); return; }
    const text = await transcribe(uri);
    if (!text) { setStatus('Không nhận ra. Thử lại?'); return; }
    const s = score(text, current.hanzi);
    setResult({ text, score: s }); setStatus('');
  };

  const next = async () => {
    if (wordIndex + 1 >= lesson.words.length) {
      const key = `@hsk_done_${id}`;
      const val = await AsyncStorage.getItem(key);
      const set: string[] = val ? JSON.parse(val) : [];
      if (!set.includes(lessonId!)) { set.push(lessonId!); await AsyncStorage.setItem(key, JSON.stringify(set)); }
      router.back();
    } else {
      setWordIndex(i => i + 1); setResult(null); setStatus('');
    }
  };

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={s.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Phát âm · Bài {lesson.lesson}</Text>
        <Text style={s.progress}>{wordIndex + 1}/{lesson.words.length}</Text>
      </LinearGradient>
      <View style={s.body}>
        <View style={s.wordCard}>
          <Text style={s.hanzi}>{current.hanzi}</Text>
          <Text style={s.pinyin}>{current.pinyin}</Text>
          <Text style={s.meaning}>{current.vietnamese}</Text>
          <TouchableOpacity style={s.listenBtn} onPress={() => { Speech.stop(); Speech.speak(current.hanzi, { language: 'zh-CN' }); }}>
            <MaterialIcons name="volume-up" size={20} color={colors[0]} />
            <Text style={[s.listenBtnText, { color: colors[0] }]}>Nghe mẫu</Text>
          </TouchableOpacity>
        </View>
        {result && (
          <View style={[s.resultCard, { borderColor: result.score >= 70 ? '#11998e' : '#eb3349' }]}>
            <Text style={s.resultLabel}>Bạn nói: "{result.text}"</Text>
            <Text style={[s.resultScore, { color: result.score >= 70 ? '#11998e' : '#eb3349' }]}>
              {result.score >= 70 ? '✓ ' : '✗ '}{result.score}%
            </Text>
          </View>
        )}
        {status ? <Text style={s.status}>{status}</Text> : null}
        <Animated.View style={{ transform: [{ scale: recording ? waveAnim : 1 }], alignSelf: 'center', marginTop: 20 }}>
          <TouchableOpacity style={[s.micBtn, { backgroundColor: recording ? '#eb3349' : colors[0] }]} onPress={recording ? stopRecording : startRecording}>
            <MaterialIcons name={recording ? 'stop' : 'mic'} size={36} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
        <Text style={s.micHint}>{recording ? 'Nhấn để dừng' : 'Nhấn để đọc'}</Text>
        {result && (
          <TouchableOpacity style={[s.nextBtn, { backgroundColor: colors[0] }]} onPress={next}>
            <Text style={s.nextBtnText}>{wordIndex + 1 >= lesson.words.length ? 'Hoàn thành' : 'Từ tiếp theo'}</Text>
            <MaterialIcons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        )}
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
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 24, alignItems: 'center' },
  wordCard: { backgroundColor: '#1c1c2e', borderRadius: 20, padding: 28, alignItems: 'center', width: '100%', marginBottom: 16 },
  hanzi: { fontSize: 64, fontWeight: '800', color: '#fff' },
  pinyin: { fontSize: 20, color: '#8e8e93', marginTop: 6 },
  meaning: { fontSize: 16, color: '#c8c8d4', marginTop: 6 },
  listenBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, backgroundColor: '#2d2d3f', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  listenBtnText: { fontSize: 14, fontWeight: '600' },
  resultCard: { width: '100%', backgroundColor: '#1c1c2e', borderRadius: 14, padding: 14, borderWidth: 1.5, alignItems: 'center', marginBottom: 8 },
  resultLabel: { fontSize: 14, color: '#c8c8d4' },
  resultScore: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  status: { fontSize: 14, color: '#8e8e93', marginBottom: 8 },
  micBtn: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  micHint: { fontSize: 13, color: '#555', marginTop: 10, marginBottom: 20 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 20, marginTop: 8 },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
