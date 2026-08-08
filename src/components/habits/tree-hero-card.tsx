import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { DEAD_LIGHT, DEAD_STAGE_NAMES, growthProgressWithinStage, isTreeDead, STAGE_NAMES, stageForStreak, TreeDecal } from '@/components/habits/tree-decal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Spacing } from '@/constants/theme';
import type { Habit } from '@/types/habits';
import { habitBadgeStyle } from '@/utils/habit-color';

const STAGE_SIZE = 300;
const TREE_WIDTH = 212;
const ORBIT_RADIUS = 126;

type OrbitingHabitIconProps = {
  habit: Habit;
  angleOffset: number;
  rotation: SharedValue<number>;
};

// Same gradient-badge treatment as every other habit icon in the app (Today card, Habits list,
// habit detail hero) — flat single-color circles here read inconsistent/unfinished next to those.
function OrbitingHabitIcon({ habit, angleOffset, rotation }: OrbitingHabitIconProps) {
  const badge = habitBadgeStyle();

  const style = useAnimatedStyle(() => {
    const angleRad = ((rotation.value + angleOffset) * Math.PI) / 180;
    return {
      transform: [{ translateX: Math.cos(angleRad) * ORBIT_RADIUS }, { translateY: Math.sin(angleRad) * ORBIT_RADIUS }],
    };
  });

  return (
    <Animated.View style={[styles.orbitIcon, style]}>
      <View style={[styles.orbitIconShadow, { shadowColor: badge.shadowColor }]}>
        <LinearGradient colors={badge.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.orbitIconInner}>
          <HabitIcon icon={habit.icon} size={16} color={badge.iconColor} />
        </LinearGradient>
      </View>
    </Animated.View>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statItem}>
      <ThemedText type="smallBold" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.statLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

type TreeHeroCardProps = {
  growthDays: number;
  streakDays: number;
  treeXp: number;
  activeHabits: Habit[];
  /** Gentle continuous sway — for the persistently-displayed real tree, not a one-off pop-in. */
  idleSway?: boolean;
};

/**
 * The full tree "hero card" — glow-backed tree, orbiting habit icons, 3-stat row, and a
 * days-to-next-stage progress bar. Pulled out of `my-tree-panel.tsx` into its own component so
 * `dev-tools.tsx`'s "My Tree preview" can render the *exact* same thing production does at an
 * arbitrary simulated `growthDays`, instead of a second hand-maintained copy that could drift out
 * of sync with the real Progress tab. `my-tree-panel.tsx` is now a thin wrapper that just derives
 * these numbers from the store; this component takes plain values so a preview context (no real
 * habits/logs history to derive a streak from) can drive it directly.
 */
export function TreeHeroCard({ growthDays, streakDays, treeXp, activeHabits, idleSway = false }: TreeHeroCardProps) {
  const stage = stageForStreak(growthDays);
  const isDead = isTreeDead(streakDays, treeXp);
  const stageName = isDead ? DEAD_STAGE_NAMES[stage] : STAGE_NAMES[stage];
  const nextStage = growthProgressWithinStage(growthDays);

  const rotation = useSharedValue(0);
  useEffect(() => {
    if (!idleSway) return;
    rotation.value = withRepeat(withTiming(360, { duration: 26000, easing: Easing.linear }), -1, false);
  }, [idleSway, rotation]);

  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.wrap}>
      <ThemedView type="backgroundElement" style={styles.heroCard}>
        <View style={styles.stage}>
          <View pointerEvents="none" style={[styles.glowOuter, isDead && styles.glowOuterDead]} />
          <View pointerEvents="none" style={[styles.glowInner, isDead && styles.glowInnerDead]} />
          <TreeDecal growthDays={growthDays} width={TREE_WIDTH} idleSway={idleSway} dead={isDead} />
          {activeHabits.map((habit, index) => (
            <OrbitingHabitIcon
              key={habit.id}
              habit={habit}
              angleOffset={(index / Math.max(1, activeHabits.length)) * 360}
              rotation={rotation}
            />
          ))}
        </View>

        <View style={styles.statsRow}>
          <StatItem label="Stage" value={stageName} />
          <View style={styles.statDivider} />
          <StatItem label="Streak" value={streakDays === 1 ? '1 day' : `${streakDays} days`} />
          <View style={styles.statDivider} />
          <StatItem label="Tree XP" value={String(treeXp)} />
        </View>

        {/* A dead tree gets this revival hint above whatever the normal progress/fully-grown state
            below would otherwise show — completing every habit today is what actually flips
            isDead back to false (streakDays returns to 1), so this is a literal, accurate
            instruction, not just flavor text. */}
        {isDead ? (
          <ThemedText type="smallBold" style={styles.reviveHint}>
            Complete today&apos;s habits to bring your tree back to life
          </ThemedText>
        ) : null}

        {activeHabits.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
            Add a habit to start growing your tree.
          </ThemedText>
        ) : nextStage ? (
          <View style={styles.progressSection}>
            <ProgressBar progress={nextStage.fraction} color={isDead ? DEAD_LIGHT : '#2fb380'} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.progressLabel}>
              {nextStage.daysToNextStage === 1 ? '1 day' : `${nextStage.daysToNextStage} days`} to{' '}
              {STAGE_NAMES[nextStage.stage + 1]}
            </ThemedText>
          </View>
        ) : (
          <View style={[styles.fullyGrownBadge, isDead && styles.deadBadge]}>
            <ThemedText type="smallBold" style={[styles.fullyGrownText, isDead && styles.deadBadgeText]}>
              {isDead ? 'Dead Tree' : 'Fully grown'}
            </ThemedText>
          </View>
        )}
      </ThemedView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
  heroCard: {
    width: '100%',
    alignItems: 'center',
    borderRadius: Spacing.four,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  stage: {
    width: STAGE_SIZE,
    height: STAGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowOuter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 270,
    height: 270,
    marginLeft: -135,
    marginTop: -135,
    borderRadius: 135,
    backgroundColor: 'rgba(47, 179, 128, 0.10)',
  },
  // A vibrant green halo behind a gray, wilted tree would undercut the "dead" read — tinted to the
  // same gray-brown as the tree itself while the streak's broken.
  glowOuterDead: {
    backgroundColor: 'rgba(154, 144, 134, 0.12)',
  },
  glowInner: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 195,
    height: 195,
    marginLeft: -97.5,
    marginTop: -97.5,
    borderRadius: 97.5,
    backgroundColor: 'rgba(47, 179, 128, 0.15)',
  },
  glowInnerDead: {
    backgroundColor: 'rgba(154, 144, 134, 0.18)',
  },
  orbitIcon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -17,
    marginTop: -17,
  },
  orbitIconShadow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  orbitIconInner: {
    flex: 1,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
  },
  statLabel: {
    textAlign: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: '#80808040',
  },
  hint: {
    textAlign: 'center',
    paddingHorizontal: Spacing.three,
  },
  progressSection: {
    alignSelf: 'stretch',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  progressLabel: {
    textAlign: 'center',
  },
  fullyGrownBadge: {
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    backgroundColor: 'rgba(47, 179, 128, 0.16)',
  },
  fullyGrownText: {
    color: '#2fb380',
  },
  deadBadge: {
    backgroundColor: 'rgba(154, 144, 134, 0.2)',
  },
  deadBadgeText: {
    color: DEAD_LIGHT,
  },
  reviveHint: {
    textAlign: 'center',
    color: '#f5793a',
    paddingHorizontal: Spacing.three,
  },
});
