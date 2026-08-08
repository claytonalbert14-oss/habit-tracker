import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConsistencyChart } from '@/components/habits/consistency-chart';
import { HabitFormSheet, type HabitFormValues } from '@/components/habits/habit-form-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import { lastNDayKeys } from '@/utils/date';
import { habitBadgeStyle } from '@/utils/habit-color';
import { cancelHabitReminder, syncHabitReminder } from '@/utils/notifications';
import { computeCurrentStreak, computeLongestStreak, countForDate } from '@/utils/streaks';

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const router = useRouter();
  const theme = useTheme();
  const { habits, logs, updateHabit, archiveHabit, notificationsEnabled } = useHabitStore();
  const [formVisible, setFormVisible] = useState(false);

  const habit = habits.find((h) => h.id === id);

  useEffect(() => {
    navigation.setOptions({ title: habit?.name ?? '' });
  }, [navigation, habit?.name]);

  const chartData = useMemo(() => {
    if (!habit) return [];
    return lastNDayKeys(28).map((date) => ({
      date,
      completed: countForDate(logs, habit.id, date) >= habit.targetCount,
    }));
  }, [habit, logs]);

  const recentLogs = useMemo(() => {
    if (!habit) return [];
    return logs
      .filter((log) => log.habitId === habit.id && log.count > 0)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 14);
  }, [habit, logs]);

  if (!habit) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.notFound}>
          <ThemedText>Habit not found.</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const currentStreak = computeCurrentStreak(habit, logs);
  const longestStreak = computeLongestStreak(habit, logs);
  const badge = habitBadgeStyle();

  const handleEdit = (values: HabitFormValues) => {
    updateHabit(habit.id, values);
    syncHabitReminder({ ...habit, ...values }, notificationsEnabled);
    setFormVisible(false);
  };

  const handleArchive = () => {
    Alert.alert('Archive habit?', `"${habit.name}" will no longer appear in Today or Habits.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: () => {
          archiveHabit(habit.id);
          cancelHabitReminder(habit.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['bottom']} style={styles.content}>
          <ThemedView style={styles.heroRow}>
            <View style={[styles.iconWrap, styles.iconWrapShadow, { shadowColor: badge.shadowColor }]}>
              <LinearGradient colors={badge.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.iconWrapInner}>
                <View pointerEvents="none" style={styles.badgeHighlight} />
                <HabitIcon icon={habit.icon} size={32} color={badge.iconColor} />
              </LinearGradient>
            </View>
            <ThemedView style={styles.heroText}>
              <ThemedText type="subtitle">{habit.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {habit.type === 'check' ? 'Once a day' : `${habit.targetCount}x a day`}
              </ThemedText>
            </ThemedView>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.statsRow}>
            <ThemedView style={styles.statItem}>
              <ThemedText type="smallBold">{currentStreak}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Current streak
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.statDivider} />
            <ThemedView style={styles.statItem}>
              <ThemedText type="smallBold">{longestStreak}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Longest streak
              </ThemedText>
            </ThemedView>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.chartCard}>
            <ThemedText type="small" themeColor="textSecondary">
              Last 28 days
            </ThemedText>
            <ConsistencyChart data={chartData} />
          </ThemedView>

          <ThemedView style={styles.logSection}>
            <ThemedText type="small" themeColor="textSecondary">
              History
            </ThemedText>
            {recentLogs.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                No completions logged yet.
              </ThemedText>
            ) : (
              recentLogs.map((log) => (
                <ThemedView key={log.date} type="backgroundElement" style={styles.logRow}>
                  <ThemedText type="small">{log.date}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {log.count}/{habit.targetCount}
                  </ThemedText>
                </ThemedView>
              ))
            )}
          </ThemedView>

          <ThemedView style={styles.actionsRow}>
            <Pressable style={styles.actionButton} onPress={() => setFormVisible(true)}>
              <ThemedView type="backgroundElement" style={styles.actionCard}>
                <IconSymbol name="pencil" size={18} color={theme.text} />
                <ThemedText type="smallBold">Edit</ThemedText>
              </ThemedView>
            </Pressable>
            <Pressable style={styles.actionButton} onPress={handleArchive}>
              <ThemedView type="backgroundElement" style={styles.actionCard}>
                <IconSymbol name="archivebox.fill" size={18} color={theme.text} />
                <ThemedText type="smallBold">Archive</ThemedText>
              </ThemedView>
            </Pressable>
          </ThemedView>
        </SafeAreaView>
      </ScrollView>

      <HabitFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        onSubmit={handleEdit}
        initialHabit={habit}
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
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.four,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  // Shadows are clipped by overflow:'hidden' on iOS, so the shadow lives on this outer,
  // non-clipping wrapper while iconWrapInner clips the gradient/highlight to the circle.
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: Spacing.three,
  },
  iconWrapShadow: {
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  iconWrapInner: {
    flex: 1,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badgeHighlight: {
    position: 'absolute',
    top: 4,
    left: 7,
    right: 7,
    height: '42%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  heroText: {
    gap: Spacing.half,
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: '#80808040',
  },
  chartCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  logSection: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flex: 1,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
  },
});
