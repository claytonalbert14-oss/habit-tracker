import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from '@/types/habits';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const ANDROID_CHANNEL_ID = 'habit-reminders';

function reminderIdentifier(habitId: string): string {
  return `habit-reminder-${habitId}`;
}

export async function requestNotificationPermissionsAsync(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Habit reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/** Schedules (or cancels, if disabled/no time/archived) a single habit's daily reminder. */
export async function syncHabitReminder(habit: Habit, masterEnabled: boolean): Promise<void> {
  const identifier = reminderIdentifier(habit.id);
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);

  if (!masterEnabled || !habit.reminderTime || habit.archived) return;

  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: `Time for: ${habit.name}`,
      body:
        habit.type === 'check'
          ? "Don't forget to check it off today."
          : `Log your progress toward ${habit.targetCount} today.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: habit.reminderTime.hour,
      minute: habit.reminderTime.minute,
    },
  });
}

export async function cancelHabitReminder(habitId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(reminderIdentifier(habitId)).catch(() => undefined);
}

/** Re-syncs every habit's reminder — used when the master toggle is turned on. */
export async function syncAllHabitReminders(habits: Habit[]): Promise<void> {
  for (const habit of habits) {
    await syncHabitReminder(habit, true);
  }
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
