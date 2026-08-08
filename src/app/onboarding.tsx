import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HABIT_PRESETS } from '@/constants/habit-presets';
import { HabitFormSheet, type HabitFormValues } from '@/components/habits/habit-form-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import type { Habit } from '@/types/habits';
import { requestNotificationPermissionsAsync } from '@/utils/notifications';

type Step = 'welcome' | 'notifications' | 'habit' | 'done';

export default function OnboardingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { createHabit, startChallenge, setHasOnboarded, setNotificationsEnabled } = useHabitStore();

  const [step, setStep] = useState<Step>('welcome');
  const [formVisible, setFormVisible] = useState(false);
  const [addedHabits, setAddedHabits] = useState<Habit[]>([]);

  const handlePresetPress = (preset: (typeof HABIT_PRESETS)[number]) => {
    if (addedHabits.some((habit) => habit.name === preset.name)) return;
    const habit = createHabit(preset);
    setAddedHabits((current) => [...current, habit]);
  };

  const handleCustomSubmit = (values: HabitFormValues) => {
    const habit = createHabit(values);
    setAddedHabits((current) => [...current, habit]);
    setFormVisible(false);
  };

  const handleContinueFromHabits = () => {
    if (addedHabits.length === 0) return;
    startChallenge({
      name: '3-Day Kickstart Challenge',
      targetDays: 3,
      habitIds: addedHabits.map((habit) => habit.id),
      kind: 'kickstart-3day',
    });
    setStep('done');
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermissionsAsync();
    if (granted) {
      setNotificationsEnabled(true);
    }
    setStep('habit');
  };

  const handleFinish = () => {
    setHasOnboarded(true);
    router.replace('/');
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.content}>
        {step === 'welcome' ? (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} style={styles.stepBody}>
            <ThemedView type="backgroundElement" style={styles.heroIcon}>
              <IconSymbol name="flame.fill" size={40} color="#f5793a" />
            </ThemedView>
            <ThemedText type="title" style={styles.centerText}>
              Build habits that stick
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary" style={styles.centerText}>
              Track daily habits, earn a reward every time you show up, and take on a 3-day
              challenge to kick things off.
            </ThemedText>
            <Pressable onPress={() => setStep('notifications')} style={styles.primaryButtonWrap}>
              <ThemedView type="backgroundSelected" style={styles.primaryButton}>
                <ThemedText type="smallBold">Get started</ThemedText>
              </ThemedView>
            </Pressable>
          </Animated.View>
        ) : null}

        {step === 'notifications' ? (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} style={styles.stepBody}>
            <ThemedView type="backgroundElement" style={styles.heroIcon}>
              <IconSymbol name="bell.fill" size={36} color={theme.text} />
            </ThemedView>
            <ThemedText type="subtitle" style={styles.centerText}>
              Stay on track
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary" style={styles.centerText}>
              We&apos;ll send a couple of quick reminders each day so it&apos;s easy to keep your
              streak alive.
            </ThemedText>
            <Pressable onPress={handleEnableNotifications} style={styles.primaryButtonWrap}>
              <ThemedView type="backgroundSelected" style={styles.primaryButton}>
                <ThemedText type="smallBold">Enable notifications</ThemedText>
              </ThemedView>
            </Pressable>
            <Pressable onPress={() => setStep('habit')}>
              <ThemedText type="link" themeColor="textSecondary">
                Not now
              </ThemedText>
            </Pressable>
          </Animated.View>
        ) : null}

        {step === 'habit' ? (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} style={styles.stepBody}>
            <ThemedText type="subtitle" style={styles.centerText}>
              Create your habits
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary" style={styles.centerText}>
              Add as many as you&apos;d like to get started.
            </ThemedText>
            <View style={styles.presetGrid}>
              {HABIT_PRESETS.map((preset) => {
                const added = addedHabits.some((habit) => habit.name === preset.name);
                return (
                  <Pressable
                    key={preset.name}
                    onPress={() => handlePresetPress(preset)}
                    disabled={added}
                    style={styles.presetItem}>
                    <ThemedView
                      type={added ? 'backgroundSelected' : 'backgroundElement'}
                      style={styles.presetCard}>
                      <IconSymbol name={preset.icon} size={22} color={theme.text} />
                      <ThemedText type="small">{preset.name}</ThemedText>
                      {added ? (
                        <IconSymbol name="checkmark.circle.fill" size={16} color="#2fb380" />
                      ) : null}
                    </ThemedView>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setFormVisible(true)}>
              <ThemedText type="link">Create a custom habit</ThemedText>
            </Pressable>

            {addedHabits.length > 0 ? (
              <>
                <View style={styles.addedList}>
                  {addedHabits.map((habit) => (
                    <ThemedView key={habit.id} type="backgroundElement" style={styles.addedChip}>
                      <HabitIcon icon={habit.icon} size={14} color={theme.text} />
                      <ThemedText type="small">{habit.name}</ThemedText>
                    </ThemedView>
                  ))}
                </View>
                <Pressable onPress={handleContinueFromHabits} style={styles.primaryButtonWrap}>
                  <ThemedView type="backgroundSelected" style={styles.primaryButton}>
                    <ThemedText type="smallBold">
                      Continue with {addedHabits.length} habit{addedHabits.length === 1 ? '' : 's'}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              </>
            ) : null}
          </Animated.View>
        ) : null}

        {step === 'done' ? (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} style={styles.stepBody}>
            <ThemedView type="backgroundElement" style={styles.heroIcon}>
              <IconSymbol name="trophy.fill" size={40} color="#f2b705" />
            </ThemedView>
            <ThemedText type="subtitle" style={styles.centerText}>
              You&apos;re all set
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary" style={styles.centerText}>
              {addedHabits.length === 1
                ? `"${addedHabits[0].name}" is ready, `
                : `Your ${addedHabits.length} habits are ready, `}
              and you&apos;re enrolled in the 3-Day Kickstart Challenge. Complete them every day
              for the next 3 days for a reward.
            </ThemedText>
            <Pressable onPress={handleFinish} style={styles.primaryButtonWrap}>
              <ThemedView type="backgroundSelected" style={styles.primaryButton}>
                <ThemedText type="smallBold">Let&apos;s go</ThemedText>
              </ThemedView>
            </Pressable>
          </Animated.View>
        ) : null}
      </SafeAreaView>

      <HabitFormSheet visible={formVisible} onClose={() => setFormVisible(false)} onSubmit={handleCustomSubmit} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.five,
    justifyContent: 'center',
  },
  stepBody: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  heroIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
  primaryButtonWrap: {
    alignSelf: 'stretch',
    marginTop: Spacing.two,
  },
  primaryButton: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  presetItem: {
    width: '47%',
  },
  presetCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
  addedList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    justifyContent: 'center',
  },
  addedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderRadius: Spacing.five,
    paddingVertical: Spacing.half,
    paddingHorizontal: Spacing.two,
  },
});
