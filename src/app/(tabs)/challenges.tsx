import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChallengeFormSheet, type ChallengeFormValues } from '@/components/habits/challenge-form-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';

function TimelineNode({ index, done, current }: { index: number; done: boolean; current: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!current) return;
    pulse.value = withRepeat(withSequence(withTiming(1.12, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [current, pulse]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: current ? pulse.value : 1 }] }));

  return (
    <Animated.View
      style={[
        styles.timelineNode,
        done ? styles.timelineNodeDone : styles.timelineNodeUpcoming,
        current ? styles.timelineNodeCurrent : null,
        animatedStyle,
      ]}>
      {done ? (
        <IconSymbol name="checkmark" size={16} color="#f5793a" />
      ) : (
        <Text style={[styles.timelineNodeText, current ? styles.timelineNodeTextCurrent : null]}>{index + 1}</Text>
      )}
    </Animated.View>
  );
}

export default function ChallengesScreen() {
  const theme = useTheme();
  const { habits, challenges, activeChallenge, startChallenge } = useHabitStore();
  const [customFormVisible, setCustomFormVisible] = useState(false);
  const activeHabits = habits.filter((habit) => !habit.archived);
  const pastChallenges = challenges
    .filter((challenge) => challenge.status !== 'active')
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));

  const handleStartKickstart = () => {
    startChallenge({
      name: '3-Day Kickstart Challenge',
      targetDays: 3,
      habitIds: activeHabits.map((habit) => habit.id),
      kind: 'kickstart-3day',
    });
  };

  const handleStartCustom = (values: ChallengeFormValues) => {
    startChallenge({ ...values, kind: 'custom' });
    setCustomFormVisible(false);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['top']} style={styles.content}>
          <ThemedView style={styles.header}>
            <ThemedText type="subtitle" style={styles.screenTitle}>
              Challenges
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Short bursts of consistency
            </ThemedText>
          </ThemedView>

          {activeChallenge ? (
            <LinearGradient
              colors={['#f5793a', '#f2b705']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.activeCard}>
              <View style={styles.activeHeader}>
                <View style={styles.trophyBadge}>
                  <IconSymbol name="trophy.fill" size={22} color="#ffffff" />
                </View>
                <View style={styles.activeHeaderText}>
                  <Text style={styles.activeTitle}>{activeChallenge.name}</Text>
                  <Text style={styles.activeSubtitle}>
                    {activeChallenge.completedDates.length} of {activeChallenge.targetDays} days complete
                  </Text>
                </View>
              </View>

              <View style={styles.timeline}>
                {Array.from({ length: activeChallenge.targetDays }).map((_, index) => (
                  <TimelineNode
                    key={index}
                    index={index}
                    done={index < activeChallenge.completedDates.length}
                    current={index === activeChallenge.completedDates.length}
                  />
                ))}
              </View>

              <View style={styles.habitChipRow}>
                {activeChallenge.habitIdsSnapshot.map((habitId) => {
                  const habit = habits.find((h) => h.id === habitId);
                  if (!habit) return null;
                  return (
                    <View key={habitId} style={styles.habitChip}>
                      <HabitIcon icon={habit.icon} size={14} color="#ffffff" />
                      <Text style={styles.habitChipText}>{habit.name}</Text>
                    </View>
                  );
                })}
              </View>
            </LinearGradient>
          ) : (
            <ThemedView type="backgroundElement" style={styles.startCard}>
              <IconSymbol name="trophy.fill" size={28} color="#f2b705" />
              <ThemedText type="default" style={styles.startTitle}>
                Start a challenge
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.startSubtitle}>
                Complete your habits every day for a reward at the finish line.
              </ThemedText>
              {activeHabits.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Create a habit first to start a challenge.
                </ThemedText>
              ) : (
                <View style={styles.startButtonRow}>
                  <Pressable onPress={handleStartKickstart}>
                    <ThemedView type="backgroundSelected" style={styles.startButton}>
                      <ThemedText type="smallBold">3-Day Kickstart</ThemedText>
                    </ThemedView>
                  </Pressable>
                  <Pressable onPress={() => setCustomFormVisible(true)}>
                    <ThemedView type="backgroundSelected" style={styles.startButton}>
                      <ThemedText type="smallBold">Create custom</ThemedText>
                    </ThemedView>
                  </Pressable>
                </View>
              )}
            </ThemedView>
          )}

          <ThemedView style={styles.historySection}>
            <ThemedText type="small" themeColor="textSecondary">
              History
            </ThemedText>
            {pastChallenges.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Completed challenges will show up here.
              </ThemedText>
            ) : (
              pastChallenges.map((challenge) => (
                <ThemedView key={challenge.id} type="backgroundElement" style={styles.historyRow}>
                  <IconSymbol
                    name={challenge.status === 'completed' ? 'trophy.fill' : 'archivebox.fill'}
                    size={18}
                    color={challenge.status === 'completed' ? '#f2b705' : theme.textSecondary}
                  />
                  <ThemedView style={styles.historyText}>
                    <ThemedText type="small">{challenge.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {challenge.status === 'completed' ? 'Completed' : 'Not finished'} · Started{' '}
                      {challenge.startedAt}
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
              ))
            )}
          </ThemedView>
        </SafeAreaView>
      </ScrollView>

      <ChallengeFormSheet
        visible={customFormVisible}
        onClose={() => setCustomFormVisible(false)}
        onSubmit={handleStartCustom}
        habits={activeHabits}
      />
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
  header: {
    gap: Spacing.half,
  },
  // A deliberately slightly bolder, tighter-tracked treatment than the shared `subtitle` type's
  // default — applied consistently across every tab's title (index/habits/progress/settings) so
  // all five read as one considered typographic system.
  screenTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  activeCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.four,
    shadowColor: '#f5793a',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  trophyBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeHeaderText: {
    flex: 1,
    gap: Spacing.half,
  },
  activeTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  activeSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
  },
  timeline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  timelineNode: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineNodeDone: {
    backgroundColor: '#ffffff',
  },
  timelineNodeUpcoming: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  timelineNodeCurrent: {
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  timelineNodeText: {
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '700',
    fontSize: 13,
  },
  timelineNodeTextCurrent: {
    color: '#ffffff',
  },
  habitChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderRadius: Spacing.five,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  habitChipText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  startCard: {
    alignItems: 'center',
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  startTitle: {
    textAlign: 'center',
  },
  startSubtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  startButtonRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  startButton: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  historySection: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  historyText: {
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
});
