import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { HabitRow } from '@/components/habits/habit-row';
import type { useHabitReward } from '@/hooks/use-habit-reward';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';

const RADIUS = 20;
// A near-black charcoal, not the theme's own backgroundElement — deliberately reads darker/flatter
// than the rest of the UI's surfaces, per explicit direction to stay "mostly dark, not bright
// green," with the accent living only in a faint corner gradient + border.
const CARD_BASE_DARK = '#16161a';
const CARD_TRANSITION = LinearTransition.duration(220);

type HabitListGroupProps = {
  habits: Habit[];
  /** Habit ids that crossed into "complete" on *this* render — see the Today screen for why this
   *  bookkeeping has to live there rather than in HabitRow itself. */
  justCompletedIds: Set<string>;
  fireComplete: ReturnType<typeof useHabitReward>['fireComplete'];
  firePlusTick: ReturnType<typeof useHabitReward>['firePlusTick'];
  fireSubtractionClick: ReturnType<typeof useHabitReward>['fireSubtractionClick'];
};

/**
 * One rounded container holding every habit as an internal row separated by hairline dividers —
 * replaced the earlier one-floating-card-per-habit layout per explicit direction ("group all the
 * active habits into a single, cohesive grey container block"). The container owns the outer
 * radius/border/shadow; `HabitRow` owns only its own padding + bottom divider, so this is the
 * single source of the "20px unified corner radius" and "plenty of internal padding" requirements
 * rather than each row re-declaring them.
 *
 * The Today screen renders two of these (Habits, Completed) — a habit moving between them just
 * fades out of one and fades in at the bottom of the other. There's deliberately no shared
 * `layout` transition on the *rows*: an earlier version added one so the remaining rows would
 * slide smoothly into their new positions, but that read as every other habit visibly getting
 * shoved around any time one habit finished — reported as buggy/pushy. Fading only the row that's
 * actually moving, and letting the rest reflow instantly (an ordinary, unremarkable list update),
 * reads as "that one habit moved to the bottom" instead.
 *
 * The outer card *does* get its own `layout` transition, though (see the two Animated.View layers
 * below) — without it, removing/adding a row still changed this card's overall height instantly,
 * so while the row itself faded smoothly, the card boundary (and everything below it on the
 * screen) would still snap/jerk to the new height in one frame. Animating the container's own
 * bounds in step with the row change is what actually gets rid of that jerk.
 */
export function HabitListGroup({ habits, justCompletedIds, fireComplete, firePlusTick, fireSubtractionClick }: HabitListGroupProps) {
  const theme = useTheme();
  const colorScheme = useResolvedColorScheme();
  // Apple's HIG separator colors: ~#3A3A3C at 50% in dark mode, a much lighter neutral in light
  // mode — both need to read as "barely there" against their respective container backgrounds.
  const dividerColor = colorScheme === 'dark' ? 'rgba(84, 84, 88, 0.5)' : 'rgba(60, 60, 67, 0.29)';
  const baseColor = colorScheme === 'dark' ? CARD_BASE_DARK : theme.backgroundElement;

  return (
    // Shadow lives on this outer, non-clipping wrapper (matching `borderRadius` so the shadow's
    // implicit shape follows the rounded corners) — the inner View needs `overflow:'hidden'` to
    // clip the gradient wash/first-last-row corners to the group's rounded ones, and iOS silently
    // drops shadow* props on a view that also clips (same gotcha as the habit badges/old cards).
    <Animated.View style={styles.shadowWrap} layout={CARD_TRANSITION}>
      <Animated.View style={[styles.group, { backgroundColor: baseColor, borderColor: 'rgba(48, 209, 88, 0.1)' }]} layout={CARD_TRANSITION}>
        {/* Solid dark base first, then one soft low-opacity accent wash bleeding in from the
            top-left corner and fading to nothing by the bottom-right — restrained, not a bright
            green card. */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(48, 209, 88, 0.14)', 'rgba(48, 209, 88, 0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
        {habits.map((habit, index) => (
          <Animated.View key={habit.id} entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)}>
            <HabitRow
              habit={habit}
              isLast={index === habits.length - 1}
              dividerColor={dividerColor}
              justCompleted={justCompletedIds.has(habit.id)}
              fireComplete={fireComplete}
              firePlusTick={firePlusTick}
              fireSubtractionClick={fireSubtractionClick}
            />
          </Animated.View>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: RADIUS,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  group: {
    borderRadius: RADIUS,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
