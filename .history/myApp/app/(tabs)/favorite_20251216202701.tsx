import React, { useState, useCallback } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { charactersData } from '@/data/characters';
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
    const favorites = charactersData.filter(char => favoriteIds.includes(char.id));
    setFavoriteCharacters(favorites);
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
            await favoriteService.removeFavorite(character.id);
            loadFavorites();
          }
        }
      ]
    );
  };

  const renderCharacterItem = ({ item }: { item: Character }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/character/${item.id}`)}
      onLongPress={() => handleRemoveFavorite(item)}
      activeOpacity={0.7}
    >
      <ThemedView style={styles.cardContent}>
        <ThemedView style={styles.leftContent}>
          <ThemedText style={styles.character}>{item.character}</ThemedText>
          <ThemedView style={styles.textContainer}>
            <ThemedText style={styles.pinyin}>{item.pinyin}</ThemedText>
            <ThemedText style={styles.meaning}>{item.meaning}</ThemedText>
          </ThemedView>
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
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  character: {
    fontSize: 48,
    fontWeight: 'bold',
    marginRight: 20,
  },
  textContainer: {
    flex: 1,
  },
  pinyin: {
    fontSize: 18,
    color: '#666',
    marginBottom: 4,
  },
  meaning: {
    fontSize: 16,
  },
  heartIcon: {
    fontSize: 30,
    marginLeft: 10,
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
