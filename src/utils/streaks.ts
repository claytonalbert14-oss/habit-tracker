import type { Challenge, Habit, HabitLog } from '@/types/habits';
import { addDays, dateKey, isConsecutive, lastNDayKeys, todayKey } from './date';

export function countForDate(logs: HabitLog[], habitId: string, date: string): number {
  return logs.find((log) => log.habitId === habitId && log.date === date)?.count ?? 0;
}

export function isHabitCompleteOnDate(habit: Habit, logs: HabitLog[], date: string): boolean {
  return countForDate(logs, habit.id, date) >= habit.targetCount;
}

/** Consecutive completed days ending today — today doesn't break the streak while it's still in progress. */
export function computeCurrentStreak(habit: Habit, logs: HabitLog[]): number {
  let cursor = todayKey();
  if (!isHabitCompleteOnDate(habit, logs, cursor)) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (isHabitCompleteOnDate(habit, logs, cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeLongestStreak(habit: Habit, logs: HabitLog[]): number {
  const completedDates = logs
    .filter((log) => log.habitId === habit.id && log.count >= habit.targetCount)
    .map((log) => log.date)
    .sort();

  let longest = 0;
  let current = 0;
  let previous: string | null = null;
  for (const date of completedDates) {
    current = previous && isConsecutive(previous, date) ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = date;
  }
  return longest;
}

/** A challenge day counts only if every non-archived snapshot habit hit its target that day. */
export function isChallengeDayComplete(
  challenge: Challenge,
  habits: Habit[],
  logs: HabitLog[],
  date: string
): boolean {
  const activeHabits = challenge.habitIdsSnapshot
    .map((id) => habits.find((habit) => habit.id === id))
    .filter((habit): habit is Habit => habit != null && !habit.archived);

  if (activeHabits.length === 0) return false;
  return activeHabits.every((habit) => isHabitCompleteOnDate(habit, logs, date));
}

/** Fraction of eligible (non-archived, already-created) habits complete on a date; null if none existed yet. */
export function completionRatioForDate(habits: Habit[], logs: HabitLog[], date: string): number | null {
  const eligible = habits.filter((habit) => !habit.archived && dateKey(new Date(habit.createdAt)) <= date);
  if (eligible.length === 0) return null;

  const completed = eligible.filter((habit) => isHabitCompleteOnDate(habit, logs, date)).length;
  return completed / eligible.length;
}

/**
 * Fraction of the full `days`-day window a habit was complete. Days before the habit existed
 * can't have been completed, so they count against the average rather than being excluded from
 * it — a habit created yesterday shouldn't read as "100% consistent" over the last 30 days.
 */
export function habitConsistency(habit: Habit, logs: HabitLog[], days: number): number {
  const createdKey = dateKey(new Date(habit.createdAt));
  const eligibleDates = lastNDayKeys(days).filter((date) => date >= createdKey);
  const completed = eligibleDates.filter((date) => isHabitCompleteOnDate(habit, logs, date)).length;
  return completed / days;
}

/**
 * Consecutive "perfect" days ending today — every eligible habit hit its target that day — for
 * the all-habits-complete streak celebration. Same "today doesn't break it while still in
 * progress" rule as computeCurrentStreak: an incomplete today just isn't counted yet, it doesn't
 * reset the streak until a genuinely missed day shows up.
 */
export function computeAllHabitsStreak(habits: Habit[], logs: HabitLog[]): number {
  let cursor = todayKey();
  if (completionRatioForDate(habits, logs, cursor) !== 1) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (completionRatioForDate(habits, logs, cursor) === 1) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Tree-growth "days" a completed challenge banks permanently — see the `treeXp` store field. A
 *  longer challenge is more effort, so it pays out more; targetDays*2 means even the 3-day
 *  kickstart (6) is a real visible jump, and a full 30-day challenge (60) can grow a tree outright. */
export function challengeXpReward(challenge: Challenge): number {
  return challenge.targetDays * 2;
}

/** Flat XP a single habit banks the moment it crosses its daily target — see applyLogProgress in
 *  habit-store.tsx, which also reverses this if a completed habit gets un-completed the same day
 *  (dropping progress back below target via the − stepper), so toggling complete/incomplete
 *  repeatedly can't be used to farm XP. */
export const HABIT_XP_REWARD = 1;

/**
 * What actually drives the tree's stage/size: the current all-habits streak, full stop — kept as
 * its own named function (rather than every caller just using computeAllHabitsStreak directly) so
 * the tree-growth *concept* stays distinct from the streak-count concept even though they're
 * numerically identical right now, in case that ever needs to change again.
 *
 * This used to also add `treeXp` (permanently-banked XP from challenges and, more recently,
 * individual habit completions) on top of the streak. That was reverted — once every habit
 * completion started banking +1 XP, growth stopped tracking "how many days in a row" and started
 * tracking "how many habits you've ever completed," so someone with 5 habits grew 5x faster than
 * someone with 1, and the tree never actually died on a missed day (treeXp never goes down). Growth
 * is now purely the streak, so it rises and falls with actual day-to-day consistency, and hits
 * zero (dead — see isTreeDead in tree-decal.tsx) the moment a day gets missed. treeXp still exists
 * as its own permanent stat (shown in the XP pill) — it just doesn't drive the tree anymore.
 */
export function computeTreeGrowthDays(habits: Habit[], logs: HabitLog[]): number {
  return computeAllHabitsStreak(habits, logs);
}
