import { ThemedText } from '@/components/themed-text';
import { ICON_MAPPING, type IconSymbolName } from '@/components/ui/icon-mapping';
import { IconSymbol } from '@/components/ui/icon-symbol';

type HabitIconProps = {
  icon: string;
  size?: number;
  color: string;
};

function isIconSymbolName(icon: string): icon is IconSymbolName {
  return icon in ICON_MAPPING;
}

/** A habit's icon is either a known SF Symbol/MaterialIcons name, or a raw emoji string. */
export function HabitIcon({ icon, size = 22, color }: HabitIconProps) {
  if (isIconSymbolName(icon)) {
    return <IconSymbol name={icon} size={size} color={color} />;
  }
  return <ThemedText style={{ fontSize: size, lineHeight: size * 1.2 }}>{icon}</ThemedText>;
}
