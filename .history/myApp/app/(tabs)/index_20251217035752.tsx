import React from 'react';
import { StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { chineseAPI } from '@/services/chineseAPI';
import { Character } from '@/types/character';

/**
 * Màn hình Trang chủ - Home
 * Hiển thị danh sách tất cả chữ Hán
 */
export default function HomeScreen() {
  const characters = chineseAPI.getAllCharacters();
  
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
          <ThemedText style={styles.meaning} numberOfLines={2}>{item.vietnamese}</ThemedText>
        </ThemedView>
      </ThemedView>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title" style={styles.title}>Hanzii Mini 📚</ThemedText>
        <ThemedText style={styles.subtitle}>300 từ Hán-Việt cơ bản</ThemedText>
      </ThemedView>
      
      <FlatList
        data={characters}
        renderItem={renderCharacterItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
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
    gap: 15,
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
    color: '#007AFF',
  },
  meaning: {
    fontSize: 14,
    color: '#666',
  },
});

