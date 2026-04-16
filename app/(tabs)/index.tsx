import React, { useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette, Spacing, BorderRadius, Shadows } from '@/constants/theme';

/* ───── conversion data ───── */
type UnitCategory = {
  name: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  units: { label: string; abbr: string; toBase: (v: number) => number; fromBase: (v: number) => number }[];
};

const CATEGORIES: UnitCategory[] = [
  {
    name: 'Length',
    icon: 'ruler',
    units: [
      { label: 'Meter', abbr: 'm', toBase: (v) => v, fromBase: (v) => v },
      { label: 'Kilometer', abbr: 'km', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { label: 'Centimeter', abbr: 'cm', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      { label: 'Millimeter', abbr: 'mm', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { label: 'Mile', abbr: 'mi', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
      { label: 'Yard', abbr: 'yd', toBase: (v) => v * 0.9144, fromBase: (v) => v / 0.9144 },
      { label: 'Foot', abbr: 'ft', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { label: 'Inch', abbr: 'in', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
    ],
  },
  {
    name: 'Temperature',
    icon: 'thermometer',
    units: [
      { label: 'Celsius', abbr: '°C', toBase: (v) => v, fromBase: (v) => v },
      { label: 'Fahrenheit', abbr: '°F', toBase: (v) => (v - 32) * (5 / 9), fromBase: (v) => v * (9 / 5) + 32 },
      { label: 'Kelvin', abbr: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  {
    name: 'Weight',
    icon: 'weight',
    units: [
      { label: 'Kilogram', abbr: 'kg', toBase: (v) => v, fromBase: (v) => v },
      { label: 'Gram', abbr: 'g', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { label: 'Milligram', abbr: 'mg', toBase: (v) => v / 1e6, fromBase: (v) => v * 1e6 },
      { label: 'Pound', abbr: 'lb', toBase: (v) => v * 0.453592, fromBase: (v) => v / 0.453592 },
      { label: 'Ounce', abbr: 'oz', toBase: (v) => v * 0.0283495, fromBase: (v) => v / 0.0283495 },
      { label: 'Tonne', abbr: 't', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    ],
  },
  {
    name: 'Volume',
    icon: 'cup-water',
    units: [
      { label: 'Liter', abbr: 'L', toBase: (v) => v, fromBase: (v) => v },
      { label: 'Milliliter', abbr: 'mL', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { label: 'Gallon (US)', abbr: 'gal', toBase: (v) => v * 3.78541, fromBase: (v) => v / 3.78541 },
      { label: 'Quart', abbr: 'qt', toBase: (v) => v * 0.946353, fromBase: (v) => v / 0.946353 },
      { label: 'Cup', abbr: 'cup', toBase: (v) => v * 0.236588, fromBase: (v) => v / 0.236588 },
      { label: 'Fl Ounce', abbr: 'fl oz', toBase: (v) => v * 0.0295735, fromBase: (v) => v / 0.0295735 },
    ],
  },
  {
    name: 'Speed',
    icon: 'speedometer',
    units: [
      { label: 'Meter/sec', abbr: 'm/s', toBase: (v) => v, fromBase: (v) => v },
      { label: 'Km/hour', abbr: 'km/h', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
      { label: 'Mile/hour', abbr: 'mph', toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 },
      { label: 'Knot', abbr: 'kn', toBase: (v) => v * 0.514444, fromBase: (v) => v / 0.514444 },
    ],
  },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ConverterScreen() {
  const insets = useSafeAreaInsets();
  const [catIdx, setCatIdx] = useState(0);
  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(1);
  const [inputValue, setInputValue] = useState('1');
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const category = CATEGORIES[catIdx];
  const fromUnit = category.units[fromIdx];
  const toUnit = category.units[toIdx];

  const swapRotation = useSharedValue(0);
  const swapStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${swapRotation.value}deg` }],
  }));

  const convert = useCallback(() => {
    const val = parseFloat(inputValue);
    if (isNaN(val)) return '—';
    const baseVal = fromUnit.toBase(val);
    const result = toUnit.fromBase(baseVal);
    // Smart formatting
    if (Math.abs(result) < 0.001 && result !== 0) return result.toExponential(4);
    if (Math.abs(result) >= 1e9) return result.toExponential(4);
    const fixed = parseFloat(result.toFixed(6));
    return fixed.toLocaleString('en-US', { maximumFractionDigits: 6 });
  }, [inputValue, fromUnit, toUnit]);

  const handleSwap = () => {
    swapRotation.value = withSpring(swapRotation.value + 180, { damping: 12 });
    setFromIdx(toIdx);
    setToIdx(fromIdx);
  };

  const handleCategoryChange = (idx: number) => {
    setCatIdx(idx);
    setFromIdx(0);
    setToIdx(1);
    setInputValue('1');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={Palette.gradientDark}
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <Text style={styles.headerTitle}>Unit Converter</Text>
        <Text style={styles.headerSub}>Convert between units instantly</Text>
      </Animated.View>

      {/* Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {CATEGORIES.map((cat, idx) => (
          <Pressable
            key={cat.name}
            onPress={() => handleCategoryChange(idx)}
            style={[styles.catChip, idx === catIdx && styles.catChipActive]}
          >
            <MaterialCommunityIcons
              name={cat.icon}
              size={18}
              color={idx === catIdx ? '#fff' : Palette.textMuted}
            />
            <Text style={[styles.catText, idx === catIdx && styles.catTextActive]}>
              {cat.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        {/* From Card */}
        <Animated.View entering={FadeInDown.delay(100).duration(500)}>
          <View style={styles.card}>
            <LinearGradient
              colors={Palette.gradientCard}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <Text style={styles.cardLabel}>From</Text>
            <Pressable
              style={styles.unitSelector}
              onPress={() => { setShowFromPicker(!showFromPicker); setShowToPicker(false); }}
            >
              <Text style={styles.unitText}>{fromUnit.label}</Text>
              <View style={styles.unitBadge}>
                <Text style={styles.unitAbbr}>{fromUnit.abbr}</Text>
              </View>
              <MaterialCommunityIcons
                name={showFromPicker ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={Palette.textSecondary}
              />
            </Pressable>
            {showFromPicker && (
              <View style={styles.pickerList}>
                {category.units.map((u, i) => (
                  <Pressable
                    key={u.abbr}
                    style={[styles.pickerItem, i === fromIdx && styles.pickerItemActive]}
                    onPress={() => { setFromIdx(i); setShowFromPicker(false); }}
                  >
                    <Text style={[styles.pickerText, i === fromIdx && styles.pickerTextActive]}>
                      {u.label} ({u.abbr})
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
            <TextInput
              style={styles.input}
              value={inputValue}
              onChangeText={setInputValue}
              keyboardType="numeric"
              placeholder="Enter value"
              placeholderTextColor={Palette.textMuted}
              selectionColor={Palette.primary}
            />
          </View>
        </Animated.View>

        {/* Swap Button */}
        <View style={styles.swapRow}>
          <Pressable onPress={handleSwap}>
            <Animated.View style={[styles.swapBtn, swapStyle]}>
              <LinearGradient
                colors={Palette.gradientPrimary}
                style={styles.swapGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <MaterialCommunityIcons name="swap-vertical" size={24} color="#fff" />
              </LinearGradient>
            </Animated.View>
          </Pressable>
        </View>

        {/* To Card */}
        <Animated.View entering={FadeInDown.delay(200).duration(500)}>
          <View style={styles.card}>
            <LinearGradient
              colors={Palette.gradientCard}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <Text style={styles.cardLabel}>To</Text>
            <Pressable
              style={styles.unitSelector}
              onPress={() => { setShowToPicker(!showToPicker); setShowFromPicker(false); }}
            >
              <Text style={styles.unitText}>{toUnit.label}</Text>
              <View style={styles.unitBadge}>
                <Text style={styles.unitAbbr}>{toUnit.abbr}</Text>
              </View>
              <MaterialCommunityIcons
                name={showToPicker ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={Palette.textSecondary}
              />
            </Pressable>
            {showToPicker && (
              <View style={styles.pickerList}>
                {category.units.map((u, i) => (
                  <Pressable
                    key={u.abbr}
                    style={[styles.pickerItem, i === toIdx && styles.pickerItemActive]}
                    onPress={() => { setToIdx(i); setShowToPicker(false); }}
                  >
                    <Text style={[styles.pickerText, i === toIdx && styles.pickerTextActive]}>
                      {u.label} ({u.abbr})
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
            {/* Result */}
            <View style={styles.resultRow}>
              <Text style={styles.resultValue}>{convert()}</Text>
              <Text style={styles.resultUnit}>{toUnit.abbr}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Formula display */}
        <Animated.View entering={FadeInDown.delay(300).duration(500)}>
          <View style={styles.formulaCard}>
            <LinearGradient
              colors={['rgba(124,58,237,0.08)', 'rgba(6,182,212,0.08)']}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <MaterialCommunityIcons name="function-variant" size={18} color={Palette.primaryLight} />
            <Text style={styles.formulaText}>
              {inputValue || '0'} {fromUnit.abbr} = {convert()} {toUnit.abbr}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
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
  headerSub: {
    fontSize: 14,
    color: Palette.textSecondary,
    marginTop: 4,
  },
  catRow: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(30, 30, 55, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  catChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primaryLight,
  },
  catText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  catTextActive: { color: '#fff' },
  body: { flex: 1 },
  bodyContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 40,
  },
  card: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  unitSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  unitText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  unitBadge: {
    backgroundColor: 'rgba(124,58,237,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  unitAbbr: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primaryLight,
  },
  pickerList: {
    backgroundColor: 'rgba(15, 15, 26, 0.95)',
    borderRadius: BorderRadius.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
    overflow: 'hidden',
  },
  pickerItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  pickerItemActive: {
    backgroundColor: 'rgba(124,58,237,0.12)',
  },
  pickerText: {
    fontSize: 15,
    color: Palette.textSecondary,
  },
  pickerTextActive: {
    color: Palette.primaryLight,
    fontWeight: '600',
  },
  input: {
    backgroundColor: 'rgba(15, 15, 26, 0.6)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: '600',
    color: Palette.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  swapRow: {
    alignItems: 'center',
    marginVertical: -12,
    zIndex: 10,
  },
  swapBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    ...Shadows.glow,
  },
  swapGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  resultValue: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.secondaryLight,
  },
  resultUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  formulaCard: {
    marginTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.1)',
  },
  formulaText: {
    fontSize: 14,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
});
