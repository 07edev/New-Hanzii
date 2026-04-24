import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Image,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { aiLessonService, AILesson } from '@/services/aiLessonService';
import { favoriteService } from '@/services/favoriteService';
import { settingsService } from '@/services/settingsService';

type TabType = 'vocabulary' | 'sentences' | 'tips' | 'dialogues';

export default function AILessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lesson, setLesson] = useState<AILesson | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('vocabulary');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isCancelledRef = useRef(false);
  const speechRateRef = useRef(0.8);

  useEffect(() => {
    if (id) {
      const load = async () => {
        await aiLessonService.load();
        const foundLesson = aiLessonService.getLessonById(id);
        if (foundLesson) {
          setLesson(foundLesson);
        }
        // Load favorites
        const favList = await favoriteService.getFavorites();
        setFavorites(new Set(favList));
        // Load speech rate from settings
        const settings = await settingsService.load();
        speechRateRef.current = settings.speechRate;
      };
      load();
    }
  }, [id]);

  // Dừng nói khi blur/unfocus màn hình
  useFocusEffect(
    React.useCallback(() => {
      isCancelledRef.current = false;
      return () => {
        isCancelledRef.current = true;
        Speech.stop();
        setIsSpeaking(false);
      };
    }, [])
  );

  // Phát âm bình thường
  const handleSpeak = async (text: string) => {
    if (isCancelledRef.current) return;
    await Speech.stop();
    setIsSpeaking(true);
    
    Speech.speak(text, {
      language: 'zh-CN',
      rate: speechRateRef.current,
      pitch: 1.0,
      onDone: () => {
        if (!isCancelledRef.current) setIsSpeaking(false);
      },
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  // Phát âm cho hội thoại với giọng khác nhau cho A và B
  const handleSpeakDialogue = async (text: string, speaker: string) => {
    if (isCancelledRef.current) return;
    await Speech.stop();
    setIsSpeaking(true);
    
    const isPersonA = speaker.toUpperCase().includes('A');
    // Dùng tốc độ từ settings, điều chỉnh nhẹ cho A/B
    const baseRate = speechRateRef.current;
    const adjustedRate = isPersonA ? baseRate * 0.9 : baseRate * 1.05;
    
    Speech.speak(text, {
      language: 'zh-CN',
      rate: Math.min(Math.max(adjustedRate, 0.5), 1.5),
      pitch: isPersonA ? 0.8 : 1.2,
      onDone: () => {
        if (!isCancelledRef.current) setIsSpeaking(false);
      },
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  // Phát toàn bộ hội thoại với giọng khác nhau
  const handleSpeakAllDialogue = async (lines: { speaker: string; chinese: string }[]) => {
    if (isCancelledRef.current) return;
    await Speech.stop();
    setIsSpeaking(true);
    isCancelledRef.current = false;
    
    let currentIndex = 0;
    
    const speakNext = () => {
      if (isCancelledRef.current || currentIndex >= lines.length) {
        setIsSpeaking(false);
        return;
      }
      
      const line = lines[currentIndex];
      const isPersonA = line.speaker.toUpperCase().includes('A');
      // Dùng tốc độ từ settings, điều chỉnh nhẹ cho A/B
      const baseRate = speechRateRef.current;
      const adjustedRate = isPersonA ? baseRate * 0.9 : baseRate * 1.05;
      
      Speech.speak(line.chinese, {
        language: 'zh-CN',
        rate: Math.min(Math.max(adjustedRate, 0.5), 1.5),
        pitch: isPersonA ? 0.8 : 1.2,
        onDone: () => {
          if (isCancelledRef.current) {
            setIsSpeaking(false);
            return;
          }
          currentIndex++;
          setTimeout(speakNext, 500);
        },
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    };
    
    speakNext();
  };

  const handleStopSpeaking = async () => {
    isCancelledRef.current = true;
    await Speech.stop();
    setIsSpeaking(false);
    // Reset sau khi dừng
    setTimeout(() => {
      isCancelledRef.current = false;
    }, 100);
  };

  const toggleFavorite = async (hanzi: string) => {
    const isFav = favorites.has(hanzi);
    if (isFav) {
      await favoriteService.removeFavorite(hanzi);
      setFavorites(prev => {
        const newSet = new Set(prev);
        newSet.delete(hanzi);
        return newSet;
      });
    } else {
      await favoriteService.addFavorite(hanzi);
      setFavorites(prev => {
        const newSet = new Set(prev);
        newSet.add(hanzi);
        return newSet;
      });
      Alert.alert('✅ Đã thêm', `"${hanzi}" đã được lưu vào yêu thích!`);
    }
  };

  const handleReview = () => {
    router.push(`/ai-lesson/review/${lesson?.id}` as any);
  };

  if (!lesson) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const tabs: { key: TabType; label: string }[] = [
    { key: 'vocabulary', label: 'Từ vựng' },
    { key: 'sentences', label: 'Mẫu câu' },
    { key: 'tips', label: 'Mẹo' },
    { key: 'dialogues', label: 'Hội thoại' },
  ];

  const renderVocabulary = () => (
    <View style={styles.listContainer}>
      {lesson.vocabulary.map((item) => (
        <View key={item.id} style={styles.vocabCard}>
          <View style={styles.vocabContent}>
            <Text style={styles.hanzi}>{item.hanzi}</Text>
            <Text style={styles.pinyinLine}>
              [{item.pinyin}] {item.sinoVietnamese ? `[${item.sinoVietnamese}]` : ''}
            </Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
          </View>
          <View style={styles.vocabActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSpeak(item.hanzi)}
            >
              <Text style={styles.actionIcon}>🔊</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => toggleFavorite(item.hanzi)}
            >
              <Text style={styles.favoriteIcon}>
                {favorites.has(item.hanzi) ? '❤️' : '🤍'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );

  const renderSentences = () => (
    <View style={styles.listContainer}>
      {lesson.sentencePatterns.length === 0 ? (
        <Text style={styles.emptyText}>Chưa có mẫu câu cho chủ đề này</Text>
      ) : (
        lesson.sentencePatterns.map((pattern) => (
          <View key={pattern.id} style={styles.patternCard}>
            <View style={styles.patternHeader}>
              <Text style={styles.patternTitle}>{pattern.pattern}</Text>
              <TouchableOpacity
                style={styles.speakPatternButton}
                onPress={() => handleSpeak(pattern.pattern)}
              >
                <Text style={styles.speakIcon}>🔊</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.patternPinyin}>{pattern.pinyin}</Text>
            <Text style={styles.patternMeaning}>{pattern.meaning}</Text>
            {pattern.examples.map((ex, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.exampleBox}
                onPress={() => handleSpeak(ex.chinese)}
                activeOpacity={0.7}
              >
                <View style={styles.exampleHeader}>
                  <Text style={styles.exampleChinese}>{ex.chinese}</Text>
                  <Text style={styles.tapToSpeak}>🔊 Chạm để nghe</Text>
                </View>
                <Text style={styles.examplePinyin}>{ex.pinyin}</Text>
                <Text style={styles.exampleVietnamese}>{ex.vietnamese}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))
      )}
    </View>
  );

  const renderTips = () => (
    <View style={styles.listContainer}>
      {lesson.tips.length === 0 ? (
        <Text style={styles.emptyText}>Chưa có mẹo cho chủ đề này</Text>
      ) : (
        lesson.tips.map((tip) => (
          <View key={tip.id} style={styles.tipCard}>
            <Text style={styles.tipTitle}>💡 {tip.title}</Text>
            <Text style={styles.tipContent}>{tip.content}</Text>
          </View>
        ))
      )}
    </View>
  );

  const renderDialogues = () => (
    <View style={styles.listContainer}>
      {lesson.dialogues.length === 0 ? (
        <Text style={styles.emptyText}>Chưa có hội thoại cho chủ đề này</Text>
      ) : (
        lesson.dialogues.map((dialogue) => (
          <View key={dialogue.id} style={styles.dialogueCard}>
            <View style={styles.dialogueTitleRow}>
              <Text style={styles.dialogueTitle}>💬 {dialogue.title}</Text>
              <TouchableOpacity
                style={styles.playAllButton}
                onPress={() => {
                  // Phát toàn bộ hội thoại với giọng khác nhau
                  handleSpeakAllDialogue(dialogue.lines);
                }}
              >
                <Text style={styles.playAllText}>▶️ Nghe tất cả</Text>
              </TouchableOpacity>
            </View>
            {dialogue.lines.map((line, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.dialogueLine,
                  line.speaker.toUpperCase().includes('A') ? styles.dialogueLineA : styles.dialogueLineB,
                ]}
                onPress={() => handleSpeakDialogue(line.chinese, line.speaker)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.dialogueSpeaker,
                  line.speaker.toUpperCase().includes('A') ? styles.speakerA : styles.speakerB,
                ]}>{line.speaker}:</Text>
                <View style={styles.dialogueContent}>
                  <View style={styles.dialogueChineseRow}>
                    <Text style={styles.dialogueChinese}>{line.chinese}</Text>
                    <Text style={styles.speakHint}>🔊</Text>
                  </View>
                  <Text style={styles.dialoguePinyin}>{line.pinyin}</Text>
                  <Text style={styles.dialogueVietnamese}>{line.vietnamese}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bài học AI ✨</Text>
        <TouchableOpacity style={styles.reportButton}>
          <Text style={styles.reportIcon}>⚠️</Text>
        </TouchableOpacity>
      </View>

      {/* Lesson Info */}
      <View style={styles.lessonInfo}>
        <View style={styles.lessonTextContainer}>
          <Text style={styles.lessonLevel}>{lesson.levelName}</Text>
          <Text style={styles.lessonTopic}>{lesson.topic}</Text>
        </View>
        <Image
          source={{ uri: 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png' }}
          style={styles.robotImage}
        />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'vocabulary' && renderVocabulary()}
        {activeTab === 'sentences' && renderSentences()}
        {activeTab === 'tips' && renderTips()}
        {activeTab === 'dialogues' && renderDialogues()}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Stop Speaking Button - hiện khi đang nói */}
      {isSpeaking && (
        <TouchableOpacity style={styles.stopSpeakingButton} onPress={handleStopSpeaking}>
          <Text style={styles.stopSpeakingIcon}>⏹️</Text>
          <Text style={styles.stopSpeakingText}>Dừng phát âm</Text>
        </TouchableOpacity>
      )}

      {/* Review Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.reviewButton} onPress={handleReview}>
          <Text style={styles.reviewButtonText}>Ôn tập</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 32,
    color: '#fff',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  reportButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportIcon: {
    fontSize: 20,
  },
  lessonInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  lessonTextContainer: {
    flex: 1,
  },
  lessonLevel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 4,
  },
  lessonTopic: {
    color: '#f093fb',
    fontSize: 28,
    fontWeight: '700',
  },
  robotImage: {
    width: 100,
    height: 100,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: '#3b5998',
  },
  tabText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  listContainer: {
    gap: 8,
  },
  vocabCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vocabContent: {
    flex: 1,
  },
  hanzi: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 4,
  },
  pinyinLine: {
    color: '#888',
    fontSize: 14,
    marginBottom: 4,
  },
  meaning: {
    color: '#aaa',
    fontSize: 15,
  },
  vocabActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 24,
  },
  favoriteIcon: {
    fontSize: 24,
  },
  patternCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
  },
  patternTitle: {
    color: '#f093fb',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  patternPinyin: {
    color: '#888',
    fontSize: 14,
    marginBottom: 4,
  },
  patternMeaning: {
    color: '#fff',
    fontSize: 15,
    marginBottom: 12,
  },
  exampleBox: {
    backgroundColor: '#2d2d3f',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  exampleChinese: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 2,
  },
  examplePinyin: {
    color: '#888',
    fontSize: 13,
    marginBottom: 2,
  },
  exampleVietnamese: {
    color: '#aaa',
    fontSize: 14,
  },
  tipCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
  },
  tipTitle: {
    color: '#ffd700',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  tipContent: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 22,
  },
  dialogueCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
  },
  dialogueTitle: {
    color: '#4fc3f7',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  dialogueLine: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  dialogueSpeaker: {
    color: '#f093fb',
    fontSize: 14,
    fontWeight: '600',
    width: 30,
  },
  dialogueContent: {
    flex: 1,
  },
  dialogueChinese: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 2,
  },
  dialoguePinyin: {
    color: '#888',
    fontSize: 13,
    marginBottom: 2,
  },
  dialogueVietnamese: {
    color: '#aaa',
    fontSize: 14,
  },
  // New styles for speech functionality
  patternHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  speakPatternButton: {
    padding: 8,
  },
  speakIcon: {
    fontSize: 20,
  },
  exampleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tapToSpeak: {
    color: '#4fc3f7',
    fontSize: 11,
  },
  dialogueTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  playAllButton: {
    backgroundColor: '#3b5998',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  playAllText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  voiceHint: {
    backgroundColor: '#2d2d4a',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
  },
  voiceHintText: {
    color: '#aaa',
    fontSize: 11,
    textAlign: 'center',
  },
  dialogueLineA: {
    borderLeftWidth: 3,
    borderLeftColor: '#4fc3f7',
    paddingLeft: 8,
  },
  dialogueLineB: {
    borderLeftWidth: 3,
    borderLeftColor: '#f093fb',
    paddingLeft: 8,
  },
  speakerA: {
    color: '#4fc3f7',
  },
  speakerB: {
    color: '#f093fb',
  },
  dialogueChineseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speakHint: {
    fontSize: 14,
    opacity: 0.7,
  },
  emptyText: {
    color: '#888',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 40,
  },
  stopSpeakingButton: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff4757',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
    shadowColor: '#ff4757',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  stopSpeakingIcon: {
    fontSize: 18,
  },
  stopSpeakingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#0d1117',
  },
  reviewButton: {
    backgroundColor: '#26d0ce',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  reviewButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
