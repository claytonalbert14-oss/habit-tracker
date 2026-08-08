import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Spacing } from '@/constants/theme';

type CelebrationOverlayProps = {
  visible: boolean;
  onDismiss: () => void;
  title?: string;
  subtitle?: string;
};

const PARTICLE_COLORS = ['#f2b705', '#2fb380', '#3c87f7', '#8a5cf6', '#f5793a'];
const PARTICLE_COUNT = 18;

function Particle({ index, active }: { index: number; active: boolean }) {
  const progress = useSharedValue(0);
  const { angle, distance, color, delay } = useMemo(() => {
    return {
      angle: (index / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.4,
      distance: 90 + Math.random() * 70,
      color: PARTICLE_COLORS[index % PARTICLE_COLORS.length],
      delay: Math.random() * 100,
    };
  }, [index]);

  useEffect(() => {
    if (!active) return;
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [active, delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: Math.cos(angle) * distance * progress.value },
      { translateY: Math.sin(angle) * distance * progress.value },
      { scale: 1 - progress.value * 0.4 },
    ],
  }));

  return <Animated.View style={[styles.particle, { backgroundColor: color }, style]} />;
}

export function CelebrationOverlay({
  visible,
  onDismiss,
  title = 'Challenge complete!',
  subtitle = "That's how habits stick.",
}: CelebrationOverlayProps) {
  const cardScale = useSharedValue(0.8);

  useEffect(() => {
    cardScale.value = visible ? withSpring(1, { damping: 9 }) : 0.8;
  }, [visible, cardScale]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: cardScale.value }] }));

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.particleField}>
        {Array.from({ length: PARTICLE_COUNT }).map((_, index) => (
          <Particle key={index} index={index} active={visible} />
        ))}
      </View>
      <Animated.View style={cardStyle}>
        <ThemedView type="backgroundElement" style={styles.card}>
          <IconSymbol name="trophy.fill" size={40} color="#f2b705" />
          <ThemedText type="subtitle" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
          <Pressable onPress={onDismiss}>
            <ThemedView type="backgroundSelected" style={styles.button}>
              <ThemedText type="smallBold">Nice!</ThemedText>
            </ThemedView>
          </Pressable>
        </ThemedView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00000080',
    zIndex: 2000,
  },
  particleField: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.four,
    padding: Spacing.five,
    marginHorizontal: Spacing.five,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  button: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
  },
});
