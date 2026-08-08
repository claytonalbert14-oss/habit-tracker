import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type ProgressBarProps = {
  progress: number;
  color: string;
};

/**
 * Fill animates via scaleX (not an animated width percentage — Reanimated can't smoothly tween a
 * percentage string) on a fixed-width bar, anchored left via transformOrigin so it reads as
 * "filling in" rather than scaling from center.
 */
export function ProgressBar({ progress, color }: ProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, progress));

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: withTiming(clamped, { duration: 420, easing: Easing.out(Easing.cubic) }) }],
  }));

  return (
    <ThemedView type="backgroundElement" style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, styles.fillOrigin, fillStyle]} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
    borderRadius: Spacing.two,
  },
  fillOrigin: {
    transformOrigin: '0% 50%',
  },
});
