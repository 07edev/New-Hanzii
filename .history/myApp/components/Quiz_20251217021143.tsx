import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { chineseAPI } from '@/services/chineseAPI';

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
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    generateQuestions();
  }, []);

  const generateQuestions = () => {
    const allChars = chineseAPI.getAllCharacters();
    const shuffled = [...allChars].sort(() => Math.random() - 0.5);
    const quizQuestions: Question[] = [];

    // Tạo 10 câu hỏi
    for (let i = 0; i < Math.min(10, shuffled.length); i++) {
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
    setShowResult(false);
  };

  const handleAnswer = (answer: string) => {
    if (selectedAnswer) return; // Đã chọn rồi

    setSelectedAnswer(answer);

    if (answer === questions[currentIndex].correctAnswer) {
      setScore(score + 1);
    }

    // Tự động chuyển câu sau 1.5s
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedAnswer(null);
      } else {
        setShowResult(true);
      }
    }, 1500);
  };

  const restartQuiz = () => {
    generateQuestions();
  };

  if (questions.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Đang tải...</ThemedText>
      </ThemedView>
    );
  }

  if (showResult) {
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
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ThemedText style={styles.backText}>‹ Quay lại</ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.headerTitle}>Kết quả</ThemedText>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.resultContainer}>
          <ThemedText style={styles.resultEmoji}>{emoji}</ThemedText>
          <ThemedText style={styles.resultMessage}>{message}</ThemedText>
          <ThemedText style={styles.resultScore}>
            {score} / {questions.length}
          </ThemedText>
          <ThemedText style={styles.resultPercentage}>{percentage}%</ThemedText>

          <View style={styles.resultButtons}>
            <TouchableOpacity style={styles.retryButton} onPress={restartQuiz}>
              <ThemedText style={styles.retryButtonText}>🔄 Làm lại</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backButtonResult} onPress={onBack}>
              <ThemedText style={styles.backButtonText}>🏠 Về menu</ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </ThemedView>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <ThemedText style={styles.backText}>‹ Quay lại</ThemedText>
        </TouchableOpacity>
        <ThemedText style={styles.headerTitle}>Quiz</ThemedText>
        <View style={styles.placeholder} />
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <ThemedText style={styles.progressText}>
          Câu {currentIndex + 1} / {questions.length}
        </ThemedText>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <ThemedText style={styles.scoreText}>Điểm: {score}</ThemedText>
      </View>

      {/* Question */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.questionCard}>
          <ThemedText style={styles.questionLabel}>Nghĩa của chữ này là gì?</ThemedText>
          <ThemedText style={styles.character}>{currentQ.character}</ThemedText>
          <ThemedText style={styles.pinyin}>{currentQ.pinyin}</ThemedText>
        </View>

        {/* Options */}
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
                <ThemedText
                  style={[
                    styles.optionText,
                    (showCorrect || showWrong) && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </ThemedText>
                {showCorrect && <ThemedText style={styles.optionIcon}>✓</ThemedText>}
                {showWrong && <ThemedText style={styles.optionIcon}>✗</ThemedText>}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 18,
    color: '#007AFF',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 80,
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 3,
  },
  scoreText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  questionCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  questionLabel: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 20,
    textAlign: 'center',
  },
  character: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  pinyin: {
    fontSize: 20,
    color: '#007AFF',
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCorrect: {
    backgroundColor: '#D4EDDA',
    borderColor: '#34C759',
  },
  optionWrong: {
    backgroundColor: '#F8D7DA',
    borderColor: '#FF3B30',
  },
  optionText: {
    fontSize: 18,
    fontWeight: '500',
    flex: 1,
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  optionIcon: {
    fontSize: 24,
    marginLeft: 10,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  resultEmoji: {
    fontSize: 100,
    marginBottom: 20,
  },
  resultMessage: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  resultScore: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  resultPercentage: {
    fontSize: 32,
    opacity: 0.7,
    marginBottom: 40,
  },
  resultButtons: {
    width: '100%',
    gap: 12,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  backButtonResult: {
    backgroundColor: '#34C759',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
