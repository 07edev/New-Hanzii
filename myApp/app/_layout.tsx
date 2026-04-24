import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider } from '@/context/AuthContext';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootNavigator() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/register" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen name="ai-lesson/index" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="ai-lesson/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="ai-lesson/review/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="character/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="account" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="srs-review" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/[id]/flashcard" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/[id]/quiz" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/[id]/writing" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/[id]/pronunciation" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/flashcard" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/quiz" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/writing" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/pronunciation" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lessons" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lesson/[lessonId]" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lesson/[lessonId]/flashcard" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lesson/[lessonId]/quiz" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lesson/[lessonId]/writing" options={{ headerShown: false }} />
        <Stack.Screen name="notebook/hsk/[id]/lesson/[lessonId]/pronunciation" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
