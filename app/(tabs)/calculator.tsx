import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type HistoryEntry = { expression: string; result: string };

const STANDARD_BUTTONS = [
  ['C', '±', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '⌫', '='],
];

const SCIENTIFIC_BUTTONS = [
  ['sin', 'cos', 'tan', 'π'],
  ['ln', 'log', '√', '^'],
  ['(', ')', '!', 'e'],
];

export default function CalculatorScreen() {
  const insets = useSafeAreaInsets();
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [isScientific, setIsScientific] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isResult, setIsResult] = useState(false);

  const handleButtonPress = useCallback(
    (btn: string) => {
      switch (btn) {
        case 'C':
          setDisplay('0');
          setExpression('');
          setIsResult(false);
          break;
        case '⌫':
          if (display.length <= 1 || isResult) {
            setDisplay('0');
            setIsResult(false);
          } else {
            setDisplay((d) => d.slice(0, -1));
          }
          break;
        case '±':
          if (display !== '0') {
            setDisplay((d) => (d.startsWith('-') ? d.slice(1) : '-' + d));
          }
          break;
        case '%':
          try {
            const pctVal = parseFloat(display) / 100;
            setDisplay(String(pctVal));
          } catch {}
          break;
        case '=':
          try {
            const expr = expression + display;
            const sanitized = expr
              .replace(/×/g, '*')
              .replace(/÷/g, '/')
              .replace(/−/g, '-');
            const evalResult = Function('"use strict"; return (' + sanitized + ')')();
            const resultStr = parseFloat(evalResult.toFixed(10)).toString();
            setHistory((h) => [{ expression: expr, result: resultStr }, ...h].slice(0, 20));
            setDisplay(resultStr);
            setExpression('');
            setIsResult(true);
          } catch {
            setDisplay('Error');
            setIsResult(true);
          }
          break;
        case '+':
        case '−':
        case '×':
        case '÷':
          setExpression((e) => (isResult ? display : e + display) + btn);
          setDisplay('0');
          setIsResult(false);
          break;
        case '.':
          if (!display.includes('.')) {
            setDisplay((d) => d + '.');
          }
          break;
        // Scientific functions
        case 'sin':
          setDisplay(String(parseFloat(Math.sin(parseFloat(display) * (Math.PI / 180)).toFixed(10))));
          setIsResult(true);
          break;
        case 'cos':
          setDisplay(String(parseFloat(Math.cos(parseFloat(display) * (Math.PI / 180)).toFixed(10))));
          setIsResult(true);
          break;
        case 'tan':
          setDisplay(String(parseFloat(Math.tan(parseFloat(display) * (Math.PI / 180)).toFixed(10))));
          setIsResult(true);
          break;
        case 'ln':
          setDisplay(String(parseFloat(Math.log(parseFloat(display)).toFixed(10))));
          setIsResult(true);
          break;
        case 'log':
          setDisplay(String(parseFloat(Math.log10(parseFloat(display)).toFixed(10))));
          setIsResult(true);
          break;
        case '√':
          setDisplay(String(parseFloat(Math.sqrt(parseFloat(display)).toFixed(10))));
          setIsResult(true);
          break;
        case '^':
          setExpression((e) => (isResult ? display : e + display) + '**');
          setDisplay('0');
          setIsResult(false);
          break;
        case 'π':
          setDisplay(String(Math.PI));
          setIsResult(true);
          break;
        case 'e':
          setDisplay(String(Math.E));
          setIsResult(true);
          break;
        case '!': {
          const n = parseInt(display);
          if (n < 0 || n > 170) {
            setDisplay('Error');
          } else {
            let f = 1;
            for (let i = 2; i <= n; i++) f *= i;
            setDisplay(String(f));
          }
          setIsResult(true);
          break;
        }
        case '(':
        case ')':
          setExpression((e) => e + (isResult ? '' : display) + btn);
          setDisplay('0');
          setIsResult(false);
          break;
        default:
          // Number
          if (isResult || display === '0') {
            setDisplay(btn);
            setIsResult(false);
          } else {
            setDisplay((d) => d + btn);
          }
          break;
      }
    },
    [display, expression, isResult]
  );

  const getButtonStyle = (btn: string) => {
    if (btn === '=') return 'equals';
    if (['+', '−', '×', '÷'].includes(btn)) return 'operator';
    if (['C', '±', '%', '⌫'].includes(btn)) return 'function';
    if (SCIENTIFIC_BUTTONS.flat().includes(btn)) return 'scientific';
    return 'number';
  };

  const btnWidth = (SCREEN_WIDTH - Spacing.lg * 2 - 12 * 3) / 4;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={Palette.gradientDark} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <Text style={styles.headerTitle}>Calculator</Text>
        <Pressable
          onPress={() => setIsScientific(!isScientific)}
          style={[styles.modeToggle, isScientific && styles.modeToggleActive]}
        >
          <MaterialCommunityIcons
            name="function-variant"
            size={18}
            color={isScientific ? '#fff' : Palette.textMuted}
          />
          <Text style={[styles.modeText, isScientific && styles.modeTextActive]}>Scientific</Text>
        </Pressable>
      </Animated.View>

      {/* Display */}
      <View style={styles.displayArea}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.expressionScroll}>
          <Text style={styles.expressionText}>{expression}</Text>
        </ScrollView>
        <Text style={styles.displayText} numberOfLines={1} adjustsFontSizeToFit>
          {display}
        </Text>
      </View>

      {/* History (collapsible) */}
      {history.length > 0 && (
        <View style={styles.historyRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: Spacing.lg }}>
            {history.slice(0, 5).map((h, i) => (
              <Pressable
                key={i}
                style={styles.historyChip}
                onPress={() => { setDisplay(h.result); setIsResult(true); }}
              >
                <Text style={styles.historyExpr} numberOfLines={1}>{h.expression}</Text>
                <Text style={styles.historyResult}>= {h.result}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Scientific Buttons */}
      {isScientific && (
        <Animated.View entering={FadeInDown.duration(300)} style={styles.sciPad}>
          {SCIENTIFIC_BUTTONS.map((row, ri) => (
            <View key={ri} style={styles.buttonRow}>
              {row.map((btn) => (
                <CalcButton
                  key={btn}
                  label={btn}
                  type="scientific"
                  width={btnWidth}
                  onPress={() => handleButtonPress(btn)}
                />
              ))}
            </View>
          ))}
        </Animated.View>
      )}

      {/* Standard Buttons */}
      <View style={styles.buttonPad}>
        {STANDARD_BUTTONS.map((row, ri) => (
          <View key={ri} style={styles.buttonRow}>
            {row.map((btn) => (
              <CalcButton
                key={btn}
                label={btn}
                type={getButtonStyle(btn)}
                width={btnWidth}
                onPress={() => handleButtonPress(btn)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/* ─── Button Component ─── */
function CalcButton({
  label,
  type,
  width,
  onPress,
}: {
  label: string;
  type: string;
  width: number;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const colors: Record<string, { bg: string; text: string }> = {
    number: { bg: 'rgba(30,30,55,0.7)', text: Palette.textPrimary },
    operator: { bg: 'rgba(124,58,237,0.25)', text: Palette.primaryLight },
    function: { bg: 'rgba(255,255,255,0.06)', text: Palette.textSecondary },
    scientific: { bg: 'rgba(6,182,212,0.15)', text: Palette.secondaryLight },
    equals: { bg: 'transparent', text: '#fff' },
  };
  const c = colors[type] || colors.number;

  return (
    <AnimatedPressable
      onPressIn={() => { scale.value = withSpring(0.9, { damping: 15, stiffness: 250 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 15, stiffness: 250 }); }}
      onPress={onPress}
      style={animStyle}
    >
      {type === 'equals' ? (
        <LinearGradient
          colors={Palette.gradientPrimary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.calcBtn, { width, borderWidth: 0 }]}
        >
          <Text style={[styles.calcBtnText, { color: c.text, fontSize: 26 }]}>{label}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.calcBtn, { width, backgroundColor: c.bg }]}>
          <Text
            style={[
              styles.calcBtnText,
              { color: c.text },
              type === 'scientific' && { fontSize: 15 },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(30,30,55,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  modeToggleActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primaryLight,
  },
  modeText: { fontSize: 12, fontWeight: '600', color: Palette.textMuted },
  modeTextActive: { color: '#fff' },
  displayArea: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'flex-end',
  },
  expressionScroll: { maxHeight: 24 },
  expressionText: {
    fontSize: 16,
    color: Palette.textMuted,
    fontWeight: '500',
  },
  displayText: {
    fontSize: 52,
    fontWeight: '700',
    color: Palette.textPrimary,
    maxWidth: '100%',
  },
  historyRow: {
    marginBottom: 8,
  },
  historyChip: {
    backgroundColor: 'rgba(30,30,55,0.5)',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    maxWidth: 160,
  },
  historyExpr: { fontSize: 11, color: Palette.textMuted },
  historyResult: { fontSize: 13, color: Palette.primaryLight, fontWeight: '600' },
  sciPad: {
    paddingHorizontal: Spacing.lg,
    gap: 8,
    marginBottom: 4,
  },
  buttonPad: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  calcBtn: {
    height: 58,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  calcBtnText: {
    fontSize: 22,
    fontWeight: '600',
  },
});
