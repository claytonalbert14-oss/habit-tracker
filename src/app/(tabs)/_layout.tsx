import { Redirect, Tabs } from 'expo-router';

import { AnimatedTabIcon } from '@/components/ui/animated-tab-icon';
import { useTheme } from '@/hooks/use-theme';
import { useHabitStore } from '@/store/habit-store';

// One accent color per tab, reusing colors already meaningful elsewhere in the app (streak
// orange, complete green, trophy gold) so the tab bar doesn't introduce a new arbitrary palette.
const TAB_ACCENTS = {
  today: '#f5793a',
  habits: '#2fb380',
  progress: '#3c87f7',
  challenges: '#f2b705',
  settings: '#8a5cf6',
} as const;

export default function TabsLayout() {
  const theme = useTheme();
  const { isHydrated, hasOnboarded } = useHabitStore();

  if (!isHydrated) return null;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      // "index" (Today) stays the screen the app actually opens to no matter where its icon sits
      // in the bar below — expo-router's own index-route convention would do this anyway, but
      // pinning it explicitly here keeps that true even as the tab order changes.
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.background },
      }}>
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarActiveTintColor: TAB_ACCENTS.progress,
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name="calendar"
              focused={focused}
              activeColor={TAB_ACCENTS.progress}
              inactiveColor={theme.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          tabBarActiveTintColor: TAB_ACCENTS.habits,
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name="checkmark.circle.fill"
              focused={focused}
              activeColor={TAB_ACCENTS.habits}
              inactiveColor={theme.textSecondary}
            />
          ),
        }}
      />
      {/* Today is the app's main/core-loop screen, so it sits in the tab bar's center slot
          (the easiest one to reach one-handed) rather than the leftmost edge. */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarActiveTintColor: TAB_ACCENTS.today,
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name="flame.fill"
              focused={focused}
              activeColor={TAB_ACCENTS.today}
              inactiveColor={theme.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="challenges"
        options={{
          title: 'Challenges',
          tabBarActiveTintColor: TAB_ACCENTS.challenges,
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name="trophy.fill"
              focused={focused}
              activeColor={TAB_ACCENTS.challenges}
              inactiveColor={theme.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarActiveTintColor: TAB_ACCENTS.settings,
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name="gearshape.fill"
              focused={focused}
              activeColor={TAB_ACCENTS.settings}
              inactiveColor={theme.textSecondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
