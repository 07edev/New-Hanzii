import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Alert, Platform, ActivityIndicator, FlatList, Modal, TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { deckService, DeckWord } from '@/services/deckService';
import { api } from '@/services/apiClient';

function showAlert(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [deckName, setDeckName] = useState('');
  const [words, setWords] = useState<DeckWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => { loadDeck(); }, [id]);

  const loadDeck = async () => {
    setLoading(true);
    const res = await api.get<any>(`/api/decks/${id}`);
    if (res.success && res.data) {
      setDeckName(res.data.name);
      setWords(res.data.words || []);
    }
    setLoading(false);
  };

  const handleSearch = async (q: string) => {
    setSearchQ(q);
    if (!q.trim()) { setSearchResults([]); return; }
    setSearching(true);
    const res = await api.get<any>(`/api/dictionary/search?q=${encodeURIComponent(q)}&limit=20`);
    setSearchResults(res.success ? res.data?.words || [] : []);
    setSearching(false);
  };

  const handleAddWord = async (wordId: string) => {
    const ok = await deckService.addWord(id, wordId);
    if (ok) {
      loadDeck();
      showAlert('✅', 'Đã thêm từ vào sổ tay');
    } else {
      showAlert('Lỗi', 'Không thể thêm từ');
    }
  };

  const handleRemoveWord = (word: DeckWord) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Xóa "${word.word.hanzi}" khỏi sổ tay?`)) {
        deckService.removeWord(id, word.wordId).then(() => loadDeck());
      }
    } else {
      Alert.alert('Xóa từ', `Xóa "${word.word.hanzi}" khỏi sổ tay?`, [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => deckService.removeWord(id, word.wordId).then(() => loadDeck()) },
      ]);
    }
  };

  const speak = (hanzi: string) => {
    Speech.stop();
    Speech.speak(hanzi, { language: 'zh-CN', rate: 0.8 });
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.deckName}>{deckName}</Text>
          <Text style={styles.wordCount}>{words.length} từ</Text>
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => words.length > 0
            ? router.push(`/notebook/${id}/flashcard` as any)
            : showAlert('Thông báo', 'Thêm từ vào sổ tay trước')
          }
        >
          <Text style={styles.actionIcon}>🃏</Text>
          <Text style={styles.actionText}>Flashcard</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => words.length >= 2
            ? router.push(`/notebook/${id}/quiz` as any)
            : showAlert('Thông báo', 'Cần ít nhất 2 từ để ôn tập')
          }
        >
          <Text style={styles.actionIcon}>📝</Text>
          <Text style={styles.actionText}>Ôn tập</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => words.length > 0
            ? router.push(`/notebook/${id}/writing` as any)
            : showAlert('Thông báo', 'Thêm từ vào sổ tay trước')
          }
        >
          <Text style={styles.actionIcon}>✏️</Text>
          <Text style={styles.actionText}>Tập viết</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => words.length >= 2
            ? router.push(`/notebook/${id}/pronunciation` as any)
            : showAlert('Thông báo', 'Cần ít nhất 2 từ để luyện phát âm')
          }
        >
          <Text style={styles.actionIcon}>🎤</Text>
          <Text style={styles.actionText}>Phát âm</Text>
        </TouchableOpacity>
      </View>

      {/* Thêm từ button */}
      <TouchableOpacity style={styles.addWordBtn} onPress={() => setAddModal(true)}>
        <Text style={styles.addWordText}>+ Thêm từ</Text>
      </TouchableOpacity>

      {/* Danh sách từ */}
      {loading ? (
        <ActivityIndicator color="#667eea" style={{ marginTop: 40 }} />
      ) : words.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Chưa có từ nào trong sổ tay</Text>
          <TouchableOpacity onPress={() => setAddModal(true)}>
            <Text style={styles.emptyAction}>+ Thêm từ ngay</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={words}
          keyExtractor={w => w.id}
          contentContainerStyle={styles.wordList}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={styles.wordCard}
              onPress={() => router.push(`/character/${item.wordId}` as any)}
              onLongPress={() => handleRemoveWord(item)}
              activeOpacity={0.8}
            >
              <Text style={styles.wordIndex}>{index + 1}.</Text>
              <View style={styles.wordInfo}>
                <Text style={styles.wordHanzi}>{item.word.hanzi}</Text>
                <Text style={styles.wordPinyin}>{item.word.pinyin}</Text>
                <Text style={styles.wordVietnamese}>{item.word.vietnamese}</Text>
              </View>
              <TouchableOpacity onPress={() => speak(item.word.hanzi)}>
                <Text style={styles.speakIcon}>🔊</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Modal thêm từ */}
      <Modal visible={addModal} transparent animationType="slide">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Thêm từ vào sổ tay</Text>
              <TouchableOpacity onPress={() => { setAddModal(false); setSearchQ(''); setSearchResults([]); }}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Tra cứu từ vựng..."
              placeholderTextColor="#555"
              value={searchQ}
              onChangeText={handleSearch}
              autoFocus
            />
            {searching && <ActivityIndicator color="#667eea" style={{ marginTop: 8 }} />}
            <FlatList
              data={searchResults}
              keyExtractor={w => w.id}
              style={{ maxHeight: 300 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.searchResultItem}
                  onPress={() => handleAddWord(item.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultHanzi}>{item.hanzi}</Text>
                    <Text style={styles.resultPinyin}>{item.pinyin}</Text>
                    <Text style={styles.resultVi}>{item.vietnamese}</Text>
                  </View>
                  <Text style={styles.resultAdd}>+</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                searchQ.trim() && !searching
                  ? <Text style={styles.noResult}>Không tìm thấy từ</Text>
                  : null
              }
            />
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16,
  },
  backBtn: { marginRight: 12 },
  backIcon: { fontSize: 36, color: '#fff', lineHeight: 40 },
  deckName: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  wordCount: { fontSize: 13, color: '#8e8e93', marginTop: 2 },

  actions: {
    flexDirection: 'row', paddingHorizontal: 20,
    gap: 10, marginBottom: 16,
  },
  actionBtn: {
    flex: 1, backgroundColor: '#1c1c2e',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  actionIcon: { fontSize: 22, marginBottom: 4 },
  actionText: { fontSize: 11, color: '#8e8e93' },

  addWordBtn: {
    marginHorizontal: 20, marginBottom: 16,
    backgroundColor: '#1c1c2e', borderRadius: 12,
    paddingVertical: 12, alignItems: 'center',
    borderWidth: 1, borderColor: '#3a3a4f',
  },
  addWordText: { color: '#667eea', fontSize: 15, fontWeight: '600' },

  wordList: { paddingHorizontal: 20, gap: 10, paddingBottom: 40 },
  wordCard: {
    backgroundColor: '#1c1c2e', borderRadius: 14,
    padding: 16, flexDirection: 'row', alignItems: 'center',
  },
  wordIndex: { color: '#667eea', fontSize: 14, fontWeight: '700', width: 28 },
  wordInfo: { flex: 1 },
  wordHanzi: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  wordPinyin: { fontSize: 13, color: '#667eea', marginTop: 2 },
  wordVietnamese: { fontSize: 13, color: '#8e8e93', marginTop: 2 },
  speakIcon: { fontSize: 20, paddingLeft: 8 },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { color: '#8e8e93', fontSize: 15, marginBottom: 12 },
  emptyAction: { color: '#667eea', fontSize: 15, fontWeight: '600' },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#1c1c2e', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  modalClose: { fontSize: 20, color: '#8e8e93', padding: 4 },
  searchInput: {
    backgroundColor: '#2d2d3f', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 16, color: '#fff', marginBottom: 8,
  },
  searchResultItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2d2d3f',
  },
  resultHanzi: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  resultPinyin: { fontSize: 12, color: '#667eea', marginTop: 2 },
  resultVi: { fontSize: 12, color: '#8e8e93', marginTop: 1 },
  resultAdd: { fontSize: 24, color: '#667eea', paddingLeft: 12 },
  noResult: { color: '#555', textAlign: 'center', paddingVertical: 20 },
});
