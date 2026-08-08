import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  type AnimatedStyle,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { DEAD_LIGHT, DEAD_STAGE_NAMES, growthProgressWithinStage, isTreeDead, stageForStreak } from '@/components/habits/tree-decal';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Spacing } from '@/constants/theme';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';
import type { Habit, HabitLog } from '@/types/habits';
import { millisUntilNextMidnight, todayKey } from '@/utils/date';
import { SUCCESS_ACCENT } from '@/utils/habit-color';
import { countForDate } from '@/utils/streaks';

const STREAK_ORANGE = '#f5793a';
const STREAK_ORANGE_DEEP = '#c2571f';
const RADIUS = 20;
// A near-black charcoal, not the theme's own backgroundElement — this card (and HabitListGroup)
// deliberately reads darker/flatter than the rest of the UI's surfaces, per explicit direction to
// stay "mostly dark, not bright," with the accent living only in a faint corner gradient + border.
const CARD_BASE_DARK = '#16161a';

type DailyScoreCardProps = {
  habits: Habit[];
  logs: HabitLog[];
  streakDays: number;
  growthDays: number;
  treeXp: number;
  stageName: string;
};

// Clock-style "8:30" rather than spelling out "8 hours 30 minutes" — shorter, reads at a glance.
function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * The streak card's own hero badge — the same gradient-circle-with-specular-highlight language as
 * the challenge card's trophy badge and every habit's own icon badge, rather than a bare floating
 * flame glyph. That bare-glyph version was reported as reading noticeably less "designed" than the
 * challenge card sitting right below it once both were on screen together. The badge itself always
 * stays this orange (matching the challenge card always being gold, regardless of state) — it's
 * the flame *glyph* inside that communicates "no active streak" (dim, static) vs "streak going"
 * (bright white, breathing pulse), not the housing around it.
 */
function StreakBadge({ hasStreak, pulseStyle }: { hasStreak: boolean; pulseStyle: AnimatedStyle<ViewStyle> }) {
  return (
    <View style={[styles.badge, styles.badgeShadow]}>
      <LinearGradient colors={[STREAK_ORANGE, STREAK_ORANGE_DEEP]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.badgeInner}>
        <View pointerEvents="none" style={styles.badgeHighlight} />
        <Animated.View style={hasStreak ? pulseStyle : undefined}>
          <IconSymbol name="flame.fill" size={18} color={hasStreak ? '#ffffff' : 'rgba(255, 255, 255, 0.4)'} />
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

/**
 * A single compact "status widget" card grouped at the top of the Today screen — deliberately not
 * a stats dashboard (a 3-stat grid with a big headline percentage was tried here and reverted as
 * too much for a value glanced at every time the tab opens). The completion fraction (bar and the
 * trailing "N/total" label) is a count of fully-finished habits, not aggregate +/- taps — an
 * earlier version summed raw progress toward each habit's target, which made the number move on
 * every tap instead of only when a whole habit actually finishes, and was reported as confusing.
 *
 * Structured to mirror ChallengeBanner's own recipe (badge + name/subtitle header, then a
 * progress + count footer row) rather than a plain stack of label rows, which is what made this
 * card read as less "finished" sitting right next to it.
 */
export function DailyScoreCard({ habits, logs, streakDays, growthDays, treeXp, stageName }: DailyScoreCardProps) {
  const theme = useTheme();
  const colorScheme = useResolvedColorScheme();

  // Slow, low-amplitude breathing pulse on the badge's flame glyph — a constant background
  // animation, so it's kept subtle enough to read as "alive" rather than distracting from the
  // habit list below. Declared before the empty-habits early return so hook call order stays
  // fixed every render (rules-of-hooks) regardless of whether the card ends up rendering anything.
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (streakDays <= 0) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [streakDays, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  // Ticks once a minute, not every second — a countdown down to the second would be a distracting
  // amount of re-rendering for a value that's only ever glanced at, not watched continuously.
  const [msLeft, setMsLeft] = useState(() => millisUntilNextMidnight());
  useEffect(() => {
    const id = setInterval(() => setMsLeft(millisUntilNextMidnight()), 60000);
    return () => clearInterval(id);
  }, []);

  const activeHabits = habits.filter((habit) => !habit.archived);
  if (activeHabits.length === 0) return null;

  const today = todayKey();
  let completedCount = 0;
  for (const habit of activeHabits) {
    const progress = countForDate(logs, habit.id, today);
    if (progress >= habit.targetCount) completedCount += 1;
  }
  const fraction = activeHabits.length > 0 ? completedCount / activeHabits.length : 0;
  const allComplete = completedCount === activeHabits.length;

  // Kept in sync with TreeHeroCard's own isDead (same shared helper) so the Today screen's streak
  // card and the Progress tab's actual tree can never disagree about whether the tree is alive.
  const dead = isTreeDead(streakDays, treeXp);
  // A per-stage/milestone color system (light green → green → emerald → orange → gold) was tried
  // here and reported as too busy — this card is just orange now, alive or gray when dead, no
  // other colors in between.
  const stageColor = dead ? DEAD_LIGHT : STREAK_ORANGE;
  const stageProgress = growthProgressWithinStage(growthDays);
  const displayStageName = dead ? DEAD_STAGE_NAMES[stageForStreak(growthDays)] : stageName;
  const stageSubtitle = dead ? 'Revive today' : stageProgress ? `${stageProgress.daysToNextStage}d to next` : 'Max level';
  const baseColor = colorScheme === 'dark' ? CARD_BASE_DARK : theme.backgroundElement;

  return (
    <View style={styles.shadowWrap}>
      {/* Solid dark base first, then one soft low-opacity accent wash bleeding in from the top-left
          corner and fading to nothing by the bottom-right — not two competing colors, just a
          gentle, restrained hint of orange over an otherwise plain dark card. */}
      <View
        style={[styles.card, { backgroundColor: baseColor, borderColor: 'rgba(245, 121, 58, 0.1)' }]}
        accessible
        accessibilityLabel={`${streakDays} day streak. ${completedCount} of ${activeHabits.length} habits complete today. Tree stage ${stageName}. ${treeXp} tree XP.`}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(245, 121, 58, 0.16)', 'rgba(245, 121, 58, 0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />

        <View style={styles.headerRow}>
          <StreakBadge hasStreak={streakDays > 0} pulseStyle={pulseStyle} />
          <View style={styles.textWrap}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {streakDays > 0 ? `${streakDays} Day Streak` : 'Start your streak today'}
            </ThemedText>
            <ThemedText type="small" numberOfLines={1} style={[styles.stageSubtitle, { color: stageColor }]}>
              {displayStageName} · {stageSubtitle}
            </ThemedText>
          </View>
          {/* Tree XP "at the top" as requested — a small pill rather than a full row, since it's a
              secondary/permanent stat (see habit-store.tsx's treeXp) next to the day's live streak. */}
          <View style={styles.xpPill}>
            <IconSymbol name="sparkles" size={11} color={stageColor} />
            <ThemedText type="small" style={[styles.xpText, { color: stageColor }]} numberOfLines={1}>
              {treeXp} XP
            </ThemedText>
          </View>
        </View>

        <ProgressBar progress={stageProgress?.fraction ?? 1} color={stageColor} />

        <View style={styles.footerRow}>
          <View style={styles.barFlex}>
            <ProgressBar progress={fraction} color={SUCCESS_ACCENT} />
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={[styles.metaText, styles.countText]} numberOfLines={1}>
            {completedCount}/{activeHabits.length}
          </ThemedText>
        </View>

        {/* Only surfaces while there's still something to do today — once everything's complete,
            there's nothing left to warn about. Copy adapts to whether there's an actual streak at
            risk yet (day 1, before any streak exists, shouldn't claim one is about to be lost) —
            and leans into urgency ("runs out!") rather than a flat, easy-to-skim-past "Xh Ym left". */}
        {!allComplete ? (
          <ThemedText type="smallBold" style={[styles.countdownText, { color: STREAK_ORANGE }]}>
            {formatCountdown(msLeft)} left until {streakDays > 0 ? 'your streak runs out' : 'today ends'}!
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Shadow lives on this outer wrapper rather than on `card` itself, which needs
  // `overflow:'hidden'` to clip the gradient wash to its rounded corners — the usual iOS
  // shadow-vs-overflow:'hidden' split used throughout this codebase.
  shadowWrap: {
    borderRadius: RADIUS,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  card: {
    borderRadius: RADIUS,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 13,
  },
  badgeShadow: {
    shadowColor: STREAK_ORANGE_DEEP,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  badgeInner: {
    flex: 1,
    borderRadius: 13,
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
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  stageSubtitle: {
    fontSize: 13,
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    flexShrink: 0,
  },
  xpText: {
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  barFlex: {
    flex: 1,
  },
  // Metadata — kept small and muted so it never competes with the streak headline.
  metaText: {
    fontSize: 13,
  },
  // Never shrinks/wraps — stays fully visible instead of getting clipped by the row's
  // overflow:'hidden'.
  countText: {
    flexShrink: 0,
    marginLeft: Spacing.one,
  },
  countdownText: {
    marginTop: Spacing.half,
  },
});
