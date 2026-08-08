import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MyTreePanel } from '@/components/habits/my-tree-panel';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ProgressBar } from '@/components/ui/progress-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';
import { dateKey, getMonthMatrix, lastNDayKeys, monthLabel, todayKey } from '@/utils/date';
import {
  completionRatioForDate,
  computeCurrentStreak,
  habitConsistency,
  isHabitCompleteOnDate,
} from '@/utils/streaks';

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const CONSISTENCY_RANGES = [7, 30] as const;
const PROGRESS_VIEWS = [
  { value: 'overview', label: 'Overview' },
  { value: 'tree', label: 'My Tree' },
] as const;
type ProgressView = (typeof PROGRESS_VIEWS)[number]['value'];

function dayFillColor(ratio: number | null, empty: string): string {
  if (ratio === null || ratio <= 0) return empty;
  if (ratio >= 1) return '#2fb380';
  if (ratio >= 0.5) return '#2fb38099';
  return '#2fb38055';
}

export default function ProgressScreen() {
  const theme = useTheme();
  const { habits, logs, treeXp } = useHabitStore();
  const activeHabits = habits.filter((habit) => !habit.archived);
  const today = todayKey();

  // Lets "Check Your Tree" on the streak celebration deep-link straight into the tree sub-view
  // instead of landing on Overview and making the user tap again — only read on first mount, same
  // as any other initial-state param, so it doesn't fight the toggle on subsequent renders.
  const params = useLocalSearchParams<{ view?: string }>();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [consistencyRange, setConsistencyRange] = useState<(typeof CONSISTENCY_RANGES)[number]>(7);
  const [view, setView] = useState<ProgressView>(params.view === 'tree' ? 'tree' : 'overview');

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const weeks = useMemo(() => getMonthMatrix(year, month), [year, month]);

  const bestStreak = activeHabits.reduce((max, habit) => Math.max(max, computeCurrentStreak(habit, logs)), 0);

  const completionStats = useMemo(() => {
    const ratios = lastNDayKeys(30)
      .map((date) => completionRatioForDate(habits, logs, date))
      .filter((ratio): ratio is number => ratio !== null);
    if (ratios.length === 0) return { rate: 0, days: 0 };
    const rate = Math.round((ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) * 100);
    return { rate, days: ratios.length };
  }, [habits, logs]);
  const completionRate = completionStats.rate;
  // Only as many days have actually existed to average over — say "Today" rather than a
  // misleadingly fixed "30 Days" label when a habit is brand new.
  const completionRateLabel = completionStats.days <= 1 ? 'Today' : `${completionStats.days} Days`;

  const message =
    activeHabits.length === 0
      ? 'Add a habit to start building your streak.'
      : completionRate >= 80
        ? "You're on fire 🔥 — keep this pace."
        : completionRate >= 50
          ? 'Solid momentum. Stay with it.'
          : "Let's turn it around — small wins count.";

  const goToPreviousMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (isCurrentMonth) return;
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const selectedDayHabits = useMemo(
    () => habits.filter((habit) => !habit.archived && dateKey(new Date(habit.createdAt)) <= selectedDate),
    [habits, selectedDate]
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SafeAreaView edges={['top']} style={styles.content}>
          <ThemedView style={styles.header}>
            <ThemedText type="subtitle" style={styles.screenTitle}>
              Progress
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              How consistent you&apos;ve been
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.viewToggle}>
            {PROGRESS_VIEWS.map((option) => {
              const selected = view === option.value;
              return (
                <Pressable key={option.value} style={styles.viewOption} onPress={() => setView(option.value)}>
                  <ThemedView
                    type={selected ? 'backgroundSelected' : undefined}
                    style={[styles.viewOptionInner, !selected && { backgroundColor: 'transparent' }]}>
                    <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                      {option.label}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              );
            })}
          </ThemedView>

          {view === 'tree' ? <MyTreePanel habits={habits} logs={logs} treeXp={treeXp} /> : null}

          {view === 'overview' ? (
            <>
          <ThemedView type="backgroundElement" style={styles.insightsCard}>
            <View style={styles.insightsRow}>
              <View style={styles.insightItem}>
                <ThemedText type="smallBold">{activeHabits.length}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.insightLabel}>
                  Habits
                </ThemedText>
              </View>
              <View style={styles.insightDivider} />
              <View style={styles.insightItem}>
                <ThemedText type="smallBold">{bestStreak}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.insightLabel}>
                  Best streak
                </ThemedText>
              </View>
              <View style={styles.insightDivider} />
              <View style={styles.insightItem}>
                <ThemedText type="smallBold">{completionRate}%</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.insightLabel}>
                  {completionRateLabel}
                </ThemedText>
              </View>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {message}
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable onPress={goToPreviousMonth} hitSlop={8}>
                <IconSymbol name="chevron.left" size={18} color={theme.text} />
              </Pressable>
              <ThemedText type="smallBold">{monthLabel(year, month)}</ThemedText>
              <Pressable onPress={goToNextMonth} hitSlop={8} disabled={isCurrentMonth}>
                <IconSymbol
                  name="chevron.right"
                  size={18}
                  color={isCurrentMonth ? theme.backgroundSelected : theme.text}
                />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAY_HEADERS.map((label, index) => (
                <ThemedText key={index} type="small" themeColor="textSecondary" style={styles.weekdayLabel}>
                  {label}
                </ThemedText>
              ))}
            </View>

            {weeks.map((week, weekIndex) => (
              <View key={weekIndex} style={styles.weekRow}>
                {week.map((date, dayIndex) => {
                  if (!date) return <View key={dayIndex} style={styles.dayCell} />;
                  const isFuture = date > today;
                  const ratio = isFuture ? null : completionRatioForDate(habits, logs, date);
                  const isSelected = date === selectedDate;
                  const isToday = date === today;
                  return (
                    <Pressable
                      key={dayIndex}
                      style={styles.dayCell}
                      disabled={isFuture}
                      onPress={() => setSelectedDate(date)}>
                      <View
                        style={[
                          styles.dayFill,
                          { backgroundColor: dayFillColor(ratio, theme.backgroundSelected) },
                          isSelected ? { borderColor: theme.text, borderWidth: 2 } : null,
                          isToday && !isSelected ? { borderColor: theme.textSecondary, borderWidth: 1 } : null,
                        ]}>
                        <ThemedText
                          type="small"
                          themeColor={ratio !== null && ratio >= 0.5 ? undefined : 'textSecondary'}>
                          {Number(date.split('-')[2])}
                        </ThemedText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ThemedView>

          <ThemedView style={styles.selectedDaySection}>
            <ThemedText type="small" themeColor="textSecondary">
              {selectedDate === today ? 'Today' : selectedDate}
            </ThemedText>
            {selectedDayHabits.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                No habits existed yet on this day.
              </ThemedText>
            ) : (
              selectedDayHabits.map((habit) => {
                const complete = isHabitCompleteOnDate(habit, logs, selectedDate);
                return (
                  <ThemedView key={habit.id} type="backgroundElement" style={styles.selectedHabitRow}>
                    <HabitIcon icon={habit.icon} size={18} color={theme.text} />
                    <ThemedText style={styles.selectedHabitLabel}>{habit.name}</ThemedText>
                    <IconSymbol
                      name={complete ? 'checkmark.circle.fill' : 'square'}
                      size={18}
                      color={complete ? '#2fb380' : theme.textSecondary}
                    />
                  </ThemedView>
                );
              })
            )}
          </ThemedView>

          <ThemedView style={styles.perHabitSection}>
            <View style={styles.perHabitHeader}>
              <ThemedText type="small" themeColor="textSecondary">
                Per-habit consistency
              </ThemedText>
              <View style={styles.rangeToggle}>
                {CONSISTENCY_RANGES.map((range) => {
                  const selected = consistencyRange === range;
                  return (
                    <Pressable key={range} onPress={() => setConsistencyRange(range)}>
                      <ThemedView
                        type={selected ? 'backgroundSelected' : 'backgroundElement'}
                        style={styles.rangeOption}>
                        <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                          {range}D
                        </ThemedText>
                      </ThemedView>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {activeHabits.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Add a habit to see its consistency here.
              </ThemedText>
            ) : (
              activeHabits.map((habit) => {
                const ratio = habitConsistency(habit, logs, consistencyRange);
                return (
                  <ThemedView key={habit.id} type="backgroundElement" style={styles.perHabitRow}>
                    <HabitIcon icon={habit.icon} size={18} color={theme.text} />
                    <View style={styles.perHabitBarWrap}>
                      <ThemedText type="small" numberOfLines={1}>
                        {habit.name}
                      </ThemedText>
                      <ProgressBar progress={ratio} color="#2fb380" />
                    </View>
                    <ThemedText type="smallBold" style={styles.perHabitPercent}>
                      {Math.round(ratio * 100)}%
                    </ThemedText>
                  </ThemedView>
                );
              })
            )}
          </ThemedView>
            </>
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
  viewToggle: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    padding: Spacing.one,
    gap: Spacing.one,
  },
  viewOption: {
    flex: 1,
  },
  viewOptionInner: {
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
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
  // default — applied consistently across every tab's title (index/habits/challenges/settings) so
  // all five read as one considered typographic system.
  screenTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  insightsCard: {
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  insightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  insightItem: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
  },
  insightLabel: {
    textAlign: 'center',
  },
  insightDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: '#80808040',
  },
  calendarCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    paddingBottom: Spacing.one,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayFill: {
    width: '100%',
    height: '100%',
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDaySection: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  selectedHabitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  selectedHabitLabel: {
    flex: 1,
  },
  perHabitSection: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  perHabitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rangeToggle: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  rangeOption: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.half,
    paddingHorizontal: Spacing.two,
  },
  perHabitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  perHabitBarWrap: {
    flex: 1,
    gap: Spacing.one,
    backgroundColor: 'transparent',
  },
  perHabitPercent: {
    minWidth: 40,
    textAlign: 'right',
  },
});
