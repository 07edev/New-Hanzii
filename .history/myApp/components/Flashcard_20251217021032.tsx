import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import * as Speech from 'expo-speech';

interface FlashcardProps {
  onBack: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function Flashcard({ onBack }: FlashcardProps) {
  const [cards, setCards] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipAnim] = useState(new Animated.Value(0));
  const [mode, setMode] = useState<'char-to-viet' | 'viet-to-char'>('char-to-viet');

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = () => {
    const allCards = chineseAPI.getAllCharacters();
    // Shuffle cards
    const shuffled = [...allCards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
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

  const nextCard = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
      flipAnim.setValue(0);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
      flipAnim.setValue(0);
    }
  };

  const handleSpeak = () => {
    if (cards[currentIndex]) {
      Speech.speak(cards[currentIndex].character, {
        language: 'zh-CN',
        rate: 0.75,
      });
    }
  };

  const toggleMode = () => {
    setMode(mode === 'char-to-viet' ? 'viet-to-char' : 'char-to-viet');
    setIsFlipped(false);
    flipAnim.setValue(0);
  };

  if (cards.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Đang tải...</ThemedText>
      </ThemedView>
    );
  }

  const currentCard = cards[currentIndex];
  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradientBg}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <View style={styles.backButtonInner}>
            <ThemedText style={styles.backIcon}>←</ThemedText>
          </View>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <ThemedText style={styles.headerTitle}>✨ Flashcard</ThemedText>
          <ThemedText style={styles.headerSubtitle}>
            {currentIndex + 1} / {cards.length}
          </ThemedText>
        </View>
        <TouchableOpacity style={styles.shuffleHeaderButton} onPress={loadCards}>
          <ThemedText style={styles.shuffleHeaderIcon}>🔀</ThemedText>
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <Animated.View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / cards.length) * 100}%` },
            ]}
          />
        </View>
      </View>

      {/* Mode Toggle */}
      <View style={styles.modeContainer}>
        <TouchableOpacity style={styles.modeButton} onPress={toggleMode}>
          <LinearGradient
            colors={mode === 'char-to-viet' ? ['#f093fb', '#f5576c'] : ['#4facfe', '#00f2fe']}
            style={styles.modeGradient}
          <View style={styles.cardInner}>
            <View style={styles.cardLabel}>
              <ThemedText style={styles.cardLabelText}>
                {mode === 'char-to-viet' ? 'CHỮ HÁN' : 'TIẾNG VIỆT'}
              </ThemedText>
            </View>
            
            {mode === 'char-to-viet' ? (
              <>
                <ThemedText style={styles.mainText}>{currentCard.character}</ThemedText>
                <View style={styles.pinyinContainer}>
                  <ThemedText style={styles.pinyin}>{currentCard.pinyin}</ThemedText>
                </View>
                <TouchableOpacity onPress={handleSpeak} style={styles.speakButton}>
                  <LinearGradient
                    colors={['#fa709a', '#fee140']}
                    style={styles.speakGradient}
                  >
                    <ThemedText style={styles.speakIcon}>🔊</ThemedText>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            ) : (
              <ThemedText style={styles.mainTextViet}>{currentCard.vietnamese}</ThemedText>
            )}
            
            <View style={styles.tapHintContainer}>
              <ThemedText style={styles.tapHint}>👆 Nhấn để lật thẻ</ThemedText>
            </View>
          </View>
        </Animated.View>

        {/* Back */}
        <Animated.View
          style={[
            styles.card,
            styles.cardBack,
            { transform: [{ rotateY: backRotate }] },
          ]}
        >
          <View style={styles.cardInner}>
            <View style={styles.cardLabel}>
              <ThemedText style={styles.cardLabelText}>
                {mode === 'char-to-viet' ? 'NGHĨA' : 'CHỮ HÁN'}
              </ThemedText>
            </View>
            
            {mode === 'char-to-viet' ? (
              <>
                <ThemedText style={styles.mainTextViet}>{currentCard.vietnamese}</ThemedText>
                {currentCard.example && (
                  <View style={styles.exampleContainer}>
                    <ThemedText style={styles.example}>
                      💡 {currentCard.example}
                    </ThemedText>
                  </View>
                )}
              </>
            ) : (
              <>
                <ThemedText style={styles.mainText}>{currentCard.character}</ThemedText>
                <View style={styles.pinyinContainer}>
                  <ThemedText style={styles.pinyin}>{currentCard.pinyin}</ThemedText>
                </View>
                <styles.navButton}
          onPress={prevCard}
          disabled={currentIndex === 0}
        >
          <LinearGradient
            colors={currentIndex === 0 ? ['#e0e0e0', '#d0d0d0'] : ['#667eea', '#764ba2']}
            style={styles.navGradient}
          >
            <ThemedText style={[styles.navButtonText, currentIndex === 0 && styles.navButtonTextDisabled]}>
              ← Trước
            </ThemedText>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.navCenter}>
          <View style={styles.dotContainer}>
            {cards.slice(Math.max(0, currentIndex - 2), Math.min(cards.length, currentIndex + 3)).map((_, i) => {
              const actualIndex = Math.max(0, currentIndex - 2) + i;
              return (
                <View
                  key={actualIndex}
                  style={[
                    styles.dot,
                    actualIndex === currentIndex && styles.dotActive,
                  ]}
                />
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={styles.navButton}
          onPress={nextCard}
          disabled={currentIndex === cards.length - 1}
        >
          <LinearGradient
            colors={currentIndex === cards.length - 1 ? ['#e0e0e0', '#d0d0d0'] : ['#667eea', '#764ba2']}
            style={styles.navGradient}
          >
            <ThemedText style={[styles.navButtonText, currentIndex === cards.length - 1 && styles.navButtonTextDisabled]}>
              Sau →
            </ThemedText>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </<>
              <ThemedText style={styles.mainText}>{currentCard.character}</ThemedText>
              <ThemedText style={styles.pinyin}>{currentCard.pinyin}</ThemedText>
              <TouchableOpacity onPress={handleSpeak} style={styles.speakButton}>
                <ThemedText style={styles.speakIcon}>🔊</ThemedText>
              </TouchableOpacity>
            </>
          )}
          {currentCard.example && (
            <ThemedText style={styles.example}>
              📝 {currentCard.example}
            </ThemedText>
          )}
        </Animated.View>
      </TouchableOpacity>

      {/* Navigation */}
      <View style={styles.navigation}>
        <TouchableOpacity
          style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
          onPress={prevCard}
          disabled={currentIndex === 0}
        >
          <ThemedText style={styles.navButtonText}>‹ Trước</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shuffleButton} onPress={loadCards}>
          <ThemedText style={styles.shuffleIcon}>🔀</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navButton,
            currentIndex === cards.length - 1 && styles.navButtonDisabled,
          ]}
          onPress={nextCard}
          disabled={currentIndex === cards.length - 1}
        >
          <ThemedText style={styles.navButtonText}>Sau ›</ThemedText>
        </TouchableOpacity>
      </View>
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
    width: 60,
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
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  modeButton: {
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginBottom: 20,
  },
  modeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
  },
  card: {
    width: SCREEN_WIDTH - 40,
    height: 400,
    borderRadius: 20,
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    backfaceVisibility: 'hidden',
  },
  cardFront: {
    position: 'absolute',
  },
  cardBack: {
    position: 'absolute',
  },
  mainText: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  mainTextViet: {
    fontSize: 32,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 44,
  },
  pinyin: {
    fontSize: 24,
    color: '#007AFF',
    marginBottom: 10,
  },
  speakButton: {
    marginTop: 20,
  },
  speakIcon: {
    fontSize: 32,
  },
  example: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  tapHint: {
    position: 'absolute',
    bottom: 20,
    fontSize: 14,
    opacity: 0.5,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  navButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
  },
  navButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  navButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  shuffleButton: {
    padding: 12,
  },
  shuffleIcon: {
    fontSize: 28,
  },
});
