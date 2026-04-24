import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, TextInput, Text, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Character } from '@/types/character';
import { chineseAPI } from '@/services/chineseAPI';
import { searchHistoryService, SearchHistoryItem } from '@/services/searchHistoryService';
import { statisticsService } from '@/services/statisticsService';


/**
 * Màn hình Tra cứu - Search
 * Tìm kiếm online qua API + lưu lịch sử
 */
export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Character[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Load lịch sử khi màn hình focus
  useFocusEffect(
    useCallback(() => {
      loadSearchHistory();
    }, [])
  );

  const loadSearchHistory = async () => {
    const history = await searchHistoryService.getHistory();
    setSearchHistory(history);
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;

    setIsSearching(true);
    setHasSearched(true);
    
    try {
      // Tìm kiếm qua API
      const apiResults = await chineseAPI.searchCharacter(query);
      
      setSearchResults(apiResults);
      
      // Lưu vào lịch sử nếu tìm thấy
      if (apiResults.length > 0) {
        await searchHistoryService.addToHistory(query);
        await loadSearchHistory();
        // Ghi nhận tra cứu vào thống kê
        await statisticsService.recordSearch(apiResults[0]?.id);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Tìm kiếm với debounce
  useEffect(() => {
    const delaySearch = setTimeout(() => {
      if (searchQuery.trim()) {
        handleSearch(searchQuery);
      } else {
        setSearchResults([]);
        setHasSearched(false);
      }
    }, 400);

    return () => clearTimeout(delaySearch);
  }, [searchQuery]);

  const handleHistoryItemPress = (query: string) => {
    setSearchQuery(query);
  };

  const handleDeleteHistory = async (query: string) => {
    await searchHistoryService.removeFromHistory(query);
    await loadSearchHistory();
  };

  const renderHistoryItem = ({ item }: { item: SearchHistoryItem }) => (
    <TouchableOpacity
      style={styles.historyItem}
      onPress={() => handleHistoryItemPress(item.query)}
    >
      <ThemedText style={styles.historyIcon}>🕐</ThemedText>
      <ThemedText style={styles.historyQuery}>{item.query}</ThemedText>
      <TouchableOpacity
        onPress={() => handleDeleteHistory(item.query)}
        style={styles.deleteButton}
      >
        <ThemedText style={styles.deleteIcon}>✕</ThemedText>
      </TouchableOpacity>
    </TouchableOpacity>
  );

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
        <ThemedText type="title" style={styles.title}>Tra cứu 🔍</ThemedText>
        <ThemedView style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm: 你, ni, hello, 你好..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {isSearching && (
            <ActivityIndicator 
              size="small" 
              color="#007AFF" 
              style={styles.loadingIndicator}
            />
          )}
        </ThemedView>
        {searchResults.length > 0 && hasSearched && (
          <ThemedText style={styles.modeIndicator}>
            📚 {searchResults.length} kết quả từ CC-CEDICT
          </ThemedText>
        )}
      </ThemedView>

      {!searchQuery.trim() && searchHistory.length > 0 ? (
        <ThemedView style={styles.historySection}>
          <ThemedView style={styles.historyHeader}>
            <ThemedText style={styles.historyTitle}>Lịch sử tìm kiếm</ThemedText>
            <TouchableOpacity onPress={async () => {
              await searchHistoryService.clearHistory();
              await loadSearchHistory();
            }}>
              <ThemedText style={styles.clearButton}>Xóa tất cả</ThemedText>
            </TouchableOpacity>
          </ThemedView>
          <FlatList
            data={searchHistory}
            renderItem={renderHistoryItem}
            keyExtractor={(item) => item.timestamp.toString()}
            contentContainerStyle={styles.historyList}
          />
        </ThemedView>
      ) : (
        <FlatList
          data={searchResults}
          renderItem={renderCharacterItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            hasSearched ? (
              <ThemedView style={styles.emptyContainer}>
                <ThemedText style={styles.emptyIcon}>🔍</ThemedText>
                <ThemedText style={styles.emptyText}>
                  {isSearching ? 'Đang tìm kiếm...' : `Không tìm thấy kết quả cho "${searchQuery}"`}
                </ThemedText>
                <ThemedText style={styles.emptyHint}>
                  Thử tìm: 你, hǎo, yêu
                </ThemedText>
              </ThemedView>
            ) : null
          }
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
    minWidth: 60,
    height: 60,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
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
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    textAlign: 'center',
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 15,
  },
  emptyHint: {
    fontSize: 14,
    opacity: 0.5,
    marginTop: 10,
    textAlign: 'center',
  },
  loadingIndicator: {
    position: 'absolute',
    right: 15,
    top: 15,
  },
  modeIndicator: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 8,
    fontStyle: 'italic',
  },
  historySection: {
    flex: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  clearButton: {
    fontSize: 14,
    color: '#FF3B30',
  },
  historyList: {
    padding: 15,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.05)',
  },
  historyIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  historyQuery: {
    flex: 1,
    fontSize: 16,
  },
  deleteButton: {
    padding: 4,
  },
  deleteIcon: {
    fontSize: 20,
    color: '#999',
  },
});
