import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  PanResponder, Switch,
} from 'react-native';
// @ts-ignore
import Svg, { Path, Circle, Line } from 'react-native-svg';
import * as Speech from 'expo-speech';

interface Props {
  character: string;
  onQuizModeChange?: (active: boolean) => void;
  onAllStrokesDone?: () => void;
}

interface StrokeData {
  strokes: string[];
  medians: number[][][];
}

interface Point { x: number; y: number; }

const CANVAS = 300;
const SCALE = CANVAS / 1024;

export function StrokeOrderAnimation({ character, onQuizModeChange, onAllStrokesDone }: Props) {
  const chars = character.split('');
  const [charIdx, setCharIdx] = useState(0);
  const [strokeData, setStrokeData] = useState<StrokeData | null>(null);
  const [loading, setLoading] = useState(true);

  // Quiz mode state
  const [quizMode, setQuizMode] = useState(false);
  const [quizStroke, setQuizStroke] = useState(0);
  const [completedStrokes, setCompletedStrokes] = useState<string[]>([]);
  const [userPath, setUserPath] = useState<Point[]>([]);
  const [showGuide, setShowGuide] = useState(true);
  const [showDone, setShowDone] = useState(false);

  // Animation state
  const [animStroke, setAnimStroke] = useState(-1);       // nét đã hoàn thành < index này
  const [drawingPoints, setDrawingPoints] = useState(0);  // step 1→40 của nét hiện tại
const [isAnimating, setIsAnimating] = useState(false);
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const containerRef = useRef<View>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const currentChar = chars[charIdx];

  useEffect(() => {
    loadStroke();
    return () => { if (animRef.current) clearTimeout(animRef.current); };
  }, [currentChar]);

  const loadStroke = async () => {
    setLoading(true);
    setQuizStroke(0);
    setCompletedStrokes([]);
    setUserPath([]);
    setAnimStroke(-1);
    setIsAnimating(false);
    try {
      const res = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${currentChar}.json`);
      setStrokeData(res.ok ? await res.json() : null);
    } catch {
      setStrokeData(null);
    }
    setLoading(false);
  };

  // Animate step 1→STEPS dọc theo median, mỗi nét ~700ms
  const animateStroke = (strokeIndex: number, data: StrokeData) => {
    if (strokeIndex >= data.strokes.length) {
      setAnimStroke(data.strokes.length);
      setDrawingPoints(0);
      setIsAnimating(false);
      return;
    }

    setAnimStroke(strokeIndex);
    setDrawingPoints(0);

    const median = data.medians[strokeIndex];
    if (!median || median.length === 0) {
      animRef.current = setTimeout(() => animateStroke(strokeIndex + 1, data), 600);
      return;
    }

    const STEPS = 40;
    const STEP_MS = 700 / STEPS;
    let step = 1;

    const drawNext = () => {
      setDrawingPoints(step);
      if (step >= STEPS) {
        animRef.current = setTimeout(() => animateStroke(strokeIndex + 1, data), 350);
        return;
      }
      step++;
      animRef.current = setTimeout(drawNext, STEP_MS);
    };
    animRef.current = setTimeout(drawNext, STEP_MS);
  };

  const animate = () => {
    if (!strokeData) return;
    if (animRef.current) clearTimeout(animRef.current);
    setAnimStroke(0);
    setDrawingPoints(0);
    setIsAnimating(true);
    animateStroke(0, strokeData);
  };

  const resetQuiz = () => {
    setQuizStroke(0);
    setCompletedStrokes([]);
    setUserPath([]);
    setShowDone(false);
  };

  const acceptStroke = () => {
    if (!strokeData) return;
    const next = [...completedStrokes, strokeData.strokes[quizStroke]];
    setCompletedStrokes(next);
    setUserPath([]);
    if (quizStroke + 1 < strokeData.strokes.length) {
      setQuizStroke(q => q + 1);
    } else {
      setShowDone(true);
      onAllStrokesDone?.();
    }
  };

  const checkStroke = () => {
    if (!strokeData || userPath.length < 5) { setUserPath([]); return; }

    let len = 0;
    for (let i = 1; i < userPath.length; i++) {
      const dx = userPath[i].x - userPath[i-1].x;
      const dy = userPath[i].y - userPath[i-1].y;
      len += Math.sqrt(dx*dx + dy*dy);
    }
    if (len < 20) { setUserPath([]); return; }

    const median = strokeData.medians[quizStroke];
    if (!median?.length) { acceptStroke(); return; }

    // Convert median từ hanzi-space (0-1024, Y ngược) về pixel space (0-CANVAS)
    const cs = { x: median[0][0] * SCALE, y: CANVAS - median[0][1] * SCALE };
    const ce = { x: median[median.length-1][0] * SCALE, y: CANVAS - median[median.length-1][1] * SCALE };
    const us = userPath[0];
    const ue = userPath[userPath.length-1];
    const T = CANVAS * 0.25; // 25% canvas tolerance

    const dist = (a: Point, b: Point) => Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2);
    if (dist(us, cs) < T && dist(ue, ce) < T) {
      acceptStroke();
    } else if (dist(us, ce) < T && dist(ue, cs) < T) {
      // Vẽ ngược chiều — vẫn chấp nhận với penalty nhỏ
      acceptStroke();
    } else {
      setUserPath([]);
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => quizMode,
    onMoveShouldSetPanResponder: () => quizMode,
    onPanResponderGrant: evt => {
      containerRef.current?.measure((_x, _y, _w, _h, px, py) => setOffset({ x: px, y: py }));
      const { pageX, pageY } = evt.nativeEvent;
      setUserPath([{ x: pageX - offset.x, y: pageY - offset.y }]);
    },
    onPanResponderMove: evt => {
      const { pageX, pageY } = evt.nativeEvent;
      setUserPath(p => [...p, { x: pageX - offset.x, y: pageY - offset.y }]);
    },
    onPanResponderRelease: () => { if (quizMode) setTimeout(checkStroke, 50); },
  });

  const pathFromPoints = (pts: Point[]) => {
    if (!pts.length) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  };

  const speak = () => {
    Speech.stop();
    Speech.speak(currentChar, { language: 'zh-CN', rate: 0.7 });
  };

  if (loading) return (
    <View style={s.center}>
      <ActivityIndicator color="#667eea" size="large" />
    </View>
  );

  if (!strokeData) return (
    <View style={s.center}>
      <Text style={{ color: '#8e8e93', fontSize: 14 }}>Không có dữ liệu nét viết</Text>
    </View>
  );

  return (
    <View style={s.wrapper}>
      {/* Top info bar */}
      <View style={s.infoBar}>
        <View style={s.infoLeft}>
          {/* Char tabs nếu từ ghép */}
          {chars.length > 1 && chars.map((c, i) => (
            <TouchableOpacity
              key={i}
              style={[s.charTab, charIdx === i && s.charTabActive]}
              onPress={() => { setCharIdx(i); }}
            >
              <Text style={[s.charTabText, charIdx === i && s.charTabTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
          {chars.length === 1 && (
            <TouchableOpacity onPress={speak} style={s.speakRow}>
              <Text style={s.infoHanzi}>{currentChar}</Text>
              <Text style={s.speakIcon}>🔊</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={s.infoRight}>
          <Text style={s.toggleLabel}>Viết tự do</Text>
          <Switch
            value={quizMode}
            onValueChange={v => {
              setQuizMode(v);
              resetQuiz();
              onQuizModeChange?.(v);
              if (!v) { setIsAnimating(false); animate(); }
              else { if (animRef.current) clearTimeout(animRef.current); setIsAnimating(false); }
            }}
            trackColor={{ false: '#3a3a4f', true: '#667eea' }}
            thumbColor="#fff"
            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
          />
        </View>
      </View>

      {/* Canvas */}
      <View
        ref={containerRef}
        style={s.canvas}
        {...(quizMode ? panResponder.panHandlers : {})}
        onLayout={() => {
          setTimeout(() => {
            containerRef.current?.measure((_x, _y, _w, _h, px, py) => setOffset({ x: px, y: py }));
          }, 100);
        }}
      >
        {/* Grid lines */}
        <Svg width={CANVAS} height={CANVAS} style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* Dashed cross */}
          <Line x1={CANVAS/2} y1={0} x2={CANVAS/2} y2={CANVAS} stroke="#2a2a3a" strokeWidth="1" strokeDasharray="6,4" />
          <Line x1={0} y1={CANVAS/2} x2={CANVAS} y2={CANVAS/2} stroke="#2a2a3a" strokeWidth="1" strokeDasharray="6,4" />
          {/* Diagonal guides */}
          <Line x1={0} y1={0} x2={CANVAS} y2={CANVAS} stroke="#1e1e2e" strokeWidth="1" strokeDasharray="6,4" />
          <Line x1={CANVAS} y1={0} x2={0} y2={CANVAS} stroke="#1e1e2e" strokeWidth="1" strokeDasharray="6,4" />
        </Svg>

        {/* Hanzi SVG — viewBox căn chữ vào giữa ô */}
        <Svg width={CANVAS} height={CANVAS} viewBox="0 0 1024 1024" pointerEvents="none">
          {/* flip Y: translate xuống 1024 rồi scale Y = -1 */}
          {/* Guide outline mờ — ẩn trong quiz mode */}
          {showGuide && !quizMode && strokeData.strokes.map((stroke, i) => (
            <Path key={`g${i}`} d={stroke} stroke="#2d3050" strokeWidth="24" fill="none"
              strokeLinecap="round" strokeLinejoin="round"
              transform="scale(1,-1) translate(0,-900)" />
          ))}

          {quizMode ? (
            <>
              {completedStrokes.map((stroke, i) => (
                <Path key={`c${i}`} d={stroke} stroke="#8e8e93" strokeWidth="24" fill="none"
                  strokeLinecap="round" strokeLinejoin="round"
                  transform="scale(1,-1) translate(0,-900)" />
              ))}
            </>
          ) : (
            <>
              {/* Các nét đã hoàn thành */}
              {strokeData.strokes.slice(0, animStroke).map((stroke, i) => (
                <Path key={`a${i}`} d={stroke} stroke="#8e8e93" strokeWidth="24" fill="none"
                  strokeLinecap="round" strokeLinejoin="round"
                  transform="scale(1,-1) translate(0,-900)" />
              ))}

              {/* Nét đang vẽ — hiện stroke thực với opacity tăng dần + dot ở đầu bút trên median */}
              {animStroke >= 0 && animStroke < strokeData.strokes.length && drawingPoints > 0 && (() => {
                const STEPS = 40;
                const progress = drawingPoints / STEPS;
                const median = strokeData.medians[animStroke];
                // Vị trí đầu bút trên median
                const tip = median && median.length >= 2
                  ? median[Math.min(median.length - 1, Math.round(progress * (median.length - 1)))]
                  : null;
                return (
                  <>
                    {/* Stroke thực hiện với opacity tăng dần theo progress */}
                    <Path
                      d={strokeData.strokes[animStroke]}
                      stroke="#4a7aff"
                      strokeWidth="24"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.3 + progress * 0.7}
                      transform="scale(1,-1) translate(0,-900)"
                    />
                    {/* Dot nhỏ ở đầu bút theo vị trí median */}
                    {tip && (
                      <Circle cx={tip[0]} cy={tip[1]} r="45" fill="#6b93ff" opacity="0.95"
                        transform="scale(1,-1) translate(0,-900)" />
                    )}
                  </>
                );
              })()}
            </>
          )}
        </Svg>

        {/* User drawing overlay — vẽ trong không gian pixel CANVAS */}
        {quizMode && userPath.length > 1 && (
          <Svg width={CANVAS} height={CANVAS} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={pathFromPoints(userPath)} stroke="#fff" strokeWidth="8"
              fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
          </Svg>
        )}

        {/* Stroke counter */}
        <View style={s.strokeCounter}>
          <Text style={s.strokeCounterText}>
            {quizMode
              ? `${completedStrokes.length}/${strokeData.strokes.length}`
              : `${Math.max(0, animStroke)}/${strokeData.strokes.length}`
            }
          </Text>
        </View>
      </View>

      {/* Bottom controls */}
      <View style={s.controls}>
        {/* Prev char / char selector */}
        <TouchableOpacity style={s.ctrlBtn} onPress={speak}>
          <Text style={s.ctrlBtnText}>🔊</Text>
        </TouchableOpacity>

        {/* Reset / replay */}
        <TouchableOpacity
          style={[s.ctrlBtn, s.ctrlBtnPrimary]}
          onPress={() => {
            if (quizMode) { resetQuiz(); }
            else if (isAnimating) { if (animRef.current) clearTimeout(animRef.current); setIsAnimating(false); }
            else { animate(); }
          }}
        >
          <Text style={s.ctrlBtnText}>
            {quizMode ? '↺' : isAnimating ? '⏸' : '▶'}
          </Text>
        </TouchableOpacity>

        {/* Toggle guide */}
        <TouchableOpacity
          style={[s.ctrlBtn, showGuide && s.ctrlBtnActive]}
          onPress={() => setShowGuide(v => !v)}
        >
          <Text style={s.ctrlBtnText}>{showGuide ? '👁' : '🙈'}</Text>
        </TouchableOpacity>
      </View>

      {/* Stroke order preview (dots) */}
      {!quizMode && (
        <View style={s.strokeDots}>
          {strokeData.strokes.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => setAnimStroke(i + 1)}>
              <View style={[
                s.dot,
                i < Math.max(0, animStroke) && s.dotDone,
                i === animStroke && s.dotCurrent,
              ]} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Quiz instructions */}
      {quizMode && quizStroke < strokeData.strokes.length && (
        <View style={s.hint}>
          <Text style={s.hintText}>
            Nét {quizStroke + 1}/{strokeData.strokes.length}
          </Text>
          <TouchableOpacity onPress={acceptStroke}>
            <Text style={s.skipText}>Bỏ qua</Text>
          </TouchableOpacity>
        </View>
      )}
      {quizMode && quizStroke >= strokeData.strokes.length && !showDone && completedStrokes.length > 0 && (
        <View style={s.hint}>
          <Text style={[s.hintText, { color: '#38ef7d' }]}>✅ Hoàn thành {strokeData.strokes.length} nét!</Text>
          <TouchableOpacity onPress={resetQuiz}>
            <Text style={s.skipText}>Viết lại</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Popup hoàn thành */}
      {showDone && (
        <View style={s.doneOverlay}>
          <View style={s.doneBox}>
            <Text style={s.doneEmoji}>🎉</Text>
            <Text style={s.doneTitle}>Xuất sắc!</Text>
            <Text style={s.doneDesc}>Bạn đã viết đúng chữ "{currentChar}"</Text>
            <Text style={s.doneDesc}>{strokeData.strokes.length} nét hoàn chỉnh</Text>
            <View style={s.doneBtns}>
              <TouchableOpacity style={s.doneRetry} onPress={resetQuiz}>
                <Text style={s.doneRetryText}>Viết lại</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.doneDone} onPress={() => {
                setShowDone(false);
                setQuizMode(false);
                onQuizModeChange?.(false);
                animate();
              }}>
                <Text style={s.doneDoneText}>Xong ✓</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#0d1117', borderRadius: 16, overflow: 'hidden', marginVertical: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, backgroundColor: '#0d1117' },

  infoBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: '#0d1117',
    borderBottomWidth: 1, borderBottomColor: '#1c1c2e',
  },
  infoLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  speakRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoHanzi: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  speakIcon: { fontSize: 20 },
  toggleLabel: { fontSize: 13, color: '#8e8e93' },

  charTab: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 10, backgroundColor: '#1c1c2e',
  },
  charTabActive: { backgroundColor: '#667eea' },
  charTabText: { fontSize: 20, color: '#8e8e93' },
  charTabTextActive: { color: '#fff' },

  canvas: {
    width: CANVAS, height: CANVAS,
    alignSelf: 'center',
    backgroundColor: '#111118',
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 16,
    position: 'relative',
  },

  strokeCounter: {
    position: 'absolute', bottom: 8, right: 10,
  },
  strokeCounterText: { color: '#3a3a5a', fontSize: 13, fontWeight: '600' },

  controls: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 20, paddingVertical: 8,
    backgroundColor: '#0d1117',
  },
  ctrlBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#1c1c2e', justifyContent: 'center', alignItems: 'center',
  },
  ctrlBtnPrimary: { backgroundColor: '#667eea', width: 60, height: 60, borderRadius: 30 },
  ctrlBtnActive: { backgroundColor: '#2d2d4f', borderWidth: 1, borderColor: '#667eea' },
  ctrlBtnText: { fontSize: 22 },

  strokeDots: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'center', gap: 6,
    paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12,
    backgroundColor: '#0d1117',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2d2d3f' },
  dotDone: { backgroundColor: '#e8634a' },
  dotCurrent: { backgroundColor: '#4a7aff', transform: [{ scale: 1.4 }] },

  hint: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: 20, marginTop: 0, marginBottom: 12,
    backgroundColor: '#1c1c2e', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
  },
  hintText: { color: '#8e8e93', fontSize: 13 },
  skipText: { color: '#667eea', fontSize: 13, fontWeight: '600' },

  doneOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center',
    zIndex: 100,
  },
  doneBox: {
    backgroundColor: '#1c1c2e', borderRadius: 24,
    padding: 28, alignItems: 'center', marginHorizontal: 24,
    borderWidth: 1, borderColor: '#38ef7d',
  },
  doneEmoji: { fontSize: 56, marginBottom: 12 },
  doneTitle: { fontSize: 26, fontWeight: 'bold', color: '#38ef7d', marginBottom: 8 },
  doneDesc: { fontSize: 15, color: '#8e8e93', textAlign: 'center', marginBottom: 4 },
  doneBtns: { flexDirection: 'row', gap: 12, marginTop: 20 },
  doneRetry: {
    paddingVertical: 12, paddingHorizontal: 24,
    borderRadius: 12, backgroundColor: '#2d2d3f',
    borderWidth: 1, borderColor: '#3a3a4f',
  },
  doneRetryText: { color: '#8e8e93', fontSize: 15, fontWeight: '600' },
  doneDone: {
    paddingVertical: 12, paddingHorizontal: 24,
    borderRadius: 12, backgroundColor: '#38ef7d',
  },
  doneDoneText: { color: '#0d1117', fontSize: 15, fontWeight: 'bold' },
});
