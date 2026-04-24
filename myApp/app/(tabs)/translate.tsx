import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageCropper } from '@/components/ImageCropper';

const GROQ_API_KEY = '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';

type LangPair = { from: string; to: string; fromLabel: string; toLabel: string };

const PAIRS: LangPair[] = [
  { from: 'zh', to: 'vi', fromLabel: 'Trung (Giản thể)', toLabel: 'Việt' },
  { from: 'vi', to: 'zh', fromLabel: 'Việt', toLabel: 'Trung' },
  { from: 'zh', to: 'en', fromLabel: 'Trung', toLabel: 'Anh' },
  { from: 'en', to: 'zh', fromLabel: 'Anh', toLabel: 'Trung' },
];

interface TranslateResult {
  translation: string;
  pinyin?: string;
  explanation?: string;
}

async function translateWithGroq(text: string, pair: LangPair): Promise<TranslateResult> {
  const isToVietnamese = pair.to === 'vi';
  const isToChinese = pair.to === 'zh';

  const systemPrompt = isToChinese
    ? `You are a Chinese translation expert. Translate ALL input text into Simplified Chinese characters.
IMPORTANT: Always respond with a single JSON object (never an array), even if input has multiple words/lines.
The "translation" field must contain ONLY Chinese characters (汉字), NOT pinyin. Keep line breaks if input has multiple lines.
The "pinyin" field contains the pinyin romanization of your Chinese translation.
Respond ONLY with valid JSON, no extra text:
{"translation": "汉字翻译", "pinyin": "hàn zì fān yì", "explanation": "brief note if any special word"}`
    : isToVietnamese
    ? `You are a Chinese-Vietnamese translation expert. Translate ALL input text into natural Vietnamese.
IMPORTANT: Always respond with a single JSON object (never an array), even if input has multiple words/lines.
The "translation" field must contain the Vietnamese translation. Keep line breaks if input has multiple lines.
The "pinyin" field contains the pinyin of the original Chinese text.
Respond ONLY with valid JSON, no extra text:
{"translation": "bản dịch tiếng Việt", "pinyin": "phiên âm của văn bản gốc", "explanation": "giải thích từ quan trọng nếu câu ngắn, để trống nếu câu dài"}`
    : `You are a translation expert. Translate ALL input text to English naturally.
IMPORTANT: Always respond with a single JSON object (never an array), even if input has multiple words/lines.
Respond ONLY with valid JSON, no extra text:
{"translation": "English translation", "pinyin": "", "explanation": "brief note if needed"}`;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      temperature: 0.3,
      max_tokens: 600,
    }),
  });

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content ?? '';
  // Try object first
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try { return JSON.parse(objMatch[0]); } catch { /* fall through */ }
  }
  // Handle array response — join translations
  const arrMatch = raw.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try {
      const arr: TranslateResult[] = JSON.parse(arrMatch[0]);
      if (Array.isArray(arr) && arr.length > 0) {
        return {
          translation: arr.map(x => x.translation).filter(Boolean).join('\n'),
          pinyin: arr.map(x => x.pinyin).filter(Boolean).join('  '),
          explanation: arr.map(x => x.explanation).filter(Boolean).join('; '),
        };
      }
    } catch { /* fall through */ }
  }
  return { translation: raw.trim() };
}

async function ocrWithGroq(base64: string): Promise<string> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'meta-llama/llama-4-scout-17b-16e-instruct',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract ALL text from this image exactly as it appears. Return only the raw text, no explanation, no formatting.',
            },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${base64}` },
            },
          ],
        },
      ],
      max_tokens: 1000,
    }),
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}

interface CropSource {
  uri: string;
  width: number;
  height: number;
}

export default function TranslateScreen() {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<TranslateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [pairIdx, setPairIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [cropSource, setCropSource] = useState<CropSource | null>(null);
  const inputRef = useRef<TextInput>(null);

  const pair = PAIRS[pairIdx];

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const r = await translateWithGroq(inputText.trim(), pair);
      setResult(r);
    } catch {
      setResult({ translation: 'Lỗi kết nối. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    // Swap pair và đưa kết quả dịch vào input
    const newIdx = pairIdx === 0 ? 1 : pairIdx === 1 ? 0 : pairIdx;
    setPairIdx(newIdx);
    if (result?.translation) {
      setInputText(result.translation);
      setResult(null);
    }
  };

  const handleCopy = async () => {
    if (!result?.translation) return;
    try {
      // Web: dùng navigator.clipboard, native: fallback hiển thị đã copy
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(result.translation);
      }
    } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setInputText('');
    setResult(null);
  };

  const runOcr = async (base64: string) => {
    setOcrLoading(true);
    setResult(null);
    setInputText('');
    try {
      const text = await ocrWithGroq(base64);
      setInputText(text || 'Không nhận ra chữ trong ảnh.');
    } catch {
      setInputText('Lỗi OCR. Vui lòng thử lại.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status !== 'granted') {
        setInputText('Cần quyền truy cập camera. Vào Cài đặt để cấp phép.');
        return;
      }
      const picked = await ImagePicker.launchCameraAsync({
        quality: 0.8, mediaTypes: ['images'],
      });
      if (picked.canceled) return;
      const asset = picked.assets?.[0];
      if (!asset) return;
      setCropSource({ uri: asset.uri, width: asset.width, height: asset.height });
    } catch {
      setOcrLoading(false);
    }
  };

  const handleGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        setInputText('Cần quyền truy cập thư viện ảnh. Vào Cài đặt để cấp phép.');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        quality: 0.8, mediaTypes: ['images'],
      });
      if (picked.canceled) return;
      const asset = picked.assets?.[0];
      if (!asset) return;
      setCropSource({ uri: asset.uri, width: asset.width, height: asset.height });
    } catch {
      setOcrLoading(false);
    }
  };

  return (
    <View style={s.container}>
      {cropSource && (
        <ImageCropper
          imageUri={cropSource.uri}
          imageWidth={cropSource.width}
          imageHeight={cropSource.height}
          onCancel={() => setCropSource(null)}
          onCrop={async (b64) => {
            setCropSource(null);
            await runOcr(b64);
          }}
        />
      )}
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Dịch văn bản</Text>
          <View style={s.headerActions}>
            <TouchableOpacity style={s.ocrBtn} onPress={handleCamera} activeOpacity={0.8} disabled={ocrLoading}>
              {ocrLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.ocrBtnText}>📷 Chụp</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity style={[s.ocrBtn, s.ocrBtnSecondary]} onPress={handleGallery} activeOpacity={0.8} disabled={ocrLoading}>
              <Text style={s.ocrBtnTextSecondary}>🖼 Thư viện</Text>
            </TouchableOpacity>
          </View>
          {ocrLoading && <Text style={s.ocrHint}>Đang quét chữ trong ảnh...</Text>}
        </View>

        {/* Input box */}
        <View style={s.inputCard}>
          <View style={s.langRow}>
            <Text style={s.langLabel}>{pair.fromLabel}</Text>
            {inputText.length > 0 && (
              <TouchableOpacity onPress={handleClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={s.clearBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TextInput
            ref={inputRef}
            style={s.textInput}
            placeholder="Nhập văn bản cần dịch..."
            placeholderTextColor="#444"
            value={inputText}
            onChangeText={setInputText}
            multiline
            textAlignVertical="top"
            autoCapitalize="none"
          />
          <View style={s.inputFooter}>
            <Text style={s.charCount}>{inputText.length}</Text>
            <TouchableOpacity
              style={[s.translateBtn, !inputText.trim() && s.translateBtnDisabled]}
              onPress={handleTranslate}
              disabled={!inputText.trim() || loading}
              activeOpacity={0.8}
            >
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.translateBtnText}>Dịch</Text>
              }
            </TouchableOpacity>
          </View>
        </View>

        {/* Lang swap bar */}
        <View style={s.swapBar}>
          <View style={s.swapLangBox}>
            <Text style={s.swapLangText}>{pair.fromLabel}</Text>
          </View>
          <TouchableOpacity style={s.swapBtn} onPress={handleSwap} activeOpacity={0.7}>
            <Text style={s.swapIcon}>⇌</Text>
          </TouchableOpacity>
          <View style={s.swapLangBox}>
            <Text style={s.swapLangText}>{pair.toLabel}</Text>
          </View>
        </View>

        {/* Result */}
        {(loading || result) && (
          <View style={s.resultCard}>
            <View style={s.resultHeader}>
              <Text style={s.resultLangLabel}>{pair.toLabel}</Text>
              {result && (
                <TouchableOpacity onPress={handleCopy} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={s.copyBtn}>{copied ? '✓ Đã sao chép' : 'Sao chép'}</Text>
                </TouchableOpacity>
              )}
            </View>

            {loading ? (
              <View style={s.loadingBox}>
                <ActivityIndicator color="#667eea" size="large" />
                <Text style={s.loadingText}>Đang dịch...</Text>
              </View>
            ) : result ? (
              <>
                <Text style={s.resultText} selectable>{result.translation}</Text>
                {result.pinyin ? (
                  <View style={s.pinyinBox}>
                    <Text style={s.pinyinLabel}>PHIÊN ÂM</Text>
                    <Text style={s.pinyinText} selectable>{result.pinyin}</Text>
                  </View>
                ) : null}
                {result.explanation ? (
                  <View style={s.explanationBox}>
                    <Text style={s.explanationLabel}>GHI CHÚ</Text>
                    <Text style={s.explanationText}>{result.explanation}</Text>
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        )}

        {/* Lang options */}
        {!result && !loading && (
          <View style={s.pairList}>
            <Text style={s.pairListTitle}>Ngôn ngữ</Text>
            {PAIRS.map((p, i) => (
              <TouchableOpacity
                key={i}
                style={[s.pairItem, pairIdx === i && s.pairItemActive]}
                onPress={() => { setPairIdx(i); setResult(null); }}
                activeOpacity={0.7}
              >
                <Text style={[s.pairItemText, pairIdx === i && s.pairItemTextActive]}>
                  {p.fromLabel}  →  {p.toLabel}
                </Text>
                {pairIdx === i && <Text style={s.pairCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },

  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 12 },
  headerActions: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  ocrBtn: {
    flex: 1, backgroundColor: '#667eea', borderRadius: 12,
    paddingVertical: 11, alignItems: 'center',
  },
  ocrBtnSecondary: { backgroundColor: '#1c1c2e', borderWidth: 1, borderColor: '#2d2d3f' },
  ocrBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  ocrBtnTextSecondary: { color: '#8e8e93', fontSize: 14, fontWeight: '600' },
  ocrHint: { fontSize: 13, color: '#667eea', textAlign: 'center', marginTop: 4 },

  inputCard: {
    backgroundColor: '#1c1c2e', borderRadius: 18,
    marginHorizontal: 16, marginBottom: 12, padding: 16,
  },
  langRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12,
  },
  langLabel: { fontSize: 13, fontWeight: '600', color: '#667eea' },
  clearBtn: { fontSize: 16, color: '#555' },
  textInput: {
    color: '#fff', fontSize: 18, minHeight: 120,
    lineHeight: 28, fontWeight: '400',
  },
  inputFooter: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#2d2d3f',
  },
  charCount: { fontSize: 12, color: '#3a3a5a' },
  translateBtn: {
    backgroundColor: '#667eea', borderRadius: 12,
    paddingHorizontal: 24, paddingVertical: 10, minWidth: 80, alignItems: 'center',
  },
  translateBtnDisabled: { opacity: 0.4 },
  translateBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  swapBar: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 12,
    backgroundColor: '#1c1c2e', borderRadius: 14, padding: 4,
  },
  swapLangBox: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  swapLangText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  swapBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#2d2d3f', justifyContent: 'center', alignItems: 'center',
  },
  swapIcon: { fontSize: 18, color: '#667eea' },

  resultCard: {
    backgroundColor: '#1c1c2e', borderRadius: 18,
    marginHorizontal: 16, marginBottom: 12, padding: 16,
  },
  resultHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 14,
  },
  resultLangLabel: { fontSize: 13, fontWeight: '600', color: '#667eea' },
  copyBtn: { fontSize: 13, color: '#8e8e93' },
  loadingBox: { alignItems: 'center', paddingVertical: 28, gap: 12 },
  loadingText: { color: '#8e8e93', fontSize: 14 },
  resultText: { fontSize: 20, color: '#fff', lineHeight: 30, fontWeight: '500' },

  pinyinBox: {
    marginTop: 14, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: '#2d2d3f',
  },
  pinyinLabel: { fontSize: 10, fontWeight: '700', color: '#555', letterSpacing: 1.2, marginBottom: 6 },
  pinyinText: { fontSize: 15, color: '#667eea', lineHeight: 22 },

  explanationBox: {
    marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#2d2d3f',
  },
  explanationLabel: { fontSize: 10, fontWeight: '700', color: '#555', letterSpacing: 1.2, marginBottom: 6 },
  explanationText: { fontSize: 14, color: '#8e8e93', lineHeight: 22 },

  pairList: { marginHorizontal: 16, marginTop: 8 },
  pairListTitle: { fontSize: 12, fontWeight: '700', color: '#555', letterSpacing: 1, marginBottom: 10 },
  pairItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1c1c2e', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, marginBottom: 8,
  },
  pairItemActive: { borderWidth: 1, borderColor: '#667eea' },
  pairItemText: { fontSize: 15, color: '#8e8e93' },
  pairItemTextActive: { color: '#fff', fontWeight: '600' },
  pairCheck: { color: '#667eea', fontSize: 16, fontWeight: '700' },
});
