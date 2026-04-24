import React, { useEffect, useState } from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, Alert, Text, View } from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation';
import { chineseAPI } from '@/services/chineseAPI';
import { Character } from '@/types/character';
import { favoriteService } from '@/services/favoriteService';
import { settingsService, AppSettings } from '@/services/settingsService';

/**
 * Màn hình Chi tiết chữ Hán
 * Hiển thị thông tin đầy đủ và chức năng yêu thích
 */
export default function CharacterDetailScreen() {
  const { id } = useLocalSearchParams();
  const [character, setCharacter] = useState<Character | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    // Tìm chữ Hán theo ID
    const foundChar = chineseAPI.getAllCharacters().find(c => c.id === id);
    setCharacter(foundChar || null);

    // Kiểm tra trạng thái yêu thích
    if (foundChar) {
      checkFavoriteStatus(foundChar.id, foundChar.character);
    }

    // Load settings
    settingsService.load().then(setSettings);
  }, [id]);

  // Tự động phát âm khi vào trang (nếu bật)
  useEffect(() => {
    if (character && settings?.autoPlaySound) {
      const timer = setTimeout(() => {
        Speech.stop();
        setIsSpeaking(true);
        const rate = settings?.speechRate || 0.8;
        Speech.speak(character.character, {
          language: 'zh-CN',
          pitch: 1.0,
          rate: rate,
          onDone: () => setIsSpeaking(false),
          onStopped: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [character, settings]);

  // Dừng nói khi thoát màn hình
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        Speech.stop();
        setIsSpeaking(false);
      };
    }, [])
  );

  const checkFavoriteStatus = async (charId: string, charText: string) => {
    const isFav = await favoriteService.isFavoriteByIdOrChar(charId, charText);
    setIsFavorite(isFav);
  };

  const handleToggleFavorite = async () => {
    if (!character) return;

    // Kiểm tra đã yêu thích chưa (theo cả ID và chữ Hán)
    const isFavById = await favoriteService.isFavorite(character.id);
    const isFavByChar = await favoriteService.isFavorite(character.character);
    
    if (isFavById || isFavByChar) {
      // Xóa cả 2 nếu có
      await favoriteService.removeFavorite(character.id);
      await favoriteService.removeFavorite(character.character);
      setIsFavorite(false);
      Alert.alert('Đã xóa khỏi yêu thích', `"${character.character}" đã được xóa khỏi danh sách yêu thích`);
    } else {
      // Thêm bằng ID
      await favoriteService.addFavorite(character.id);
      setIsFavorite(true);
      Alert.alert('Đã thêm vào yêu thích ❤️', `"${character.character}" đã được thêm vào danh sách yêu thích`);
    }
  };

  const handleSpeak = async () => {
    if (!character) return;
    
    // Dừng nếu đang nói
    await Speech.stop();
    setIsSpeaking(true);
    
    // Lấy tốc độ từ cài đặt
    const rate = settings?.speechRate || 0.8;
    
    // Phát âm chữ Hán bằng giọng tiếng Trung
    Speech.speak(character.character, {
      language: 'zh-CN',
      pitch: 1.0,
      rate: rate,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleStopSpeaking = () => {
    Speech.stop();
    setIsSpeaking(false);
  };

  if (!character) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.errorText}>Không tìm thấy chữ Hán</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        {/* Header với nút Back */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ThemedText style={styles.backText}>← Quay lại</ThemedText>
        </TouchableOpacity>

        {/* Chữ Hán chính với nút phát âm */}
        <ThemedView style={styles.mainCharacter}>
          <Text style={styles.character}>{character.character}</Text>
          <TouchableOpacity
            style={styles.speakButton}
            onPress={handleSpeak}
            activeOpacity={0.7}
          >
            <Text style={styles.speakIcon}>🔊</Text>
          </TouchableOpacity>
        </ThemedView>

        {/* Pinyin */}
        <ThemedView style={styles.infoSection}>
          <ThemedText style={styles.label}>📢 Phiên âm</ThemedText>
          <ThemedText style={styles.pinyin}>{character.pinyin}</ThemedText>
        </ThemedView>

        {/* Nghĩa */}
        <ThemedView style={styles.infoSection}>
          <ThemedText style={styles.label}>💡 Nghĩa</ThemedText>
          <ThemedText style={styles.meaning}>{character.vietnamese}</ThemedText>
        </ThemedView>

        {/* Hướng dẫn viết chữ Hán */}
        <StrokeOrderAnimation character={character.character} />

        {/* Ví dụ */}
        {character.example && (
          <ThemedView style={styles.infoSection}>
            <ThemedText style={styles.label}>📝 Ví dụ</ThemedText>
            <ThemedText style={styles.example}>{character.example}</ThemedText>
          </ThemedView>
        )}

        {/* Nút Yêu thích */}
        <TouchableOpacity
          style={[styles.favoriteButton, isFavorite && styles.favoriteButtonActive]}
          onPress={handleToggleFavorite}
          activeOpacity={0.8}
        >
          <ThemedText style={[styles.favoriteButtonText, isFavorite && styles.favoriteButtonTextActive]}>
            {isFavorite ? 'Đã yêu thích' : 'Thêm vào yêu thích'}
          </ThemedText>
        </TouchableOpacity>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  backButton: {
    marginBottom: 20,
  },
  backText: {
    fontSize: 16,
    color: '#007AFF',
  },
  mainCharacter: {
    alignItems: 'center',
    paddingVertical: 40,
    marginBottom: 30,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    position: 'relative',
  },
  character: {
    fontSize: 100,
    fontWeight: 'bold',
    color: '#716666',
  },
  speakButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: '#007AFF',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  speakIcon: {
    fontSize: 24,
  },
  infoSection: {
    marginBottom: 25,
    padding: 20,
    borderRadius: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.7,
  },
  pinyin: {
    fontSize: 28,
    fontWeight: '600',
    color: '#007AFF',
  },
  meaning: {
    fontSize: 24,
    fontWeight: '500',
  },
  example: {
    fontSize: 18,
    lineHeight: 28,
    fontStyle: 'italic',
  },
  favoriteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#555',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  favoriteButtonActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  favoriteButtonText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '500',
  },
  favoriteButtonTextActive: {
    color: '#fff',
  },
  errorText: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
});
