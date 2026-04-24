import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Text, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import { QuizCategory } from '@/types/character';
import { statisticsService } from '@/services/statisticsService';

interface QuizProps {
  onBack: () => void;
}

interface Question {
  character: string;
  pinyin: string;
  correctAnswer: string;
  options: string[];
}

export function Quiz({ onBack }: QuizProps) {
  const [screen, setScreen] = useState<'category' | 'quiz' | 'result'>('category');
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory | null>(null);
  const [categories] = useState<QuizCategory[]>(chineseAPI.getQuizCategories());
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const startQuiz = (category: QuizCategory) => {
    setSelectedCategory(category);
    generateQuestions(category.id);
    setScreen('quiz');
  };

  const generateQuestions = (categoryId: string) => {
    const allChars = chineseAPI.getCharactersByCategory(categoryId);
    const shuffled = [...allChars].sort(() => Math.random() - 0.5);
    const quizQuestions: Question[] = [];

    const count = Math.min(10, shuffled.length);

    for (let i = 0; i < count; i++) {
      const correct = shuffled[i];
      const wrongOptions = shuffled
        .filter((c) => c.id !== correct.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((c) => c.vietnamese);

      const options = [...wrongOptions, correct.vietnamese].sort(() => Math.random() - 0.5);

      quizQuestions.push({
        character: correct.character,
        pinyin: correct.pinyin,
        correctAnswer: correct.vietnamese,
        options,
      });
    }

    setQuestions(quizQuestions);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
  };

  const handleAnswer = (answer: string) => {
    if (selectedAnswer) return;

    setSelectedAnswer(answer);

    if (answer === questions[currentIndex].correctAnswer) {
      setScore(score + 1);
    }

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedAnswer(null);
      } else {
        // Ghi nhận kết quả quiz vào thống kê
        if (selectedCategory) {
          const finalScore = answer === questions[currentIndex].correctAnswer ? score + 1 : score;
          statisticsService.recordQuizResult(
            selectedCategory.id,
            selectedCategory.name,
            finalScore,
            questions.length
          );
        }
        setScreen('result');
      }
    }, 1500);
  };

  const restartQuiz = () => {
    if (selectedCategory) {
      generateQuestions(selectedCategory.id);
      setScreen('quiz');
    }
  };

  const backToCategory = () => {
    setScreen('category');
    setSelectedCategory(null);
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
  };

  // Màn hình chọn chủ đề
  if (screen === 'category') {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.gradientBg}
        />
        
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <View style={styles.backButtonInner}>
              <ThemedText style={styles.backIcon}>←</ThemedText>
            </View>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <ThemedText style={styles.headerTitle}>❓ Chọn chủ đề</ThemedText>
            <ThemedText style={styles.headerSubtitle}>Chọn chủ đề để bắt đầu</ThemedText>
          </View>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.categoryContent}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              onPress={() => startQuiz(category)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={category.color as [string, string, ...string[]]}
                style={styles.categoryGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.categoryIconContainer}>
                  <ThemedText style={styles.categoryIcon}>{category.icon}</ThemedText>
                </View>
                <View style={styles.categoryInfo}>
                  <ThemedText style={styles.categoryName}>{category.name}</ThemedText>
                  <ThemedText style={styles.categoryCount}>
                    {chineseAPI.getCharactersByCategory(category.id).length} từ
                  </ThemedText>
                </View>
                <View style={styles.categoryArrow}>
                  <ThemedText style={styles.arrowText}>→</ThemedText>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  // Màn hình kết quả
  if (screen === 'result') {
    const percentage = Math.round((score / questions.length) * 100);
    let emoji = '😢';
    let message = 'Cố gắng lên!';
    
    if (percentage >= 90) {
      emoji = '🎉';
      message = 'Xuất sắc!';
    } else if (percentage >= 70) {
      emoji = '😊';
      message = 'Tốt lắm!';
    } else if (percentage >= 50) {
      emoji = '😐';
      message = 'Được rồi!';
    }

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={(selectedCategory?.color as [string, string, ...string[]]) || ['#11998e', '#38ef7d']}
          style={styles.gradientBg}
        />
        
        <View style={styles.header}>
          <TouchableOpacity onPress={backToCategory} style={styles.backButton}>
            <View style={styles.backButtonInner}>
              <ThemedText style={styles.backIcon}>←</ThemedText>
            </View>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <ThemedText style={styles.headerTitle}>🎉 Kết quả</ThemedText>
          </View>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.resultContainer}>
          <View style={styles.emojiCircle}>
            <ThemedText style={styles.resultEmoji}>{emoji}</ThemedText>
          </View>
          <ThemedText style={styles.resultMessage}>{message}</ThemedText>
          
          <View style={styles.scoreCard}>
            <LinearGradient
              colors={['#FFFFFF', '#f8f9fa']}
              style={styles.scoreCardGradient}
            >
              <View style={styles.categoryBadge}>
                <ThemedText style={styles.categoryBadgeIcon}>{selectedCategory?.icon}</ThemedText>
                <ThemedText style={styles.categoryBadgeText}>{selectedCategory?.name}</ThemedText>
              </View>
              <Text style={styles.resultLabel}>ĐIỂM CỦA BẠN</Text>
              <Text style={styles.resultScore}>
                {score}/{questions.length}
              </Text>
              <View style={styles.percentageContainer}>
                <ThemedText style={styles.resultPercentage}>{percentage}%</ThemedText>
              </View>
            </LinearGradient>
          </View>

          <View style={styles.resultButtons}>
            <TouchableOpacity style={styles.retryButton} onPress={restartQuiz}>
              <LinearGradient
                colors={(selectedCategory?.color as [string, string, ...string[]]) || ['#667eea', '#764ba2']}
                style={styles.buttonGradient}
              >
                <ThemedText style={styles.retryButtonText}>🔄 Làm lại</ThemedText>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backButtonResult} onPress={backToCategory}>
              <View style={styles.backButtonResultInner}>
                <ThemedText style={styles.backButtonText}>📚 Chọn chủ đề khác</ThemedText>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Màn hình quiz
  if (questions.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Đang tải...</ThemedText>
      </ThemedView>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={(selectedCategory?.color as [string, string, ...string[]]) || ['#11998e', '#38ef7d']}
        style={styles.gradientBg}
      />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={backToCategory} style={styles.backButton}>
          <View style={styles.backButtonInner}>
            <ThemedText style={styles.backIcon}>←</ThemedText>
          </View>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <ThemedText style={styles.headerTitle}>{selectedCategory?.icon} {selectedCategory?.name}</ThemedText>
          <ThemedText style={styles.headerSubtitle}>
            Câu {currentIndex + 1} / {questions.length}
          </ThemedText>
        </View>
        <View style={styles.scoreDisplay}>
          <ThemedText style={styles.scoreDisplayText}>⭐ {score}</ThemedText>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.questionCard}>
          <View style={styles.questionBadge}>
            <ThemedText style={styles.questionBadgeText}>NGHĨA CỦA CHỮ NÀY LÀ GÌ?</ThemedText>
          </View>
          <Text style={styles.character}>{currentQ.character}</Text>
          <View style={styles.pinyinBadge}>
            <Text style={styles.pinyin}>{currentQ.pinyin}</Text>
          </View>
        </View>

        <View style={styles.optionsContainer}>
          {currentQ.options.map((option, index) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === currentQ.correctAnswer;
            const showCorrect = selectedAnswer && isCorrect;
            const showWrong = isSelected && !isCorrect;

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.optionButton,
                  showCorrect && styles.optionCorrect,
                  showWrong && styles.optionWrong,
                ]}
                onPress={() => handleAnswer(option)}
                disabled={selectedAnswer !== null}
                activeOpacity={0.7}
              >
                <View style={styles.optionNumber}>
                  <ThemedText style={styles.optionNumberText}>{String.fromCharCode(65 + index)}</ThemedText>
                </View>
                <ThemedText
                  style={[
                    styles.optionText,
                    (showCorrect || showWrong) && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </ThemedText>
                {showCorrect && (
                  <View style={styles.optionIconContainer}>
                    <ThemedText style={styles.optionIconCorrect}>✓</ThemedText>
                  </View>
                )}
                {showWrong && (
                  <View style={styles.optionIconContainer}>
                    <ThemedText style={styles.optionIconWrong}>✗</ThemedText>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
  },
  backButtonInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 32,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  placeholder: {
    width: 44,
  },
  scoreDisplay: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  scoreDisplayText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  categoryContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  categoryCard: {
    marginBottom: 14,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  categoryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
  },
  categoryIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  categoryIcon: {
    fontSize: 28,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
  categoryArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  questionBadge: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 24,
  },
  questionBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#11998e',
    letterSpacing: 1,
  },
  character: {
    fontSize: 88,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 12,
    ...Platform.select({
      ios: { fontFamily: 'PingFang SC' },
      android: { fontFamily: 'sans-serif' },
    }),
  },
  pinyinBadge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
  },
  pinyin: {
    fontSize: 22,
    fontWeight: '600',
    color: '#1976d2',
    ...Platform.select({
      ios: { fontFamily: 'PingFang SC' },
      android: { fontFamily: 'sans-serif' },
    }),
  },
  optionsContainer: {
    gap: 14,
  },
  optionButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  optionCorrect: {
    backgroundColor: '#d4edda',
    borderColor: '#28a745',
  },
  optionWrong: {
    backgroundColor: '#f8d7da',
    borderColor: '#dc3545',
  },
  optionNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  optionNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#666',
  },
  optionText: {
    fontSize: 18,
    fontWeight: '500',
    flex: 1,
    color: '#1a1a1a',
  },
  optionTextSelected: {
    fontWeight: '700',
  },
  optionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  optionIconCorrect: {
    fontSize: 24,
    color: '#28a745',
    fontWeight: 'bold',
  },
  optionIconWrong: {
    fontSize: 24,
    color: '#dc3545',
    fontWeight: 'bold',
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emojiCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultEmoji: {
    fontSize: 60,
    lineHeight: 70,
  },
  resultMessage: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
    lineHeight: 36,
  },
  scoreCard: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  scoreCardGradient: {
    padding: 24,
    alignItems: 'center',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 16,
  },
  categoryBadgeIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  categoryBadgeText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  resultLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultScore: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#11998e',
    marginBottom: 12,
    marginTop: 8,
    lineHeight: 64,
  },
  percentageContainer: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
  },
  resultPercentage: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#11998e',
    lineHeight: 36,
  },
  resultButtons: {
    width: '100%',
    gap: 14,
  },
  retryButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonGradient: {
    padding: 18,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  backButtonResult: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  backButtonResultInner: {
    padding: 18,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
