import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  SafeAreaView,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { aiLessonService, AILesson, suggestedTopics } from '@/services/aiLessonService';

type TabType = 'notebook' | 'ai';
type LevelType = 'beginner' | 'intermediate' | 'advanced';

export default function AILessonScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('ai');
  const [selectedLevel, setSelectedLevel] = useState<LevelType>('beginner');
  const [topic, setTopic] = useState('');
  const [history, setHistory] = useState<AILesson[]>([]);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const levelLabels: Record<LevelType, string> = {
    beginner: 'Sơ cấp',
    intermediate: 'Trung cấp',
    advanced: 'Cao cấp',
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await aiLessonService.getHistory();
    setHistory(data.lessons);
  };

  const handleCreateLesson = async () => {
    if (!topic.trim()) return;

    setIsLoading(true);
    const lesson = await aiLessonService.generateLesson(topic.trim(), selectedLevel);
    setIsLoading(false);

    if (lesson) {
      setTopic('');
      loadData();
      // Navigate to lesson detail
      router.push(`/ai-lesson/${lesson.id}` as any);
    }
  };

  const handleSelectSuggestion = (suggestedTopic: string) => {
    setTopic(suggestedTopic);
  };

  const handleOpenLesson = (lesson: AILesson) => {
    router.push(`/ai-lesson/${lesson.id}` as any);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear()}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bài học AI ✨</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'notebook' && styles.tabInactive]}
            onPress={() => setActiveTab('notebook')}
          >
            <Text style={[styles.tabText, activeTab === 'notebook' && styles.tabTextInactive]}>
              Sổ tay
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'ai' && styles.tabActive]}
            onPress={() => setActiveTab('ai')}
          >
            <Text style={[styles.tabText, activeTab === 'ai' && styles.tabTextActive]}>
              Bài học AI ✨
            </Text>
          </TouchableOpacity>
        </View>

        {/* Description */}
        <Text style={styles.description}>
          Làm chủ giao tiếp với kho từ vựng, cụm từ và mẹo ngữ pháp đa dạng
        </Text>

        {/* Level Picker */}
        <TouchableOpacity
          style={styles.levelPicker}
          onPress={() => setShowLevelPicker(true)}
        >
          <Text style={styles.levelText}>{levelLabels[selectedLevel]}</Text>
          <Text style={styles.dropdownIcon}>▼</Text>
        </TouchableOpacity>

        {/* Topic Input */}
        <TextInput
          style={styles.topicInput}
          placeholder="Nhập chủ đề bạn muốn học"
          placeholderTextColor="#888"
          value={topic}
          onChangeText={setTopic}
        />

        {/* Create Button */}
        <TouchableOpacity
          style={[styles.createButton, isLoading && styles.createButtonDisabled]}
          onPress={handleCreateLesson}
          disabled={isLoading || !topic.trim()}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2', '#f093fb']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.createButtonGradient}
          >
            <Text style={styles.createButtonText}>
              {isLoading ? 'Đang tạo...' : 'Tạo bài học ✨'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Topic Selection Grid */}
        <Text style={styles.sectionTitle}> gợi ý chọn chủ đề 📚</Text>
        <View style={styles.topicGrid}>
          {suggestedTopics.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.topicCard,
                topic === item.topic && styles.topicCardSelected,
              ]}
              onPress={() => handleSelectSuggestion(item.topic)}
            >
              <Text style={styles.topicIcon}>{item.icon}</Text>
              <Text style={[
                styles.topicName,
                topic === item.topic && styles.topicNameSelected,
              ]}>{item.topic}</Text>
              <Text style={styles.topicWordCount}>{item.wordCount} từ</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick suggestions - horizontal scroll */}
        <Text style={styles.sectionTitle}>Phổ biến nhất 🔥</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsContainer}>
          {suggestedTopics.slice(0, 8).map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.suggestionCard,
                topic === item.topic && styles.suggestionCardSelected,
              ]}
              onPress={() => handleSelectSuggestion(item.topic)}
            >
              <Text style={styles.suggestionIcon}>{item.icon}</Text>
              <Text style={styles.suggestionTopic}>{item.topic}</Text>
              <Text style={styles.suggestionLearners}>{item.learners.toLocaleString()} người học</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* History */}
        {history.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Lịch sử</Text>
            {history.map((lesson) => (
              <TouchableOpacity
                key={lesson.id}
                style={styles.historyCard}
                onPress={() => handleOpenLesson(lesson)}
              >
                <View>
                  <Text style={styles.historyTopic}>{lesson.topic}</Text>
                  <Text style={styles.historyLevel}>{lesson.levelName}</Text>
                </View>
                <Text style={styles.historyDate}>{formatDate(lesson.createdAt)}</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Level Picker Modal */}
      <Modal visible={showLevelPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Chọn trình độ của bạn</Text>
            <View style={styles.levelOptions}>
              {(['beginner', 'intermediate', 'advanced'] as LevelType[]).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.levelOption,
                    selectedLevel === level && styles.levelOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedLevel(level);
                    setShowLevelPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.levelOptionText,
                      selectedLevel === level && styles.levelOptionTextActive,
                    ]}
                  >
                    {levelLabels[level]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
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
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabActive: {
    backgroundColor: '#3b3b4f',
  },
  tabInactive: {
    backgroundColor: 'transparent',
  },
  tabText: {
    fontSize: 14,
    color: '#888',
  },
  tabTextActive: {
    color: '#fff',
  },
  tabTextInactive: {
    color: '#888',
  },
  freeUsageText: {
    marginLeft: 'auto',
    color: '#f093fb',
    fontSize: 14,
  },
  description: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  levelPicker: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  levelText: {
    color: '#fff',
    fontSize: 16,
  },
  dropdownIcon: {
    color: '#888',
    fontSize: 12,
  },
  topicInput: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    marginBottom: 16,
  },
  createButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  // Topic Grid styles
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  topicCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 12,
    width: '31%',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  topicCardSelected: {
    borderColor: '#f093fb',
    backgroundColor: '#2d2d4a',
  },
  topicIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  topicName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  topicNameSelected: {
    color: '#f093fb',
  },
  topicWordCount: {
    color: '#888',
    fontSize: 10,
    marginTop: 2,
  },
  // Suggestions styles
  suggestionsContainer: {
    marginBottom: 24,
  },
  suggestionCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    minWidth: 140,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  suggestionCardSelected: {
    borderColor: '#f093fb',
    backgroundColor: '#2d2d4a',
  },
  suggestionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  suggestionTopic: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  suggestionLearners: {
    color: '#888',
    fontSize: 11,
  },
  historyCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyTopic: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  historyLevel: {
    color: '#f093fb',
    fontSize: 13,
    marginTop: 2,
  },
  historyDate: {
    color: '#888',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1c1c2e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#444',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  levelOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  levelOption: {
    flex: 1,
    backgroundColor: '#2d2d3f',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  levelOptionActive: {
    backgroundColor: '#667eea',
  },
  levelOptionText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  levelOptionTextActive: {
    color: '#fff',
  },
});
