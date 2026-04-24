import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity, Text, View,
  Modal, ActivityIndicator, FlatList, Platform, Alert,
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { ThemedText } from '@/components/themed-text';
import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation';
import { chineseAPI } from '@/services/chineseAPI';
import { Character } from '@/types/character';
import { settingsService, AppSettings } from '@/services/settingsService';
import { deckService, Deck } from '@/services/deckService';
import { api } from '@/services/apiClient';
import { useAuth } from '@/context/AuthContext';

function showAlert(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function CharacterDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isLoggedIn } = useAuth();
  const [character, setCharacter] = useState<Character | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  // Deck modal state
  const [deckModal, setDeckModal] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loadingDecks, setLoadingDecks] = useState(false);
  const [addingDeckId, setAddingDeckId] = useState<string | null>(null);
  const [backendWordId, setBackendWordId] = useState<string | null>(null);
  const [isWriting, setIsWriting] = useState(false);

  useEffect(() => {
    settingsService.load().then(setSettings);
    // Thử tìm local trước (id số hoặc hanzi)
    let foundChar = chineseAPI.getAllCharacters().find(c => c.id === id);
    if (!foundChar) foundChar = chineseAPI.getAllCharacters().find(c => c.character === id);
    if (foundChar) { setCharacter(foundChar); return; }
    // Không có local → fetch từ backend (wordId dạng cuid)
    api.get<any>(`/api/dictionary/word/${id}`).then(res => {
      if (res.success && res.data) {
        const w = res.data;
        setCharacter({
          id: w.id,
          character: w.hanzi,
          pinyin: w.pinyin,
          vietnamese: w.vietnamese,
          example: w.examples?.[0]
            ? `${w.examples[0].chinese}  ${w.examples[0].vietnamese}`
            : undefined,
        } as any);
      }
    });
  }, [id]);

  useEffect(() => {
    if (character && settings?.autoPlaySound) {
      const timer = setTimeout(() => {
        Speech.stop();
        setIsSpeaking(true);
        Speech.speak(character.character, {
          language: 'zh-CN', rate: settings?.speechRate || 0.8,
          onDone: () => setIsSpeaking(false),
          onStopped: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [character, settings]);

  useFocusEffect(useCallback(() => {
    return () => { Speech.stop(); setIsSpeaking(false); };
  }, []));

  const handleSpeak = () => {
    if (!character) return;
    Speech.stop();
    setIsSpeaking(true);
    Speech.speak(character.character, {
      language: 'zh-CN', rate: settings?.speechRate || 0.8,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const openDeckModal = async () => {
    if (!isLoggedIn) {
      showAlert('Chưa đăng nhập', 'Đăng nhập để lưu từ vào sổ tay');
      return;
    }
    if (!character) return;
    setDeckModal(true);
    setLoadingDecks(true);

    // Tìm wordId backend theo hanzi
    const searchRes = await api.get<any>(
      `/api/dictionary/search?q=${encodeURIComponent(character.character)}&limit=5`
    );
    const words: any[] = searchRes.success ? searchRes.data?.words || [] : [];
    const match = words.find(w => w.hanzi === character.character);
    setBackendWordId(match?.id || null);

    // Load danh sách deck
    const userDecks = await deckService.getDecks();
    setDecks(userDecks);
    setLoadingDecks(false);
  };

  const handleAddToDeck = async (deckId: string) => {
    if (!backendWordId) {
      showAlert('Không tìm thấy', 'Từ này chưa có trong cơ sở dữ liệu backend');
      return;
    }
    setAddingDeckId(deckId);
    const ok = await deckService.addWord(deckId, backendWordId);
    setAddingDeckId(null);
    if (ok) {
      setDeckModal(false);
      showAlert('✅ Đã thêm', `"${character?.character}" đã được thêm vào sổ tay`);
    } else {
      showAlert('Lỗi', 'Không thể thêm từ (có thể đã tồn tại trong sổ tay này)');
    }
  };

  if (!character) {
    return (
      <View style={styles.container}>
        <ThemedText style={styles.errorText}>Không tìm thấy chữ Hán</ThemedText>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.container} scrollEnabled={!isWriting}>
        <View style={styles.content}>

          {/* Nav bar */}
          <View style={styles.navBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.speakBtn, isSpeaking && styles.speakBtnActive]}
              onPress={handleSpeak}
              activeOpacity={0.8}
            >
              <Text style={styles.speakBtnText}>{isSpeaking ? '▐▐' : '▶'}</Text>
            </TouchableOpacity>
          </View>

          {/* Chữ Hán lớn */}
          <View style={styles.heroCard}>
            <Text style={styles.heroChar}>{character.character}</Text>
            <Text style={styles.heroPinyin}>{character.pinyin}</Text>
          </View>

          {/* Nghĩa */}
          <View style={styles.meaningCard}>
            <Text style={styles.sectionLabel}>Nghĩa</Text>
            <Text style={styles.meaningText}>{character.vietnamese}</Text>
          </View>

          {/* Hướng dẫn viết */}
          <StrokeOrderAnimation character={character.character} onQuizModeChange={setIsWriting} />

          {/* Ví dụ */}
          {character.example && (
            <View style={styles.exampleCard}>
              <Text style={styles.sectionLabel}>Ví dụ</Text>
              <Text style={styles.exampleText}>{character.example}</Text>
            </View>
          )}

          {/* Thêm vào sổ tay */}
          <TouchableOpacity style={styles.addDeckBtn} onPress={openDeckModal} activeOpacity={0.85}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.addDeckGrad}>
              <Text style={styles.addDeckText}>Thêm vào sổ tay</Text>
            </LinearGradient>
          </TouchableOpacity>

        </View>
      </ScrollView>

      {/* Modal chọn sổ tay */}
      <Modal visible={deckModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn sổ tay</Text>
              <TouchableOpacity onPress={() => setDeckModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {loadingDecks ? (
              <ActivityIndicator color="#667eea" style={{ marginVertical: 32 }} />
            ) : decks.length === 0 ? (
              <View style={styles.emptyDecks}>
                <Text style={styles.emptyDecksText}>Chưa có sổ tay nào</Text>
                <TouchableOpacity onPress={() => { setDeckModal(false); router.push('/(tabs)/notebook' as any); }}>
                  <Text style={styles.emptyDecksAction}>+ Tạo sổ tay mới</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={decks}
                keyExtractor={d => d.id}
                style={{ maxHeight: 360 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.deckItem}
                    onPress={() => handleAddToDeck(item.id)}
                    disabled={addingDeckId === item.id}
                  >
                    <View style={styles.deckItemLeft}>
                      <Text style={styles.deckItemIcon}>📒</Text>
                      <View>
                        <Text style={styles.deckItemName}>{item.name}</Text>
                        <Text style={styles.deckItemCount}>{item._count?.words ?? 0} từ</Text>
                      </View>
                    </View>
                    {addingDeckId === item.id
                      ? <ActivityIndicator color="#667eea" size="small" />
                      : <Text style={styles.deckItemAdd}>+</Text>
                    }
                  </TouchableOpacity>
                )}
              />
            )}

            {!loadingDecks && decks.length > 0 && (
              <TouchableOpacity
                style={styles.createNewBtn}
                onPress={() => { setDeckModal(false); router.push('/(tabs)/notebook' as any); }}
              >
                <Text style={styles.createNewText}>+ Tạo sổ tay mới</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  content: { paddingHorizontal: 20, paddingBottom: 40, backgroundColor: '#0d1117' },

  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 56, paddingBottom: 16,
  },
  backBtn: { padding: 4 },
  backIcon: { fontSize: 38, color: '#fff', lineHeight: 42 },
  speakBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#1c1c2e', justifyContent: 'center', alignItems: 'center',
  },
  speakBtnActive: { backgroundColor: '#667eea' },
  speakBtnText: { fontSize: 14, color: '#fff', fontWeight: '700' },

  heroCard: {
    alignItems: 'center', paddingVertical: 36,
    backgroundColor: '#1c1c2e', borderRadius: 20, marginBottom: 12,
  },
  heroChar: { fontSize: 96, fontWeight: '700', color: '#fff', lineHeight: 110 },
  heroPinyin: { fontSize: 22, color: '#667eea', fontWeight: '600', marginTop: 4 },

  meaningCard: {
    backgroundColor: '#1c1c2e', borderRadius: 16,
    padding: 18, marginBottom: 12,
  },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: '#555', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
  meaningText: { fontSize: 22, fontWeight: '600', color: '#fff' },

  exampleCard: {
    backgroundColor: '#1c1c2e', borderRadius: 16,
    padding: 18, marginBottom: 12,
  },
  exampleText: { fontSize: 16, lineHeight: 26, color: '#ccc' },

  addDeckBtn: { borderRadius: 14, overflow: 'hidden', marginTop: 8, marginBottom: 8 },
  addDeckGrad: { paddingVertical: 16, alignItems: 'center' },
  addDeckText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },

  errorText: { fontSize: 18, textAlign: 'center', marginTop: 100, color: '#8e8e93' },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#1c1c2e', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  modalClose: { fontSize: 20, color: '#8e8e93', padding: 4 },

  deckItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#2d2d3f',
  },
  deckItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deckItemIcon: { fontSize: 24 },
  deckItemName: { fontSize: 16, fontWeight: '600', color: '#fff' },
  deckItemCount: { fontSize: 12, color: '#8e8e93', marginTop: 2 },
  deckItemAdd: { fontSize: 28, color: '#667eea', fontWeight: 'bold' },

  emptyDecks: { alignItems: 'center', paddingVertical: 32 },
  emptyDecksText: { color: '#8e8e93', fontSize: 15, marginBottom: 12 },
  emptyDecksAction: { color: '#667eea', fontSize: 15, fontWeight: '600' },

  createNewBtn: {
    marginTop: 16, paddingVertical: 14, alignItems: 'center',
    borderWidth: 1, borderColor: '#3a3a4f', borderRadius: 12,
  },
  createNewText: { color: '#667eea', fontSize: 15, fontWeight: '600' },
});
