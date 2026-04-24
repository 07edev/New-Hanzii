import React from 'react';
import { StyleSheet, View, TouchableOpacity, Linking, Image } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface StrokeOrderAnimationProps {
  character: string;
}

export function StrokeOrderAnimation({ character }: StrokeOrderAnimationProps) {
  const openStrokeOrder = async () => {
    // Mở trang web có animation viết chữ
    const url = `https://hanziwriter.org/demo.html?q=${encodeURIComponent(character)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const openStrokeDictionary = async () => {
    // Mở từ điển thứ tự nét
    const url = `https://www.strokeorder.com/chinese/${encodeURIComponent(character)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>✍️ Hướng dẫn viết</ThemedText>
      
      {/* Hình minh họa chữ lớn */}
      <View style={styles.characterDisplay}>
        <ThemedText style={styles.bigCharacter}>{character}</ThemedText>
        <ThemedText style={styles.subtitle}>Nhấn nút bên dưới để xem animation</ThemedText>
      </View>

      {/* Hướng dẫn chung */}
      <ThemedView style={styles.guideBox}>
        <ThemedText style={styles.guideTitle}>📚 Nguyên tắc viết chữ Hán:</ThemedText>
        <ThemedText style={styles.guideText}>1️⃣ Từ trên xuống dưới (上 → 下)</ThemedText>
        <ThemedText style={styles.guideText}>2️⃣ Từ trái sang phải (左 → 右)</ThemedText>
        <ThemedText style={styles.guideText}>3️⃣ Nét ngang trước nét dọc</ThemedText>
        <ThemedText style={styles.guideText}>4️⃣ Nét phẩy trước nét chấm</ThemedText>
        <ThemedText style={styles.guideText}>5️⃣ Viết ngoài trước, trong sau</ThemedText>
      </ThemedView>

      {/* Các nút xem animation */}
      <View style={styles.controls}>
        <TouchableOpacity 
          style={styles.button}
          onPress={openStrokeOrder}
          activeOpacity={0.7}
        >
          <ThemedText style={styles.buttonText}>▶️ Xem Animation</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]}
          onPress={openStrokeDictionary}
          activeOpacity={0.7}
        >
          <ThemedText style={styles.buttonText}>📖 Từ điển nét</ThemedText>
        </TouchableOpacity>
      </View>

      <ThemedText style={styles.hint}>
        💡 Nhấn nút để xem chi tiết thứ tự các nét viết
      </ThemedText>
    </ThemedView>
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
