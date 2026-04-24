import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Alert, Platform, ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSrsStats } from '@/services/srsService';
import { useAuth } from '@/context/AuthContext';
import { deckService, Deck } from '@/services/deckService';
import { HSK_DATA, HSK_LESSONS } from '@/data/hsk';

function showAlert(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

const SRS_LABELS = ['1', '2', '3', '4', 'Nhớ sâu'];

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
  hsk5: ['#f2994a', '#f2c94c'],
  hsk6: ['#eb3349', '#f45c43'],
};

const HSK_DECKS = HSK_DATA.map(deck => ({
  id: deck.id,
  name: deck.name,
  count: deck.words.length,
  color: HSK_COLORS[deck.id] ?? (['#667eea', '#764ba2'] as const),
  isNew: deck.id === 'hsk2',
}));

export default function NotebookScreen() {
  const { isLoggedIn } = useAuth();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'notebook' | 'ai'>('notebook');
  const [hskProgress, setHskProgress] = useState<Record<string, number>>({});
  const [srsCounts, setSrsCounts] = useState([0, 0, 0, 0, 0]);
  const [srsDue, setSrsDue] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (isLoggedIn) loadDecks();
      loadHskProgress();
      getSrsStats().then(({ counts, due }) => {
        setSrsCounts(counts);
        setSrsDue(due);
      });
    }, [isLoggedIn])
  );

  const loadHskProgress = async () => {
    const result: Record<string, number> = {};
    for (const hsk of HSK_DECKS) {
      const lessons = HSK_LESSONS[hsk.id] ?? [];
      if (lessons.length === 0) { result[hsk.id] = 0; continue; }
      const val = await AsyncStorage.getItem(`@hsk_done_${hsk.id}`);
      const done: string[] = val ? JSON.parse(val) : [];
      result[hsk.id] = Math.round((done.length / lessons.length) * 100);
    }
    setHskProgress(result);
  };

  const loadDecks = async () => {
    setLoading(true);
    const data = await deckService.getDecks();
    setDecks(data);
    setLoading(false);
  };

  const handleCreateDeck = async () => {
    if (!newDeckName.trim()) return;
    setCreating(true);
    const deck = await deckService.createDeck(newDeckName.trim());
    setCreating(false);
    if (deck) {
      setModalVisible(false);
      setNewDeckName('');
      loadDecks();
    } else {
      showAlert('Lỗi', 'Không thể tạo sổ tay');
    }
  };

  const handleDeleteDeck = (deck: Deck) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Xóa sổ tay "${deck.name}"?`)) {
        deckService.deleteDeck(deck.id).then(() => loadDecks());
      }
    } else {
      Alert.alert('Xóa sổ tay', `Xóa "${deck.name}"?`, [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => deckService.deleteDeck(deck.id).then(() => loadDecks()) },
      ]);
    }
  };

  const srsMax = Math.max(...srsCounts, 1);

  return (
    <View style={s.container}>
      <LinearGradient colors={['#0d1117', '#0d1117']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={s.header}>
        <View style={s.tabRow}>
          <TouchableOpacity
            style={[s.tabBtn, activeTab === 'notebook' && s.tabBtnActive]}
            onPress={() => setActiveTab('notebook')}
          >
            <Text style={[s.tabBtnText, activeTab === 'notebook' && s.tabBtnTextActive]}>Sổ tay</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.tabBtn, activeTab === 'ai' && s.tabBtnActive]}
            onPress={() => setActiveTab('ai')}
          >
            <Text style={[s.tabBtnText, activeTab === 'ai' && s.tabBtnTextActive]}>Bài học AI ✨</Text>
          </TouchableOpacity>
        </View>
        <View style={s.headerRight}>
          <TouchableOpacity style={s.iconBtn}>
            <MaterialIcons name="refresh" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={s.iconBtn}>
            <MaterialIcons name="search" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* SRS Card */}
        <View style={s.srsCard}>
          <View style={s.srsCardHeader}>
            <View style={s.srsCardTitle}>
              <Text style={s.srsTitle}>Spaced Repetition</Text>
              <TouchableOpacity>
                <MaterialIcons name="info-outline" size={16} color="#8e8e93" style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            </View>
            <View style={s.srsCardIcons}>
              <TouchableOpacity style={s.srsIconBtn}>
                <MaterialIcons name="bar-chart" size={18} color="#667eea" />
              </TouchableOpacity>
              <TouchableOpacity style={s.srsIconBtn}>
                <MaterialIcons name="refresh" size={18} color="#8e8e93" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Bar chart */}
          <View style={s.chartRow}>
            {srsCounts.map((count, i) => (
              <View key={i} style={s.chartCol}>
                {count > 0 && <Text style={s.chartCount}>{count}</Text>}
                <View style={s.chartBarBg}>
                  <View
                    style={[
                      s.chartBar,
                      { height: Math.max(4, (count / srsMax) * 80) },
                      i === 0 && { backgroundColor: '#ff4d4f' },
                      i === 1 && { backgroundColor: '#fa8c16' },
                      i === 2 && { backgroundColor: '#fadb14' },
                      i === 3 && { backgroundColor: '#52c41a' },
                      i === 4 && { backgroundColor: '#667eea' },
                    ]}
                  />
                </View>
                <Text style={s.chartLabel}>{SRS_LABELS[i]}</Text>
              </View>
            ))}
          </View>

          {/* Review banner */}
          <TouchableOpacity onPress={() => router.push('/srs-review' as any)} activeOpacity={0.8}>
            <LinearGradient colors={['#3a3a6e', '#2d2d5e']} style={s.reviewBanner}>
              <View style={{ flex: 1 }}>
                <Text style={s.reviewBannerText}>
                  <Text style={s.reviewBannerCount}>+{srsDue} </Text>
                  từ vựng cần ôn tập
                </Text>
                {srsDue > 0 && <Text style={s.reviewBannerCta}>Ôn tập ngay →</Text>}
              </View>
              <Text style={s.reviewBannerEmoji}>🐼</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Cá nhân section */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Cá nhân</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <MaterialIcons name="chevron-right" size={22} color="#8e8e93" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#667eea" style={{ marginVertical: 20 }} />
        ) : decks.length === 0 ? (
          <TouchableOpacity style={s.emptyDeckCard} onPress={() => setModalVisible(true)}>
            <MaterialIcons name="add" size={28} color="#667eea" />
            <Text style={s.emptyDeckText}>Tạo sổ tay mới</Text>
          </TouchableOpacity>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.personalRow}>
            {decks.map(deck => {
              const total = deck._count?.words ?? 0;
              const learned = deck.learnedCount ?? 0;
              const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
              return (
                <TouchableOpacity
                  key={deck.id}
                  style={s.personalCard}
                  onPress={() => router.push(`/notebook/${deck.id}` as any)}
                  onLongPress={() => handleDeleteDeck(deck)}
                  activeOpacity={0.8}
                >
                  <Text style={s.personalCardName} numberOfLines={2}>{deck.name}</Text>
                  <Text style={s.personalCardCount}>{total} từ</Text>
                  <View style={s.personalCardProgress}>
                    <View style={[s.personalCardProgressBar, { width: `${pct}%` }]} />
                  </View>
                  <Text style={s.personalCardPct}>{pct}%</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={s.addDeckCard} onPress={() => setModalVisible(true)}>
              <MaterialIcons name="add" size={28} color="#667eea" />
              <Text style={s.addDeckText}>Tạo mới</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* Miễn phí section */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Miễn phí</Text>
          <TouchableOpacity>
            <MaterialIcons name="chevron-right" size={22} color="#8e8e93" />
          </TouchableOpacity>
        </View>

        <View style={s.hskGrid}>
          {HSK_DECKS.map(hsk => (
            <TouchableOpacity
              key={hsk.id}
              style={s.hskCard}
              onPress={() => router.push(`/notebook/hsk/${hsk.id}` as any)}
              activeOpacity={0.8}
            >
              <View style={s.hskCardInner}>
                <View style={s.hskCardLeft}>
                  <View style={s.hskCardTitleRow}>
                    <Text style={s.hskCardName}>{hsk.name}</Text>
                    {(hskProgress[hsk.id] ?? 0) > 0 && (
                      <Text style={[s.hskCardPct, { color: hsk.color[0] }]}>{hskProgress[hsk.id]}%</Text>
                    )}
                  </View>
                  <Text style={s.hskCardCount}>{hsk.count.toLocaleString()} từ</Text>
                  <View style={s.hskProgressBg}>
                    <LinearGradient
                      colors={hsk.color}
                      style={[s.hskProgressBar, { width: `${hskProgress[hsk.id] ?? 0}%` as any }]}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    />
                  </View>
                </View>
                {hsk.isNew && (
                  <View style={s.newBadge}>
                    <Text style={s.newBadgeText}>Mới</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>

      {/* Modal tạo deck */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Tạo nhóm mới</Text>
            <TextInput
              style={s.modalInput}
              placeholder="Nhập tên nhóm"
              placeholderTextColor="#555"
              value={newDeckName}
              onChangeText={setNewDeckName}
              autoFocus
            />
            <View style={s.modalBtns}>
              <TouchableOpacity
                style={s.modalBtnCancel}
                onPress={() => { setModalVisible(false); setNewDeckName(''); }}
              >
                <Text style={s.modalBtnCancelText}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.modalBtnCreate, !newDeckName.trim() && { opacity: 0.4 }]}
                onPress={handleCreateDeck}
                disabled={!newDeckName.trim() || creating}
              >
                {creating
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={s.modalBtnCreateText}>Tạo</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
  },
  tabRow: { flexDirection: 'row', gap: 4 },
  tabBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  tabBtnActive: { backgroundColor: '#1c1c2e' },
  tabBtnText: { fontSize: 15, fontWeight: '600', color: '#8e8e93' },
  tabBtnTextActive: { color: '#fff' },
  headerRight: { flexDirection: 'row', gap: 4 },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#1c1c2e', justifyContent: 'center', alignItems: 'center',
  },

  // SRS Card
  srsCard: {
    backgroundColor: '#1c1c2e', borderRadius: 20,
    marginHorizontal: 16, marginBottom: 24, padding: 16,
  },
  srsCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
  },
  srsCardTitle: { flexDirection: 'row', alignItems: 'center' },
  srsTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  srsCardIcons: { flexDirection: 'row', gap: 8 },
  srsIconBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#2d2d3f', justifyContent: 'center', alignItems: 'center',
  },

  chartRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    alignItems: 'flex-end', marginBottom: 16, height: 110,
  },
  chartCol: { alignItems: 'center', flex: 1 },
  chartCount: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 4 },
  chartBarBg: { width: 36, justifyContent: 'flex-end', height: 80 },
  chartBar: { width: 36, borderRadius: 6, minHeight: 4 },
  chartLabel: { fontSize: 11, color: '#8e8e93', marginTop: 6 },

  reviewBanner: {
    borderRadius: 14, padding: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  reviewBannerText: { fontSize: 15, color: '#fff' },
  reviewBannerCount: { fontSize: 15, fontWeight: '800', color: '#fff' },
  reviewBannerCta: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 3 },
  reviewBannerEmoji: { fontSize: 28 },

  // Sections
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },

  // Personal decks
  personalRow: { paddingHorizontal: 16, gap: 12, paddingBottom: 4 },
  personalCard: {
    width: 140, backgroundColor: '#1c1c2e', borderRadius: 16,
    padding: 14, minHeight: 110,
  },
  personalCardName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 4, flex: 1 },
  personalCardCount: { fontSize: 12, color: '#8e8e93', marginBottom: 8 },
  personalCardProgress: {
    height: 3, backgroundColor: '#3a3a4f', borderRadius: 2, overflow: 'hidden', marginBottom: 4,
  },
  personalCardProgressBar: { height: 3, backgroundColor: '#667eea', borderRadius: 2 },
  personalCardPct: { fontSize: 11, color: '#8e8e93' },

  emptyDeckCard: {
    marginHorizontal: 16, backgroundColor: '#1c1c2e', borderRadius: 16,
    padding: 32, alignItems: 'center', marginBottom: 24,
    borderWidth: 1, borderColor: '#2d2d3f', borderStyle: 'dashed',
  },
  emptyDeckText: { color: '#667eea', fontSize: 15, fontWeight: '600', marginTop: 8 },

  addDeckCard: {
    width: 100, backgroundColor: '#1c1c2e', borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', minHeight: 110,
    borderWidth: 1, borderColor: '#2d2d3f',
  },
  addDeckText: { color: '#667eea', fontSize: 13, fontWeight: '600', marginTop: 6 },

  // HSK Grid
  hskGrid: {
    paddingHorizontal: 16, gap: 10, marginBottom: 8,
  },
  hskCard: {
    backgroundColor: '#1c1c2e', borderRadius: 16, overflow: 'hidden',
  },
  hskCardInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 16,
  },
  hskCardLeft: { flex: 1 },
  hskCardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  hskCardName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  hskCardPct: { fontSize: 12, fontWeight: '700' },
  hskCardCount: { fontSize: 13, color: '#8e8e93', marginBottom: 8 },
  hskProgressBg: {
    height: 4, backgroundColor: '#2d2d3f', borderRadius: 2, overflow: 'hidden', marginRight: 16,
  },
  hskProgressBar: { height: 4, borderRadius: 2 },
  newBadge: {
    backgroundColor: '#ff4d4f', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  newBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#1c1c2e', borderRadius: 20, padding: 24, width: '85%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 16, textAlign: 'center' },
  modalInput: {
    backgroundColor: '#2d2d3f', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: '#fff', marginBottom: 20,
  },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalBtnCancel: {
    flex: 1, paddingVertical: 14, borderRadius: 12,
    backgroundColor: '#2d2d3f', alignItems: 'center',
  },
  modalBtnCancelText: { color: '#8e8e93', fontSize: 16 },
  modalBtnCreate: {
    flex: 1, paddingVertical: 14, borderRadius: 12,
    backgroundColor: '#667eea', alignItems: 'center',
  },
  modalBtnCreateText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
