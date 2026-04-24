import { api } from './apiClient';

export interface Deck {
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  _count?: { words: number };
  learnedCount?: number;
}

export interface DeckWord {
  id: string;
  deckId: string;
  wordId: string;
  note?: string;
  addedAt: string;
  word: {
    id: string;
    hanzi: string;
    pinyin: string;
    vietnamese: string;
    hskLevel?: number;
    strokeCount?: number;
  };
}

export const deckService = {
  async getDecks(): Promise<Deck[]> {
    const res = await api.get<Deck[]>('/api/decks');
    return res.success ? res.data! : [];
  },

  async createDeck(name: string, description?: string): Promise<Deck | null> {
    const res = await api.post<Deck>('/api/decks', { name, description });
    return res.success ? res.data! : null;
  },

  async deleteDeck(deckId: string): Promise<boolean> {
    const res = await api.delete(`/api/decks/${deckId}`);
    return res.success;
  },

  async getDeckWords(deckId: string): Promise<DeckWord[]> {
    const res = await api.get<{ words: DeckWord[] }>(`/api/decks/${deckId}`);
    return res.success ? res.data!.words : [];
  },

  async addWord(deckId: string, wordId: string, note?: string): Promise<boolean> {
    const res = await api.post(`/api/decks/${deckId}/words`, { wordId, note });
    return res.success;
  },

  async removeWord(deckId: string, wordId: string): Promise<boolean> {
    const res = await api.delete(`/api/decks/${deckId}/words/${wordId}`);
    return res.success;
  },

  // SRS: submit review result (quality: 5=easy, 3=hard, 1=again)
  async reviewWord(wordId: string, quality: 1 | 3 | 5): Promise<boolean> {
    const res = await api.post('/api/srs/review', { wordId, quality });
    return res.success;
  },

  async getDeckStats(deckId: string): Promise<{ total: number; learned: number; percent: number }> {
    const res = await api.get<{ total: number; learned: number; percent: number }>(`/api/srs/stats?deckId=${deckId}`);
    return res.success ? res.data! : { total: 0, learned: 0, percent: 0 };
  },
};
