const ENCOURAGEMENTS = [
  "Let's keep it going 🔥",
  'Small wins every day.',
  "You're on a roll.",
  'Keep the streak alive 🔥',
  'Every habit counts.',
  'Progress, not perfection.',
];

/**
 * Contextual state (how many habits are left today) always wins over the generic rotation — the
 * rotation only fills in when there's nothing more specific to say. Picks deterministically off
 * `dateKey` (not `Math.random()`) so the line is stable for the whole day/session rather than
 * reshuffling on every re-render, but still varies day to day rather than repeating forever.
 */
export function pickTodayMicrocopy(remaining: number, total: number, dateKey: string): string {
  if (total === 0) return "Let's keep it going 🔥";
  if (remaining === 0) return 'All habits complete today 🎉';
  if (remaining === 1) return 'One habit left.';

  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  }
  return ENCOURAGEMENTS[Math.abs(hash) % ENCOURAGEMENTS.length];
}
