import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { OpaqueColorValue, StyleProp, TextStyle } from 'react-native';

import { ICON_MAPPING, type IconSymbolName } from './icon-mapping';

type IconSymbolProps = {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
};

export function IconSymbol({ name, size = 24, color, style }: IconSymbolProps) {
  return <MaterialIcons color={color} size={size} name={ICON_MAPPING[name]} style={style} />;
}
