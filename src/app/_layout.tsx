import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useResolvedColorScheme } from '@/hooks/use-theme';
import { HabitStoreProvider, useHabitStore } from '@/store/habit-store';

SplashScreen.preventAutoHideAsync();

function RootLayoutInner() {
  const colorScheme = useResolvedColorScheme();
  const { isHydrated } = useHabitStore();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay isReady={isHydrated} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="habit/[id]" options={{ headerShown: true, title: '' }} />
        <Stack.Screen name="dev-tools" options={{ headerShown: true, title: 'Developer Tools' }} />
      </Stack>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <HabitStoreProvider>
      <RootLayoutInner />
    </HabitStoreProvider>
  );
}
