import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Platform, Animated,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { deckService, DeckWord } from '@/services/deckService';

const GROQ_API_KEY = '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';

// Gọi Groq Whisper để transcribe audio
async function transcribeAudio(uri: string): Promise<string | null> {
  try {
    const formData = new FormData();
    formData.append('file', {
      uri,
      name: 'recording.m4a',
      type: 'audio/m4a',
    } as any);
    formData.append('model', 'whisper-large-v3');
    formData.append('language', 'zh');
    formData.append('response_format', 'json');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
      body: formData,
    });
    if (!res.ok) {
      console.error('Whisper error:', await res.text());
      return null;
    }
    const data = await res.json();
    return data.text?.trim() ?? null;
  } catch (e) {
    console.error('transcribeAudio error:', e);
    return null;
  }
}

// Tính điểm dựa trên so sánh transcript với hanzi gốc
function scoreTranscript(transcript: string, hanzi: string): number {
  const t = transcript.replace(/\s/g, '').toLowerCase();
  const h = hanzi.replace(/\s/g, '').toLowerCase();
  if (t === h) return 100;
  // Đếm ký tự đúng
  let matched = 0;
  for (const ch of h) {
    if (t.includes(ch)) matched++;
  }
  return Math.round((matched / h.length) * 100);
}

function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? '#38ef7d' : score >= 50 ? '#ffd700' : '#ff6b6b';
  const label = score >= 80 ? 'Xuất sắc!' : score >= 60 ? 'Tốt!' : score >= 40 ? 'Cần cải thiện' : 'Thử lại nhé';
  return (
    <View style={scoreStyles.wrap}>
      <View style={[scoreStyles.ring, { borderColor: color }]}>
        <Text style={[scoreStyles.score, { color }]}>{score}</Text>
        <Text style={scoreStyles.max}>/100</Text>
      </View>
      <Text style={[scoreStyles.label, { color }]}>{label}</Text>
    </View>
  );
}

const scoreStyles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 20 },
  ring: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 5, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1c1c2e',
  },
  score: { fontSize: 40, fontWeight: 'bold' },
  max: { fontSize: 14, color: '#8e8e93', marginTop: -4 },
  label: { fontSize: 18, fontWeight: '700', marginTop: 12 },
});

type State = 'idle' | 'recording' | 'processing' | 'result';

export default function DeckPronunciationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [words, setWords] = useState<DeckWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [wordIndex, setWordIndex] = useState(0);
  const [state, setState] = useState<State>('idle');
  const [score, setScore] = useState<number | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Audio.requestPermissionsAsync().then(({ granted }) => setPermissionGranted(granted));
    deckService.getDeckWords(id).then(w => {
      setWords(w);
      setLoading(false);
    });
    return () => { Speech.stop(); stopRecording(); };
  }, [id]);

  // Pulse animation khi đang ghi âm
  useEffect(() => {
    if (state === 'recording') {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulseLoop.current.start();
    } else {
      pulseLoop.current?.stop();
      pulseAnim.setValue(1);
    }
  }, [state]);

  const startRecording = async () => {
    if (!permissionGranted) {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) return;
      setPermissionGranted(true);
    }
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setState('recording');
    } catch (e) {
      console.error('startRecording error:', e);
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    try {
      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      return uri;
    } catch (e) {
      console.error('stopRecording error:', e);
      return null;
    }
  };

  const handleStopAndScore = async () => {
    setState('processing');
    const uri = await stopRecording();
    if (!uri) { setState('idle'); return; }

    const text = await transcribeAudio(uri);
    const currentHanzi = words[wordIndex].word.hanzi;

    if (text) {
      const s = scoreTranscript(text, currentHanzi);
      setTranscript(text);
      setScore(s);
    } else {
      setTranscript(null);
      setScore(0);
    }
    setState('result');
  };

  const goNext = () => {
    setScore(null);
    setTranscript(null);
    setState('idle');
    setWordIndex(i => Math.min(i + 1, words.length - 1));
  };

  const goPrev = () => {
    setScore(null);
    setTranscript(null);
    setState('idle');
    setWordIndex(i => Math.max(i - 1, 0));
  };

  const retry = () => {
    setScore(null);
    setTranscript(null);
    setState('idle');
  };

  const playExample = () => {
    Speech.stop();
    Speech.speak(words[wordIndex].word.hanzi, { language: 'zh-CN', rate: 0.7 });
  };

  if (loading) return (
    <View style={[s.container, { justifyContent: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <ActivityIndicator color="#667eea" size="large" />
    </View>
  );

  if (words.length === 0) return (
    <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />
      <Text style={{ color: '#fff', fontSize: 16 }}>Sổ tay chưa có từ nào</Text>
      <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
        <Text style={{ color: '#667eea' }}>Quay lại</Text>
      </TouchableOpacity>
    </View>
  );

  const current = words[wordIndex].word;

  return (
    <View style={s.container}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => { Speech.stop(); router.back(); }}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Luyện phát âm</Text>
        <Text style={s.progress}>{wordIndex + 1}/{words.length}</Text>
      </View>

      {/* Progress bar */}
      <View style={s.progressBar}>
        <View style={[s.progressFill, { width: `${((wordIndex + 1) / words.length) * 100}%` }]} />
      </View>

      {/* Word card */}
      <View style={s.wordCard}>
        <Text style={s.hanzi}>{current.hanzi}</Text>
        <Text style={s.pinyin}>{current.pinyin}</Text>
        <Text style={s.vietnamese}>{current.vietnamese}</Text>

        {/* Nghe mẫu */}
        <TouchableOpacity style={s.listenBtn} onPress={playExample}>
          <Text style={s.listenBtnText}>🔊 Nghe mẫu</Text>
        </TouchableOpacity>
      </View>

      {/* Main area */}
      <View style={s.mainArea}>
        {state === 'idle' && (
          <>
            <Text style={s.instruction}>Nhấn và giữ để ghi âm</Text>
            <TouchableOpacity
              style={s.recordBtn}
              onPressIn={startRecording}
              onPressOut={handleStopAndScore}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#667eea', '#764ba2']} style={s.recordBtnGrad}>
                <Text style={s.recordIcon}>🎤</Text>
                <Text style={s.recordBtnText}>Giữ để nói</Text>
              </LinearGradient>
            </TouchableOpacity>
          </>
        )}

        {state === 'recording' && (
          <>
            <Text style={[s.instruction, { color: '#ff6b6b' }]}>Đang ghi âm... thả để dừng</Text>
            <Animated.View style={[s.recordBtn, { transform: [{ scale: pulseAnim }] }]}>
              <TouchableOpacity
                style={{ flex: 1 }}
                onPressOut={handleStopAndScore}
                activeOpacity={1}
              >
                <LinearGradient colors={['#ff4444', '#cc0000']} style={s.recordBtnGrad}>
                  <Text style={s.recordIcon}>⏹</Text>
                  <Text style={s.recordBtnText}>Đang ghi...</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </>
        )}

        {state === 'processing' && (
          <>
            <ActivityIndicator color="#667eea" size="large" style={{ marginBottom: 16 }} />
            <Text style={s.instruction}>Đang phân tích phát âm...</Text>
          </>
        )}

        {state === 'result' && score !== null && (
          <View style={s.resultArea}>
            <ScoreRing score={score} />

            {transcript && (
              <View style={s.transcriptBox}>
                <Text style={s.transcriptLabel}>Bạn đã nói:</Text>
                <Text style={s.transcriptText}>{transcript || '(không nhận được âm thanh)'}</Text>
                <Text style={s.transcriptLabel}>Đáp án đúng:</Text>
                <Text style={[s.transcriptText, { color: '#667eea' }]}>{current.hanzi}</Text>
              </View>
            )}

            <View style={s.resultBtns}>
              <TouchableOpacity style={s.retryBtn} onPress={retry}>
                <Text style={s.retryBtnText}>🔄 Thử lại</Text>
              </TouchableOpacity>
              {wordIndex < words.length - 1 && (
                <TouchableOpacity style={s.nextBtn} onPress={goNext}>
                  <LinearGradient colors={['#667eea', '#764ba2']} style={s.nextBtnGrad}>
                    <Text style={s.nextBtnText}>Từ tiếp ›</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Bottom nav */}
      {state !== 'recording' && state !== 'processing' && (
        <View style={s.nav}>
          <TouchableOpacity
            style={[s.navBtn, wordIndex === 0 && { opacity: 0.3 }]}
            onPress={goPrev} disabled={wordIndex === 0}
          >
            <Text style={s.navBtnText}>‹ Trước</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.navBtn, wordIndex === words.length - 1 && { opacity: 0.3 }]}
            onPress={goNext} disabled={wordIndex === words.length - 1}
          >
            <Text style={s.navBtnText}>Tiếp ›</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 60, paddingHorizontal: 24, paddingBottom: 12,
  },
  backIcon: { fontSize: 36, color: '#fff' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  progress: { fontSize: 15, color: '#8e8e93', fontWeight: '600' },
  progressBar: {
    height: 3, backgroundColor: '#1c1c2e', marginHorizontal: 24, borderRadius: 2, overflow: 'hidden',
  },
  progressFill: { height: 3, backgroundColor: '#667eea', borderRadius: 2 },

  wordCard: {
    marginHorizontal: 24, marginTop: 20, backgroundColor: '#1c1c2e',
    borderRadius: 20, padding: 24, alignItems: 'center',
  },
  hanzi: { fontSize: 72, fontWeight: 'bold', color: '#fff' },
  pinyin: { fontSize: 20, color: '#667eea', marginTop: 6 },
  vietnamese: { fontSize: 15, color: '#8e8e93', marginTop: 4 },
  listenBtn: {
    marginTop: 14, backgroundColor: '#2d2d3f', borderRadius: 20,
    paddingHorizontal: 20, paddingVertical: 8,
  },
  listenBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  mainArea: {
    flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  instruction: { color: '#8e8e93', fontSize: 15, marginBottom: 28, textAlign: 'center' },

  recordBtn: { width: 140, height: 140, borderRadius: 70, overflow: 'hidden' },
  recordBtnGrad: { flex: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 70 },
  recordIcon: { fontSize: 40, marginBottom: 6 },
  recordBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  resultArea: { width: '100%', alignItems: 'center' },
  transcriptBox: {
    backgroundColor: '#1c1c2e', borderRadius: 16, padding: 16,
    width: '100%', marginBottom: 20,
  },
  transcriptLabel: { color: '#8e8e93', fontSize: 12, marginBottom: 4 },
  transcriptText: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  resultBtns: { flexDirection: 'row', gap: 12 },
  retryBtn: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 20, borderWidth: 1, borderColor: '#3a3a4f',
  },
  retryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  nextBtn: { borderRadius: 14, overflow: 'hidden' },
  nextBtnGrad: { paddingVertical: 14, paddingHorizontal: 24 },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  nav: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingBottom: 48,
  },
  navBtn: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 24,
  },
  navBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
