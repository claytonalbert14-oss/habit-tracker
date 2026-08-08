import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { HABIT_EMOJI_CHOICES, HABIT_ICON_CHOICES } from '@/components/ui/icon-mapping';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Habit, HabitType, ReminderTime } from '@/types/habits';

export type HabitFormValues = {
  name: string;
  icon: string;
  type: HabitType;
  targetCount: number;
  reminderTime: ReminderTime | null;
};

type HabitFormSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (values: HabitFormValues) => void;
  initialHabit?: Habit;
};

const ICON_CHOICES: string[] = [...HABIT_ICON_CHOICES, ...HABIT_EMOJI_CHOICES];

const DEFAULT_VALUES: HabitFormValues = {
  name: '',
  icon: 'drop.fill',
  type: 'check',
  targetCount: 1,
  reminderTime: null,
};

function formatTime({ hour, minute }: ReminderTime): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

export function HabitFormSheet({ visible, onClose, onSubmit, initialHabit }: HabitFormSheetProps) {
  const theme = useTheme();
  const [name, setName] = useState(DEFAULT_VALUES.name);
  const [icon, setIcon] = useState(DEFAULT_VALUES.icon);
  const [type, setType] = useState<HabitType>(DEFAULT_VALUES.type);
  const [targetCount, setTargetCount] = useState(DEFAULT_VALUES.targetCount);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState<ReminderTime>({ hour: 9, minute: 0 });

  useEffect(() => {
    if (!visible) return;
    if (initialHabit) {
      setName(initialHabit.name);
      setIcon(initialHabit.icon);
      setType(initialHabit.type);
      setTargetCount(initialHabit.targetCount);
      setReminderEnabled(Boolean(initialHabit.reminderTime));
      setReminderTime(initialHabit.reminderTime ?? { hour: 9, minute: 0 });
    } else {
      setName(DEFAULT_VALUES.name);
      setIcon(DEFAULT_VALUES.icon);
      setType(DEFAULT_VALUES.type);
      setTargetCount(DEFAULT_VALUES.targetCount);
      setReminderEnabled(false);
      setReminderTime({ hour: 9, minute: 0 });
    }
  }, [visible, initialHabit]);

  const canSubmit = name.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      icon,
      type,
      targetCount: type === 'check' ? 1 : Math.max(2, targetCount),
      reminderTime: reminderEnabled ? reminderTime : null,
    });
  };

  const selectCountType = () => {
    setType('count');
    setTargetCount((value) => (value < 2 ? 3 : value));
  };

  const adjustReminderHour = (delta: number) => {
    setReminderTime((current) => ({ ...current, hour: (current.hour + delta + 24) % 24 }));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.headerRow}>
            <Pressable onPress={onClose} hitSlop={8}>
              <ThemedText type="link">Cancel</ThemedText>
            </Pressable>
            <ThemedText type="smallBold">{initialHabit ? 'Edit Habit' : 'New Habit'}</ThemedText>
            <Pressable onPress={handleSubmit} disabled={!canSubmit} hitSlop={8}>
              <ThemedText type="link" themeColor={canSubmit ? 'text' : 'textSecondary'}>
                Save
              </ThemedText>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Name
            </ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Drink water"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
            />

            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Icon
            </ThemedText>
            <View style={styles.iconGrid}>
              {ICON_CHOICES.map((choice) => (
                <Pressable key={choice} onPress={() => setIcon(choice)}>
                  <ThemedView
                    type={choice === icon ? 'backgroundSelected' : 'backgroundElement'}
                    style={styles.iconChoice}>
                    <HabitIcon icon={choice} size={20} color={theme.text} />
                  </ThemedView>
                </Pressable>
              ))}
            </View>

            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Type
            </ThemedText>
            <View style={styles.typeRow}>
              <Pressable style={styles.typeOption} onPress={() => setType('check')}>
                <ThemedView
                  type={type === 'check' ? 'backgroundSelected' : 'backgroundElement'}
                  style={styles.typeCard}>
                  <ThemedText type="smallBold">Check</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Once a day
                  </ThemedText>
                </ThemedView>
              </Pressable>
              <Pressable style={styles.typeOption} onPress={selectCountType}>
                <ThemedView
                  type={type === 'count' ? 'backgroundSelected' : 'backgroundElement'}
                  style={styles.typeCard}>
                  <ThemedText type="smallBold">Count</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Several times a day
                  </ThemedText>
                </ThemedView>
              </Pressable>
            </View>

            {type === 'count' ? (
              <>
                <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
                  Target per day
                </ThemedText>
                <View style={styles.stepperRow}>
                  <Pressable onPress={() => setTargetCount((value) => Math.max(2, value - 1))}>
                    <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                      <ThemedText type="subtitle" style={styles.stepperGlyph}>
                        −
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                  <ThemedText type="subtitle" style={styles.stepperValue}>
                    {targetCount}
                  </ThemedText>
                  <Pressable onPress={() => setTargetCount((value) => Math.min(20, value + 1))}>
                    <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                      <ThemedText type="subtitle" style={styles.stepperGlyph}>
                        +
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                </View>
              </>
            ) : null}

            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Reminder
            </ThemedText>
            <ThemedView type="backgroundElement" style={styles.reminderRow}>
              <ThemedText type="default">Remind me</ThemedText>
              <Switch value={reminderEnabled} onValueChange={setReminderEnabled} />
            </ThemedView>
            {reminderEnabled ? (
              <ThemedView type="backgroundElement" style={styles.reminderRow}>
                <ThemedText type="default">Time</ThemedText>
                <View style={styles.timeStepper}>
                  <Pressable onPress={() => adjustReminderHour(-1)} hitSlop={8}>
                    <ThemedText type="subtitle" style={styles.stepperGlyph}>
                      −
                    </ThemedText>
                  </Pressable>
                  <ThemedText type="default" style={styles.timeValue}>
                    {formatTime(reminderTime)}
                  </ThemedText>
                  <Pressable onPress={() => adjustReminderHour(1)} hitSlop={8}>
                    <ThemedText type="subtitle" style={styles.stepperGlyph}>
                      +
                    </ThemedText>
                  </Pressable>
                </View>
              </ThemedView>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  scrollContent: {
    gap: Spacing.two,
    paddingBottom: Spacing.five,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
  label: {
    marginTop: Spacing.three,
  },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  iconChoice: {
    width: 44,
    height: 44,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  typeOption: {
    flex: 1,
  },
  typeCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.half,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
  },
  stepperCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 32,
    textAlign: 'center',
  },
  stepperGlyph: {
    // type="subtitle" carries a 44px lineHeight, taller than this 40px circle, which pushes the
    // glyph toward the bottom of its own line box — pin it to a tight line height instead.
    lineHeight: 32,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  timeValue: {
    minWidth: 84,
    textAlign: 'center',
  },
});
