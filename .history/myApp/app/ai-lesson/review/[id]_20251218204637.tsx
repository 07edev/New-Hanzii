import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Animated,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { LinearGradient } from 'expo-linear-gradient';
import { aiLessonService, AILesson, VocabularyItem } from '@/services/aiLessonService';

type ReviewMode = 'select' | 'meaning' | 'flashcard' | 'listen' | 'result';

interface QuizQuestion {
  vocabulary: VocabularyItem;
  options: string[];
  correctAnswer: string;
}

export default function AILessonReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lesson, setLesson] = useState<AILesson | null>(null);
  const [mode, setMode] = useState<ReviewMode>('select');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipAnim] = useState(new Animated.Value(0));

  const generateQuestions = useCallback((vocabulary: VocabularyItem[]) => {
    if (vocabulary.length < 4) {
      Alert.alert('Không đủ từ vựng', 'Cần ít nhất 4 từ để ôn tập');
      router.back();
      return;
    }

    const shuffled = [...vocabulary].sort(() => Math.random() - 0.5);
    const quizQuestions: QuizQuestion[] = shuffled.slice(0, Math.min(10, vocabulary.length)).map(vocab => {
      const wrongAnswers = vocabulary
        .filter(v => v.id !== vocab.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(v => v.meaning);

      const options = [...wrongAnswers, vocab.meaning].sort(() => Math.random() - 0.5);

      return {
        vocabulary: vocab,
        options,
        correctAnswer: vocab.meaning,
      };
    });

    setQuestions(quizQuestions);
  }, []);

  const loadLesson = useCallback(async () => {
    await aiLessonService.load();
    const foundLesson = aiLessonService.getLessonById(id!);
    if (foundLesson) {
      setLesson(foundLesson);
      generateQuestions(foundLesson.vocabulary);
    }
  }, [id, generateQuestions]);

  useEffect(() => {
    if (id) {
      loadLesson();
    }
    return () => {
      Speech.stop();
    };
  }, [id, loadLesson]);

  const handleSpeak = (text: string) => {
    Speech.stop();
    Speech.speak(text, {
      language: 'zh-CN',
      rate: 0.8,
    });
  };

  const handleSelectAnswer = (answer: string) => {
    if (selectedAnswer) return;

    setSelectedAnswer(answer);
    const isCorrect = answer === questions[currentIndex].correctAnswer;

    if (isCorrect) {
      setScore(prev => prev + 1);
    }

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
      } else {
        setMode('result');
      }
    }, 1000);
  };

    if (isCorrect) {
      setScore(score + 1);
    }

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedAnswer(null);
      } else {
        setMode('result');
      }
    }, 1000);
  };

  const flipCard = () => {
    const toValue = isFlipped ? 0 : 180;
    Animated.spring(flipAnim, {
      toValue,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
    setIsFlipped(!isFlipped);
  };

  const nextFlashcard = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
      flipAnim.setValue(0);
    } else {
      setMode('result');
    }
  };

  const restartReview = () => {
    setCurrentIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setIsFlipped(false);
    flipAnim.setValue(0);
    if (lesson) {
      generateQuestions(lesson.vocabulary);
    }
    setMode('select');
  };

  const startMeaningQuiz = () => {
    setMode('meaning');
  };

  const startListenQuiz = () => {
    setMode('listen');
  };

  const startFlashcard = () => {
    setMode('flashcard');
  };

  // Render mode selection
  const renderModeSelect = () => (
    <View style={styles.modeSelectContainer}>
      <Text style={styles.modeTitle}>Chọn chế độ ôn tập</Text>
      <Text style={styles.modeSubtitle}>
        {lesson?.vocabulary.length || 0} từ vựng trong bài học
      </Text>

      <TouchableOpacity style={styles.modeCard} onPress={startMeaningQuiz}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.modeGradient}
        >
          <Text style={styles.modeIcon}>📝</Text>
          <View style={styles.modeTextContainer}>
            <Text style={styles.modeName}>Chọn nghĩa đúng</Text>
            <Text style={styles.modeDesc}>Xem chữ Hán, chọn nghĩa tiếng Việt</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity style={styles.modeCard} onPress={startListenQuiz}>
        <LinearGradient
          colors={['#11998e', '#38ef7d']}
          style={styles.modeGradient}
        >
          <Text style={styles.modeIcon}>🎧</Text>
          <View style={styles.modeTextContainer}>
            <Text style={styles.modeName}>Nghe và chọn</Text>
            <Text style={styles.modeDesc}>Nghe phát âm, chọn chữ Hán đúng</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity style={styles.modeCard} onPress={startFlashcard}>
        <LinearGradient
          colors={['#f093fb', '#f5576c']}
          style={styles.modeGradient}
        >
          <Text style={styles.modeIcon}>🃏</Text>
          <View style={styles.modeTextContainer}>
            <Text style={styles.modeName}>Flashcard</Text>
            <Text style={styles.modeDesc}>Lật thẻ để học từ vựng</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  // Render meaning quiz
  const renderMeaningQuiz = () => {
    if (questions.length === 0) return null;
    const question = questions[currentIndex];

    return (
      <View style={styles.quizContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1}/{questions.length}
        </Text>

        <View style={styles.questionCard}>
          <Text style={styles.questionHanzi}>{question.vocabulary.hanzi}</Text>
          <Text style={styles.questionPinyin}>[{question.vocabulary.pinyin}]</Text>
          <TouchableOpacity
            style={styles.speakButton}
            onPress={() => handleSpeak(question.vocabulary.hanzi)}
          >
            <Text style={styles.speakIcon}>🔊</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.questionLabel}>Chọn nghĩa đúng:</Text>

        <View style={styles.optionsContainer}>
          {question.options.map((option, index) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === question.correctAnswer;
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
                onPress={() => handleSelectAnswer(option)}
                disabled={!!selectedAnswer}
              >
                <Text
                  style={[
                    styles.optionText,
                    (showCorrect || showWrong) && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
                {showCorrect && <Text style={styles.resultIcon}>✅</Text>}
                {showWrong && <Text style={styles.resultIcon}>❌</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  // Render listen quiz
  const renderListenQuiz = () => {
    if (questions.length === 0) return null;
    const question = questions[currentIndex];

    // Tạo options là các chữ Hán
    const hanziOptions = [question.vocabulary.hanzi];
    const otherHanzi = lesson?.vocabulary
      .filter(v => v.id !== question.vocabulary.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(v => v.hanzi) || [];
    hanziOptions.push(...otherHanzi);
    const shuffledOptions = hanziOptions.sort(() => Math.random() - 0.5);

    return (
      <View style={styles.quizContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1}/{questions.length}
        </Text>

        <View style={styles.listenCard}>
          <Text style={styles.listenTitle}>Nghe và chọn chữ Hán đúng</Text>
          <TouchableOpacity
            style={styles.bigSpeakButton}
            onPress={() => handleSpeak(question.vocabulary.hanzi)}
          >
            <Text style={styles.bigSpeakIcon}>🔊</Text>
            <Text style={styles.bigSpeakText}>Nhấn để nghe</Text>
          </TouchableOpacity>
          <Text style={styles.meaningHint}>Nghĩa: {question.vocabulary.meaning}</Text>
        </View>

        <View style={styles.hanziOptionsContainer}>
          {shuffledOptions.map((option, index) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === question.vocabulary.hanzi;
            const showCorrect = selectedAnswer && isCorrect;
            const showWrong = isSelected && !isCorrect;

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.hanziOption,
                  showCorrect && styles.optionCorrect,
                  showWrong && styles.optionWrong,
                ]}
                onPress={() => {
                  if (selectedAnswer) return;
                  setSelectedAnswer(option);
                  const correct = option === question.vocabulary.hanzi;
                  if (correct) setScore(score + 1);
                  setTimeout(() => {
                    if (currentIndex < questions.length - 1) {
                      setCurrentIndex(currentIndex + 1);
                      setSelectedAnswer(null);
                    } else {
                      setMode('result');
                    }
                  }, 1000);
                }}
                disabled={!!selectedAnswer}
              >
                <Text style={styles.hanziOptionText}>{option}</Text>
                {showCorrect && <Text style={styles.resultIcon}>✅</Text>}
                {showWrong && <Text style={styles.resultIcon}>❌</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  // Render flashcard
  const renderFlashcard = () => {
    if (questions.length === 0) return null;
    const question = questions[currentIndex];

    const frontRotate = flipAnim.interpolate({
      inputRange: [0, 180],
      outputRange: ['0deg', '180deg'],
    });
    const backRotate = flipAnim.interpolate({
      inputRange: [0, 180],
      outputRange: ['180deg', '360deg'],
    });

    return (
      <View style={styles.flashcardContainer}>
        <Text style={styles.progressText}>
          {currentIndex + 1}/{questions.length}
        </Text>

        <TouchableOpacity onPress={flipCard} activeOpacity={0.9}>
          <Animated.View
            style={[
              styles.flashcard,
              { transform: [{ rotateY: frontRotate }] },
              !isFlipped && styles.flashcardVisible,
            ]}
          >
            <Text style={styles.flashcardHanzi}>{question.vocabulary.hanzi}</Text>
            <Text style={styles.flashcardPinyin}>[{question.vocabulary.pinyin}]</Text>
            <TouchableOpacity
              style={styles.flashcardSpeakButton}
              onPress={(e) => {
                e.stopPropagation();
                handleSpeak(question.vocabulary.hanzi);
              }}
            >
              <Text style={styles.speakIcon}>🔊</Text>
            </TouchableOpacity>
            <Text style={styles.flashcardHint}>Chạm để lật</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.flashcard,
              styles.flashcardBack,
              { transform: [{ rotateY: backRotate }] },
              isFlipped && styles.flashcardVisible,
            ]}
          >
            <Text style={styles.flashcardMeaning}>{question.vocabulary.meaning}</Text>
            {question.vocabulary.sinoVietnamese && (
              <Text style={styles.flashcardSino}>
                Hán Việt: {question.vocabulary.sinoVietnamese}
              </Text>
            )}
            <Text style={styles.flashcardHint}>Chạm để lật lại</Text>
          </Animated.View>
        </TouchableOpacity>

        <View style={styles.flashcardButtons}>
          <TouchableOpacity
            style={[styles.flashcardBtn, styles.flashcardBtnSkip]}
            onPress={nextFlashcard}
          >
            <Text style={styles.flashcardBtnText}>Tiếp theo →</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render result
  const renderResult = () => {
    const percentage = Math.round((score / questions.length) * 100);
    let message = '';
    let emoji = '';

    if (percentage >= 90) {
      message = 'Xuất sắc!';
      emoji = '🏆';
    } else if (percentage >= 70) {
      message = 'Tốt lắm!';
      emoji = '🎉';
    } else if (percentage >= 50) {
      message = 'Khá tốt!';
      emoji = '👍';
    } else {
      message = 'Cần cố gắng thêm!';
      emoji = '💪';
    }

    return (
      <View style={styles.resultContainer}>
        <Text style={styles.resultEmoji}>{emoji}</Text>
        <Text style={styles.resultMessage}>{message}</Text>
        <Text style={styles.resultScore}>
          {score}/{questions.length}
        </Text>
        <Text style={styles.resultPercentage}>{percentage}% chính xác</Text>

        <View style={styles.resultButtons}>
          <TouchableOpacity
            style={[styles.resultBtn, styles.resultBtnPrimary]}
            onPress={restartReview}
          >
            <Text style={styles.resultBtnText}>Học lại 🔄</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.resultBtn, styles.resultBtnSecondary]}
            onPress={() => router.back()}
          >
            <Text style={styles.resultBtnTextSecondary}>Quay lại bài học</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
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

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ôn tập: {lesson.topic}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {mode === 'select' && renderModeSelect()}
        {mode === 'meaning' && renderMeaningQuiz()}
        {mode === 'listen' && renderListenQuiz()}
        {mode === 'flashcard' && renderFlashcard()}
        {mode === 'result' && renderResult()}
      </ScrollView>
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
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  // Mode Select
  modeSelectContainer: {
    flex: 1,
  },
  modeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  modeSubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 32,
  },
  modeCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  modeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  modeIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  modeTextContainer: {
    flex: 1,
  },
  modeName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  modeDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  // Quiz
  quizContainer: {
    flex: 1,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#2d2d4a',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#667eea',
    borderRadius: 3,
  },
  progressText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  questionCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  questionHanzi: {
    fontSize: 64,
    color: '#fff',
    marginBottom: 8,
  },
  questionPinyin: {
    fontSize: 18,
    color: '#888',
    marginBottom: 16,
  },
  speakButton: {
    padding: 12,
  },
  speakIcon: {
    fontSize: 28,
  },
  questionLabel: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 16,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionCorrect: {
    backgroundColor: '#1a472a',
    borderColor: '#38ef7d',
    borderWidth: 2,
  },
  optionWrong: {
    backgroundColor: '#4a1a1a',
    borderColor: '#ff4757',
    borderWidth: 2,
  },
  optionText: {
    fontSize: 16,
    color: '#fff',
    flex: 1,
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  resultIcon: {
    fontSize: 20,
  },
  // Listen Quiz
  listenCard: {
    backgroundColor: '#1c1c2e',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  listenTitle: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 24,
  },
  bigSpeakButton: {
    backgroundColor: '#667eea',
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  bigSpeakIcon: {
    fontSize: 48,
  },
  bigSpeakText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
  meaningHint: {
    color: '#888',
    fontSize: 14,
  },
  hanziOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  hanziOption: {
    backgroundColor: '#1c1c2e',
    borderRadius: 12,
    width: '48%',
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  hanziOptionText: {
    fontSize: 36,
    color: '#fff',
  },
  // Flashcard
  flashcardContainer: {
    flex: 1,
    alignItems: 'center',
  },
  flashcard: {
    width: 300,
    height: 400,
    backgroundColor: '#1c1c2e',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    position: 'absolute',
  },
  flashcardVisible: {
    position: 'relative',
  },
  flashcardBack: {
    backgroundColor: '#2d2d4a',
  },
  flashcardHanzi: {
    fontSize: 80,
    color: '#fff',
    marginBottom: 16,
  },
  flashcardPinyin: {
    fontSize: 20,
    color: '#888',
    marginBottom: 24,
  },
  flashcardSpeakButton: {
    padding: 12,
    marginBottom: 24,
  },
  flashcardHint: {
    color: '#666',
    fontSize: 12,
  },
  flashcardMeaning: {
    fontSize: 28,
    color: '#fff',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  flashcardSino: {
    fontSize: 16,
    color: '#f093fb',
    marginBottom: 24,
  },
  flashcardButtons: {
    marginTop: 440,
    flexDirection: 'row',
    gap: 16,
  },
  flashcardBtn: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  flashcardBtnSkip: {
    backgroundColor: '#667eea',
  },
  flashcardBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Result
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },
  resultEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  resultMessage: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  resultScore: {
    fontSize: 48,
    fontWeight: '700',
    color: '#667eea',
    marginBottom: 8,
  },
  resultPercentage: {
    fontSize: 18,
    color: '#888',
    marginBottom: 40,
  },
  resultButtons: {
    width: '100%',
    gap: 12,
  },
  resultBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resultBtnPrimary: {
    backgroundColor: '#667eea',
  },
  resultBtnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
  },
  resultBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultBtnTextSecondary: {
    color: '#888',
    fontSize: 16,
  },
});
