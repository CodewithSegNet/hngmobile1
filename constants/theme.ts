/**
 * Design system for Smart Utility Toolkit.
 * Premium dark-first theme with vibrant accent gradients.
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: '#7C3AED',
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: '#7C3AED',
  },
  dark: {
    text: '#ECEDEE',
    background: '#0F0F1A',
    tint: '#A78BFA',
    icon: '#9BA1A6',
    tabIconDefault: '#6B7280',
    tabIconSelected: '#A78BFA',
  },
};

/** Premium palette */
export const Palette = {
  // Backgrounds
  bgPrimary: '#0F0F1A',
  bgSecondary: '#1A1A2E',
  bgCard: 'rgba(30, 30, 55, 0.65)',
  bgCardBorder: 'rgba(124, 58, 237, 0.15)',

  // Accents
  primary: '#7C3AED',
  primaryLight: '#A78BFA',
  secondary: '#06B6D4',
  secondaryLight: '#22D3EE',
  accent: '#F59E0B',

  // Gradients
  gradientPrimary: ['#7C3AED', '#06B6D4'] as const,
  gradientWarm: ['#F59E0B', '#EF4444'] as const,
  gradientCool: ['#06B6D4', '#3B82F6'] as const,
  gradientPurple: ['#7C3AED', '#A78BFA'] as const,
  gradientCard: ['rgba(30, 30, 55, 0.8)', 'rgba(15, 15, 26, 0.9)'] as const,
  gradientDark: ['#1A1A2E', '#0F0F1A'] as const,

  // Semantic
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',

  // Text
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textAccent: '#A78BFA',

  // Note colors
  noteColors: [
    '#7C3AED',
    '#06B6D4',
    '#10B981',
    '#F59E0B',
    '#EF4444',
    '#EC4899',
    '#3B82F6',
    '#8B5CF6',
  ] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Shadows = {
  card: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  glow: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
