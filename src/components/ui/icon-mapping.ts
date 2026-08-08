import type { ComponentProps } from 'react';
import type MaterialIcons from '@expo/vector-icons/MaterialIcons';

export const ICON_MAPPING = {
  // navigation / chrome
  'flame.fill': 'local-fire-department',
  'checkmark.circle.fill': 'check-circle',
  'trophy.fill': 'emoji-events',
  'person.crop.circle.fill': 'person',
  'chevron.right': 'chevron-right',
  'chevron.left': 'chevron-left',
  'plus.circle.fill': 'add-circle',
  'archivebox.fill': 'archive',
  'bell.fill': 'notifications',
  'bell.slash.fill': 'notifications-off',
  checkmark: 'check',
  'gearshape.fill': 'settings',
  'wrench.and.screwdriver.fill': 'build',
  calendar: 'calendar-month',
  'chart.line.uptrend.xyaxis': 'trending-up',
  'checkmark.square.fill': 'check-box',
  square: 'check-box-outline-blank',
  'circle.lefthalf.filled': 'brightness-6',
  sparkles: 'auto-awesome',

  // habit icon picker
  'drop.fill': 'water-drop',
  'book.fill': 'menu-book',
  'figure.strengthtraining.traditional': 'fitness-center',
  // No longer offered in the picker (superseded by figure.strengthtraining.traditional above) but
  // kept mapped so any habit already saved with this icon still renders instead of crashing the
  // Android/web MaterialIcons lookup.
  'figure.run': 'directions-run',
  'moon.fill': 'bedtime',
  'leaf.fill': 'eco',
  pencil: 'edit',
  'cup.and.saucer.fill': 'local-cafe',
  'heart.fill': 'favorite',
  'dumbbell.fill': 'fitness-center',
  'sun.max.fill': 'wb-sunny',
} as const satisfies Record<string, ComponentProps<typeof MaterialIcons>['name']>;

export type IconSymbolName = keyof typeof ICON_MAPPING;

export const HABIT_ICON_CHOICES: IconSymbolName[] = [
  'drop.fill',
  'book.fill',
  'figure.strengthtraining.traditional',
  'moon.fill',
  'leaf.fill',
  'pencil',
  'cup.and.saucer.fill',
  'heart.fill',
  'dumbbell.fill',
  'sun.max.fill',
];

export const HABIT_EMOJI_CHOICES: string[] = [
  '💧',
  '📚',
  '🏃',
  '🌙',
  '🍃',
  '☕',
  '❤️',
  '🏋️',
  '🧘',
  '🎯',
  '💪',
  '🥗',
  '🎨',
  '🎵',
];
