import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import { useCallback } from 'react';

// Metro requires static string literals, so the 6 variants are require()'d individually rather
// than built from a template — see scripts/generate-success-chime.js for how they were generated.
const CHIME_SOURCES = [
  require('@/assets/sounds/success-chime-0.wav'),
  require('@/assets/sounds/success-chime-1.wav'),
  require('@/assets/sounds/success-chime-2.wav'),
  require('@/assets/sounds/success-chime-3.wav'),
  require('@/assets/sounds/success-chime-4.wav'),
  require('@/assets/sounds/success-chime-5.wav'),
];

// Distinct, longer, grander sound for "you finished your whole day" — see
// scripts/generate-streak-fanfare.js. Deliberately a single fixed track, not a per-habit variant
// family like CHIME_SOURCES: this is a rare, special moment, not something that needs to sound
// different per habit.
const STREAK_FANFARE_SOURCE = require('@/assets/sounds/streak-fanfare.wav');

/** Deterministic per-habit variant so the same habit always rings the same note. */
function chimeIndexForHabit(habitId: string): number {
  let hash = 0;
  for (let i = 0; i < habitId.length; i++) {
    hash = (hash * 31 + habitId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % CHIME_SOURCES.length;
}

/** Haptics + chime for the core loop's reward moment. Visual animation stays local to the caller. */
export function useHabitReward() {
  // Rules of hooks require a fixed call count, so all 6 variant players are always created —
  // fireComplete just picks which one to play.
  const players = [
    useAudioPlayer(CHIME_SOURCES[0]),
    useAudioPlayer(CHIME_SOURCES[1]),
    useAudioPlayer(CHIME_SOURCES[2]),
    useAudioPlayer(CHIME_SOURCES[3]),
    useAudioPlayer(CHIME_SOURCES[4]),
    useAudioPlayer(CHIME_SOURCES[5]),
  ];

  const fireComplete = useCallback(
    (habitId: string) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const player = players[chimeIndexForHabit(habitId)];
      player.seekTo(0);
      player.play();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- players is a fresh array each render; its contents (the player instances) are stable.
    [players[0], players[1], players[2], players[3], players[4], players[5]]
  );

  // Separate player (not one of the 6 chime variants) so it can play independently of whichever
  // chime last played, and so its own volume/mix can diverge from the per-habit chimes later
  // without touching them.
  const streakPlayer = useAudioPlayer(STREAK_FANFARE_SOURCE);
  const fireStreakComplete = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    streakPlayer.seekTo(0);
    streakPlayer.play();
  }, [streakPlayer]);

  // Individual +/- taps on a count habit are just a vibration now — no plusTick/subtractionClick
  // sound (tried and dropped; they fire many times per habit per day, which read as noisy).
  const firePlusTick = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const fireSubtractionClick = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  return { fireComplete, firePlusTick, fireSubtractionClick, fireStreakComplete };
}
