import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Animated, ScrollView, PanResponder, Alert, Modal, Platform } from 'react-native';
// @ts-ignore
import Svg, { Path, Circle } from 'react-native-svg';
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
  const [showCompletion, setShowCompletion] = useState(false);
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

  const startQuizMode = () => {
    setIsQuizMode(true);
    setQuizStrokeIndex(0);
    setCompletedStrokes([]);
    setUserPath([]);
    setCurrentStroke(-1);
    setShowCompletion(false); // Reset completion state
  };

  const exitQuizMode = () => {
    setIsQuizMode(false);
    setUserPath([]);
    setCompletedStrokes([]);
    setCurrentStroke(-1);
  };

  const checkStroke = () => {
    if (!strokeData || userPath.length < 5) {
      Alert.alert('⚠️ Nét quá ngắn', 'Vẽ dài hơn một chút nhé!');
      setUserPath([]);
      return;
    }

    // Tính độ dài nét vẽ
    let totalLength = 0;
    for (let i = 1; i < userPath.length; i++) {
      const dx = userPath[i].x - userPath[i - 1].x;
      const dy = userPath[i].y - userPath[i - 1].y;
      totalLength += Math.sqrt(dx * dx + dy * dy);
    }

    // Kiểm tra nét phải đủ dài
    if (totalLength < 40) {
      Alert.alert('⚠️ Nét quá ngắn', 'Vẽ dài hơn một chút!');
      setUserPath([]);
      return;
    }

    // Lấy median của nét hiện tại
    const currentMedian = strokeData.medians[quizStrokeIndex];
    if (!currentMedian || currentMedian.length === 0) {
      // Không có dữ liệu median - tự động chấp nhận
      acceptStroke();
      return;
    }

    // Điểm đầu và cuối của nét đúng (scale từ 1024 xuống 280)
    // Lưu ý: Y cần lật vì SVG bị transform
    const scale = 280 / 1024;
    const correctStart = { 
      x: currentMedian[0][0] * scale, 
      y: 280 - (currentMedian[0][1] * scale) // Lật Y
    };
    const correctEnd = { 
      x: currentMedian[currentMedian.length - 1][0] * scale, 
      y: 280 - (currentMedian[currentMedian.length - 1][1] * scale) // Lật Y
    };

    // Lấy thêm điểm giữa để kiểm tra hình dáng
    const midIndex = Math.floor(currentMedian.length / 2);
    const correctMid = {
      x: currentMedian[midIndex][0] * scale,
      y: 280 - (currentMedian[midIndex][1] * scale) // Lật Y
    };

    // Điểm của người dùng
    const userStart = userPath[0];
    const userEnd = userPath[userPath.length - 1];
    const userMidIndex = Math.floor(userPath.length / 2);
    const userMid = userPath[userMidIndex];

    // Tính khoảng cách điểm đầu
    const distStartToStart = Math.sqrt(
      Math.pow(userStart.x - correctStart.x, 2) + Math.pow(userStart.y - correctStart.y, 2)
    );
    const distStartToEnd = Math.sqrt(
      Math.pow(userStart.x - correctEnd.x, 2) + Math.pow(userStart.y - correctEnd.y, 2)
    );

    // Tính khoảng cách điểm cuối
    const distEndToEnd = Math.sqrt(
      Math.pow(userEnd.x - correctEnd.x, 2) + Math.pow(userEnd.y - correctEnd.y, 2)
    );
    const distEndToStart = Math.sqrt(
      Math.pow(userEnd.x - correctStart.x, 2) + Math.pow(userEnd.y - correctStart.y, 2)
    );

    // Tính khoảng cách điểm giữa
    const distMid = Math.sqrt(
      Math.pow(userMid.x - correctMid.x, 2) + Math.pow(userMid.y - correctMid.y, 2)
    );

    console.log('Start→Start:', distStartToStart.toFixed(1), 'End→End:', distEndToEnd.toFixed(1), 'Mid:', distMid.toFixed(1));

    const threshold = 70; // 70px tolerance

    // Kiểm tra vẽ đúng chiều: đầu đúng, cuối đúng, giữa cũng gần
    const isCorrectDirection = 
      distStartToStart < threshold && 
      distEndToEnd < threshold && 
      distMid < threshold * 1.5; // Điểm giữa cho phép sai lệch nhiều hơn
    
    // Kiểm tra vẽ ngược chiều
    const isReverseDirection = 
      distStartToEnd < threshold && 
      distEndToStart < threshold;

    if (isCorrectDirection) {
      // Đúng chiều và đúng hình dáng!
      acceptStroke();
    } else if (isReverseDirection) {
      // Vẽ ngược chiều!
      Alert.alert(
        '🔄 Sai chiều!',
        'Hãy vẽ từ điểm XANH 🔵 đến điểm ĐỎ 🔴',
        [{ text: 'Thử lại', onPress: () => setUserPath([]) }]
      );
    } else {
      // Vẽ sai hình dáng
      Alert.alert(
        '❌ Chưa đúng dáng nét',
        'Vẽ theo đúng nét đỏ chấm chấm từ XANH 🔵 đến ĐỎ 🔴',
        [
          { text: 'Thử lại', onPress: () => setUserPath([]) },
          { text: 'Bỏ qua', onPress: acceptStroke, style: 'cancel' }
        ]
      );
    }
  };

  const acceptStroke = () => {
    if (!strokeData) return;
    
    const newCompleted = [...completedStrokes, strokeData.strokes[quizStrokeIndex]];
    setCompletedStrokes(newCompleted);
    setUserPath([]);

    if (quizStrokeIndex + 1 >= strokeData.strokes.length) {
      // Hoàn thành tất cả nét
      if (Platform.OS === 'web') {
        // Trên web dùng modal vì Alert không hiển thị đúng
        setShowCompletion(true);
      } else {
        Alert.alert(
          '🎉 Xuất sắc!',
          `Bạn đã viết đúng chữ "${currentChar}"!\nTổng: ${strokeData.strokes.length} nét`,
          [{ text: 'OK', onPress: exitQuizMode }]
        );
      }
    } else {
      // Chuyển sang nét tiếp theo
      setQuizStrokeIndex(quizStrokeIndex + 1);
    }
  };

  const svgContainerRef = useRef<View>(null);
  const [containerOffset, setContainerOffset] = useState({ x: 0, y: 0 });

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => isQuizMode,
    onMoveShouldSetPanResponder: () => isQuizMode,
    onPanResponderGrant: (evt, gestureState) => {
      if (!isQuizMode) return;
      const { pageX, pageY } = evt.nativeEvent;
      
      // Đo vị trí container để tính offset
      svgContainerRef.current?.measure((x, y, width, height, pageX, pageY) => {
        setContainerOffset({ x: pageX, y: pageY });
      });
      
      const x = pageX - containerOffset.x;
      const y = pageY - containerOffset.y;
      
      console.log('Start at:', x, y);
      setUserPath([{ x, y }]);
    },
    onPanResponderMove: (evt, gestureState) => {
      if (!isQuizMode) return;
      const { pageX, pageY } = evt.nativeEvent;
      
      const x = pageX - containerOffset.x;
      const y = pageY - containerOffset.y;
      
      setUserPath((prev) => [...prev, { x, y }]);
    },
    onPanResponderRelease: () => {
      if (isQuizMode && userPath.length > 0) {
        console.log('Drawing ended. Points:', userPath.length);
        setTimeout(() => checkStroke(), 100);
      }
    },
  });

  const pathFromPoints = (points: Point[]): string => {
    if (points.length === 0) return '';
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }
    return path;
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
    <>
      {/* Modal toàn màn hình cho chế độ luyện viết */}
      <Modal
        visible={isQuizMode}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <ThemedText style={styles.modalTitle}>✍️ Luyện viết: {currentChar}</ThemedText>
            <TouchableOpacity onPress={exitQuizMode} style={styles.closeButton}>
              <ThemedText style={styles.closeButtonText}>✕</ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View 
              ref={svgContainerRef}
              style={styles.quizCanvas}
              {...panResponder.panHandlers}
              onLayout={() => {
                setTimeout(() => {
                  svgContainerRef.current?.measure((x, y, width, height, pageX, pageY) => {
                    setContainerOffset({ x: pageX, y: pageY });
                    console.log('Container offset:', pageX, pageY);
                  });
                }, 100);
              }}
            >
              <View style={styles.gridBackground}>
                <View style={styles.gridLine} />
                <View style={[styles.gridLine, styles.gridLineVertical]} />
              </View>

              <Svg width="280" height="280" viewBox="0 0 1024 1024">
                {/* Outline của tất cả nét */}
                {strokeData && strokeData.strokes.map((stroke, index) => (
                  <Path
                    key={`quiz-outline-${index}`}
                    d={stroke}
                    stroke="#F0F0F0"
                    strokeWidth="80"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transform="scale(1, -1) translate(0, -1024)"
                  />
                ))}
                
                {/* Các nét đã vẽ đúng */}
                {strokeData && completedStrokes.map((stroke, index) => (
                  <Path
                    key={`completed-${index}`}
                    d={stroke}
                    stroke="#34C759"
                    strokeWidth="60"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transform="scale(1, -1) translate(0, -1024)"
                  />
                ))}
                
                {/* Nét hiện tại cần vẽ - highlight đỏ */}
                {strokeData && quizStrokeIndex < strokeData.strokes.length && (
                  <>
                    <Path
                      d={strokeData.strokes[quizStrokeIndex]}
                      stroke="#FF3B30"
                      strokeWidth="60"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.6}
                      strokeDasharray="20,10"
                      transform="scale(1, -1) translate(0, -1024)"
                    />
                    
                    {/* Điểm bắt đầu và kết thúc */}
                    {strokeData.medians[quizStrokeIndex] && strokeData.medians[quizStrokeIndex].length > 0 && (
                      <>
                        <Circle
                          cx={strokeData.medians[quizStrokeIndex][0][0]}
                          cy={strokeData.medians[quizStrokeIndex][0][1]}
                          r="30"
                          fill="#00D9FF"
                          opacity="0.8"
                          transform="scale(1, -1) translate(0, -1024)"
                        />
                        <Circle
                          cx={strokeData.medians[quizStrokeIndex][strokeData.medians[quizStrokeIndex].length - 1][0]}
                          cy={strokeData.medians[quizStrokeIndex][strokeData.medians[quizStrokeIndex].length - 1][1]}
                          r="30"
                          fill="#FF3B30"
                          opacity="0.8"
                          transform="scale(1, -1) translate(0, -1024)"
                        />
                      </>
                    )}
                  </>
                )}
              </Svg>

              {/* Vẽ path người dùng */}
              {userPath.length > 0 && (
                <View 
                  style={{ 
                    position: 'absolute',
                    width: 280,
                    height: 280,
                    top: 0,
                    left: 0,
                    pointerEvents: 'none',
                  }}
                >
                  <Svg width="280" height="280">
                    <Path
                      d={pathFromPoints(userPath)}
                      stroke="#007AFF"
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.8}
                    />
                  </Svg>
                </View>
              )}
            </View>

            <View style={styles.quizInfo}>
              <ThemedText style={styles.quizProgress}>
                Nét {Math.min(completedStrokes.length + 1, strokeData?.strokes.length || 1)} / {strokeData?.strokes.length || 0}
              </ThemedText>
            </View>

            <View style={styles.quizControls}>
              <TouchableOpacity 
                style={[styles.button, styles.buttonSecondary]}
                onPress={acceptStroke}
                activeOpacity={0.7}
              >
                <ThemedText style={styles.buttonText}>⏭️ Bỏ qua</ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.button, styles.buttonDanger]}
                onPress={exitQuizMode}
                activeOpacity={0.7}
              >
                <ThemedText style={styles.buttonText}>❌ Thoát</ThemedText>
              </TouchableOpacity>
            </View>

            <View style={styles.instructionBox}>
              <ThemedText style={styles.instructionTitle}>📝 Cách vẽ:</ThemedText>
              <ThemedText style={styles.instructionText}>🔵 Bắt đầu từ điểm XANH</ThemedText>
              <ThemedText style={styles.instructionText}>➡️ Vẽ theo nét đỏ chấm chấm</ThemedText>
              <ThemedText style={styles.instructionText}>🔴 Kết thúc ở điểm ĐỎ</ThemedText>
              <ThemedText style={styles.instructionText}>💡 Hoặc nhấn "Bỏ qua"</ThemedText>
            </View>
          </View>

          {/* Overlay hoàn thành - hiển thị bên trong modal quiz */}
          {showCompletion && (
            <View style={styles.completionOverlay}>
              <View style={styles.completionModal}>
                <ThemedText style={styles.completionEmoji}>🎉</ThemedText>
                <ThemedText style={styles.completionTitle}>Xuất sắc!</ThemedText>
                <ThemedText style={styles.completionText}>
                  Bạn đã viết đúng chữ "{currentChar}"!
                </ThemedText>
                <ThemedText style={styles.completionText}>
                  Tổng: {strokeData?.strokes.length || 0} nét
                </ThemedText>
                <TouchableOpacity 
                  style={styles.completionButton}
                  onPress={() => {
                    setShowCompletion(false);
                    exitQuizMode();
                  }}
                >
                  <ThemedText style={styles.completionButtonText}>OK</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Giao diện chính */}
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
      
      <View 
        ref={svgContainerRef}
        style={[
          styles.svgContainer, 
          isQuizMode && styles.quizModeContainer
        ]} 
        {...panResponder.panHandlers}
        onLayout={() => {
          // Đo vị trí container sau khi layout
          setTimeout(() => {
            svgContainerRef.current?.measure((x, y, width, height, pageX, pageY) => {
              setContainerOffset({ x: pageX, y: pageY });
              console.log('Container offset:', pageX, pageY);
            });
          }, 100);
        }}
      >
        <View style={styles.gridBackground}>
          <View style={styles.gridLine} />
          <View style={[styles.gridLine, styles.gridLineVertical]} />
        </View>
        
        {isQuizMode && (
          <View style={styles.quizModeIndicator}>
            <ThemedText style={styles.quizModeText}>
              ✍️ Chế độ luyện viết - Vẽ nét {quizStrokeIndex + 1}
            </ThemedText>
          </View>
        )}
        
        <Svg 
          width="220" 
          height="220" 
          viewBox="0 0 1024 1024" 
          style={isQuizMode ? {} : { transform: [{ scaleY: -1 }] }}
        >
          {/* Strokes - outline màu xám nhạt */}
          {!isQuizMode && strokeData.strokes.map((stroke, index) => (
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
          
          {/* Quiz mode: hiển thị outline và completed strokes */}
          {isQuizMode && (
            <>
              {/* Outline của tất cả nét - không lật */}
              {strokeData.strokes.map((stroke, index) => (
                <Path
                  key={`quiz-outline-${index}`}
                  d={stroke}
                  stroke="#F0F0F0"
                  strokeWidth="80"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="scale(1, -1) translate(0, -1024)"
                />
              ))}
              
              {/* Các nét đã vẽ đúng */}
              {completedStrokes.map((stroke, index) => (
                <Path
                  key={`completed-${index}`}
                  d={stroke}
                  stroke="#34C759"
                  strokeWidth="60"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="scale(1, -1) translate(0, -1024)"
                />
              ))}
              
              {/* Nét hiện tại cần vẽ - highlight đỏ */}
              {quizStrokeIndex < strokeData.strokes.length && (
                <>
                  <Path
                    d={strokeData.strokes[quizStrokeIndex]}
                    stroke="#FF3B30"
                    strokeWidth="60"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.6}
                    strokeDasharray="20,10"
                    transform="scale(1, -1) translate(0, -1024)"
                  />
                  
                  {/* Điểm bắt đầu - màu xanh */}
                  {strokeData.medians[quizStrokeIndex] && strokeData.medians[quizStrokeIndex].length > 0 && (
                    <>
                      <Circle
                        cx={strokeData.medians[quizStrokeIndex][0][0]}
                        cy={strokeData.medians[quizStrokeIndex][0][1]}
                        r="30"
                        fill="#00D9FF"
                        opacity="0.8"
                        transform="scale(1, -1) translate(0, -1024)"
                      />
                      {/* Điểm kết thúc - màu đỏ */}
                      <Circle
                        cx={strokeData.medians[quizStrokeIndex][strokeData.medians[quizStrokeIndex].length - 1][0]}
                        cy={strokeData.medians[quizStrokeIndex][strokeData.medians[quizStrokeIndex].length - 1][1]}
                        r="30"
                        fill="#FF3B30"
                        opacity="0.8"
                        transform="scale(1, -1) translate(0, -1024)"
                      />
                    </>
                  )}
                </>
              )}
            </>
          )}
          
          {/* Animation mode: Strokes đã vẽ - màu đen */}
          {!isQuizMode && currentStroke > 0 && strokeData.strokes.slice(0, currentStroke).map((stroke, index) => (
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
          
          {/* Animation mode: Stroke hiện tại - màu đỏ highlight */}
          {!isQuizMode && isAnimating && currentStroke >= 0 && currentStroke < strokeData.strokes.length && (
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
        
        {/* Vẽ path người dùng trong quiz mode - overlay bên ngoài SVG */}
        {isQuizMode && userPath.length > 0 && (
          <View 
            style={{ 
              position: 'absolute',
              width: 220,
              height: 220,
              top: 0,
              left: 0,
              pointerEvents: 'none',
            }}
          >
            <Svg width="220" height="220">
              <Path
                d={pathFromPoints(userPath)}
                stroke="#007AFF"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.8}
              />
            </Svg>
          </View>
        )}
        
        <View style={styles.strokeInfoContainer}>
          {isQuizMode ? (
            <>
              <ThemedText style={styles.strokeNumber}>{completedStrokes.length}</ThemedText>
              <ThemedText style={styles.strokeDivider}>/</ThemedText>
              <ThemedText style={styles.strokeTotal}>{strokeData.strokes.length}</ThemedText>
              <ThemedText style={styles.strokeLabel}>nét đúng</ThemedText>
            </>
          ) : (
            <>
              <ThemedText style={styles.strokeNumber}>{Math.max(0, currentStroke)}</ThemedText>
              <ThemedText style={styles.strokeDivider}>/</ThemedText>
              <ThemedText style={styles.strokeTotal}>{strokeData.strokes.length}</ThemedText>
              <ThemedText style={styles.strokeLabel}>nét</ThemedText>
            </>
          )}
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
            onPress={startQuizMode}
            activeOpacity={0.7}
          >
            <ThemedText style={styles.buttonText}>✏️ Luyện viết</ThemedText>
          </TouchableOpacity>
        </View>

        <ThemedText style={styles.hint}>
          💡 Xem animation từng nét hoặc luyện viết toàn màn hình
        </ThemedText>
      </ThemedView>
    </>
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
  quizModeContainer: {
    backgroundColor: '#FFF8E1',
    borderColor: '#FF9800',
    borderWidth: 3,
  },
  quizModeIndicator: {
    position: 'absolute',
    top: -15,
    backgroundColor: '#FF9800',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  quizModeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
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
  buttonDanger: {
    backgroundColor: '#FF3B30',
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
  instructionBox: {
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 152, 0, 0.3)',
  },
  instructionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 13,
    marginVertical: 3,
    paddingLeft: 5,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1C1C1E',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: 60,
    backgroundColor: '#2C2C2E',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3A3A3C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '300',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  quizCanvas: {
    width: 280,
    height: 280,
    backgroundColor: '#FAFAFA',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#FF9800',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  quizInfo: {
    marginTop: 20,
    marginBottom: 15,
  },
  quizProgress: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  quizControls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  // Completion modal styles for web
  completionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  completionModal: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    minWidth: 280,
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  completionEmoji: {
    fontSize: 60,
    marginBottom: 15,
  },
  completionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 10,
  },
  completionText: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 5,
  },
  completionButton: {
    marginTop: 20,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 25,
  },
  completionButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
