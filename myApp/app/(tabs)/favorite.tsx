import React, { useState, useCallback } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, Alert, Text } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import { Character } from '@/types/character';
import { favoriteService } from '@/services/favoriteService';

/**
 * Màn hình Yêu thích - Favorite
 * Hiển thị danh sách các chữ Hán đã lưu
 */
export default function FavoriteScreen() {
  const [favoriteCharacters, setFavoriteCharacters] = useState<Character[]>([]);

  // Load danh sách yêu thích mỗi khi màn hình được focus
  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [])
  );

  const loadFavorites = async () => {
    const favoriteIds = await favoriteService.getFavorites();
    // Tìm theo cả ID và chữ Hán (vì AI lesson lưu bằng chữ Hán)
    const allChars = chineseAPI.getAllCharacters();
    const favorites = allChars.filter(char => 
      favoriteIds.includes(char.id) || favoriteIds.includes(char.character)
    );
    // Loại bỏ trùng lặp (theo character)
    const uniqueFavorites = favorites.filter((char, index, self) =>
      index === self.findIndex(c => c.character === char.character)
    );
    setFavoriteCharacters(uniqueFavorites);
  };

  const handleRemoveFavorite = async (character: Character) => {
    Alert.alert(
      'Xóa khỏi yêu thích',
      `Bạn có chắc muốn xóa "${character.character}" khỏi danh sách yêu thích?`,
      [
        {
          text: 'Hủy',
          style: 'cancel'
        },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            // Xóa cả theo ID và theo chữ Hán
            await favoriteService.removeFavorite(character.id);
            await favoriteService.removeFavorite(character.character);
            loadFavorites();
          }
        }
      ]
    );
  };

  const renderCharacterItem = ({ item }: { item: Character }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/character/${encodeURIComponent(item.character)}`)}
      onLongPress={() => handleRemoveFavorite(item)}
      activeOpacity={0.7}
    >
      <ThemedView style={styles.cardContent}>
        <ThemedView style={styles.characterContainer}>
          <Text style={styles.character}>{item.character}</Text>
        </ThemedView>
        <ThemedView style={styles.infoContainer}>
          <ThemedText style={styles.pinyin}>{item.pinyin}</ThemedText>
          <ThemedText style={styles.meaning} numberOfLines={2}>{item.vietnamese}</ThemedText>
        </ThemedView>
        <ThemedText style={styles.heartIcon}>❤️</ThemedText>
      </ThemedView>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>Yêu thích ❤️</ThemedText>
        <ThemedText style={styles.subtitle}>
          {favoriteCharacters.length} chữ đã lưu
        </ThemedText>
      </ThemedView>

      {favoriteCharacters.length === 0 ? (
        <ThemedView style={styles.emptyContainer}>
          <ThemedText style={styles.emptyIcon}>📚</ThemedText>
          <ThemedText style={styles.emptyTitle}>Chưa có chữ yêu thích</ThemedText>
          <ThemedText style={styles.emptyText}>
            Nhấn vào biểu tượng ❤️ khi xem chi tiết chữ Hán để thêm vào đây
          </ThemedText>
        </ThemedView>
      ) : (
        <FlatList
          data={favoriteCharacters}
          renderItem={renderCharacterItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  listContainer: {
    padding: 15,
  },
  card: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardContent: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  characterContainer: {
    minWidth: 60,
    height: 60,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
  },
  character: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  infoContainer: {
    flex: 1,
    gap: 4,
  },
  pinyin: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  meaning: {
    fontSize: 14,
    color: '#666',
  },
  heartIcon: {
    fontSize: 24,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    textAlign: 'center',
    lineHeight: 24,
  },
});
