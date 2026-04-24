import AsyncStorage from '@react-native-async-storage/async-storage';

import { Platform } from 'react-native';

const API_BASE =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3000'      // Android emulator
    : Platform.OS === 'web'
    ? 'http://localhost:3000'     // Web browser
    : 'http://192.168.1.4:3000'; // iOS thật

const TOKEN_KEY = '@hanzii_token';
const USER_KEY  = '@hanzii_user';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  isPremium?: boolean;
}

async function post(path: string, body: object) {
  const url = `${API_BASE}${path}`;
  console.log('[authService] POST', url);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    console.log('[authService] response', data);
    return data;
  } catch (err) {
    console.error('[authService] fetch error', err);
    return { success: false, error: 'Không kết nối được server' };
  }
}

export const authService = {
  async register(email: string, username: string, password: string, displayName?: string) {
    const data = await post('/api/auth/register', { email, username, password, displayName });
    if (data.success) {
      await AsyncStorage.setItem(TOKEN_KEY, data.data.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.data.user));
    }
    return data;
  },

  async login(email: string, password: string) {
    const data = await post('/api/auth/login', { email, password });
    if (data.success) {
      await AsyncStorage.setItem(TOKEN_KEY, data.data.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.data.user));
    }
    return data;
  },

  async logout() {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },

  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
  },

  async getUser(): Promise<AuthUser | null> {
    const raw = await AsyncStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  async isLoggedIn(): Promise<boolean> {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    return !!token;
  },
};
