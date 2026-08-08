import { Link } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CelebrationOverlay } from '@/components/habits/celebration-overlay';
import { ChallengeBanner } from '@/components/habits/challenge-banner';
import { ConfettiBurst } from '@/components/habits/confetti-burst';
import { DailyScoreCard } from '@/components/habits/daily-score-card';
import { HabitListGroup } from '@/components/habits/habit-list-group';
import { StreakCelebrationOverlay } from '@/components/habits/streak-celebration-overlay';
import { STAGE_NAMES, stageForStreak } from '@/components/habits/tree-decal';
import { TreeEvolutionOverlay } from '@/components/habits/tree-evolution-overlay';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useHabitReward } from '@/hooks/use-habit-reward';
import { useHabitStore } from '@/store/habit-store';
import type { Challenge, ChallengeStatus } from '@/types/habits';
import { todayKey } from '@/utils/date';
import { pickTodayMicrocopy } from '@/utils/microcopy';
import { challengeXpReward, computeAllHabitsStreak, computeTreeGrowthDays, isHabitCompleteOnDate } from '@/utils/streaks';

export default function TodayScreen() {
  const { habits, logs, activeChallenge, challenges, treeXp } = useHabitStore();
  const activeHabits = habits.filter((habit) => !habit.archived);
  // Shared across every card on this screen rather than one useAudioPlayer set per card — each
  // set loads 6 native audio players, so N habits meant 6*N loaded players simultaneously, which
  // was plausibly why the chime silently failed to play for some habits.
  const reward = useHabitReward();
  const growthDays = computeTreeGrowthDays(habits, logs);
  const streakDays = computeAllHabitsStreak(habits, logs);
  const stageName = STAGE_NAMES[stageForStreak(growthDays)];

  const [celebratingChallenge, setCelebratingChallenge] = useState<Challenge | null>(null);
  const previousStatuses = useRef<Record<string, ChallengeStatus> | null>(null);

  useEffect(() => {
    const previous = previousStatuses.current;
    const next: Record<string, ChallengeStatus> = {};
    for (const challenge of challenges) {
      next[challenge.id] = challenge.status;
      if (previous && previous[challenge.id] !== 'completed' && challenge.status === 'completed') {
        setCelebratingChallenge(challenge);
      }
    }
    previousStatuses.current = next;
  }, [challenges]);

  const today = todayKey();
  // Split into two lists (rather than one list with a per-row "complete" flag) so a completed
  // habit can move into its own section — see HabitListGroup's move animation for how a habit
  // transitions between the two. Both are derived fresh from the store every render, so this
  // (along with the streak itself) naturally resets at local midnight when `today` rolls over —
  // no separate "reset" logic needed.
  const incompleteHabits = activeHabits.filter((habit) => !isHabitCompleteOnDate(habit, logs, today));
  const completedHabitsToday = activeHabits.filter((habit) => isHabitCompleteOnDate(habit, logs, today));
  const completedCount = completedHabitsToday.length;

  // A habit that completes moves from the Habits list into a *different* HabitListGroup instance
  // (the Completed one) — React mounts it there fresh rather than updating the existing row, so a
  // completion-crossing check living inside HabitRow itself would see the row born already
  // complete and never fire (this was a real regression: the chime/haptic, burst animation, and
  // +1 XP popup all silently stopped firing once habits could move between the two lists). Tracked
  // here instead, in the one component that doesn't get remounted when a habit changes lists.
  const previousCompleteIdsRef = useRef<Set<string>>(new Set());
  const justCompletedIds = new Set<string>();
  for (const habit of completedHabitsToday) {
    if (!previousCompleteIdsRef.current.has(habit.id)) justCompletedIds.add(habit.id);
  }
  useEffect(() => {
    previousCompleteIdsRef.current = new Set(completedHabitsToday.map((habit) => habit.id));
  });
  const allHabitsComplete = activeHabits.length > 0 && completedCount === activeHabits.length;
  const microcopy = pickTodayMicrocopy(activeHabits.length - completedCount, activeHabits.length, today);
  const [celebratingStreak, setCelebratingStreak] = useState(false);
  const wasAllComplete = useRef(allHabitsComplete);

  useEffect(() => {
    if (!wasAllComplete.current && allHabitsComplete) {
      setCelebratingStreak(true);
    }
    wasAllComplete.current = allHabitsComplete;
  }, [allHabitsComplete]);

  // Tree evolution is its own, rarer trigger — every DAYS_PER_STAGE growth-days, which can come
  // from either a daily completion or a challenge's banked XP crossing a boundary, independent of
  // "all habits complete today". Initialized from the *current* stage (not e.g. 0), same reasoning
  // as wasAllComplete above: TodayScreen only mounts after the store finishes hydrating (the gate
  // lives in (tabs)/_layout.tsx), so the first real render already has the true stage — without
  // that guarantee this would misfire on every app open.
  const [celebratingEvolution, setCelebratingEvolution] = useState(false);
  const previousStage = useRef(stageForStreak(growthDays));

  useEffect(() => {
    const stage = stageForStreak(growthDays);
    if (stage > previousStage.current) {
      setCelebratingEvolution(true);
    }
    previousStage.current = stage;
  }, [growthDays]);

  // The tap that finishes the *whole day* gets the streak fanfare instead of that habit's own
  // chime — allHabitsComplete is derived fresh every render from the store, so by the time a
  // HabitRow's own isComplete-crossing effect calls this (after the commit that both re-rendered
  // this screen and re-rendered that row with this same closure as a prop), it already reflects
  // the post-completion state. Firing both back to back would just be noise on top of noise.
  const handleFireComplete = useCallback(
    (habitId: string) => {
      if (allHabitsComplete) {
        reward.fireStreakComplete();
      } else {
        reward.fireComplete(habitId);
      }
    },
    [allHabitsComplete, reward]
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['top']} style={styles.content}>
          <ThemedView style={styles.header}>
            <ThemedText type="subtitle" style={styles.headerTitle}>
              Today&apos;s Habits
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {microcopy}
            </ThemedText>
          </ThemedView>

          {/* Streak card sits directly under the header now — previously grouped tightly with the
              challenge banner as one "achievements" block, which was reported as making the
              challenge card read like just another habit-adjacent widget instead of its own
              distinct thing. */}
          <DailyScoreCard habits={habits} logs={logs} streakDays={streakDays} growthDays={growthDays} treeXp={treeXp} stageName={stageName} />

          {activeChallenge ? (
            <View style={styles.section}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
                CHALLENGE
              </ThemedText>
              <ChallengeBanner challenge={activeChallenge} />
            </View>
          ) : null}

          {activeHabits.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.emptyState}>
              <ThemedText type="default">No habits yet</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
                Create your first habit to start tracking today.
              </ThemedText>
              <Link href="/habits" asChild>
                <Pressable>
                  <ThemedView type="backgroundSelected" style={styles.emptyButton}>
                    <ThemedText type="smallBold">Add a habit</ThemedText>
                  </ThemedView>
                </Pressable>
              </Link>
            </ThemedView>
          ) : (
            <>
              {/* Hidden entirely once every habit is complete for the day — rather than showing an
                  empty "Habits" section above a full "Completed" one, the Completed section simply
                  becomes the only thing left, which is the actual signal that today is done. */}
              {incompleteHabits.length > 0 ? (
                <Animated.View style={styles.section} entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} layout={LinearTransition.duration(220)}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
                    HABITS
                  </ThemedText>
                  <HabitListGroup
                    habits={incompleteHabits}
                    justCompletedIds={justCompletedIds}
                    fireComplete={handleFireComplete}
                    firePlusTick={reward.firePlusTick}
                    fireSubtractionClick={reward.fireSubtractionClick}
                  />
                </Animated.View>
              ) : null}
              {completedHabitsToday.length > 0 ? (
                <Animated.View style={styles.section} entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} layout={LinearTransition.duration(220)}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
                    COMPLETED
                  </ThemedText>
                  {/* Tapping a completed habit's own − stepper (or, for check-type, the row itself)
                      drops its progress back below target, which is all it takes to move it back up
                      to the Habits section above — no separate "restore" action needed. */}
                  <HabitListGroup
                    habits={completedHabitsToday}
                    justCompletedIds={justCompletedIds}
                    fireComplete={handleFireComplete}
                    firePlusTick={reward.firePlusTick}
                    fireSubtractionClick={reward.fireSubtractionClick}
                  />
                </Animated.View>
              ) : null}
            </>
          )}
        </SafeAreaView>
      </ScrollView>

      <CelebrationOverlay
        visible={Boolean(celebratingChallenge)}
        onDismiss={() => setCelebratingChallenge(null)}
        title={celebratingChallenge ? `${celebratingChallenge.name} complete!` : undefined}
        subtitle={celebratingChallenge ? `+${challengeXpReward(celebratingChallenge)} XP — your tree grew!` : undefined}
      />
      {/* Rendered after (so it visually sits on top of) StreakCelebrationOverlay, and gates that
          overlay's own visibility — if both fire from the same completion, evolution shows first;
          celebratingStreak stays true underneath and the streak overlay appears once evolution is
          dismissed, rather than the two stacking on screen at once. */}
      <StreakCelebrationOverlay
        visible={celebratingStreak && !celebratingEvolution}
        onDismiss={() => setCelebratingStreak(false)}
        streakDays={streakDays}
        growthDays={growthDays}
      />
      <TreeEvolutionOverlay
        visible={celebratingEvolution}
        onDismiss={() => setCelebratingEvolution(false)}
        growthDays={growthDays}
      />
      {/* Tied to the same all-complete trigger as the streak overlay, not its visibility — it
          should still fall even while the evolution overlay is temporarily gating the streak
          overlay underneath (see the sequencing note above). */}
      <ConfettiBurst visible={celebratingStreak} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  // Padding/gap trimmed roughly 25-30% throughout (paddingTop 16→12, paddingBottom 32→24, the
  // main vertical rhythm 24→18) as part of a general "too much empty space between elements" pass
  // — the title itself is the bigger lever for that (see headerTitle below), but the surrounding
  // whitespace was worth tightening too.
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: 12,
    paddingBottom: Spacing.four,
    gap: 18,
  },
  header: {
    gap: Spacing.half,
  },
  // A deliberately more compact, bolder, tighter-tracked treatment than the shared `subtitle`
  // type's default (32/44 fontSize/lineHeight, fontWeight 600) — the plain subtitle style alone
  // was reported as taking up "a third of the screen." Applied consistently to every tab's title
  // (see the matching `screenTitle` style in habits/progress/challenges/settings.tsx) so all five
  // read as one considered, compact typographic system.
  headerTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  section: {
    gap: Spacing.one,
    backgroundColor: 'transparent',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginLeft: Spacing.half,
  },
  emptyState: {
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  emptyText: {
    marginBottom: Spacing.two,
  },
  emptyButton: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
});
