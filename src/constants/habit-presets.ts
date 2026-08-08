import type { IconSymbolName } from '@/components/ui/icon-mapping';
import type { HabitType } from '@/types/habits';

export type HabitPreset = {
  name: string;
  icon: IconSymbolName;
  type: HabitType;
  targetCount: number;
};

export const HABIT_PRESETS: HabitPreset[] = [
  { name: 'Drink water', icon: 'drop.fill', type: 'count', targetCount: 6 },
  { name: 'Read', icon: 'book.fill', type: 'check', targetCount: 1 },
  { name: 'Exercise', icon: 'dumbbell.fill', type: 'check', targetCount: 1 },
  { name: 'Sleep on time', icon: 'moon.fill', type: 'check', targetCount: 1 },
];
