import React from 'react';
import { StyleSheet, View, TouchableOpacity, Linking } from 'react-native';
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
