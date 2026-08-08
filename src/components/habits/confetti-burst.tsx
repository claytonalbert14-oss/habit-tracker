import { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { SUCCESS_ACCENT } from '@/utils/habit-color';

const STREAK_ORANGE = '#f5793a';
const GOLD = '#f2b705';
// Kept to the app's existing accent set (streak orange, success green, challenge gold) rather than
// a rainbow — a one-off celebratory burst is still part of the same "few consistent colors" system.
const COLORS = [STREAK_ORANGE, SUCCESS_ACCENT, GOLD];
const FALL_DISTANCE = Dimensions.get('window').height * 0.7 + 120;

type PieceConfig = {
  id: number;
  x: number;
  startY: number;
  color: string;
  delay: number;
  duration: number;
  rotationDeg: number;
  width: number;
  height: number;
  round: boolean;
  drift: number;
};

function ConfettiPiece({ x, startY, color, delay, duration, rotationDeg, width, height, round, drift }: PieceConfig) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }));
  }, [progress, delay, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, progress.value - 0.7) / 0.3,
    transform: [
      { translateY: startY + progress.value * FALL_DISTANCE },
      { translateX: Math.sin(progress.value * Math.PI * 2.4) * drift },
      { rotate: `${progress.value * rotationDeg}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        { left: `${x}%`, width, height, backgroundColor: color, borderRadius: round ? width : 2 },
        style,
      ]}
    />
  );
}

/**
 * A one-off celebratory burst, mounted only on the exact moment every habit completes for the
 * day (same trigger as `StreakCelebrationOverlay`) — not a persistent decoration. Fully unmounts
 * when `visible` is false so, same as the overlays it appears alongside, the fall animation
 * replays for free the next time it's triggered rather than needing manual shared-value resets.
 */
// Bumped from 24 to 70 pieces, staggered starting heights, and a mix of round/rectangular shapes —
// this is the main "all habits complete" payoff (the background itself deliberately stays flat,
// see daily-score-card/theme.ts's "no screen-level decoration" note), so it earns being bigger and
// fuller than a token sprinkle.
const PIECE_COUNT = 70;

export function ConfettiBurst({ visible }: { visible: boolean }) {
  const pieces = useMemo<PieceConfig[]>(() => {
    if (!visible) return [];
    return Array.from({ length: PIECE_COUNT }, (_, id) => ({
      id,
      x: Math.random() * 100,
      startY: -20 - Math.random() * 160,
      color: COLORS[id % COLORS.length],
      delay: Math.random() * 350,
      duration: 1600 + Math.random() * 900,
      rotationDeg: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360),
      width: 6 + Math.random() * 5,
      height: 10 + Math.random() * 7,
      round: Math.random() < 0.3,
      drift: 12 + Math.random() * 16,
    }));
  }, [visible]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {pieces.map((piece) => (
        <ConfettiPiece key={piece.id} {...piece} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2200,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    top: 0,
  },
});
