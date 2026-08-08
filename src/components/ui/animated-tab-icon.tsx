import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { IconSymbol } from '@/components/ui/icon-symbol';
import type { IconSymbolName } from '@/components/ui/icon-mapping';

type AnimatedTabIconProps = {
  name: IconSymbolName;
  focused: boolean;
  activeColor: string;
  inactiveColor: string;
  size?: number;
};

/** Tab bar icon that pops with a spring bounce, switches to its accent color, and fades in a
 *  soft rounded background pill behind it when selected. */
export function AnimatedTabIcon({ name, focused, activeColor, inactiveColor, size = 26 }: AnimatedTabIconProps) {
  const scale = useSharedValue(1);
  const highlight = useSharedValue(0);

  useEffect(() => {
    if (focused) {
      scale.value = withSequence(withSpring(1.3, { damping: 5, stiffness: 300 }), withSpring(1, { damping: 6 }));
    }
    highlight.value = withTiming(focused ? 1 : 0, { duration: focused ? 200 : 140 });
  }, [focused, scale, highlight]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const highlightStyle = useAnimatedStyle(() => ({
    opacity: highlight.value * 0.16,
    transform: [{ scale: 0.85 + highlight.value * 0.15 }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View pointerEvents="none" style={[styles.highlight, { backgroundColor: activeColor }, highlightStyle]} />
      <Animated.View style={iconStyle}>
        <IconSymbol name={name} size={size} color={focused ? activeColor : inactiveColor} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 46,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlight: {
    position: 'absolute',
    width: 46,
    height: 32,
    borderRadius: 16,
  },
});
