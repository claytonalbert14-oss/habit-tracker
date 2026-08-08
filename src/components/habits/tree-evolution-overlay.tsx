import { BlurView } from 'expo-blur';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, ZoomIn } from 'react-native-reanimated';

import { STAGE_NAMES, stageForStreak, TreeDecal } from '@/components/habits/tree-decal';
import { Fonts, Spacing } from '@/constants/theme';

type TreeEvolutionOverlayProps = {
  visible: boolean;
  onDismiss: () => void;
  /** The *new* tree growth value, right after crossing into the next stage. */
  growthDays: number;
};

/**
 * A dedicated, rarer celebration for the moment the tree actually evolves into its next stage
 * (every DAYS_PER_STAGE growth-days — see tree-decal.tsx) — distinct from both the daily
 * StreakCelebrationOverlay (deliberately tree-less now, a plain stat card) and the challenge
 * CelebrationOverlay (trophy card). This is the one place the tree gets a full spotlight reveal
 * with its glow circle and frame, since it only fires a handful of times total rather than daily.
 * Triggered from `(tabs)/index.tsx` by watching stageForStreak(growthDays) for an increase,
 * independent of (and can coincide with) the daily all-complete trigger — see the sequencing note
 * there for how the two overlays avoid stacking.
 */
export function TreeEvolutionOverlay({ visible, onDismiss, growthDays }: TreeEvolutionOverlayProps) {
  if (!visible) return null;

  const stageName = STAGE_NAMES[stageForStreak(growthDays)];

  return (
    <View style={styles.overlay}>
      <BlurView intensity={70} tint="dark" style={[StyleSheet.absoluteFillObject, styles.blurTint]} />

      <Animated.View entering={FadeIn.delay(40).duration(300)} style={styles.eyebrow}>
        <Animated.Text style={styles.eyebrowText}>YOUR TREE EVOLVED</Animated.Text>
      </Animated.View>

      <Animated.View entering={ZoomIn.delay(120).duration(550).easing(Easing.out(Easing.cubic))}>
        <TreeDecal growthDays={growthDays} width={160} glow frame />
      </Animated.View>

      <Animated.Text entering={FadeIn.delay(420).duration(400)} style={styles.stageName}>
        {stageName}
      </Animated.Text>

      <Animated.View entering={FadeIn.delay(560).duration(350)}>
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
    zIndex: 2100,
    gap: Spacing.three,
  },
  blurTint: {
    backgroundColor: 'rgba(8, 8, 11, 0.3)',
  },
  eyebrow: {
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    backgroundColor: 'rgba(47, 179, 128, 0.16)',
  },
  eyebrowText: {
    color: '#4fd69c',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  stageName: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '800',
    fontFamily: Fonts.rounded,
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
