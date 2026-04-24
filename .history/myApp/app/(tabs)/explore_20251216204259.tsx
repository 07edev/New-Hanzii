import React, { useState, useMemo } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, TextInput, Text } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { charactersData } from '@/data/characters';
import { Character } from '@/types/character';

/**
 * Màn hình Tra cứu - Search
 * Tìm kiếm realtime theo chữ Hán, Pinyin hoặc nghĩa
 */
export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');

  // Tìm kiếm realtime - lọc dữ liệu khi người dùng gõ
  const filteredCharacters = useMemo(() => {
    if (!searchQuery.trim()) {
      return charactersData;
    }

    const query = searchQuery.toLowerCase();
    return charactersData.filter(char =>
      char.character.toLowerCase().includes(query) ||
      char.pinyin.toLowerCase().includes(query) ||
      char.meaning.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const renderCharacterItem = ({ item }: { item: Character }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/character/${item.id}`)}
      activeOpacity={0.7}
    >
      <ThemedView style={styles.cardContent}>
        <ThemedView style={styles.characterContainer}>
          <Text style={styles.character}>{item.character}</Text>
        </ThemedView>
        <ThemedView style={styles.infoContainer}>
          <ThemedText style={styles.pinyin}>{item.pinyin}</ThemedText>
          <ThemedText style={styles.meaning} numberOfLines={2}>{item.meaning}</ThemedText>
        </ThemedView>
      </ThemedView>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>Tra cứu 🔍</ThemedText>
        <ThemedView style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo chữ Hán, Pinyin hoặc nghĩa..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
        </ThemedView>
      </ThemedView>

      <FlatList
        data={filteredCharacters}
        renderItem={renderCharacterItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <ThemedView style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>
              Không tìm thấy kết quả cho "{searchQuery}"
            </ThemedText>
          </ThemedView>
        }
      />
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
    marginBottom: 15,
  },
  searchContainer: {
    borderRadius: 12,
    padding: 3,
    backgroundColor: '#f0f0f0',
  },
  searchInput: {
    height: 50,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#000',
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
    gap: 15,
  },
  characterContainer: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 10,
  },
  character: {
    fontSize: 32,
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
    color: '#007AFF',
  },
  meaning: {
    fontSize: 14,
    color: '#666',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    textAlign: 'center',
  },
});
