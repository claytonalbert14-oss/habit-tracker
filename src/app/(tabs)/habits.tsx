import { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitFormSheet, type HabitFormValues } from '@/components/habits/habit-form-sheet';
import { HabitListRow } from '@/components/habits/habit-list-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import { syncHabitReminder } from '@/utils/notifications';

export default function HabitsScreen() {
  const theme = useTheme();
  const { habits, createHabit, notificationsEnabled } = useHabitStore();
  const [formVisible, setFormVisible] = useState(false);
  const activeHabits = habits.filter((habit) => !habit.archived);

  const handleCreate = (values: HabitFormValues) => {
    const habit = createHabit(values);
    syncHabitReminder(habit, notificationsEnabled);
    setFormVisible(false);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <FlatList
          data={activeHabits}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <ThemedView style={styles.separator} />}
          ListHeaderComponent={
            <ThemedView style={styles.header}>
              <ThemedView>
                <ThemedText type="subtitle" style={styles.screenTitle}>
                  Habits
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {activeHabits.length} active
                </ThemedText>
              </ThemedView>
              <Pressable onPress={() => setFormVisible(true)} hitSlop={8}>
                <ThemedView type="backgroundElement" style={styles.addButton}>
                  <IconSymbol name="plus.circle.fill" size={22} color={theme.text} />
                </ThemedView>
              </Pressable>
            </ThemedView>
          }
          ListEmptyComponent={
            <ThemedView type="backgroundElement" style={styles.emptyState}>
              <ThemedText type="small" themeColor="textSecondary">
                No habits yet — tap + to create one.
              </ThemedText>
            </ThemedView>
          }
          renderItem={({ item }) => <HabitListRow habit={item} />}
        />
      </SafeAreaView>

      <HabitFormSheet visible={formVisible} onClose={() => setFormVisible(false)} onSubmit={handleCreate} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  // A deliberately slightly bolder, tighter-tracked treatment than the shared `subtitle` type's
  // default — applied consistently across every tab's title (index/progress/challenges/settings)
  // so all five read as one considered typographic system.
  screenTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: Spacing.two,
    backgroundColor: 'transparent',
  },
  emptyState: {
    borderRadius: Spacing.three,
    padding: Spacing.four,
  },
});
