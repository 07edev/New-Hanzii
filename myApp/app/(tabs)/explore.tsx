import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Text, View, ActivityIndicator, Modal, Platform,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Audio } from 'expo-av';
import { Character } from '@/types/character';
import { chineseAPI } from '@/services/chineseAPI';
import { searchHistoryService, SearchHistoryItem } from '@/services/searchHistoryService';
import { statisticsService } from '@/services/statisticsService';

const GROQ_API_KEY = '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';

const HOT_KEYWORDS = [
  { word: '传统', count: 963 },
  { word: '香', count: 729 },
  { word: '敬礼', count: 825 },
  { word: '祖先', count: 788 },
  { word: '纪念', count: 830 },
  { word: '你好', count: 701 },
  { word: '谢谢', count: 654 },
  { word: '爱', count: 612 },
  { word: '学习', count: 589 },
  { word: '中国', count: 541 },
];

const SEARCH_TABS = ['Từ vựng', 'Hán tự', 'Ngữ pháp', 'Mẫu câu', 'Truyện'];

const HSK_LEVELS = ['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7-9'];

type LangMode = 'cn' | 'vi';

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Character[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [langMode, setLangMode] = useState<LangMode>('vi');
  const [activeTab, setActiveTab] = useState(0);
  const [voiceModal, setVoiceModal] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('');
  const recordingRef = useRef<Audio.Recording | null>(null);
  const webRecRef = useRef<any>(null);

  const safeStartRecording = async () => {
    // Dọn sạch recording cũ nếu còn
    if (recordingRef.current) {
      try { await recordingRef.current.stopAndUnloadAsync(); } catch { /* ignore */ }
      recordingRef.current = null;
    }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    recordingRef.current = recording;
    setVoiceListening(true);
    setVoiceStatus('');
  };

  const openVoiceModal = async () => {
    setVoiceTranscript('');
    setVoiceStatus('');
    setVoiceModal(true);
    if (Platform.OS === 'web') {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) { setVoiceStatus('Trình duyệt không hỗ trợ giọng nói'); return; }
      const rec = new SR();
      rec.lang = langMode === 'cn' ? 'zh-CN' : 'vi-VN';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onstart = () => setVoiceListening(true);
      rec.onend = () => setVoiceListening(false);
      rec.onresult = (e: any) => {
        const text = Array.from(e.results as any[]).map((r: any) => r[0].transcript).join('');
        if (text) setVoiceTranscript(text);
      };
      rec.onerror = () => setVoiceListening(false);
      rec.start();
      webRecRef.current = rec;
    } else {
      try {
        const { granted } = await Audio.requestPermissionsAsync();
        if (!granted) {
          setVoiceStatus('Cần quyền micro. Vào Cài đặt để cấp phép.');
          return;
        }
        await safeStartRecording();
      } catch (e: any) {
        setVoiceStatus('Lỗi: ' + (e?.message ?? 'Không thể ghi âm'));
        setVoiceListening(false);
      }
    }
  };

  const stopAndTranscribe = async () => {
    if (Platform.OS === 'web') {
      if (webRecRef.current) { webRecRef.current.stop(); webRecRef.current = null; }
      setVoiceListening(false);
      return;
    }
    setVoiceListening(false);
    const rec = recordingRef.current;
    if (!rec) return;
    try {
      setVoiceStatus('Đang nhận dạng...');
      await rec.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = rec.getURI();
      recordingRef.current = null;
      if (!uri) { setVoiceStatus('Không lấy được file ghi âm'); return; }
      // React Native FormData cần truyền object {uri, name, type} trực tiếp
      const form = new FormData();
      form.append('file', { uri, name: 'audio.m4a', type: 'audio/m4a' } as any);
      form.append('model', 'whisper-large-v3');
      form.append('language', langMode === 'cn' ? 'zh' : 'vi');
      form.append('response_format', 'json');
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'multipart/form-data',
        },
        body: form,
      });
      const data = await res.json();
      const text = data.text?.trim() ?? '';
      if (text) {
        setVoiceTranscript(text);
        setVoiceStatus('');
      } else {
        setVoiceStatus('Không nhận ra giọng nói. Thử lại?');
      }
    } catch (e: any) {
      setVoiceStatus('Lỗi nhận dạng: ' + (e?.message ?? ''));
    }
  };

  const closeVoiceModal = () => {
    if (recordingRef.current) {
      recordingRef.current.stopAndUnloadAsync().catch(() => {});
      recordingRef.current = null;
    }
    if (webRecRef.current) { webRecRef.current.stop(); webRecRef.current = null; }
    setVoiceListening(false);
    setVoiceModal(false);
    if (voiceTranscript.trim()) setSearchQuery(voiceTranscript.trim());
  };

  const toggleVoiceListening = async () => {
    if (voiceListening) {
      await stopAndTranscribe();
    } else {
      // Bắt đầu lại
      setVoiceTranscript('');
      setVoiceStatus('');
      if (Platform.OS !== 'web') {
        try {
          await safeStartRecording();
        } catch (e: any) {
          setVoiceStatus('Lỗi: ' + (e?.message ?? ''));
        }
      }
    }
  };

  useFocusEffect(useCallback(() => {
    searchHistoryService.getHistory().then(setSearchHistory);
  }, []));

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;
    setIsSearching(true);
    setHasSearched(true);
    try {
      const results = await chineseAPI.searchCharacter(query);
      setSearchResults(results);
      if (results.length > 0) {
        await searchHistoryService.addToHistory(query);
        searchHistoryService.getHistory().then(setSearchHistory);
        await statisticsService.recordSearch(results[0]?.id);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchQuery.trim()) handleSearch(searchQuery);
      else { setSearchResults([]); setHasSearched(false); }
    }, 400);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const deleteHistory = async (query: string) => {
    await searchHistoryService.removeFromHistory(query);
    searchHistoryService.getHistory().then(setSearchHistory);
  };

  const clearHistory = async () => {
    await searchHistoryService.clearHistory();
    setSearchHistory([]);
  };

  const isSearching_ = searchQuery.trim().length > 0;
  const displayedHistory = showAllHistory ? searchHistory : searchHistory.slice(0, 3);

  const SearchBar = (
    <View>
      <View style={s.searchBarWrap}>
        <View style={s.searchRow}>
          <MaterialIcons name="search" size={22} color="#555" style={{ marginLeft: 14, marginRight: 8 }} />
          <TextInput
            style={s.searchInput}
            placeholder={langMode === 'vi' ? 'Nhập tiếng Việt' : '输入汉字或拼音'}
            placeholderTextColor="#555"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => handleSearch(searchQuery)}
          />
          {isSearching && <ActivityIndicator size="small" color="#667eea" style={{ marginRight: 8 }} />}
          {searchQuery.length > 0 && !isSearching && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={s.clearBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialIcons name="cancel" size={18} color="#555" />
            </TouchableOpacity>
          )}
          <View style={s.langToggle}>
            <TouchableOpacity
              style={[s.langToggleBtn, langMode === 'cn' && s.langToggleBtnActive]}
              onPress={() => setLangMode('cn')}
            >
              <Text style={[s.langToggleText, langMode === 'cn' && s.langToggleTextActive]}>cn</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.langToggleBtn, langMode === 'vi' && s.langToggleBtnActive]}
              onPress={() => setLangMode('vi')}
            >
              <Text style={[s.langToggleText, langMode === 'vi' && s.langToggleTextActive]}>vi</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={s.actionRow}>
          <TouchableOpacity style={s.actionBtn}>
            <MaterialIcons name="photo-camera" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={openVoiceModal}>
            <MaterialIcons name="mic" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn}>
            <MaterialIcons name="edit" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn}>
            <MaterialIcons name="extension" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
      {/* Tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabBar}>
        {SEARCH_TABS.map((tab, i) => (
          <TouchableOpacity
            key={tab}
            style={[s.tabItem, activeTab === i && s.tabItemActive]}
            onPress={() => setActiveTab(i)}
          >
            <Text style={[s.tabText, activeTab === i && s.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={s.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {SearchBar}

        {isSearching_ ? (
          searchResults.length === 0 && hasSearched && !isSearching ? (
            <View style={s.emptyBox}>
              <Text style={s.emptyText}>Không tìm thấy kết quả cho "{searchQuery}"</Text>
            </View>
          ) : (
            <View style={{ padding: 16 }}>
              {searchResults.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={s.resultCard}
                  onPress={() => router.push(`/character/${encodeURIComponent(item.character)}`)}
                  activeOpacity={0.75}
                >
                  <Text style={s.resultHanzi}>{item.character}</Text>
                  <View style={s.resultInfo}>
                    <Text style={s.resultPinyin}>{item.pinyin}</Text>
                    <Text style={s.resultMeaning} numberOfLines={1}>{item.vietnamese}</Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color="#3a3a5a" />
                </TouchableOpacity>
              ))}
            </View>
          )
        ) : (
          <>
            {searchHistory.length > 0 && (
              <View style={s.section}>
                <View style={s.sectionHeader}>
                  <Text style={s.sectionTitle}>Tra cứu gần đây</Text>
                  <TouchableOpacity onPress={clearHistory}>
                    <Text style={s.sectionAction}>Xóa tất cả</Text>
                  </TouchableOpacity>
                </View>
                <View style={s.card}>
                  {displayedHistory.map((item, idx) => (
                    <View key={item.timestamp}>
                      <TouchableOpacity
                        style={s.historyRow}
                        onPress={() => setSearchQuery(item.query)}
                        activeOpacity={0.7}
                      >
                        <MaterialIcons name="search" size={16} color="#555" style={{ marginRight: 12 }} />
                        <Text style={s.historyQuery}>{item.query}</Text>
                        <TouchableOpacity onPress={() => deleteHistory(item.query)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <MaterialIcons name="close" size={16} color="#555" />
                        </TouchableOpacity>
                      </TouchableOpacity>
                      {idx < displayedHistory.length - 1 && <View style={s.divider} />}
                    </View>
                  ))}
                  {searchHistory.length > 3 && (
                    <>
                      <View style={s.divider} />
                      <TouchableOpacity style={s.showMoreBtn} onPress={() => setShowAllHistory(v => !v)}>
                        <Text style={s.showMoreText}>
                          {showAllHistory ? 'Thu gọn ▲' : `Xem thêm (${searchHistory.length - 3}) ▼`}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            )}

            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>🔥 Từ khoá <Text style={{ color: '#ff6b35' }}>Hot</Text></Text>
              </View>
              <View style={s.card}>
                {HOT_KEYWORDS.map((kw, idx) => (
                  <View key={kw.word}>
                    <TouchableOpacity
                      style={s.hotRow}
                      onPress={() => setSearchQuery(kw.word)}
                      activeOpacity={0.7}
                    >
                      <Text style={[s.hotRank, idx < 3 && s.hotRankTop]}>{idx + 1}</Text>
                      <Text style={s.hotWord}>{kw.word}</Text>
                      <Text style={s.hotCount}>{kw.count}</Text>
                    </TouchableOpacity>
                    {idx < HOT_KEYWORDS.length - 1 && <View style={s.divider} />}
                  </View>
                ))}
              </View>
            </View>

            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>Từ vựng HSK</Text>
              </View>
              <View style={s.hskGrid}>
                {HSK_LEVELS.map(level => (
                  <TouchableOpacity
                    key={level}
                    style={s.hskChip}
                    onPress={() => setSearchQuery(level)}
                    activeOpacity={0.75}
                  >
                    <Text style={s.hskChipText}>{level}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Voice search modal */}
      <Modal visible={voiceModal} transparent animationType="slide" onRequestClose={closeVoiceModal}>
        <View style={s.voiceOverlay}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={closeVoiceModal} />
          <View style={s.voiceSheet}>
            <View style={s.voiceHandle} />
            <Text style={s.voiceHint}>
              {voiceTranscript
                ? voiceTranscript
                : voiceStatus
                  ? voiceStatus
                  : voiceListening
                    ? 'Hanzii đang nghe...'
                    : 'Bạn nói đi, Hanzii đang nghe nè...'}
            </Text>
            {voiceListening && (
              <View style={s.waveRow}>
                {[14, 22, 32, 22, 14, 26, 36, 26, 14, 20, 30, 20, 14].map((h, i) => (
                  <View key={i} style={[s.waveBar, { height: h }]} />
                ))}
              </View>
            )}
            <TouchableOpacity
              style={[s.voiceMicBtn, voiceListening && s.voiceMicBtnActive]}
              onPress={toggleVoiceListening}
              activeOpacity={0.8}
            >
              <MaterialIcons name={voiceListening ? 'pause' : 'mic'} size={40} color="#fff" />
            </TouchableOpacity>
            {voiceTranscript ? (
              <TouchableOpacity style={s.voiceSearchBtn} onPress={closeVoiceModal}>
                <Text style={s.voiceSearchBtnText}>Tìm kiếm</Text>
              </TouchableOpacity>
            ) : (
              <Text style={s.voiceLangHint}>
                {langMode === 'cn' ? 'Tiếng Trung' : 'Tiếng Việt'}
              </Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },

  searchBarWrap: {
    backgroundColor: '#1c1c2e', borderRadius: 18,
    marginHorizontal: 16, marginTop: 60, marginBottom: 0,
    paddingBottom: 12,
  },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', height: 52,
  },
  searchInput: { flex: 1, fontSize: 16, color: '#fff', height: '100%' },
  clearBtn: { marginRight: 8 },

  langToggle: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2d2d3f', borderRadius: 20,
    marginRight: 12, padding: 2,
  },
  langToggleBtn: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 18,
  },
  langToggleBtnActive: { backgroundColor: '#667eea' },
  langToggleText: { fontSize: 13, fontWeight: '600', color: '#666' },
  langToggleTextActive: { color: '#fff' },

  actionRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingHorizontal: 12, paddingTop: 4,
  },
  actionBtn: {
    flex: 1, marginHorizontal: 4,
    backgroundColor: '#2d2d3f', borderRadius: 14,
    paddingVertical: 11, alignItems: 'center',
  },

  section: { paddingHorizontal: 16, marginBottom: 20 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  sectionAction: { fontSize: 13, color: '#ff3b30' },

  card: { backgroundColor: '#1c1c2e', borderRadius: 16, overflow: 'hidden' },

  historyRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  historyIcon: { fontSize: 16, marginRight: 12, color: '#555' },
  historyQuery: { flex: 1, fontSize: 15, color: '#fff' },
  historyDelete: { fontSize: 14, color: '#555' },

  divider: { height: 1, backgroundColor: '#2d2d3f', marginHorizontal: 16 },

  showMoreBtn: { paddingVertical: 12, alignItems: 'center' },
  showMoreText: { color: '#667eea', fontSize: 14, fontWeight: '600' },

  hotRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  hotRank: { width: 28, fontSize: 15, fontWeight: '700', color: '#555' },
  hotRankTop: { color: '#ff6b35' },
  hotWord: { flex: 1, fontSize: 17, color: '#fff', fontWeight: '500' },
  hotCount: { fontSize: 13, color: '#3a3a5a', fontWeight: '600' },

  tabBar: {
    flexDirection: 'row', paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: '#1c1c2e',
  },
  tabItem: { marginRight: 24, paddingVertical: 10 },
  tabItemActive: { borderBottomWidth: 2, borderBottomColor: '#fff' },
  tabText: { fontSize: 15, color: '#555', fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '700' },

  hskGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
  },
  hskChip: {
    backgroundColor: '#1c1c2e', borderRadius: 24,
    paddingHorizontal: 20, paddingVertical: 10,
    borderWidth: 1, borderColor: '#2d2d3f',
  },
  hskChipText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  resultCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1c1c2e', borderRadius: 14,
    padding: 14, marginBottom: 10,
  },
  resultHanzi: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginRight: 14, minWidth: 36 },
  resultInfo: { flex: 1 },
  resultPinyin: { fontSize: 15, fontWeight: '600', color: '#667eea', marginBottom: 3 },
  resultMeaning: { fontSize: 13, color: '#8e8e93' },
  resultArrow: { fontSize: 22, color: '#3a3a5a', marginLeft: 8 },

  emptyBox: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#555', fontSize: 15, textAlign: 'center' },

  voiceOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
  },
  voiceSheet: {
    backgroundColor: '#111', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingTop: 12, paddingBottom: 48, paddingHorizontal: 24, alignItems: 'center', minHeight: 280,
  },
  voiceHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', marginBottom: 32,
  },
  voiceHint: {
    fontSize: 20, color: '#fff', fontWeight: '500', textAlign: 'center', marginBottom: 40,
  },
  voiceMicBtn: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#2d2d4f', justifyContent: 'center', alignItems: 'center', marginBottom: 28,
  },
  voiceMicBtnActive: {
    backgroundColor: '#667eea',
  },
  voiceSearchBtn: {
    backgroundColor: '#667eea', borderRadius: 14,
    paddingHorizontal: 28, paddingVertical: 12,
  },
  voiceSearchBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  voiceLangHint: { color: '#555', fontSize: 14 },

  waveRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 4, marginBottom: 32, height: 40,
  },
  waveBar: {
    width: 4, borderRadius: 2, backgroundColor: '#667eea',
  },
});
