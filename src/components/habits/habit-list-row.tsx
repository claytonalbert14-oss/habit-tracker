import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { Hoverable } from '@/components/ui/hoverable';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import type { Habit } from '@/types/habits';
import { habitBadgeStyle } from '@/utils/habit-color';
import { computeCurrentStreak } from '@/utils/streaks';

type HabitListRowProps = {
  habit: Habit;
};

export function HabitListRow({ habit }: HabitListRowProps) {
  const theme = useTheme();
  const { logs } = useHabitStore();
  const streak = computeCurrentStreak(habit, logs);
  const badge = habitBadgeStyle();
  const hover = useSharedValue(0);

  const handleHoverChange = useCallback(
    (hovered: boolean) => {
      hover.value = withTiming(hovered ? 1 : 0, { duration: 150 });
    },
    [hover]
  );

  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -hover.value * 2 }],
  }));
  const hoverOverlayStyle = useAnimatedStyle(() => ({ opacity: hover.value * 0.5 }));

  return (
    <Link href={{ pathname: '/habit/[id]', params: { id: habit.id } }} asChild>
      <Hoverable onHoverChange={handleHoverChange}>
        <Animated.View style={rowAnimatedStyle}>
          <ThemedView type="backgroundElement" style={styles.row}>
            <Animated.View
              pointerEvents="none"
              style={[styles.hoverOverlay, hoverOverlayStyle, { backgroundColor: theme.backgroundSelected }]}
            />
            <View style={[styles.iconWrap, styles.iconWrapShadow, { shadowColor: badge.shadowColor }]}>
              <LinearGradient colors={badge.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.iconWrapInner}>
                <View pointerEvents="none" style={styles.badgeHighlight} />
                <HabitIcon icon={habit.icon} size={23} color={badge.iconColor} />
              </LinearGradient>
            </View>
            <ThemedView style={styles.textWrap}>
              <ThemedText type="default">{habit.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {habit.type === 'check' ? 'Once a day' : `${habit.targetCount}x a day`}
              </ThemedText>
            </ThemedView>
            {streak > 0 ? (
              <ThemedView style={styles.streakBadge}>
                <IconSymbol name="flame.fill" size={14} color="#f5793a" />
                <ThemedText type="smallBold">{streak}</ThemedText>
              </ThemedView>
            ) : null}
            <IconSymbol name="chevron.right" size={14} color={theme.textSecondary} />
          </ThemedView>
        </Animated.View>
      </Hoverable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    overflow: 'hidden',
  },
  hoverOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  // Shadows are clipped by overflow:'hidden' on iOS, so the shadow lives on this outer,
  // non-clipping wrapper while iconWrapInner clips the gradient/highlight to the circle.
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: Spacing.three,
  },
  iconWrapShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  iconWrapInner: {
    flex: 1,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badgeHighlight: {
    position: 'absolute',
    top: 3,
    left: 5,
    right: 5,
    height: '42%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  textWrap: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
});
