import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore, type ThemePreference } from '@/store/habit-store';
import { cancelAllReminders, requestNotificationPermissionsAsync, syncAllHabitReminders } from '@/utils/notifications';
import { computeLongestStreak } from '@/utils/streaks';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: 'circle.lefthalf.filled' | 'sun.max.fill' | 'moon.fill' }[] = [
  { value: 'system', label: 'System', icon: 'circle.lefthalf.filled' },
  { value: 'light', label: 'Light', icon: 'sun.max.fill' },
  { value: 'dark', label: 'Dark', icon: 'moon.fill' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const {
    habits,
    logs,
    notificationsEnabled,
    themePreference,
    setNotificationsEnabled,
    setThemePreference,
    resetAllData,
  } = useHabitStore();

  const activeHabits = habits.filter((habit) => !habit.archived);
  const longestStreak = habits.reduce((max, habit) => Math.max(max, computeLongestStreak(habit, logs)), 0);
  const totalCompletions = logs.filter((log) => {
    const habit = habits.find((h) => h.id === log.habitId);
    return habit && log.count >= habit.targetCount;
  }).length;

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermissionsAsync();
      if (granted) {
        setNotificationsEnabled(true);
        await syncAllHabitReminders(activeHabits);
      }
    } else {
      setNotificationsEnabled(false);
      await cancelAllReminders();
    }
  };

  const handleReset = () => {
    Alert.alert('Reset all data?', 'This deletes every habit, log, and challenge. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAllData },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['top']} style={styles.content}>
          <ThemedView style={styles.header}>
            <ThemedText type="subtitle" style={styles.screenTitle}>
              Settings
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.statsRow}>
            <ThemedView style={styles.statItem}>
              <ThemedText type="smallBold">{activeHabits.length}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.statLabel}>
                Habits
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.statDivider} />
            <ThemedView style={styles.statItem}>
              <ThemedText type="smallBold">{longestStreak}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.statLabel}>
                Longest streak
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.statDivider} />
            <ThemedView style={styles.statItem}>
              <ThemedText type="smallBold">{totalCompletions}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.statLabel}>
                Completions
              </ThemedText>
            </ThemedView>
          </ThemedView>

          <ThemedView style={styles.section}>
            <ThemedText type="small" themeColor="textSecondary">
              Appearance
            </ThemedText>
            <ThemedView type="backgroundElement" style={styles.segmentedControl}>
              {THEME_OPTIONS.map((option) => {
                const selected = themePreference === option.value;
                return (
                  <Pressable
                    key={option.value}
                    style={styles.segment}
                    onPress={() => setThemePreference(option.value)}>
                    <ThemedView
                      type={selected ? 'backgroundSelected' : undefined}
                      style={[styles.segmentInner, !selected && { backgroundColor: 'transparent' }]}>
                      <IconSymbol name={option.icon} size={16} color={theme.text} />
                      <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                        {option.label}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                );
              })}
            </ThemedView>
          </ThemedView>

          <ThemedView style={styles.section}>
            <ThemedText type="small" themeColor="textSecondary">
              Reminders
            </ThemedText>
            <ThemedView type="backgroundElement" style={styles.notificationRow}>
              <ThemedView style={styles.notificationLabel}>
                <ThemedText type="default">Habit reminders</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Set each habit&apos;s own time from its edit screen
                </ThemedText>
              </ThemedView>
              <Switch value={notificationsEnabled} onValueChange={handleToggleNotifications} />
            </ThemedView>
          </ThemedView>

          <ThemedView style={styles.section}>
            <ThemedText type="small" themeColor="textSecondary">
              Data
            </ThemedText>
            <Pressable onPress={handleReset}>
              <ThemedView type="backgroundElement" style={styles.resetRow}>
                <ThemedText type="default">Reset all data</ThemedText>
              </ThemedView>
            </Pressable>
          </ThemedView>

          {__DEV__ ? (
            <ThemedView style={styles.section}>
              <ThemedText type="small" themeColor="textSecondary">
                Developer
              </ThemedText>
              <Pressable onPress={() => router.push('/dev-tools')}>
                <ThemedView type="backgroundElement" style={styles.devRow}>
                  <IconSymbol name="wrench.and.screwdriver.fill" size={18} color={theme.text} />
                  <ThemedText type="default" style={styles.devRowLabel}>
                    Developer Tools
                  </ThemedText>
                  <IconSymbol name="chevron.right" size={14} color={theme.textSecondary} />
                </ThemedView>
              </Pressable>
            </ThemedView>
          ) : null}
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
  header: {
    gap: Spacing.half,
  },
  // A deliberately slightly bolder, tighter-tracked treatment than the shared `subtitle` type's
  // default — applied consistently across every tab's title (index/habits/progress/challenges) so
  // all five read as one considered typographic system.
  screenTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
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
  statLabel: {
    textAlign: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: '#80808040',
  },
  section: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    padding: Spacing.one,
    gap: Spacing.one,
  },
  segment: {
    flex: 1,
  },
  segmentInner: {
    alignItems: 'center',
    gap: Spacing.half,
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  notificationLabel: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  resetRow: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  devRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  devRowLabel: {
    flex: 1,
  },
});
