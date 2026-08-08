export type HabitType = 'check' | 'count';

export type ReminderTime = { hour: number; minute: number };

export type Habit = {
  id: string;
  name: string;
  /** either a known IconSymbolName (@/components/ui/icon-mapping) or a raw emoji string */
  icon: string;
  type: HabitType;
  /** 1 for check habits; N reps/day for count habits */
  targetCount: number;
  /** per-habit daily reminder; null means no reminder for this habit */
  reminderTime: ReminderTime | null;
  createdAt: string;
  archived: boolean;
};

export type HabitLog = {
  habitId: string;
  /** local day-key, YYYY-MM-DD — see src/utils/date.ts */
  date: string;
  count: number;
};

export type ChallengeStatus = 'active' | 'completed' | 'abandoned';
export type ChallengeKind = 'kickstart-3day' | 'custom';

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  name: string;
  startedAt: string;
  targetDays: number;
  /** habit ids active at the moment the challenge started — fixed for its lifetime */
  habitIdsSnapshot: string[];
  /** local day-keys where every non-archived snapshot habit hit its target */
  completedDates: string[];
  status: ChallengeStatus;
};
