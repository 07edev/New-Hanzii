import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Animated, ScrollView } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import * as WebBrowser from 'expo-web-browser';

interface StrokeOrderAnimationProps {
  character: string;
}

interface StrokeData {
  strokes: string[];
  medians: number[][][];
}

export function StrokeOrderAnimation({ character }: StrokeOrderAnimationProps) {
  const characters = character.split(''); // Tách từ ghép thành các chữ đơn
  const [selectedCharIndex, setSelectedCharIndex] = useState(0);
  const [strokeData, setStrokeData] = useState<StrokeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStroke, setCurrentStroke] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const currentChar = characters[selectedCharIndex];

  useEffect(() => {
    loadStrokeData();
  }, [currentChar]);

  const loadStrokeData = async () => {
    try {
      setLoading(true);
      setCurrentStroke(0);
      setIsAnimating(false);
      
      // Lấy dữ liệu từ Hanzi Writer API
      const response = await fetch(
        `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${currentChar}.json`
      );
      
      if (response.ok) {
        const data = await response.json();
        setStrokeData(data);
      } else {
        setStrokeData(null);
      }
    } catch (error) {
      console.error('Error loading stroke data:', error);
      setStrokeData(null);
    } finally {
      setLoading(false);
    }
  };

  const animateStrokes = () => {
    setIsAnimating(true);
    setCurrentStroke(0);
    
    const animateNext = (index: number) => {
      if (!strokeData || index >= strokeData.strokes.length) {
        setIsAnimating(false);
        return;
      }
      
      setCurrentStroke(index + 1);
      
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(400),
      ]).start(() => {
        setTimeout(() => animateNext(index + 1), 200);
      });
    };
    
    animateNext(0);
  };

  const openInBrowser = async () => {
    const url = `https://hanziwriter.org/demo.html?q=${encodeURIComponent(character)}`;
    await WebBrowser.openBrowserAsync(url);
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Đang tải dữ liệu...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (!strokeData) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
        <View style={styles.characterDisplay}>
          <ThemedText style={styles.bigCharacter}>{character}</ThemedText>
        </View>
        <TouchableOpacity style={styles.browserButton} onPress={openInBrowser}>
          <ThemedText style={styles.buttonText}>🌐 Xem animation trên web</ThemedText>
        </TouchableOpacity>
        <ThemedText style={styles.hint}>
          Không tìm thấy dữ liệu nét viết cho chữ này
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
      
      {/* Tabs chọn chữ nếu là từ ghép */}
      {characters.length > 1 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.tabsContainer}
          contentContainerStyle={styles.tabsContent}
        >
          {characters.map((char, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.tab,
                selectedCharIndex === index && styles.tabActive
              ]}
              onPress={() => setSelectedCharIndex(index)}
            >
              <ThemedText style={[
                styles.tabText,
                selectedCharIndex === index && styles.tabTextActive
              ]}>
                {char}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
      
      <View style={styles.svgContainer}>
        <View style={styles.gridBackground}>
          <View style={styles.gridLine} />
          <View style={[styles.gridLine, styles.gridLineVertical]} />
        </View>
        
        <Svg width="220" height="220" viewBox="0 0 1024 1024">
          {/* Strokes - outline màu xám nhạt */}
          {strokeData.strokes.map((stroke, index) => (
            <Path
              key={`outline-${index}`}
              d={stroke}
              stroke="#E5E5E5"
              strokeWidth="80"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          
          {/* Strokes đã vẽ - màu đen */}
          {strokeData.strokes.slice(0, currentStroke).map((stroke, index) => (
            <Path
              key={`stroke-${index}`}
              d={stroke}
              stroke="#2C2C2C"
              strokeWidth="60"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          
          {/* Stroke hiện tại - màu đỏ highlight */}
          {isAnimating && currentStroke < strokeData.strokes.length && (
            <Path
              d={strokeData.strokes[currentStroke]}
              stroke="#FF3B30"
              strokeWidth="70"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
            />
          )}
        </Svg>
        
        <View style={styles.strokeInfoContainer}>
          <ThemedText style={styles.strokeNumber}>{currentStroke}</ThemedText>
          <ThemedText style={styles.strokeDivider}>/</ThemedText>
          <ThemedText style={styles.strokeTotal}>{strokeData.strokes.length}</ThemedText>
          <ThemedText style={styles.strokeLabel}>nét</ThemedText>
        </View>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity 
          style={[styles.button, isAnimating && styles.buttonDisabled]}
          onPress={animateStrokes}
          activeOpacity={0.7}
          disabled={isAnimating}
        >
          <ThemedText style={styles.buttonText}>
            {isAnimating ? '⏸️ Đang chạy...' : '▶️ Xem từng nét'}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]}
          onPress={openInBrowser}
          activeOpacity={0.7}
        >
          <ThemedText style={styles.buttonText}>✏️ Luyện viết</ThemedText>
        </TouchableOpacity>
      </View>

      <ThemedText style={styles.hint}>
        💡 Xem animation từng nét hoặc mở web để luyện viết tương tác
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 20,
    padding: 15,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  svgContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 10,
    marginBottom: 15,
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  strokeInfo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginTop: 10,
    textAlign: 'center',
  },
  characterDisplay: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'rgba(0, 122, 255, 0.05)',
    borderRadius: 15,
    marginBottom: 20,
  },
  bigCharacter: {
    fontSize: 120,
    fontWeight: 'bold',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    flex: 1,
    maxWidth: 160,
  },
  buttonSecondary: {
    backgroundColor: '#34C759',
  },
  buttonDisabled: {
    backgroundColor: '#999',
    opacity: 0.6,
  },
  browserButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 15,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    opacity: 0.7,
  },
  hint: {
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    opacity: 0.6,
    paddingHorizontal: 20,
  },
});
