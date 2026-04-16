import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  useAnimatedProps,
  FadeIn,
  FadeInDown,
  FadeInRight,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type Mode = 'stopwatch' | 'timer';
type Lap = { id: number; time: number; delta: number };

function formatTime(ms: number): string {
  const totalSecs = Math.floor(ms / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const millis = Math.floor((ms % 1000) / 10);
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${millis.toString().padStart(2, '0')}`;
}

function formatTimerDisplay(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function TimerScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('stopwatch');

  // ─── Stopwatch state ───
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [laps, setLaps] = useState<Lap[]>([]);
  const swInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const swStart = useRef(0);

  // ─── Timer state ───
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerTotal, setTimerTotal] = useState(300); // 5 min default
  const [timerHours, setTimerHours] = useState(0);
  const [timerMins, setTimerMins] = useState(5);
  const [timerSecs, setTimerSecs] = useState(0);
  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Stopwatch logic ───
  const startStopwatch = () => {
    swStart.current = Date.now() - swElapsed;
    swInterval.current = setInterval(() => {
      setSwElapsed(Date.now() - swStart.current);
    }, 16);
    setSwRunning(true);
  };

  const stopStopwatch = () => {
    if (swInterval.current) clearInterval(swInterval.current);
    setSwRunning(false);
  };

  const resetStopwatch = () => {
    if (swInterval.current) clearInterval(swInterval.current);
    setSwRunning(false);
    setSwElapsed(0);
    setLaps([]);
  };

  const addLap = () => {
    const prevLapTime = laps.length > 0 ? laps[0].time : 0;
    setLaps((l) => [
      { id: l.length + 1, time: swElapsed, delta: swElapsed - prevLapTime },
      ...l,
    ]);
  };

  // ─── Timer logic ───
  const startTimer = () => {
    const total = timerHours * 3600 + timerMins * 60 + timerSecs;
    if (total === 0) return;
    setTimerTotal(total);
    setTimerRemaining(timerRemaining > 0 ? timerRemaining : total);
    const startTime = Date.now();
    const startRemaining = timerRemaining > 0 ? timerRemaining : total;

    timerInterval.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = startRemaining - elapsed;
      if (remaining <= 0) {
        clearInterval(timerInterval.current!);
        setTimerRemaining(0);
        setTimerRunning(false);
        Alert.alert('⏰ Timer Complete!', 'Your countdown has finished.');
      } else {
        setTimerRemaining(remaining);
      }
    }, 200);
    setTimerRunning(true);
  };

  const pauseTimer = () => {
    if (timerInterval.current) clearInterval(timerInterval.current);
    setTimerRunning(false);
  };

  const resetTimer = () => {
    if (timerInterval.current) clearInterval(timerInterval.current);
    setTimerRunning(false);
    setTimerRemaining(0);
  };

  useEffect(() => {
    return () => {
      if (swInterval.current) clearInterval(swInterval.current);
      if (timerInterval.current) clearInterval(timerInterval.current);
    };
  }, []);

  // ─── Timer progress ring ───
  const timerProgress = timerTotal > 0 ? timerRemaining / timerTotal : 0;
  const circumference = 2 * Math.PI * 110;
  const strokeDashoffset = circumference * (1 - timerProgress);

  // ─── Adjust timer value ───
  const adjustValue = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    delta: number,
    max: number
  ) => {
    setter((v) => {
      const next = v + delta;
      if (next < 0) return max;
      if (next > max) return 0;
      return next;
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={Palette.gradientDark} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <Text style={styles.headerTitle}>
          {mode === 'stopwatch' ? 'Stopwatch' : 'Timer'}
        </Text>
      </Animated.View>

      {/* Mode Toggle */}
      <View style={styles.modeRow}>
        <Pressable
          onPress={() => setMode('stopwatch')}
          style={[styles.modeBtn, mode === 'stopwatch' && styles.modeBtnActive]}
        >
          <MaterialCommunityIcons
            name="timer-outline"
            size={18}
            color={mode === 'stopwatch' ? '#fff' : Palette.textMuted}
          />
          <Text style={[styles.modeText, mode === 'stopwatch' && styles.modeTextActive]}>
            Stopwatch
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('timer')}
          style={[styles.modeBtn, mode === 'timer' && styles.modeBtnActive]}
        >
          <MaterialCommunityIcons
            name="clock-outline"
            size={18}
            color={mode === 'timer' ? '#fff' : Palette.textMuted}
          />
          <Text style={[styles.modeText, mode === 'timer' && styles.modeTextActive]}>
            Timer
          </Text>
        </Pressable>
      </View>

      {mode === 'stopwatch' ? (
        /* ─── STOPWATCH ─── */
        <View style={styles.content}>
          {/* Time display */}
          <View style={styles.timeCircle}>
            <LinearGradient
              colors={Palette.gradientCard}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <Text style={styles.timeDisplay}>{formatTime(swElapsed)}</Text>
            {laps.length > 0 && (
              <Text style={styles.lapCount}>{laps.length} laps</Text>
            )}
          </View>

          {/* Controls */}
          <View style={styles.controlRow}>
            <Pressable
              onPress={resetStopwatch}
              style={[styles.controlBtn, styles.controlSecondary]}
            >
              <MaterialCommunityIcons name="restart" size={24} color={Palette.textSecondary} />
              <Text style={styles.controlTextSec}>Reset</Text>
            </Pressable>

            <Pressable
              onPress={swRunning ? stopStopwatch : startStopwatch}
              style={styles.controlBtnMain}
            >
              <LinearGradient
                colors={swRunning ? Palette.gradientWarm : Palette.gradientPrimary}
                style={styles.controlGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <MaterialCommunityIcons
                  name={swRunning ? 'pause' : 'play'}
                  size={32}
                  color="#fff"
                />
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={addLap}
              style={[styles.controlBtn, styles.controlSecondary]}
              disabled={!swRunning}
            >
              <MaterialCommunityIcons
                name="flag-variant"
                size={24}
                color={swRunning ? Palette.secondaryLight : Palette.textMuted}
              />
              <Text style={[styles.controlTextSec, !swRunning && { color: Palette.textMuted }]}>
                Lap
              </Text>
            </Pressable>
          </View>

          {/* Laps */}
          <ScrollView style={styles.lapList} showsVerticalScrollIndicator={false}>
            {laps.map((lap, index) => (
              <Animated.View
                key={lap.id}
                entering={FadeInRight.delay(index * 30).duration(300)}
                style={styles.lapRow}
              >
                <View style={styles.lapNumWrap}>
                  <Text style={styles.lapNum}>#{lap.id}</Text>
                </View>
                <Text style={styles.lapDelta}>{formatTime(lap.delta)}</Text>
                <Text style={styles.lapTotal}>{formatTime(lap.time)}</Text>
              </Animated.View>
            ))}
          </ScrollView>
        </View>
      ) : (
        /* ─── TIMER ─── */
        <View style={styles.content}>
          {timerRemaining > 0 || timerRunning ? (
            /* Active Timer */
            <View style={styles.timerActiveArea}>
              <View style={styles.timerRing}>
                <View style={styles.svgPlaceholder}>
                  {/* Progress ring as border */}
                  <View
                    style={[
                      styles.progressRingBg,
                      {
                        borderColor: 'rgba(124,58,237,0.12)',
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.progressRingFg,
                      {
                        borderColor: Palette.primary,
                        borderTopColor: timerProgress > 0.75 ? Palette.primary : 'transparent',
                        borderRightColor: timerProgress > 0.5 ? Palette.primary : 'transparent',
                        borderBottomColor: timerProgress > 0.25 ? Palette.primary : 'transparent',
                        borderLeftColor: timerProgress > 0 ? Palette.primary : 'transparent',
                        transform: [{ rotate: '-90deg' }],
                        opacity: timerProgress > 0 ? 1 : 0.2,
                      },
                    ]}
                  />
                  <View style={styles.timerCenter}>
                    <Text style={styles.timerTimeDisplay}>
                      {formatTimerDisplay(timerRemaining)}
                    </Text>
                    <Text style={styles.timerLabel}>remaining</Text>
                  </View>
                </View>
              </View>

              <View style={styles.controlRow}>
                <Pressable onPress={resetTimer} style={[styles.controlBtn, styles.controlSecondary]}>
                  <MaterialCommunityIcons name="restart" size={24} color={Palette.textSecondary} />
                  <Text style={styles.controlTextSec}>Reset</Text>
                </Pressable>
                <Pressable
                  onPress={timerRunning ? pauseTimer : startTimer}
                  style={styles.controlBtnMain}
                >
                  <LinearGradient
                    colors={timerRunning ? Palette.gradientWarm : Palette.gradientPrimary}
                    style={styles.controlGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <MaterialCommunityIcons
                      name={timerRunning ? 'pause' : 'play'}
                      size={32}
                      color="#fff"
                    />
                  </LinearGradient>
                </Pressable>
                <View style={[styles.controlBtn, styles.controlSecondary, { opacity: 0 }]} />
              </View>
            </View>
          ) : (
            /* Timer Picker */
            <View style={styles.timerPickerArea}>
              <Text style={styles.setTimerLabel}>Set Timer</Text>
              <View style={styles.pickerRow}>
                <TimeColumn label="Hours" value={timerHours} max={23} onChange={setTimerHours} />
                <Text style={styles.pickerColon}>:</Text>
                <TimeColumn label="Minutes" value={timerMins} max={59} onChange={setTimerMins} />
                <Text style={styles.pickerColon}>:</Text>
                <TimeColumn label="Seconds" value={timerSecs} max={59} onChange={setTimerSecs} />
              </View>

              {/* Quick presets */}
              <View style={styles.presetRow}>
                {[
                  { label: '1m', h: 0, m: 1, s: 0 },
                  { label: '5m', h: 0, m: 5, s: 0 },
                  { label: '10m', h: 0, m: 10, s: 0 },
                  { label: '15m', h: 0, m: 15, s: 0 },
                  { label: '30m', h: 0, m: 30, s: 0 },
                  { label: '1h', h: 1, m: 0, s: 0 },
                ].map((preset) => (
                  <Pressable
                    key={preset.label}
                    style={styles.presetChip}
                    onPress={() => {
                      setTimerHours(preset.h);
                      setTimerMins(preset.m);
                      setTimerSecs(preset.s);
                    }}
                  >
                    <Text style={styles.presetText}>{preset.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={startTimer} style={styles.startTimerBtn}>
                <LinearGradient
                  colors={Palette.gradientPrimary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.startTimerGradient}
                >
                  <MaterialCommunityIcons name="play" size={24} color="#fff" />
                  <Text style={styles.startTimerText}>Start Timer</Text>
                </LinearGradient>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/* ─── Time Picker Column ─── */
function TimeColumn({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: React.Dispatch<React.SetStateAction<number>>;
}) {
  return (
    <View style={styles.timeCol}>
      <Pressable
        onPress={() => onChange((v) => (v >= max ? 0 : v + 1))}
        style={styles.timeArrow}
      >
        <MaterialCommunityIcons name="chevron-up" size={28} color={Palette.primaryLight} />
      </Pressable>
      <View style={styles.timeValWrap}>
        <Text style={styles.timeVal}>{value.toString().padStart(2, '0')}</Text>
      </View>
      <Pressable
        onPress={() => onChange((v) => (v <= 0 ? max : v - 1))}
        style={styles.timeArrow}
      >
        <MaterialCommunityIcons name="chevron-down" size={28} color={Palette.primaryLight} />
      </Pressable>
      <Text style={styles.timeColLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.5,
  },
  modeRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    backgroundColor: 'rgba(30,30,55,0.5)',
    borderRadius: BorderRadius.full,
    padding: 4,
    gap: 4,
    marginBottom: Spacing.md,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
  },
  modeBtnActive: {
    backgroundColor: Palette.primary,
  },
  modeText: { fontSize: 14, fontWeight: '600', color: Palette.textMuted },
  modeTextActive: { color: '#fff' },
  content: { flex: 1 },

  /* ─── Stopwatch ─── */
  timeCircle: {
    alignSelf: 'center',
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    borderRadius: SCREEN_WIDTH * 0.35,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Palette.bgCardBorder,
    ...Shadows.glow,
    marginTop: Spacing.md,
  },
  timeDisplay: {
    fontSize: 40,
    fontWeight: '700',
    color: Palette.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  lapCount: {
    fontSize: 14,
    color: Palette.textMuted,
    marginTop: 4,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  controlBtn: {
    alignItems: 'center',
    gap: 4,
    width: 70,
  },
  controlSecondary: {},
  controlTextSec: {
    fontSize: 12,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
  controlBtnMain: {
    width: 72,
    height: 72,
    borderRadius: 36,
    ...Shadows.glow,
  },
  controlGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lapList: {
    flex: 1,
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  lapNumWrap: {
    backgroundColor: 'rgba(124,58,237,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    marginRight: 12,
  },
  lapNum: { fontSize: 13, fontWeight: '700', color: Palette.primaryLight },
  lapDelta: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Palette.secondaryLight,
    fontVariant: ['tabular-nums'],
  },
  lapTotal: {
    fontSize: 14,
    color: Palette.textMuted,
    fontVariant: ['tabular-nums'],
  },

  /* ─── Timer ─── */
  timerActiveArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerRing: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgPlaceholder: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRingBg: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 6,
  },
  progressRingFg: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 6,
  },
  timerCenter: {
    alignItems: 'center',
  },
  timerTimeDisplay: {
    fontSize: 38,
    fontWeight: '700',
    color: Palette.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 4,
  },

  /* ─── Timer Picker ─── */
  timerPickerArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  setTimerLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: Palette.textSecondary,
    marginBottom: Spacing.xl,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pickerColon: {
    fontSize: 36,
    fontWeight: '700',
    color: Palette.textMuted,
    marginBottom: 30,
  },
  timeCol: {
    alignItems: 'center',
    width: 80,
  },
  timeArrow: {
    padding: 8,
  },
  timeValWrap: {
    backgroundColor: 'rgba(30,30,55,0.7)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
    marginVertical: 4,
  },
  timeVal: {
    fontSize: 36,
    fontWeight: '700',
    color: Palette.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timeColLabel: {
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.xl,
    justifyContent: 'center',
  },
  presetChip: {
    backgroundColor: 'rgba(30,30,55,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  presetText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.primaryLight,
  },
  startTimerBtn: {
    marginTop: Spacing.xl,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.glow,
  },
  startTimerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
  },
  startTimerText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
});
