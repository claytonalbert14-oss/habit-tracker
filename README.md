# Habit Tracker

A mobile habit-tracking app built with [Expo](https://expo.dev) and [expo-router](https://docs.expo.dev/router/introduction/). Everything runs locally on-device — there's no backend or account system.

## Core features

- **Habit tracking** — create check-type (once a day) or count-type (multiple times a day) habits, each with its own icon, target, and optional daily reminder.
- **Core loop** — logging a habit rewards you with haptics, a per-habit chime, and a small completion animation; finishing every habit for the day triggers a bigger streak celebration.
- **Streak & growth** — a tree grows a stage every few days of a maintained all-habits streak, and wilts if the streak breaks. Habit completions also bank a small amount of permanent XP as a separate stat.
- **Challenges** — a 3-day streak challenge kicks off automatically after onboarding, plus user-created custom challenges, each with their own completion celebration.
- **Insights** — per-habit log history, a consistency calendar, and aggregate stats on the Progress tab.
- **Reminders** — per-habit local notifications scheduled on-device (no server push).

## Getting started

```bash
npm install          # install dependencies
npm start             # start Metro; press w/a/i or scan the QR with Expo Go
```

Other useful commands:

```bash
npm run web           # start directly in web mode
npm run android       # start targeting Android (emulator/device)
npm run ios           # start targeting iOS (requires macOS + Xcode for the simulator)
npm run lint           # expo lint (flat ESLint config in eslint.config.js)
npx tsc --noEmit       # type-check (no dedicated npm script for this)
```

There is no test suite configured.

## Tech stack

- [Expo SDK 54](https://docs.expo.dev/) with [expo-router](https://docs.expo.dev/router/introduction/) for file-based navigation
- React Native + TypeScript
- [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/) for animations
- AsyncStorage for local persistence (habits, logs, challenges) — see `src/store/habit-store.tsx`
- `expo-notifications` for local habit reminders
- Hand-built UI throughout — no component library, no `react-native-svg`

## Project structure

File-based routing lives under `src/app/` (not the top-level `app/`):

- `src/app/(tabs)/` — the five main tabs: Progress, Habits, Today, Challenges, Settings
- `src/app/onboarding.tsx` — first-run wizard
- `src/app/habit/[id].tsx` — habit detail screen
- `src/components/habits/` — habit/challenge/tree UI components
- `src/store/habit-store.tsx` — the app's single source of truth (Context + reducer over AsyncStorage)
- `src/utils/` — pure helper functions (dates, streaks, colors)

See `CLAUDE.md` for a much more detailed architecture writeup, including the product philosophy and the reasoning behind various UI decisions.

## Notes

This project is deliberately pinned to Expo SDK 54 to stay compatible with the publicly-installed Expo Go app. See the SDK version note at the top of `CLAUDE.md` before bumping `expo` or any `expo-*`/`react-native-*` dependency.
