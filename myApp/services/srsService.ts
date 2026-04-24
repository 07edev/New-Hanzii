import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@hanzii_srs';

// 5 mức SRS: 1=mới, 2=đang học, 3=quen, 4=nhớ tốt, 5=nhớ sâu
export type SrsLevel = 1 | 2 | 3 | 4 | 5;

export interface SrsCard {
  hanzi: string;
  level: SrsLevel;
  nextReview: number; // timestamp ms
  streak: number;     // số lần đúng liên tiếp
}

type SrsStore = Record<string, SrsCard>;

async function load(): Promise<SrsStore> {
  const val = await AsyncStorage.getItem(KEY);
  return val ? JSON.parse(val) : {};
}

async function save(store: SrsStore) {
  await AsyncStorage.setItem(KEY, JSON.stringify(store));
}

// Khoảng thời gian ôn tập theo mức (ms)
const INTERVALS: Record<SrsLevel, number> = {
  1: 0,
  2: 1 * 60 * 60 * 1000,       // 1 giờ
  3: 24 * 60 * 60 * 1000,      // 1 ngày
  4: 3 * 24 * 60 * 60 * 1000,  // 3 ngày
  5: 7 * 24 * 60 * 60 * 1000,  // 7 ngày
};

export async function recordAnswer(hanzi: string, correct: boolean): Promise<SrsCard> {
  const store = await load();
  const now = Date.now();
  const card = store[hanzi] ?? { hanzi, level: 1 as SrsLevel, nextReview: now, streak: 0 };

  if (correct) {
    card.streak += 1;
    const newLevel = Math.min(5, card.level + 1) as SrsLevel;
    card.level = newLevel;
    card.nextReview = now + INTERVALS[newLevel];
  } else {
    card.streak = 0;
    card.level = 1;
    card.nextReview = now;
  }

  store[hanzi] = card;
  await save(store);
  return card;
}

export async function getSrsStats(): Promise<{ counts: number[]; due: number }> {
  const store = await load();
  const cards = Object.values(store);
  const counts = [0, 0, 0, 0, 0]; // index 0 = level 1, ..., index 4 = level 5
  let due = 0;
  const now = Date.now();
  for (const card of cards) {
    counts[card.level - 1]++;
    if (card.nextReview <= now) due++;
  }
  return { counts, due };
}

export async function getDueCards(limit = 20): Promise<SrsCard[]> {
  const store = await load();
  const now = Date.now();
  return Object.values(store)
    .filter(c => c.nextReview <= now)
    .sort((a, b) => a.nextReview - b.nextReview)
    .slice(0, limit);
}

export const LEVEL_LABELS: Record<SrsLevel, string> = {
  1: 'Mới',
  2: 'Đang học',
  3: 'Quen',
  4: 'Nhớ tốt',
  5: 'Nhớ sâu',
};

export const LEVEL_COLORS: Record<SrsLevel, string> = {
  1: '#ff4d4f',
  2: '#fa8c16',
  3: '#fadb14',
  4: '#52c41a',
  5: '#667eea',
};
