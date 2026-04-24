import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { getHskLessons, HskLesson } from '@/data/hsk';

const HSK_COLORS: Record<string, readonly [string, string]> = {
  hsk1: ['#11998e', '#38ef7d'],
  hsk2: ['#667eea', '#764ba2'],
  hsk3: ['#f093fb', '#f5576c'],
  hsk4: ['#4776e6', '#8e54e9'],
};

export default function HskLessonsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const lessons = getHskLessons(id ?? '');
  const colors = HSK_COLORS[id ?? ''] ?? (['#667eea', '#764ba2'] as const);
  const [doneSet, setDoneSet] = useState<Set<string>>(new Set());

  useEffect(() => {
    AsyncStorage.getItem(`@hsk_done_${id}`).then(val => {
      if (val) setDoneSet(new Set(JSON.parse(val)));
    });
  }, [id]);

  const renderLesson = ({ item }: { item: HskLesson }) => {
    const done = doneSet.has(item.id);
    return (
      <TouchableOpacity
        style={s.lessonCard}
        activeOpacity={0.8}
        onPress={() => router.push(`/notebook/hsk/${id}/lesson/${item.id}` as any)}
      >
        <LinearGradient
          colors={done ? ['#2d2d3f', '#2d2d3f'] : [colors[0] + '22', colors[1] + '11']}
          style={s.lessonCardInner}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        >
          <View style={[s.lessonNum, { backgroundColor: done ? '#2d2d3f' : colors[0] }]}>
            {done
              ? <MaterialIcons name="check" size={18} color="#38ef7d" />
              : <Text style={s.lessonNumText}>{item.lesson}</Text>
            }
          </View>
          <View style={s.lessonInfo}>
            <Text style={s.lessonTitle}>{item.title}</Text>
            <Text style={s.lessonTitleVi}>{item.titleVi}</Text>
            <Text style={s.lessonCount}>{item.words.length} từ</Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={done ? '#555' : colors[0]} />
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={s.container}>
      <LinearGradient colors={[colors[0], colors[1]]} style={[s.header, { paddingTop: insets.top + 12 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Bài học theo chủ đề</Text>
          <Text style={s.headerSub}>{lessons.length} bài · {lessons.reduce((a, l) => a + l.words.length, 0)} từ</Text>
        </View>
        <View style={s.progressBadge}>
          <Text style={s.progressBadgeText}>{doneSet.size}/{lessons.length}</Text>
        </View>
      </LinearGradient>

      <FlatList
        data={lessons}
        keyExtractor={item => item.id}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        renderItem={renderLesson}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 20,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  progressBadge: {
    backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  progressBadgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  list: { padding: 16, gap: 10 },

  lessonCard: { borderRadius: 16, overflow: 'hidden' },
  lessonCardInner: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 16,
    borderWidth: 1, borderColor: '#2d2d3f',
  },
  lessonNum: {
    width: 40, height: 40, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  lessonNumText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  lessonInfo: { flex: 1 },
  lessonTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  lessonTitleVi: { fontSize: 13, color: '#8e8e93', marginTop: 2 },
  lessonCount: { fontSize: 12, color: '#555', marginTop: 4 },
});
