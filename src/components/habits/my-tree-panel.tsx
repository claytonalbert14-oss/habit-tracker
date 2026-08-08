import { TreeHeroCard } from '@/components/habits/tree-hero-card';
import type { Habit, HabitLog } from '@/types/habits';
import { computeAllHabitsStreak, computeTreeGrowthDays } from '@/utils/streaks';

type MyTreePanelProps = {
  habits: Habit[];
  logs: HabitLog[];
  treeXp: number;
};

/**
 * "My Tree" — derives the real numbers from the store and hands them to `TreeHeroCard`, the same
 * component `dev-tools.tsx`'s preview uses, so the two can never drift apart. `growthDays` is now
 * just the streak itself (see computeTreeGrowthDays) — `treeXp` is passed through separately purely
 * as a stat to display and as the "has this person ever done anything" signal for isTreeDead, not
 * as an input to how big the tree is.
 */
export function MyTreePanel({ habits, logs, treeXp }: MyTreePanelProps) {
  const activeHabits = habits.filter((habit) => !habit.archived);
  const streakDays = computeAllHabitsStreak(habits, logs);
  const growthDays = computeTreeGrowthDays(habits, logs);

  return (
    <TreeHeroCard growthDays={growthDays} streakDays={streakDays} treeXp={treeXp} activeHabits={activeHabits} idleSway />
  );
}
