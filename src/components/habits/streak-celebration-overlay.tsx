import { BlurView } from 'expo-blur';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

import { growthProgressWithinStage, STAGE_NAMES } from '@/components/habits/tree-decal';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Fonts, Spacing } from '@/constants/theme';

type StreakCelebrationOverlayProps = {
  visible: boolean;
  onDismiss: () => void;
  /** Literal consecutive-day count, drives the big numeral. */
  streakDays: number;
  /** Tree growth days (currently == streakDays; see computeTreeGrowthDays) — same value My Tree's own progress bar uses, so the pill below never disagrees with it. */
  growthDays: number;
};

/**
 * "All habits done for the day" celebration. Deliberately just a stat card now — no illustration
 * (TreeDecal was tried here and dropped: a tree pop-in every single day competed with "Check Your
 * Tree" actually meaning something, and made the tree itself feel less special when it also shows
 * up here daily) — an `expo-blur` `BlurView` backdrop, the streak read as one big numeral
 * (`fontFamily: Fonts.rounded`) with a small tracked-caps "DAY STREAK" label underneath (the iOS
 * Screen-Time/Fitness stat-card pattern), a small growth-progress pill, and a "Check Your Tree" row
 * that links to the Progress tab, where the actual tree lives. Deliberately a different shape from
 * CelebrationOverlay's radial burst + trophy card (used for challenge completion): this fires far
 * more often (every perfect day, not once per multi-day challenge), so it stays quiet rather than
 * competing for the same "big trophy moment" register.
 *
 * The pill used to say a flat "+10 XP" — pure flavor copy, not wired to anything, while My Tree's
 * `treeXp` stat only moves on challenge completions. Showing an XP number here that never actually
 * showed up over there was a real (reported) inconsistency, not just a style question, so this now
 * calls the exact same `growthProgressWithinStage` My Tree's own progress bar uses — whatever this
 * says, My Tree agrees with it by construction.
 */
export function StreakCelebrationOverlay({ visible, onDismiss, streakDays, growthDays }: StreakCelebrationOverlayProps) {
  if (!visible) return null;

  const nextStage = growthProgressWithinStage(growthDays);

  return (
    <View style={styles.overlay}>
      <BlurView intensity={70} tint="dark" style={[StyleSheet.absoluteFillObject, styles.blurTint]} />

      <Animated.View entering={FadeInDown.delay(80).duration(450).easing(Easing.out(Easing.cubic))} style={styles.numberBlock}>
        <Animated.Text style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
          {streakDays}
        </Animated.Text>
        <Animated.Text style={styles.numberLabel}>DAY STREAK</Animated.Text>
      </Animated.View>

      <Animated.View entering={FadeIn.delay(260).duration(350)} style={styles.progressPill}>
        <Animated.Text style={styles.progressPillText}>
          {nextStage
            ? `${nextStage.daysToNextStage === 1 ? '1 day' : `${nextStage.daysToNextStage} days`} to ${STAGE_NAMES[nextStage.stage + 1]}`
            : 'Tree fully grown'}
        </Animated.Text>
      </Animated.View>

      <Animated.View entering={FadeIn.delay(360).duration(350)}>
        <Link href="/progress?view=tree" asChild>
          <Pressable onPress={onDismiss} style={styles.checkTreeRow} hitSlop={8}>
            <Animated.Text style={styles.checkTreeLabel}>Check Your Tree</Animated.Text>
            <IconSymbol name="chevron.right" size={14} color="rgba(255, 255, 255, 0.55)" />
          </Pressable>
        </Link>
      </Animated.View>

      <Animated.View entering={FadeIn.delay(460).duration(350)}>
        <Pressable onPress={onDismiss} style={styles.button}>
          <Animated.Text style={styles.buttonLabel}>Continue</Animated.Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    gap: Spacing.three,
  },
  blurTint: {
    backgroundColor: 'rgba(8, 8, 11, 0.3)',
  },
  numberBlock: {
    alignItems: 'center',
  },
  number: {
    color: '#ffffff',
    fontSize: 88,
    fontWeight: '800',
    fontFamily: Fonts.rounded,
    lineHeight: 96,
  },
  numberLabel: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2.5,
    marginTop: -Spacing.one,
  },
  progressPill: {
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    backgroundColor: 'rgba(47, 179, 128, 0.16)',
  },
  progressPillText: {
    color: '#4fd69c',
    fontSize: 14,
    fontWeight: '700',
  },
  checkTreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  checkTreeLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    borderRadius: 999,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.five,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    marginTop: Spacing.one,
  },
  buttonLabel: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
