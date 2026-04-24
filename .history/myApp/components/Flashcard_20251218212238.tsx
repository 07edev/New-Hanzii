import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, Animated, Dimensions, Text, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import { settingsService } from '@/services/settingsService';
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
  const speechRateRef = useRef(0.8);

  useEffect(() => {
    loadCards();
    // Load speech rate from settings
    settingsService.load().then(settings => {
      speechRateRef.current = settings.speechRate;
    });
  }, []);

  // Dừng nói khi thoát màn hình
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const loadCards = () => {
    const allCards = chineseAPI.getAllCharacters();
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

  const handleSpeak = async () => {
    if (cards[currentIndex]) {
      await Speech.stop();
      Speech.speak(cards[currentIndex].character, {
        language: 'zh-CN',
        rate: speechRateRef.current,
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

      <View style={styles.modeContainer}>
        <TouchableOpacity style={styles.modeButton} onPress={toggleMode}>
          <LinearGradient
            colors={mode === 'char-to-viet' ? ['#f093fb', '#f5576c'] : ['#4facfe', '#00f2fe']}
            style={styles.modeGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <ThemedText style={styles.modeText}>
              {mode === 'char-to-viet' ? '🇨🇳 → 🇻🇳' : '🇻🇳 → 🇨🇳'}
            </ThemedText>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <TouchableOpacity activeOpacity={1} onPress={flipCard} style={styles.cardContainer}>
        <Animated.View
          style={[
            styles.card,
            styles.cardFront,
            { transform: [{ rotateY: frontRotate }] },
          ]}
        >
          <View style={styles.cardInner}>
            <View style={styles.cardLabel}>
              <ThemedText style={styles.cardLabelText}>
                {mode === 'char-to-viet' ? 'CHỮ HÁN' : 'TIẾNG VIỆT'}
              </ThemedText>
            </View>
            
            {mode === 'char-to-viet' ? (
              <>
                <Text style={styles.mainText}>{currentCard.character}</Text>
                <View style={styles.pinyinContainer}>
                  <Text style={styles.pinyin}>{currentCard.pinyin}</Text>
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
                <TouchableOpacity onPress={handleSpeak} style={styles.speakButton}>
                  <LinearGradient
                    colors={['#fa709a', '#fee140']}
                    style={styles.speakGradient}
                  >
                    <ThemedText style={styles.speakIcon}>🔊</ThemedText>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
            
            <View style={styles.tapHintContainer}>
              <ThemedText style={styles.tapHint}>👆 Nhấn để lật thẻ</ThemedText>
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>

      <View style={styles.navigation}>
        <TouchableOpacity
          style={styles.navButton}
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
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  shuffleHeaderButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shuffleHeaderIcon: {
    fontSize: 20,
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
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
  modeContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modeButton: {
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  modeGradient: {
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  modeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  card: {
    width: SCREEN_WIDTH - 40,
    height: 420,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 12,
    backfaceVisibility: 'hidden',
  },
  cardFront: {
    position: 'absolute',
  },
  cardBack: {
    position: 'absolute',
  },
  cardInner: {
    flex: 1,
    padding: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardLabel: {
    position: 'absolute',
    top: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
  },
  cardLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#667eea',
    letterSpacing: 1,
  },
  mainText: {
    fontSize: 96,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
    ...Platform.select({
      ios: { fontFamily: 'PingFang SC' },
      android: { fontFamily: 'sans-serif' },
    }),
  },
  mainTextViet: {
    fontSize: 36,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 50,
    color: '#1a1a1a',
    paddingHorizontal: 20,
  },
  pinyinContainer: {
    backgroundColor: '#f0f5ff',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
    marginTop: 8,
  },
  pinyin: {
    fontSize: 24,
    fontWeight: '600',
    color: '#667eea',
    ...Platform.select({
      ios: { fontFamily: 'PingFang SC' },
      android: { fontFamily: 'sans-serif' },
    }),
  },
  speakButton: {
    marginTop: 24,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  speakGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  speakIcon: {
    fontSize: 28,
  },
  exampleContainer: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fffbf0',
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#fee140',
  },
  example: {
    fontSize: 15,
    lineHeight: 22,
    color: '#666',
    textAlign: 'center',
  },
  tapHintContainer: {
    position: 'absolute',
    bottom: 24,
  },
  tapHint: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  navButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  navGradient: {
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  navButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  navButtonTextDisabled: {
    color: '#999',
  },
  navCenter: {
    flex: 1,
    alignItems: 'center',
  },
  dotContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  dotActive: {
    width: 20,
    backgroundColor: '#FFFFFF',
  },
});
