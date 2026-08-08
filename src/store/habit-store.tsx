import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import type { ReactNode } from 'react';

import type { Challenge, ChallengeKind, Habit, HabitLog, HabitType, ReminderTime } from '@/types/habits';
import { addDays, todayKey } from '@/utils/date';
import { challengeXpReward, HABIT_XP_REWARD, isChallengeDayComplete } from '@/utils/streaks';

const STORAGE_KEY = '@habit-tracker/state/v2';

export type ThemePreference = 'system' | 'light' | 'dark';

type HabitStoreState = {
  habits: Habit[];
  logs: HabitLog[];
  challenges: Challenge[];
  hasOnboarded: boolean;
  notificationsEnabled: boolean;
  themePreference: ThemePreference;
  /** Permanent bonus tree-growth "days" banked from completed challenges (challengeXpReward) and,
   *  unlike a challenge's one-way payout, also from individual habit completions (HABIT_XP_REWARD)
   *  — the latter is reversible within the same day (see applyLogProgress below) if a habit gets
   *  un-completed again, so toggling a habit complete/incomplete repeatedly can't farm XP. Aside
   *  from that same-day reversal, this never goes down — a finished challenge or a habit completed
   *  on a day that's later missed both leave the tree permanently further along regardless. */
  treeXp: number;
};

const DEFAULT_STATE: HabitStoreState = {
  habits: [],
  logs: [],
  challenges: [],
  hasOnboarded: false,
  notificationsEnabled: false,
  themePreference: 'system',
  treeXp: 0,
};

type HabitInput = {
  name: string;
  icon: string;
  type: HabitType;
  targetCount: number;
  reminderTime?: ReminderTime | null;
};
type HabitPatch = Partial<Pick<Habit, 'name' | 'icon' | 'type' | 'targetCount' | 'reminderTime'>>;
type StartChallengeInput = { name: string; targetDays: number; habitIds: string[]; kind?: ChallengeKind };

type Action =
  | { type: 'HYDRATE'; state: HabitStoreState }
  | { type: 'ADD_HABIT'; habit: Habit }
  | { type: 'UPDATE_HABIT'; id: string; patch: HabitPatch }
  | { type: 'ARCHIVE_HABIT'; id: string }
  | { type: 'LOG_PROGRESS'; habitId: string; delta: number; date: string }
  | { type: 'ADD_CHALLENGE'; challenge: Challenge }
  | { type: 'ABANDON_ACTIVE_CHALLENGE' }
  | { type: 'SET_HAS_ONBOARDED'; value: boolean }
  | { type: 'SET_NOTIFICATIONS_ENABLED'; value: boolean }
  | { type: 'SET_THEME_PREFERENCE'; value: ThemePreference }
  | { type: 'RESET_ALL' };

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Walks a challenge's days from its start date, marking it completed/abandoned as appropriate. */
function refreshChallenge(challenge: Challenge, habits: Habit[], logs: HabitLog[]): Challenge {
  if (challenge.status !== 'active') return challenge;

  const today = todayKey();
  const completedDates: string[] = [];
  let cursor = challenge.startedAt;

  while (true) {
    if (isChallengeDayComplete(challenge, habits, logs, cursor)) {
      completedDates.push(cursor);
      if (completedDates.length >= challenge.targetDays) {
        return { ...challenge, completedDates, status: 'completed' };
      }
      if (cursor === today) break;
      cursor = addDays(cursor, 1);
      continue;
    }
    if (cursor === today) {
      return { ...challenge, completedDates };
    }
    return { ...challenge, completedDates, status: 'abandoned' };
  }

  return { ...challenge, completedDates };
}

function refreshChallenges(challenges: Challenge[], habits: Habit[], logs: HabitLog[]): Challenge[] {
  return challenges.map((challenge) => refreshChallenge(challenge, habits, logs));
}

function applyLogProgress(state: HabitStoreState, habitId: string, delta: number, date: string): HabitStoreState {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return state;

  const existingIndex = state.logs.findIndex((log) => log.habitId === habitId && log.date === date);
  const previousCount = existingIndex >= 0 ? state.logs[existingIndex].count : 0;
  const nextCount = Math.max(0, previousCount + delta);

  const logs =
    existingIndex >= 0
      ? state.logs.map((log, index) => (index === existingIndex ? { ...log, count: nextCount } : log))
      : [...state.logs, { habitId, date, count: nextCount }];

  const challenges = refreshChallenges(state.challenges, state.habits, logs);
  // A challenge can only go active -> completed here (refreshChallenge never un-completes one), so
  // comparing old vs new status by id is enough to catch exactly the challenges that just finished
  // on this dispatch and award their XP exactly once.
  const newlyCompletedXp = challenges.reduce((sum, challenge) => {
    const was = state.challenges.find((c) => c.id === challenge.id);
    if (challenge.status === 'completed' && was?.status !== 'completed') {
      return sum + challengeXpReward(challenge);
    }
    return sum;
  }, 0);

  // Unlike a challenge, a single habit's completion is reversible the same day (this same action
  // handles both +1 taps and the −1 taps used to "undo" a completion and move it back out of the
  // Completed section) — so this awards HABIT_XP_REWARD on a false→true crossing of the habit's
  // target and takes it back on a true→false crossing, rather than a one-way payout.
  const wasHabitComplete = previousCount >= habit.targetCount;
  const isHabitComplete = nextCount >= habit.targetCount;
  const habitXpDelta = isHabitComplete && !wasHabitComplete ? HABIT_XP_REWARD : !isHabitComplete && wasHabitComplete ? -HABIT_XP_REWARD : 0;

  // Floored at 0 — treeXp is meant to be a permanent, never-negative currency. Without this floor,
  // a habit that was already sitting complete *before* HABIT_XP_REWARD existed (e.g. old data, or
  // a completion made before this logic shipped) could get decremented — paying out a −1 for a
  // completion that was never actually credited with a +1 — and drag the total below zero.
  return { ...state, logs, challenges, treeXp: Math.max(0, state.treeXp + newlyCompletedXp + habitXpDelta) };
}

function reducer(state: HabitStoreState, action: Action): HabitStoreState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state;

    case 'ADD_HABIT':
      return { ...state, habits: [...state.habits, action.habit] };

    case 'UPDATE_HABIT':
      return {
        ...state,
        habits: state.habits.map((habit) =>
          habit.id === action.id ? { ...habit, ...action.patch } : habit
        ),
      };

    case 'ARCHIVE_HABIT':
      return {
        ...state,
        habits: state.habits.map((habit) =>
          habit.id === action.id ? { ...habit, archived: true } : habit
        ),
      };

    case 'LOG_PROGRESS':
      return applyLogProgress(state, action.habitId, action.delta, action.date);

    case 'ADD_CHALLENGE':
      return { ...state, challenges: [...state.challenges, action.challenge] };

    case 'ABANDON_ACTIVE_CHALLENGE':
      return {
        ...state,
        challenges: state.challenges.map((challenge) =>
          challenge.status === 'active' ? { ...challenge, status: 'abandoned' } : challenge
        ),
      };

    case 'SET_HAS_ONBOARDED':
      return { ...state, hasOnboarded: action.value };

    case 'SET_NOTIFICATIONS_ENABLED':
      return { ...state, notificationsEnabled: action.value };

    case 'SET_THEME_PREFERENCE':
      return { ...state, themePreference: action.value };

    case 'RESET_ALL':
      return DEFAULT_STATE;

    default:
      return state;
  }
}

type HabitStoreContextValue = HabitStoreState & {
  isHydrated: boolean;
  activeChallenge: Challenge | undefined;
  createHabit: (input: HabitInput) => Habit;
  updateHabit: (id: string, patch: HabitPatch) => void;
  archiveHabit: (id: string) => void;
  logProgress: (habitId: string, delta: number) => void;
  logProgressForDate: (habitId: string, delta: number, date: string) => void;
  startChallenge: (input: StartChallengeInput) => Challenge;
  setHasOnboarded: (value: boolean) => void;
  setNotificationsEnabled: (value: boolean) => void;
  setThemePreference: (value: ThemePreference) => void;
  resetAllData: () => void;
  /** Backfills real logs across a challenge's days so its own completion logic can flip status naturally. */
  debugSimulateChallengeDays: (count?: number) => void;
  debugAbandonChallenge: () => void;
};

const HabitStoreContext = createContext<HabitStoreContextValue | null>(null);

export function HabitStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, DEFAULT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled) return;
        if (raw) {
          const parsed = JSON.parse(raw) as HabitStoreState;
          // Spread over DEFAULT_STATE (not just parsed) so a field added after someone's last save
          // — like treeXp — gets its default instead of `undefined`, without wiping their real
          // habits/logs/challenges by bumping the storage key version for a purely-additive field.
          dispatch({
            type: 'HYDRATE',
            state: {
              ...DEFAULT_STATE,
              ...parsed,
              challenges: refreshChallenges(parsed.challenges, parsed.habits, parsed.logs),
              // Corrects any already-negative treeXp saved before the floor in applyLogProgress
              // existed (see that function's comment) — without this, a stuck negative value would
              // just sit there until the next habit completion happened to nudge it back up.
              treeXp: Math.max(0, parsed.treeXp ?? DEFAULT_STATE.treeXp),
            },
          });
        }
      })
      .finally(() => {
        if (!cancelled) setIsHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, isHydrated]);

  const createHabit = useCallback<HabitStoreContextValue['createHabit']>((input) => {
    const habit: Habit = {
      id: generateId(),
      createdAt: new Date().toISOString(),
      archived: false,
      reminderTime: null,
      ...input,
    };
    dispatch({ type: 'ADD_HABIT', habit });
    return habit;
  }, []);

  const updateHabit = useCallback<HabitStoreContextValue['updateHabit']>((id, patch) => {
    dispatch({ type: 'UPDATE_HABIT', id, patch });
  }, []);

  const archiveHabit = useCallback<HabitStoreContextValue['archiveHabit']>((id) => {
    dispatch({ type: 'ARCHIVE_HABIT', id });
  }, []);

  const logProgress = useCallback<HabitStoreContextValue['logProgress']>((habitId, delta) => {
    dispatch({ type: 'LOG_PROGRESS', habitId, delta, date: todayKey() });
  }, []);

  const logProgressForDate = useCallback<HabitStoreContextValue['logProgressForDate']>(
    (habitId, delta, date) => {
      dispatch({ type: 'LOG_PROGRESS', habitId, delta, date });
    },
    []
  );

  const startChallenge = useCallback<HabitStoreContextValue['startChallenge']>((input) => {
    const challenge: Challenge = {
      id: generateId(),
      kind: input.kind ?? 'custom',
      name: input.name,
      startedAt: todayKey(),
      targetDays: input.targetDays,
      habitIdsSnapshot: input.habitIds,
      completedDates: [],
      status: 'active',
    };
    dispatch({ type: 'ADD_CHALLENGE', challenge });
    return challenge;
  }, []);

  const setHasOnboarded = useCallback((value: boolean) => dispatch({ type: 'SET_HAS_ONBOARDED', value }), []);
  const setNotificationsEnabled = useCallback(
    (value: boolean) => dispatch({ type: 'SET_NOTIFICATIONS_ENABLED', value }),
    []
  );
  const setThemePreference = useCallback(
    (value: ThemePreference) => dispatch({ type: 'SET_THEME_PREFERENCE', value }),
    []
  );
  const resetAllData = useCallback(() => dispatch({ type: 'RESET_ALL' }), []);

  const debugSimulateChallengeDays = useCallback<HabitStoreContextValue['debugSimulateChallengeDays']>(
    (count) => {
      const active = state.challenges.find((challenge) => challenge.status === 'active');
      if (!active) return;
      const days = count ?? active.targetDays;
      for (let i = 0; i < days; i++) {
        const date = addDays(active.startedAt, i);
        for (const habitId of active.habitIdsSnapshot) {
          const habit = state.habits.find((h) => h.id === habitId);
          if (!habit) continue;
          dispatch({ type: 'LOG_PROGRESS', habitId, delta: habit.targetCount, date });
        }
      }
    },
    [state.challenges, state.habits]
  );

  const debugAbandonChallenge = useCallback(() => dispatch({ type: 'ABANDON_ACTIVE_CHALLENGE' }), []);

  const activeChallenge = useMemo(
    () => state.challenges.find((challenge) => challenge.status === 'active'),
    [state.challenges]
  );

  const value = useMemo<HabitStoreContextValue>(
    () => ({
      ...state,
      isHydrated,
      activeChallenge,
      createHabit,
      updateHabit,
      archiveHabit,
      logProgress,
      logProgressForDate,
      startChallenge,
      setHasOnboarded,
      setNotificationsEnabled,
      setThemePreference,
      resetAllData,
      debugSimulateChallengeDays,
      debugAbandonChallenge,
    }),
    [
      state,
      isHydrated,
      activeChallenge,
      createHabit,
      updateHabit,
      archiveHabit,
      logProgress,
      logProgressForDate,
      startChallenge,
      setHasOnboarded,
      setNotificationsEnabled,
      setThemePreference,
      resetAllData,
      debugSimulateChallengeDays,
      debugAbandonChallenge,
    ]
  );

  return <HabitStoreContext.Provider value={value}>{children}</HabitStoreContext.Provider>;
}

export function useHabitStore(): HabitStoreContextValue {
  const context = useContext(HabitStoreContext);
  if (!context) throw new Error('useHabitStore must be used within a HabitStoreProvider');
  return context;
}
