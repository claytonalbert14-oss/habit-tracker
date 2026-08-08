import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { HabitIcon } from '@/components/ui/habit-icon';
import { Hoverable } from '@/components/ui/hoverable';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Spacing } from '@/constants/theme';
import type { useHabitReward } from '@/hooks/use-habit-reward';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import type { Habit } from '@/types/habits';
import { todayKey } from '@/utils/date';
import { EMERALD_ACCENT, habitBadgeStyle, SUCCESS_ACCENT } from '@/utils/habit-color';
import { requestNotificationPermissionsAsync, syncHabitReminder } from '@/utils/notifications';
import { countForDate } from '@/utils/streaks';

const DEFAULT_REMINDER_TIME = { hour: 9, minute: 0 };

function formatReminderTime({ hour, minute }: { hour: number; minute: number }): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
}

/**
 * The habit icon's badge — a glossy, multi-layer "physical button" treatment (a 3-stop gradient
 * from `habitBadgeStyle`, a top specular highlight, and a bottom inner-shadow) rather than a flat
 * single-tone fill, for a more skeuomorphic/dimensional feel. The glyph itself stays a plain
 * SF Symbol/MaterialIcons vector icon throughout — only the circular housing gets the depth.
 */
function Badge({ badge, habit }: { badge: ReturnType<typeof habitBadgeStyle>; habit: Habit }) {
  return (
    <View style={[styles.iconWrap, styles.iconWrapShadow, { shadowColor: badge.shadowColor }]}>
      <LinearGradient colors={badge.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.iconWrapInner}>
        <View pointerEvents="none" style={styles.badgeHighlight} />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(0, 0, 0, 0.24)']}
          start={{ x: 0, y: 0.45 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
        <HabitIcon icon={habit.icon} size={23} color={badge.iconColor} />
      </LinearGradient>
    </View>
  );
}

type HabitRowProps = {
  habit: Habit;
  isLast: boolean;
  dividerColor: string;
  /** True for exactly the render where this habit crossed into "complete" — computed by the
   *  Today screen (not derived locally from `isComplete`) because this row can be unmounted from
   *  the Habits list and mounted fresh in the Completed list on that same transition, which would
   *  otherwise make a locally-tracked "did I just complete" ref useless (it'd initialize already
   *  true and never see the crossing). */
  justCompleted: boolean;
  fireComplete: ReturnType<typeof useHabitReward>['fireComplete'];
  firePlusTick: ReturnType<typeof useHabitReward>['firePlusTick'];
  fireSubtractionClick: ReturnType<typeof useHabitReward>['fireSubtractionClick'];
};

/**
 * A single row inside `HabitListGroup`'s unified container — this replaced the earlier
 * one-card-per-habit design (each with its own border/shadow/rounded corners and a full-card
 * color wash on completion) with a grouped-list-style row, per explicit direction: keep the row
 * background neutral at all times and indicate "done" via the checkmark badge and the count
 * steppers only, not the whole row. No outer shadow/border/radius here — the group container
 * supplies all of that; this component only owns its own padding and bottom divider.
 */
export function HabitRow({ habit, isLast, dividerColor, justCompleted, fireComplete, firePlusTick, fireSubtractionClick }: HabitRowProps) {
  const theme = useTheme();
  const colorScheme = useResolvedColorScheme();
  const { logs, logProgress, updateHabit, notificationsEnabled } = useHabitStore();
  // Background tint on press/hover — the standard grouped-list-row feedback (like a native
  // UITableViewCell selection highlight) rather than the floating-card lift used before, since
  // these rows no longer read as individually distinct tappable cards.
  const press = useSharedValue(0);
  // Starts at 1 (opacity 0 — see burstAnimatedStyle) so the ring isn't visible before the first
  // completion; playBurst resets it to 0 to flash the ring, then animates back to 1 to fade it out.
  const burst = useSharedValue(1);
  const checkScale = useSharedValue(1);
  // A small "+1 XP" pop, in step with the checkmark's own bounce — reflects the flat 1 XP every
  // habit banks into treeXp the moment it crosses its target (see HABIT_XP_REWARD/applyLogProgress
  // in the store), so the number shown here can never drift from what actually gets banked. Driven
  // by one 0→1 value (not separate opacity/translate/scale animations racing each other, which
  // read as janky) — xpPopStyle below derives fade-in/hold/fade-out, rise, and pop-then-settle
  // scale all from this single timeline so everything stays perfectly in sync.
  const xpPop = useSharedValue(0);

  const progress = countForDate(logs, habit.id, todayKey());
  const isComplete = progress >= habit.targetCount;
  const badge = habitBadgeStyle();
  // A not-yet-done row sits a hair lighter than the group's base fill so it visually asks for
  // attention; a done row settles back to the plain base (recedes rather than staying highlighted).
  const incompleteWash = colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.02)';

  const playBurst = useCallback(() => {
    const bounceOut = Easing.out(Easing.quad);
    burst.value = 0;
    burst.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) });
    checkScale.value = withSequence(
      withTiming(1.3, { duration: 130, easing: bounceOut }),
      withTiming(1, { duration: 200, easing: bounceOut })
    );
    xpPop.value = 0;
    xpPop.value = withTiming(1, { duration: 950, easing: Easing.out(Easing.cubic) });
  }, [burst, checkScale, xpPop]);

  // Fires the reward on the exact render this habit was marked complete — driven by the
  // `justCompleted` prop (computed by the Today screen) rather than a local ref watching
  // `isComplete`, since this row can mount fresh in the Completed list already-complete (see the
  // prop's doc comment). Effect-driven (not read from the tap handler directly) so a stale
  // `progress` closure at tap time can't race rapid double-taps.
  useEffect(() => {
    if (justCompleted) {
      fireComplete(habit.id);
      playBurst();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- justCompleted is a one-shot pulse (true for exactly one render); habit.id/fireComplete/playBurst are read from closure and don't need to retrigger this.
  }, [justCompleted]);

  const handleIncrement = useCallback(
    (event?: GestureResponderEvent) => {
      event?.stopPropagation?.();
      logProgress(habit.id, 1);
      const completesNow = progress + 1 >= habit.targetCount;
      if (isComplete || !completesNow) {
        firePlusTick();
      }
    },
    [habit.id, habit.targetCount, isComplete, progress, logProgress, firePlusTick]
  );

  const handlePress = useCallback(() => {
    if (habit.type === 'check') {
      if (isComplete) {
        logProgress(habit.id, -progress);
        return;
      }
      logProgress(habit.id, 1);
      return;
    }
    handleIncrement();
  }, [habit, isComplete, progress, logProgress, handleIncrement]);

  const handleDecrement = useCallback(
    (event?: GestureResponderEvent) => {
      event?.stopPropagation?.();
      if (progress > 0) {
        logProgress(habit.id, -1);
        fireSubtractionClick();
      }
    },
    [habit.id, progress, logProgress, fireSubtractionClick]
  );

  // Turning the bell off has nothing that can silently fail, but turning it on can: notification
  // permission might not be granted, or the app-wide reminders switch (Settings) might be off, and
  // in either case the schedule call still resolves "successfully" while nothing ever fires. This
  // was reported as "no way to tell if the reminder was actually set" — so an explicit confirmation
  // (or explanation of why it won't fire) replaces relying on the bell icon's subtle color change.
  const handleToggleReminder = useCallback(
    async (event?: GestureResponderEvent) => {
      event?.stopPropagation?.();

      if (habit.reminderTime) {
        updateHabit(habit.id, { reminderTime: null });
        await syncHabitReminder({ ...habit, reminderTime: null }, notificationsEnabled);
        Alert.alert('Reminder turned off', `You won't be reminded about "${habit.name}".`);
        return;
      }

      const granted = await requestNotificationPermissionsAsync();
      if (!granted) {
        Alert.alert(
          'Notifications are disabled',
          'Enable notifications for this app in your device Settings to receive habit reminders.'
        );
        return;
      }

      updateHabit(habit.id, { reminderTime: DEFAULT_REMINDER_TIME });
      await syncHabitReminder({ ...habit, reminderTime: DEFAULT_REMINDER_TIME }, notificationsEnabled);

      if (!notificationsEnabled) {
        Alert.alert(
          'Reminder saved, but reminders are off',
          `"${habit.name}" is set for ${formatReminderTime(DEFAULT_REMINDER_TIME)}. Turn on reminders in Settings to actually receive it.`
        );
      } else {
        Alert.alert('Reminder set', `We'll remind you about "${habit.name}" daily at ${formatReminderTime(DEFAULT_REMINDER_TIME)}.`);
      }
    },
    [habit, updateHabit, notificationsEnabled]
  );

  const handlePressState = useCallback(
    (pressed: boolean) => {
      press.value = withTiming(pressed ? 1 : 0, { duration: 150 });
    },
    [press]
  );

  const rowHighlightStyle = useAnimatedStyle(() => ({ opacity: press.value * 0.6 }));
  const burstAnimatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - burst.value,
    transform: [{ scale: 0.85 + burst.value * 0.2 }],
  }));
  const checkAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.value }] }));
  // One 0→1 timeline (see xpPop above) sliced into three phases via interpolate: a quick pop in
  // (0-15%), a steady hold (15-60%), then a fade as it drifts further up (60-100%) — opacity and
  // position are derived from the exact same progress value so they can never drift out of sync
  // with each other the way two independently-timed animations could.
  const xpPopStyle = useAnimatedStyle(() => {
    const p = xpPop.value;
    return {
      opacity: interpolate(p, [0, 0.15, 0.6, 1], [0, 1, 1, 0]),
      transform: [
        { translateY: interpolate(p, [0, 1], [0, -26]) },
        { scale: interpolate(p, [0, 0.15, 1], [0.7, 1.08, 1]) },
      ],
    };
  });

  return (
    <Hoverable
      onPress={handlePress}
      onPressIn={() => handlePressState(true)}
      onPressOut={() => handlePressState(false)}
      onHoverChange={handlePressState}
      accessibilityRole="button"
      accessibilityLabel={habit.name}
      accessibilityState={{ selected: isComplete }}
      accessibilityHint={habit.type === 'check' ? 'Double tap to toggle complete' : 'Double tap to add one'}
      style={[
        styles.row,
        !isComplete && { backgroundColor: incompleteWash },
        !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: dividerColor },
      ]}>
      <Animated.View pointerEvents="none" style={[styles.rowHighlight, rowHighlightStyle, { backgroundColor: theme.backgroundSelected }]} />
      <Animated.View pointerEvents="none" style={[styles.burstRing, burstAnimatedStyle]} />
      {/* Centered over the whole row (like burstRing above) rather than crammed next to the small
          checkmark badge — anchoring it there put it close enough to the bell icon that the two
          could visually collide, and left almost no room for it to rise before hitting the row's
          own clipped bounds. Centering gives it the full row to float within. */}
      <Animated.View pointerEvents="none" style={[styles.xpPop, xpPopStyle]}>
        <ThemedText type="smallBold" style={styles.xpPopText}>
          +1 XP
        </ThemedText>
      </Animated.View>
      <View style={styles.topRow}>
        <View style={[styles.badgeStack, isComplete && styles.badgeStackComplete]}>
          <Badge badge={badge} habit={habit} />
        </View>
        <ThemedText
          type="default"
          style={[styles.nameText, isComplete && { color: theme.textSecondary }]}
          numberOfLines={1}
          ellipsizeMode="tail"
          adjustsFontSizeToFit
          minimumFontScale={0.85}>
          {habit.name}
        </ThemedText>
        <Hoverable
          onPress={handleToggleReminder}
          hitSlop={10}
          style={styles.bellButton}
          accessibilityRole="button"
          accessibilityLabel={habit.reminderTime ? 'Reminder on' : 'Reminder off'}
          accessibilityHint="Double tap to toggle daily reminder">
          <IconSymbol
            name={habit.reminderTime ? 'bell.fill' : 'bell.slash.fill'}
            size={18}
            color={habit.reminderTime ? theme.text : theme.textSecondary}
          />
        </Hoverable>
        <Animated.View style={checkAnimatedStyle}>
          <View
            style={[
              styles.checkBadge,
              { backgroundColor: isComplete ? EMERALD_ACCENT : 'transparent', borderColor: isComplete ? EMERALD_ACCENT : theme.backgroundSelected },
            ]}>
            {isComplete ? <IconSymbol name="checkmark" size={13} color="#ffffff" /> : null}
          </View>
        </Animated.View>
      </View>

      {/* Every habit now gets this progress row, not just count-type ones — a check-type habit's
          bar just has two states (empty track / fully filled) instead of a fraction, and no
          steppers since there's nothing to increment. Giving every row the same second row is
          what makes check-type and count-type rows match in size again; previously a check-type
          row was only the topRow, visibly shorter than a count-type row's topRow + controls. It
          also means every row's progress reads through the exact same bar, one shared color
          (SUCCESS_ACCENT, EMERALD_ACCENT once complete) — a per-icon bar color was tried and
          reported as confusing ("why is the reading bar yellow?"), so every bar is uniform now. */}
      <View style={styles.progressRow}>
        <View style={styles.progressBarWrap}>
          <ProgressBar
            progress={habit.type === 'count' ? progress / habit.targetCount : isComplete ? 1 : 0}
            color={isComplete ? EMERALD_ACCENT : SUCCESS_ACCENT}
          />
        </View>
        {habit.type === 'count' ? (
          <>
            <Hoverable onPress={handleDecrement} hitSlop={10} accessibilityRole="button" accessibilityLabel="Subtract one">
              <View style={[styles.stepperCircle, { backgroundColor: isComplete ? 'rgba(48, 209, 88, 0.16)' : theme.backgroundSelected }]}>
                <ThemedText type="smallBold" style={styles.stepperGlyph}>
                  −
                </ThemedText>
              </View>
            </Hoverable>
            <ThemedText type="small" themeColor="textSecondary" style={styles.progressLabel} numberOfLines={1}>
              {progress}/{habit.targetCount}
            </ThemedText>
            <Hoverable onPress={handleIncrement} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add one">
              <View style={[styles.stepperCircle, { backgroundColor: isComplete ? 'rgba(48, 209, 88, 0.16)' : theme.backgroundSelected }]}>
                <ThemedText type="smallBold" style={styles.stepperGlyph}>
                  +
                </ThemedText>
              </View>
            </Hoverable>
          </>
        ) : null}
      </View>
    </Hoverable>
  );
}

const styles = StyleSheet.create({
  // gap tightened from 14 — combined with progressRow's own marginTop below, the two used to stack
  // to a full 24px between the habit name and its progress bar, reported as too much empty space.
  row: {
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: Spacing.four,
    overflow: 'hidden',
  },
  rowHighlight: {
    ...StyleSheet.absoluteFillObject,
  },
  // A quick emerald shockwave ring on the checkmark's completion pop — clipped to the row's own
  // bounds (row has overflow:'hidden') so it can't bleed into neighboring rows in the group.
  burstRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: 'rgba(48, 209, 88, 0.5)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badgeStack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A completed habit's icon recedes rather than staying at full strength — paired with the
  // dimmed name text below, this is the "let the checkmark/steppers carry attention, not the rest
  // of the row" treatment asked for, without going back to a card-wide color wash.
  badgeStackComplete: {
    opacity: 0.55,
  },
  // Shrunk from 36 to give the name a few more pixels before it has to shrink/truncate — the
  // other half of that fix is nameText's own adjustsFontSizeToFit below.
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 12,
  },
  iconWrapShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  iconWrapInner: {
    flex: 1,
    borderRadius: 12,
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
  // Medium/semi-bold, not heavy — the row's primary content, but no longer competing with a
  // fully-bold treatment. Supporting text (progressLabel below) stays lighter and smaller.
  // numberOfLines + adjustsFontSizeToFit (set at the call site) are the truncation fix: a long name
  // shrinks slightly before it ever has to ellipsize.
  nameText: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: '600',
  },
  // Outlined empty ring until complete, solid emerald with a white check once done — the one
  // deliberately vivid accent in an otherwise neutral row.
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Positioned above the checkmark badge, centered on it — starts at opacity 0 (see xpPopStyle)
  // so it's only ever visible during its own pop-and-fade.
  // Centered over the entire row (matching burstRing's own absoluteFillObject) instead of pinned
  // next to the checkmark — see the render-site comment for why.
  xpPop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpPopText: {
    fontSize: 13,
    color: EMERALD_ACCENT,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bellButton: {
    padding: Spacing.half,
  },
  stepperCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Deliberately no color override on completion here — an earlier version tinted this glyph the
  // same EMERALD_ACCENT green as the completed stepper's own low-alpha green background tint,
  // which made the +/- glyphs nearly blend into the pill behind them. Leaving this at the default
  // themed text color keeps it high-contrast against that tint in both light and dark mode.
  stepperGlyph: {
    lineHeight: 15,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  // Metadata, not primary content — kept small and muted so it doesn't compete with the habit name.
  // Fixed minWidth so the steppers either side don't visibly shift as the digit count changes
  // (e.g. "9/10" vs "10/10").
  progressLabel: {
    textAlign: 'center',
    fontSize: 13,
    minWidth: 30,
  },
  // A count habit's whole progress story — bar plus +/- steppers — lives together on one row,
  // flush with the row's own left/right edges (no indent under the name), so it reads as one
  // coherent control rather than pieces scattered between two rows.
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  progressBarWrap: {
    flex: 1,
  },
});
