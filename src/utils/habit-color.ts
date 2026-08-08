// Every habit's icon BADGE renders with the same fixed identity color rather than a per-habit hue
// — a muted, iOS-system-green-style hue (close to Apple's #34C759), not the punchy neon lime this
// used earlier; a saturated color fighting for attention on every card read as "beta," a quieter
// one that still clearly reads as "success" doesn't. Every habit row's progress bar (in
// habit-row.tsx) now shares this same accent too — a per-icon bar color (reading = gold, sleep =
// indigo, etc.) was tried and reported as confusing/inconsistent ("why is the reading bar
// yellow?"), so that per-icon map was removed in favor of one shared color everywhere.
const GREEN_HUE = 142;

/** The flat identity color at full strength — for UI outside the habit badges themselves (e.g.
 *  the daily score card's progress fill, the confetti burst's color set) that wants to echo the
 *  same accent as the icon badges. */
export const SUCCESS_ACCENT = `hsl(${GREEN_HUE}, 48%, 42%)`;

/** A distinctly more vivid, saturated green than SUCCESS_ACCENT — reserved for the one moment
 *  that should actually pop: a habit row's checkmark flipping to "done." Everything else (icon
 *  badges, progress fills) stays the calmer SUCCESS_ACCENT hue; this is deliberately the one
 *  louder accent in the completion state, not a wash across the whole row. */
export const EMERALD_ACCENT = '#30D158';

export type HabitBadgeStyle = {
  /** Three-stop top-to-bottom gradient (bright sheen → mid → deep shade) for a glossier, more
   *  dimensional "physical button" feel than a flat two-tone split. */
  gradient: readonly [string, string, string];
  iconColor: string;
  /** Solid mid-tone used for the resting drop shadow and, at higher alpha, the completed-state glow/border. */
  shadowColor: string;
};

export function habitBadgeStyle(): HabitBadgeStyle {
  return {
    gradient: [`hsl(${GREEN_HUE}, 52%, 58%)`, `hsl(${GREEN_HUE}, 48%, 46%)`, `hsl(${GREEN_HUE}, 54%, 32%)`],
    iconColor: '#ffffff',
    shadowColor: `hsl(${GREEN_HUE}, 50%, 32%)`,
  };
}
