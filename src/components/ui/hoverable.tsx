import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type HoverableState = { pressed: boolean; hovered: boolean };

type HoverableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((state: HoverableState) => StyleProp<ViewStyle>);
  onHoverChange?: (hovered: boolean) => void;
};

/**
 * React Native Web's Pressable supports `onHoverIn`/`onHoverOut` and a `hovered` style-callback
 * field at runtime, but neither is part of RN core's checked-in PressableProps type — the cast
 * lives here, in one place, rather than scattered at each call site.
 */
export function Hoverable({ style, onHoverChange, ...rest }: HoverableProps) {
  const [hovered, setHovered] = useState(false);

  const webHoverProps = {
    onHoverIn: () => {
      setHovered(true);
      onHoverChange?.(true);
    },
    onHoverOut: () => {
      setHovered(false);
      onHoverChange?.(false);
    },
  };

  return (
    <Pressable
      {...rest}
      {...(webHoverProps as object)}
      style={(state) => (typeof style === 'function' ? style({ ...state, hovered }) : style)}
    />
  );
}
