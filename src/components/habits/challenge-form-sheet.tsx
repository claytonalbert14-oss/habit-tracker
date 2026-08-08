import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HabitIcon } from '@/components/ui/habit-icon';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';

export type ChallengeFormValues = {
  name: string;
  targetDays: number;
  habitIds: string[];
};

type ChallengeFormSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (values: ChallengeFormValues) => void;
  habits: Habit[];
};

export function ChallengeFormSheet({ visible, onClose, onSubmit, habits }: ChallengeFormSheetProps) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [targetDays, setTargetDays] = useState(7);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    setName('');
    setTargetDays(7);
    setSelectedIds(habits.map((habit) => habit.id));
  }, [visible, habits]);

  const toggleHabit = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((existing) => existing !== id) : [...current, id]
    );
  };

  const canSubmit = name.trim().length > 0 && selectedIds.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({ name: name.trim(), targetDays, habitIds: selectedIds });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.headerRow}>
            <Pressable onPress={onClose} hitSlop={8}>
              <ThemedText type="link">Cancel</ThemedText>
            </Pressable>
            <ThemedText type="smallBold">New Challenge</ThemedText>
            <Pressable onPress={handleSubmit} disabled={!canSubmit} hitSlop={8}>
              <ThemedText type="link" themeColor={canSubmit ? 'text' : 'textSecondary'}>
                Start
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
              placeholder="e.g. No sugar week"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
            />

            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Duration
            </ThemedText>
            <View style={styles.stepperRow}>
              <Pressable onPress={() => setTargetDays((value) => Math.max(2, value - 1))}>
                <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                  <ThemedText type="subtitle" style={styles.stepperGlyph}>
                    −
                  </ThemedText>
                </ThemedView>
              </Pressable>
              <ThemedText type="subtitle" style={styles.stepperValue}>
                {targetDays} days
              </ThemedText>
              <Pressable onPress={() => setTargetDays((value) => Math.min(30, value + 1))}>
                <ThemedView type="backgroundElement" style={styles.stepperCircle}>
                  <ThemedText type="subtitle" style={styles.stepperGlyph}>
                    +
                  </ThemedText>
                </ThemedView>
              </Pressable>
            </View>

            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              Habits included
            </ThemedText>
            <View style={styles.habitList}>
              {habits.map((habit) => {
                const selected = selectedIds.includes(habit.id);
                return (
                  <Pressable key={habit.id} onPress={() => toggleHabit(habit.id)}>
                    <ThemedView type="backgroundElement" style={styles.habitRow}>
                      <HabitIcon icon={habit.icon} size={18} color={theme.text} />
                      <ThemedText style={styles.habitRowLabel}>{habit.name}</ThemedText>
                      <IconSymbol
                        name={selected ? 'checkmark.square.fill' : 'square'}
                        size={20}
                        color={selected ? theme.text : theme.textSecondary}
                      />
                    </ThemedView>
                  </Pressable>
                );
              })}
              {habits.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Create a habit first to include it in a challenge.
                </ThemedText>
              ) : null}
            </View>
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
    minWidth: 72,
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
  habitList: {
    gap: Spacing.two,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  habitRowLabel: {
    flex: 1,
  },
});
