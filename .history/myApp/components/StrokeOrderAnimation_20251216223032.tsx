import React, { useRef } from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { ThemedText } from './themed-text';

interface StrokeOrderAnimationProps {
  character: string;
}

export function StrokeOrderAnimation({ character }: StrokeOrderAnimationProps) {
  const webViewRef = useRef<WebView>(null);

  const animateCharacter = () => {
    webViewRef.current?.injectJavaScript(`
      if (window.writer) {
        window.writer.animateCharacter();
      }
      true;
    `);
  };

  const quizCharacter = () => {
    webViewRef.current?.injectJavaScript(`
      if (window.writer) {
        window.writer.quiz();
      }
      true;
    `);
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <script src="https://cdn.jsdelivr.net/npm/hanzi-writer@4.0.0/dist/hanzi-writer.min.js"></script>
      <style>
        body {
          margin: 0;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background-color: transparent;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        #character-target {
          width: 250px;
          height: 250px;
          border: 2px solid #E0E0E0;
          border-radius: 15px;
          background: white;
        }
        .controls {
          margin-top: 20px;
          display: flex;
          gap: 10px;
        }
        button {
          padding: 12px 24px;
          font-size: 16px;
          border: none;
          border-radius: 10px;
          background: #007AFF;
          color: white;
          cursor: pointer;
          font-weight: 600;
        }
        button:active {
          background: #0051D5;
        }
        .info {
          margin-top: 15px;
          text-align: center;
          color: #666;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div id="character-target"></div>
      <div class="info">👆 Vẽ theo các nét để học cách viết</div>
      
      <script>
        const writer = HanziWriter.create('character-target', '${character}', {
          width: 250,
          height: 250,
          padding: 5,
          strokeAnimationSpeed: 1.5,
          delayBetweenStrokes: 200,
          strokeColor: '#555',
          radicalColor: '#007AFF',
          highlightColor: '#FF6B6B',
          outlineColor: '#DDD',
          drawingColor: '#007AFF',
          showCharacter: true,
          showOutline: true,
          showHintAfterMisses: 2,
        });

        window.writer = writer;
        
        // Auto animate khi load
        setTimeout(() => {
          writer.animateCharacter();
        }, 500);

        // Cho phép người dùng vẽ theo
        writer.quiz({
          onComplete: function() {
            alert('🎉 Tuyệt vời! Bạn đã viết đúng!');
          }
        });
      </script>
    </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
      
      <View style={styles.webviewContainer}>
        <WebView
          ref={webViewRef}
          source={{ html: htmlContent }}
          style={styles.webview}
          scrollEnabled={false}
          bounces={false}
          originWhitelist={['*']}
          javaScriptEnabled={true}
        />
      </View>

      <View style={styles.controls}>
        <TouchableOpacity 
          style={styles.button}
          onPress={animateCharacter}
          activeOpacity={0.7}
        >
          <ThemedText style={styles.buttonText}>▶️ Xem lại</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]}
          onPress={quizCharacter}
          activeOpacity={0.7}
        >
          <ThemedText style={styles.buttonText}>✏️ Luyện viết</ThemedText>
        </TouchableOpacity>
      </View>

      <ThemedText style={styles.hint}>
        💡 Vẽ theo thứ tự các nét màu đỏ để học cách viết đúng
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  webviewContainer: {
    height: 350,
    backgroundColor: 'transparent',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 15,
  },
  webview: {
    backgroundColor: 'transparent',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonSecondary: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.7,
    fontStyle: 'italic',
    paddingHorizontal: 20,
  },
});
