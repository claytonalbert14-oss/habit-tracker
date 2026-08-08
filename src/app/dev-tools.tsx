import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STAGE_NAMES, stageForStreak, TreeDecal } from '@/components/habits/tree-decal';
import { TreeHeroCard } from '@/components/habits/tree-hero-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useHabitStore } from '@/store/habit-store';

export default function DevToolsScreen() {
  const {
    habits,
    logs,
    challenges,
    activeChallenge,
    treeXp,
    logProgress,
    debugSimulateChallengeDays,
    debugAbandonChallenge,
  } = useHabitStore();
  const activeHabits = habits.filter((habit) => !habit.archived);
  // Drives both previews below — the plain glow-circle one and the full My Tree hero-card one —
  // so stepping through days shows how each evolves together rather than two separate steppers.
  const [previewGrowthDays, setPreviewGrowthDays] = useState(10);

  const completeTodaysChallengeHabits = () => {
    if (!activeChallenge) return;
    for (const habitId of activeChallenge.habitIdsSnapshot) {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) continue;
      logProgress(habitId, habit.targetCount);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['bottom']} style={styles.content}>
          <ThemedText type="small" themeColor="textSecondary">
            Not part of the app — only visible in dev builds. Use these to prove the challenge
            completion flow actually works without waiting real days.
          </ThemedText>

          {activeChallenge ? (
            <ThemedView type="backgroundElement" style={styles.section}>
              <ThemedText type="smallBold">Active challenge: {activeChallenge.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {activeChallenge.completedDates.length}/{activeChallenge.targetDays} days complete
              </ThemedText>

              <Pressable onPress={completeTodaysChallengeHabits}>
                <ThemedView type="backgroundSelected" style={styles.button}>
                  <ThemedText type="smallBold">Complete today&apos;s challenge habits</ThemedText>
                </ThemedView>
              </Pressable>

              <Pressable onPress={() => debugSimulateChallengeDays()}>
                <ThemedView type="backgroundSelected" style={styles.button}>
                  <ThemedText type="smallBold">Simulate full challenge completion</ThemedText>
                </ThemedView>
              </Pressable>

              <Pressable onPress={debugAbandonChallenge}>
                <ThemedView type="backgroundSelected" style={styles.button}>
                  <ThemedText type="smallBold">Abandon active challenge</ThemedText>
                </ThemedView>
              </Pressable>
            </ThemedView>
          ) : (
            <ThemedView type="backgroundElement" style={styles.section}>
              <ThemedText type="small" themeColor="textSecondary">
                No active challenge — start one from the Challenges tab to unlock the tools above.
              </ThemedText>
            </ThemedView>
          )}

          <ThemedView type="backgroundElement" style={[styles.section, styles.treePreviewSection]}>
            <ThemedText type="smallBold">Tree growth preview</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Doesn&apos;t touch real data — just previews TreeDecal at a given growth day, the same
              way the completion celebration&apos;s glow circle does.
            </ThemedText>
            <TreeDecal growthDays={previewGrowthDays} width={140} glow />
            <View style={styles.treePreviewStepper}>
              <Pressable onPress={() => setPreviewGrowthDays((value) => Math.max(0, value - 1))} hitSlop={8}>
                <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                  <ThemedText type="subtitle" style={styles.stepperGlyph}>
                    −
                  </ThemedText>
                </ThemedView>
              </Pressable>
              <ThemedText type="subtitle" style={styles.treePreviewValue}>
                Day {previewGrowthDays}
              </ThemedText>
              <Pressable onPress={() => setPreviewGrowthDays((value) => Math.min(30, value + 1))} hitSlop={8}>
                <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                  <ThemedText type="subtitle" style={styles.stepperGlyph}>
                    +
                  </ThemedText>
                </ThemedView>
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Stage: {STAGE_NAMES[stageForStreak(previewGrowthDays)]}
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={[styles.section, styles.myTreePreviewSection]}>
            <ThemedText type="smallBold">My Tree preview</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              The exact same hero card the Progress tab&apos;s &quot;My Tree&quot; renders (same
              component, not a copy), driven by the stepper above — this is how it&apos;ll actually
              look at every evolution, using your real habits for the orbiting icons.
            </ThemedText>
            <TreeHeroCard
              growthDays={previewGrowthDays}
              streakDays={previewGrowthDays}
              treeXp={treeXp}
              activeHabits={activeHabits}
            />
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.section}>
            <ThemedText type="smallBold">Store snapshot</ThemedText>
            <ThemedText type="code" style={styles.json}>
              {JSON.stringify({ habits, logs, challenges, treeXp }, null, 2)}
            </ThemedText>
          </ThemedView>
        </SafeAreaView>
      </ScrollView>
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
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.four,
  },
  section: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  button: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  treePreviewSection: {
    alignItems: 'center',
  },
  myTreePreviewSection: {
    alignItems: 'stretch',
  },
  treePreviewStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  treePreviewValue: {
    minWidth: 84,
    textAlign: 'center',
  },
  stepperCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperGlyph: {
    // type="subtitle" carries a 44px lineHeight, taller than this 40px circle, which pushes the
    // glyph toward the bottom of its own line box — pin it to a tight line height instead.
    lineHeight: 32,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  json: {
    fontSize: 11,
    lineHeight: 16,
  },
});
