import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Palette, BorderRadius, Shadows } from '@/constants/theme';

type GradientCardProps = ViewProps & {
  gradient?: readonly string[];
  borderGlow?: boolean;
};

export function GradientCard({
  style,
  gradient,
  borderGlow = false,
  children,
  ...props
}: GradientCardProps) {
  return (
    <View style={[styles.wrapper, borderGlow && Shadows.glow, style]} {...props}>
      <LinearGradient
        colors={gradient ?? Palette.gradientCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.inner}>{children}</View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
  },
  gradient: {
    borderRadius: BorderRadius.lg,
  },
  inner: {
    padding: 16,
  },
});
