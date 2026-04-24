import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Animated, ScrollView, PanResponder, Alert } from 'react-native';
// @ts-ignore
import Svg, { Path } from 'react-native-svg';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface StrokeOrderAnimationProps {
  character: string;
}

interface StrokeData {
  strokes: string[];
  medians: number[][][];
}

interface Point {
  x: number;
  y: number;
}

export function StrokeOrderAnimation({ character }: StrokeOrderAnimationProps) {
  const characters = character.split(''); // Tách từ ghép thành các chữ đơn
  const [selectedCharIndex, setSelectedCharIndex] = useState(0);
  const [strokeData, setStrokeData] = useState<StrokeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStroke, setCurrentStroke] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [quizStrokeIndex, setQuizStrokeIndex] = useState(0);
  const [userPath, setUserPath] = useState<Point[]>([]);
  const [completedStrokes, setCompletedStrokes] = useState<string[]>([]);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const currentChar = characters[selectedCharIndex];

  useEffect(() => {
    loadStrokeData();
  }, [currentChar]);

  const loadStrokeData = async () => {
    try {
      setLoading(true);
      setCurrentStroke(-1); // Bắt đầu không hiển thị nét nào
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
    setCurrentStroke(-1); // Bắt đầu từ -1 để không hiển thị nét nào
    
    const animateNext = (index: number) => {
      if (!strokeData || index >= strokeData.strokes.length) {
        setIsAnimating(false);
        setCurrentStroke(strokeData?.strokes.length || 0); // Hiển thị tất cả khi kết thúc
        return;
      }
      
      setCurrentStroke(index);
      
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(500),
      ]).start(() => {
        setTimeout(() => animateNext(index + 1), 100);
      });
    };
    
    setTimeout(() => animateNext(0), 300); // Delay nhỏ trước khi bắt đầu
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
        
        <Svg width="220" height="220" viewBox="0 0 1024 1024" style={{ transform: [{ scaleY: -1 }] }}>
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
          {currentStroke > 0 && strokeData.strokes.slice(0, currentStroke).map((stroke, index) => (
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
          {isAnimating && currentStroke >= 0 && currentStroke < strokeData.strokes.length && (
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
          <ThemedText style={styles.strokeNumber}>{Math.max(0, currentStroke)}</ThemedText>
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
  tabsContainer: {
    marginBottom: 15,
    maxHeight: 60,
  },
  tabsContent: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 5,
  },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 60,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  tabText: {
    fontSize: 24,
    fontWeight: '600',
    opacity: 0.6,
  },
  tabTextActive: {
    opacity: 1,
    color: '#FFFFFF',
  },
  svgContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    position: 'relative',
  },
  gridBackground: {
    position: 'absolute',
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: '#E8E8E8',
  },
  gridLineVertical: {
    width: 1,
    height: '100%',
  },
  strokeInfoContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 12,
    gap: 4,
  },
  strokeNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  strokeDivider: {
    fontSize: 20,
    color: '#999',
    marginHorizontal: 2,
  },
  strokeTotal: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
  },
  strokeLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  characterDisplay: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'rgba(0, 122, 255, 0.05)',
    borderRadius: 15,
    marginBottom: 20,
  },
  bigCharacter: {
    fontSize: 100,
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
    backgroundColor: '#B0B0B0',
    opacity: 0.7,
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
    lineHeight: 18,
  },
});
