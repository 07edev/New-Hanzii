import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface StrokeOrderAnimationProps {
  character: string;
}

export function StrokeOrderAnimation({ character }: StrokeOrderAnimationProps) {
  const [loading, setLoading] = useState(true);

  // HTML cho WebView với hanzi-writer
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <script src="https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js"></script>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: #f8f9fa;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            padding: 10px;
          }
          #character-target {
            width: 280px;
            height: 280px;
            border: 3px solid #007AFF;
            border-radius: 20px;
            background: white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            margin-bottom: 20px;
          }
          .controls {
            display: flex;
            gap: 10px;
            margin-bottom: 15px;
          }
          button {
            padding: 12px 24px;
            font-size: 15px;
            font-weight: 600;
            border: none;
            border-radius: 12px;
            color: white;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            transition: transform 0.1s;
          }
          button:active {
            transform: scale(0.95);
          }
          .btn-animate {
            background: linear-gradient(135deg, #007AFF 0%, #0051D5 100%);
          }
          .btn-quiz {
            background: linear-gradient(135deg, #34C759 0%, #248A3D 100%);
          }
          .info {
            text-align: center;
            color: #666;
            font-size: 14px;
            line-height: 1.6;
            max-width: 280px;
          }
          .number {
            font-size: 18px;
            font-weight: bold;
            color: #007AFF;
            margin-top: 10px;
          }
        </style>
      </head>
      <body>
        <div id="character-target"></div>
        
        <div class="controls">
          <button class="btn-animate" onclick="animateChar()">▶️ Xem lại</button>
          <button class="btn-quiz" onclick="quizChar()">✏️ Luyện viết</button>
        </div>
        
        <div class="info">
          <div class="number" id="stroke-info"></div>
          👆 Vẽ theo thứ tự các nét để học viết
        </div>
        
        <script>
          let writer;
          let isQuizMode = false;
          
          try {
            writer = HanziWriter.create('character-target', '${character}', {
              width: 280,
              height: 280,
              padding: 10,
              strokeAnimationSpeed: 1,
              delayBetweenStrokes: 300,
              strokeColor: '#333',
              radicalColor: '#007AFF',
              highlightColor: '#FF6B6B',
              outlineColor: '#DDD',
              drawingColor: '#007AFF',
              drawingWidth: 4,
              showCharacter: true,
              showOutline: true,
              showHintAfterMisses: 2,
              highlightOnComplete: true,
              highlightCompleteColor: '#34C759',
            });
            
            // Hiển thị số nét
            const strokeCount = writer.getCharacterData().strokes.length;
            document.getElementById('stroke-info').textContent = 'Tổng: ' + strokeCount + ' nét';
            
            // Auto animate khi load
            setTimeout(() => {
              writer.animateCharacter();
            }, 500);
            
          } catch (error) {
            document.body.innerHTML = '<div style="color: red; padding: 20px; text-align: center;">Không thể tải chữ này<br>' + error.message + '</div>';
          }
          
          function animateChar() {
            if (writer) {
              isQuizMode = false;
              writer.cancelQuiz();
              writer.showCharacter();
              writer.animateCharacter();
            }
          }
          
          function quizChar() {
            if (writer) {
              isQuizMode = true;
              writer.hideCharacter();
              writer.quiz({
                onMistake: function(strokeData) {
                  console.log('Sai nét:', strokeData.strokeNum + 1);
                },
                onCorrectStroke: function(strokeData) {
                  console.log('Đúng nét:', strokeData.strokeNum + 1);
                },
                onComplete: function(summaryData) {
                  alert('🎉 Xuất sắc! Bạn đã viết đúng!\\nTổng: ' + summaryData.totalMistakes + ' lỗi');
                  setTimeout(() => {
                    writer.showCharacter();
                  }, 1000);
                }
              });
            }
          }
        </script>
      </body>
    </html>
  `;

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
      
      <View style={styles.webviewContainer}>
        <WebView
          source={{ html: htmlContent }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          scrollEnabled={false}
          bounces={false}
          onLoadEnd={() => setLoading(false)}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn('WebView error: ', nativeEvent);
            setLoading(false);
          }}
        />
        
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <ThemedText style={styles.loadingText}>Đang tải...</ThemedText>
          </View>
        )}
      </View>

      <ThemedText style={styles.hint}>
        💡 Nhấn "Xem lại" để xem animation hoặc "Luyện viết" để tự vẽ
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 20,
    padding: 15,
    borderRadius: 15,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  characterDisplay: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: 'rgba(0, 122, 255, 0.05)',
    borderRadius: 15,
    marginBottom: 20,
  },
  bigCharacter: {
    fontSize: 120,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  guideBox: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.2)',
  },
  guideTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  guideText: {
    fontSize: 14,
    marginBottom: 8,
    paddingLeft: 5,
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
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    opacity: 0.6,
    paddingHorizontal: 20,
  },
});
