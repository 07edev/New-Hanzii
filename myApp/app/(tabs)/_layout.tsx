import { Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { statisticsService } from '@/services/statisticsService';

export default function TabLayout() {
  // Theo dõi thời gian sử dụng app
  useEffect(() => {
    // Bắt đầu session khi mở app
    statisticsService.startSession();

    // Theo dõi trạng thái app
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // App vào background -> lưu thời gian
        statisticsService.endSession();
      } else if (nextAppState === 'active') {
        // App trở lại foreground -> bắt đầu session mới
        statisticsService.startSession();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      // Cleanup khi unmount
      statisticsService.endSession();
      subscription.remove();
    };
  }, []);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#667eea',
        tabBarInactiveTintColor: '#8e8e93',
        tabBarStyle: {
          backgroundColor: '#0d1117',
          borderTopColor: '#1c1c2e',
          borderTopWidth: 1,
        },
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Tra cứu',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="magnifyingglass" color={color} />,
        }}
      />
      <Tabs.Screen
        name="translate"
        options={{
          title: 'Dịch',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="globe" color={color} />,
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: 'Luyện tập',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="star.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="notebook"
        options={{
          title: 'Sổ tay',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="book.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="favorite"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
