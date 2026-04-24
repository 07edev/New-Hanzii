import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { aiLessonService, AILesson, VocabularyItem } from '@/services/aiLessonService';
import { settingsService } from '@/services/settingsService';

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
  const speechRateRef = useRef(0.8);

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
    // Load speech rate
    const settings = await settingsService.load();
    speechRateRef.current = settings.speechRate;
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
      rate: speechRateRef.current,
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
      <Text style={styles.modeTitle}>Ôn tập</Text>
      <Text style={styles.modeSubtitle}>
        {lesson?.vocabulary.length || 0} từ vựng
      </Text>

      <TouchableOpacity style={styles.modeCard} onPress={startMeaningQuiz}>
        <View style={[styles.modeIconBox, { backgroundColor: '#3b82f6' }]}>
          <Text style={styles.modeIconText}>文</Text>
        </View>
        <View style={styles.modeTextContainer}>
          <Text style={styles.modeName}>Trắc nghiệm</Text>
          <Text style={styles.modeDesc}>Chọn nghĩa đúng cho chữ Hán</Text>
        </View>
        <Text style={styles.modeArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.modeCard} onPress={startListenQuiz}>
        <View style={[styles.modeIconBox, { backgroundColor: '#10b981' }]}>
          <Text style={styles.modeIconText}>听</Text>
        </View>
        <View style={styles.modeTextContainer}>
          <Text style={styles.modeName}>Nghe hiểu</Text>
          <Text style={styles.modeDesc}>Nghe và chọn chữ Hán đúng</Text>
        </View>
        <Text style={styles.modeArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.modeCard} onPress={startFlashcard}>
        <View style={[styles.modeIconBox, { backgroundColor: '#f59e0b' }]}>
          <Text style={styles.modeIconText}>卡</Text>
        </View>
        <View style={styles.modeTextContainer}>
          <Text style={styles.modeName}>Thẻ ghi nhớ</Text>
          <Text style={styles.modeDesc}>Lật thẻ để ôn từ vựng</Text>
        </View>
        <Text style={styles.modeArrow}>›</Text>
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
    let color = '#3b82f6';

    if (percentage >= 90) {
      message = 'Xuất sắc!';
      color = '#22c55e';
    } else if (percentage >= 70) {
      message = 'Tốt lắm!';
      color = '#3b82f6';
    } else if (percentage >= 50) {
      message = 'Khá tốt';
      color = '#f59e0b';
    } else {
      message = 'Cần cố gắng thêm';
      color = '#ef4444';
    }

    return (
      <View style={styles.resultContainer}>
        <View style={[styles.resultCircle, { borderColor: color }]}>
          <Text style={[styles.resultScore, { color }]}>{percentage}%</Text>
        </View>
        <Text style={styles.resultMessage}>{message}</Text>
        <Text style={styles.resultDetail}>
          Đúng {score}/{questions.length} câu
        </Text>

        <View style={styles.resultButtons}>
          <TouchableOpacity
            style={[styles.resultBtn, styles.resultBtnPrimary]}
            onPress={restartReview}
          >
            <Text style={styles.resultBtnText}>Làm lại</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.resultBtn, styles.resultBtnSecondary]}
            onPress={() => router.back()}
          >
            <Text style={styles.resultBtnTextSecondary}>Quay lại</Text>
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
        <Text style={styles.headerTitle}>{lesson.topic}</Text>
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
    paddingTop: 20,
  },
  modeTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  modeSubtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 40,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  modeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  modeIconText: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
  },
  modeTextContainer: {
    flex: 1,
  },
  modeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  modeDesc: {
    fontSize: 13,
    color: '#888',
  },
  modeArrow: {
    fontSize: 24,
    color: '#444',
    marginLeft: 8,
  },
  // Quiz
  quizContainer: {
    flex: 1,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#222',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 2,
  },
  progressText: {
    color: '#666',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 24,
  },
  questionCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  questionHanzi: {
    fontSize: 56,
    color: '#fff',
    marginBottom: 8,
  },
  questionPinyin: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  speakButton: {
    padding: 10,
  },
  speakIcon: {
    fontSize: 24,
  },
  questionLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  optionsContainer: {
    gap: 10,
  },
  optionButton: {
    backgroundColor: '#1a1a2e',
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#252540',
  },
  optionCorrect: {
    backgroundColor: '#132a1c',
    borderColor: '#22c55e',
  },
  optionWrong: {
    backgroundColor: '#2a1313',
    borderColor: '#ef4444',
  },
  optionText: {
    fontSize: 15,
    color: '#ddd',
    flex: 1,
  },
  optionTextSelected: {
    fontWeight: '500',
  },
  resultIcon: {
    fontSize: 18,
  },
  // Listen Quiz
  listenCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  listenTitle: {
    fontSize: 15,
    color: '#888',
    marginBottom: 24,
  },
  bigSpeakButton: {
    backgroundColor: '#3b82f6',
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  bigSpeakIcon: {
    fontSize: 36,
  },
  bigSpeakText: {
    color: '#fff',
    fontSize: 11,
    marginTop: 2,
  },
  meaningHint: {
    color: '#666',
    fontSize: 13,
  },
  hanziOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  hanziOption: {
    backgroundColor: '#1a1a2e',
    borderRadius: 10,
    width: '48%',
    padding: 16,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#252540',
  },
  hanziOptionText: {
    fontSize: 32,
    color: '#fff',
  },
  // Flashcard
  flashcardContainer: {
    flex: 1,
    alignItems: 'center',
  },
  flashcard: {
    width: 280,
    height: 380,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    position: 'absolute',
  },
  flashcardVisible: {
    position: 'relative',
  },
  flashcardBack: {
    backgroundColor: '#1e1e36',
  },
  flashcardHanzi: {
    fontSize: 72,
    color: '#fff',
    marginBottom: 12,
  },
  flashcardPinyin: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  flashcardSpeakButton: {
    padding: 10,
    marginBottom: 20,
  },
  flashcardHint: {
    color: '#555',
    fontSize: 12,
  },
  flashcardMeaning: {
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  flashcardSino: {
    fontSize: 14,
    color: '#f59e0b',
    marginBottom: 20,
  },
  flashcardButtons: {
    marginTop: 420,
    flexDirection: 'row',
    gap: 12,
  },
  flashcardBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 10,
  },
  flashcardBtnSkip: {
    backgroundColor: '#3b82f6',
  },
  flashcardBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
  // Result
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 60,
  },
  resultCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  resultMessage: {
    fontSize: 22,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  resultScore: {
    fontSize: 36,
    fontWeight: '600',
  },
  resultDetail: {
    fontSize: 15,
    color: '#666',
    marginBottom: 48,
  },
  resultButtons: {
    width: '100%',
    gap: 10,
  },
  resultBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  resultBtnPrimary: {
    backgroundColor: '#3b82f6',
  },
  resultBtnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  resultBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
  resultBtnTextSecondary: {
    color: '#888',
    fontSize: 15,
  },
});
