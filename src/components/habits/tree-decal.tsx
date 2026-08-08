import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

export type TreeStage = 0 | 1 | 2 | 3 | 4;

/** Growth-days per stage — every stage, seed included, now lasts a full 4 days before evolving. */
const DAYS_PER_STAGE = 4;

/**
 * Maps "growth days" (see computeTreeGrowthDays in utils/streaks.ts — currently just the literal
 * all-habits streak; it used to also add permanently-banked treeXp on top, but that made growth
 * track "how many habits you've ever completed" instead of "how many days in a row," and meant the
 * tree could never actually die on a missed day, so it was dropped) to which *shape* renders —
 * seed → sprout → sapling → young tree → full tree. Seed is a genuine multi-day stage now (days
 * 0-3), not just a momentary state before the first real day — a deliberate reversal of the
 * previous "day 1 already looks grown" design, per explicit direction: growth should read as a
 * real, gradual process, evolving once every DAYS_PER_STAGE (4) days. Both the completion
 * celebration and the Progress tab's "My Tree" panel call this (and growthScaleForStreak below)
 * against the *same* value, so every surface always agrees on how big the tree should be.
 */
export function stageForStreak(streakDays: number): TreeStage {
  const stage = Math.floor(Math.max(0, streakDays) / DAYS_PER_STAGE);
  return Math.min(4, stage) as TreeStage;
}

/**
 * Continuous 0..1 size multiplier on top of the discrete stage shape, so the tree gets visibly
 * bigger *every* single growth unit rather than only jumping in size at stage boundaries. Ramps
 * smoothly from 0.55 (a genuinely small seed) to 1.0 by growth-day 16 (4 stages × 4 days — the
 * full-tree threshold above), with no special early floor: seed is meant to look small now, unlike
 * the old "day 1 should already look grown" sprout-only design this replaced.
 */
function growthScaleForStreak(streakDays: number): number {
  const t = Math.max(0, Math.min(streakDays / 16, 1));
  return 0.55 + t * 0.45;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Sapling', 'Young tree', 'Full tree'] as const;

/** Shown instead of STAGE_NAMES when the tree is in its "dead" (streak-broken) state — see the
 *  `dead` prop on TreeDecal. Stages 3-4 share "Dead Tree" rather than "Dead Young tree"/"Dead Full
 *  tree", which read awkwardly; 0-2 get their own names since those were explicitly asked for. */
export const DEAD_STAGE_NAMES: Record<TreeStage, string> = {
  0: 'Dead Seed',
  1: 'Dead Sprout',
  2: 'Dead Sapling',
  3: 'Dead Tree',
  4: 'Dead Tree',
};

/**
 * Single source of truth for "is the tree currently dead," used by every surface that shows tree
 * state (TreeHeroCard, DailyScoreCard) so they can't disagree with each other. Tree growth
 * (computeTreeGrowthDays) is now purely the streak, so a broken streak (streakDays === 0) always
 * means the tree is back at stage 0 — `treeXp` here isn't part of that size calculation anymore,
 * it's only used to tell "genuinely broke a streak" apart from "brand new, never started one"
 * (treeXp > 0 means they've completed at least one habit or challenge, ever). Completing every
 * habit today brings streakDays back to 1, which flips this false again immediately — "back to
 * normal in 1 day."
 */
export function isTreeDead(streakDays: number, treeXp: number): boolean {
  return streakDays === 0 && treeXp > 0;
}

/**
 * Presentation helper for surfaces that want to show "N days to next stage" (the Progress tab's My
 * Tree panel, and the streak celebration's small pill) without duplicating stageForStreak's
 * boundaries. Returns null once the tree is fully grown (stage 4) — there's no "next" to show,
 * callers should render a fully-grown state instead. `fraction` is progress through the *current*
 * stage's own DAYS_PER_STAGE-day span, not overall progress to full growth.
 */
export function growthProgressWithinStage(
  growthDays: number
): { stage: TreeStage; fraction: number; daysToNextStage: number } | null {
  const stage = stageForStreak(growthDays);
  if (stage === 4) return null;

  const lowerBound = stage * DAYS_PER_STAGE;
  const nextThreshold = lowerBound + DAYS_PER_STAGE;
  const fraction = Math.max(0, Math.min(1, (growthDays - lowerBound) / DAYS_PER_STAGE));
  const daysToNextStage = nextThreshold - growthDays;
  return { stage, fraction, daysToNextStage };
}

// Everything below is drawn at this fixed reference size, then the whole thing is scaled via
// transform for whatever `width` the caller asks for — much simpler than recomputing proportional
// pixel math per stage for every possible size. REF_CENTER_Y is the shared anchor every stage's
// artwork is built around (see STAGE_OFFSET_Y below) — not just REF_H/2 by coincidence, GLOW_TOP
// further down is deliberately chosen so the glow circle's own center lands on this exact point too.
const REF_W = 140;
const REF_H = 160;
const REF_CENTER_Y = REF_H / 2;

const TRUNK_HEIGHT: Record<TreeStage, number> = { 0: 0, 1: 0, 2: 30, 3: 60, 4: 76 };
const TRUNK_WIDTH: Record<TreeStage, number> = { 0: 0, 1: 0, 2: 8, 3: 12, 4: 15 };
const TRUNK_BOTTOM = 140;

// Two-stop gradients (light -> dark, same hue) per canopy/trunk/seed element, replacing flat
// backgroundColor fills — this is what "finished, not beta" mostly came down to: every other
// gradient-shaded surface in the app (habit badges, the glow circle) already reads as premium
// specifically because it's a gradient, not a flat fill, and the canopy blobs were the one place
// still using flat color.
const GRADIENTS = {
  seed: ['#8a5c34', '#5c3a1f'] as const,
  trunk: ['#9c6a3e', '#6b4423'] as const,
  saplingBack: ['#5fc47d', '#3a8f56'] as const,
  saplingFront: ['#6fd68a', '#459a63'] as const,
  canopy3Back: ['#4bab6a', '#2f7d46'] as const,
  canopy3Side: ['#68cc86', '#3d9c5c'] as const,
  canopy4Back: ['#3fa863', '#1f6d3d'] as const,
  canopy4Side: ['#52bd77', '#2e8b52'] as const,
  canopy4Top: ['#63cc87', '#3fa863'] as const,
  canopy4Front: ['#79db99', '#4fbf75'] as const,
};

// A single shared gray-brown "wilted" pair, reused for every element regardless of stage — rather
// than a bespoke dead palette per element (seed/canopy/etc. each have their own green-family hue
// normally), one uniform gray reads unambiguously as "lifeless" no matter which green it's
// replacing, and is far simpler to keep in sync as the alive palette evolves. Two tones (not one
// flat color) so gradients/back-front layering still read as shaped, not flattened.
export const DEAD_LIGHT = '#9a9086';
export const DEAD_DARK = '#5c554c';
const DEAD_GRADIENT = [DEAD_LIGHT, DEAD_DARK] as const;

function gradientFor(key: keyof typeof GRADIENTS, dead: boolean): readonly [string, string] {
  return dead ? DEAD_GRADIENT : GRADIENTS[key];
}

/**
 * Each stage's shapes below were drawn independently (different sizes, different natural
 * proportions), so their *own* bounding-box centers land at different REF-coordinate heights. This
 * is the single per-stage vertical shift (topmost-pixel-to-bottommost-pixel bounding box, centered
 * on REF_CENTER_Y) that makes every stage individually centered on the same fixed point instead of
 * sharing one "grows up from a ground line" anchor — there's no ground anymore for that anchor to
 * be relative to. Recompute this if a stage's shapes/coordinates change; it's a plain constant, not
 * derived, because the shapes themselves aren't expressed in a form Reanimated could measure at
 * runtime.
 */
const STAGE_OFFSET_Y: Record<TreeStage, number> = { 0: -50, 1: -20, 2: -21, 3: -3, 4: 10 };

// No ground/grass — removed per explicit direction: each stage is now a self-contained figure
// centered on REF_CENTER_Y (via STAGE_OFFSET_Y) rather than something rooted in soil. The circular
// glow clip (see GLOW_* below) needs the exact same markup whether or not it's clipping anything,
// so it's split out rather than duplicated.
function TreeContent({ stage, dead = false }: { stage: TreeStage; dead?: boolean }) {
  const trunkHeight = TRUNK_HEIGHT[stage];
  const trunkWidth = TRUNK_WIDTH[stage];
  const trunkTop = TRUNK_BOTTOM - trunkHeight;
  // "Life" accents — a glossy highlight, a dew sparkle, fruit — are dropped entirely when dead
  // rather than recolored; a shine or a piece of fruit on an otherwise gray, wilted plant would
  // read as a mistake, not as "still alive." The branch color also isn't stage-specific, so it's
  // shared once here rather than threaded through gradientFor's per-stage keys.
  const branchColor = dead ? DEAD_DARK : '#8a5a34';

  return (
    <View style={{ transform: [{ translateY: STAGE_OFFSET_Y[stage] }] }}>
      {stage >= 2 ? (
        <>
          <LinearGradient
            colors={gradientFor('trunk', dead)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.trunk, { top: trunkTop, height: trunkHeight, width: trunkWidth, left: REF_W / 2 - trunkWidth / 2 }]}
          />
          <View
            style={[
              styles.trunkGrain,
              { top: trunkTop + trunkHeight * 0.15, height: trunkHeight * 0.7, left: REF_W / 2 - 0.75 },
            ]}
          />
        </>
      ) : null}

      {stage === 0 ? (
        <>
          <LinearGradient colors={gradientFor('seed', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.seed} />
          <View style={styles.seedSeam} />
          {dead ? null : <View style={styles.seedHighlight} />}
        </>
      ) : null}

      {stage === 1 ? (
        <>
          <View style={[styles.stem, styles.stemLower, dead && { backgroundColor: DEAD_DARK }]} />
          <View style={[styles.stem, styles.stemUpper, dead && { backgroundColor: DEAD_LIGHT }]} />
          <View style={[styles.leaf, styles.leafLeft, dead && { backgroundColor: DEAD_DARK }]} />
          <View style={[styles.leafVein, styles.leafLeftVein]} />
          <View style={[styles.leaf, styles.leafRight, dead && { backgroundColor: DEAD_LIGHT }]} />
          <View style={[styles.leafVein, styles.leafRightVein]} />
          <View style={[styles.topBud, dead && { backgroundColor: DEAD_LIGHT }]} />
          {dead ? null : <View style={styles.dewSparkle} />}
        </>
      ) : null}

      {stage === 2 ? (
        <>
          <LinearGradient colors={gradientFor('saplingBack', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.saplingBack]} />
          <LinearGradient colors={gradientFor('saplingFront', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.saplingFront]} />
          {dead ? null : <View style={[styles.canopyHighlight, styles.saplingHighlight]} />}
          <View style={[styles.branch, styles.saplingBranch, { backgroundColor: branchColor }]} />
        </>
      ) : null}

      {stage === 3 ? (
        <>
          <View style={[styles.branch, styles.branch3Left, { backgroundColor: branchColor }]} />
          <View style={[styles.branch, styles.branch3Right, { backgroundColor: branchColor }]} />
          <LinearGradient colors={gradientFor('canopy3Back', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy3Back]} />
          <LinearGradient colors={gradientFor('canopy3Side', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy3Left]} />
          <LinearGradient colors={gradientFor('canopy3Side', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy3Right]} />
          {dead ? null : <View style={[styles.canopyHighlight, styles.canopy3Highlight]} />}
        </>
      ) : null}

      {stage === 4 ? (
        <>
          <View style={[styles.branch, styles.branch4Left, { backgroundColor: branchColor }]} />
          <View style={[styles.branch, styles.branch4Right, { backgroundColor: branchColor }]} />
          <LinearGradient colors={gradientFor('canopy4Back', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy4Back]} />
          <LinearGradient colors={gradientFor('canopy4Side', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy4Left]} />
          <LinearGradient colors={gradientFor('canopy4Side', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy4Right]} />
          <LinearGradient colors={gradientFor('canopy4Top', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy4Top]} />
          <LinearGradient colors={gradientFor('canopy4Front', dead)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.canopyCircle, styles.canopy4Front]} />
          {dead ? null : <View style={[styles.canopyHighlight, styles.canopy4Highlight]} />}
          {dead ? null : (
            <>
              <View style={[styles.fruit, styles.fruit1]} />
              <View style={[styles.fruit, styles.fruit2]} />
              <View style={[styles.fruit, styles.fruit3]} />
            </>
          )}
        </>
      ) : null}
    </View>
  );
}

// The glow circle's bounds within the REF_W×REF_H box — used both to draw it and to work out the
// counter-offset for GLOW_INNER below. GLOW_TOP is chosen so the circle's own vertical center
// (GLOW_TOP + GLOW_SIZE/2) exactly equals REF_CENTER_Y — the same point every stage is now built
// around (STAGE_OFFSET_Y) — so a stage centered in the reference box is, by construction, also
// centered in the circle. No separate per-context nudging needed for this reason anymore.
const GLOW_SIZE = 150;
const GLOW_TOP = REF_CENTER_Y - GLOW_SIZE / 2;
const GLOW_LEFT = (REF_W - GLOW_SIZE) / 2;

type TreeDecalProps = {
  /** "Growth days" — computeTreeGrowthDays's value (currently just the literal all-habits streak). */
  growthDays: number;
  width?: number;
  /** Gentle continuous sway — for a persistently-displayed tree (the Progress tab), not the one-off celebration pop. */
  idleSway?: boolean;
  /**
   * Soft green gradient glow behind the tree. Drawn *inside* the same scaled/centered box as the
   * tree itself (not as a separately-positioned sibling) so it always stays centered on the
   * foliage at every stage and growth scale — a sibling glow sized/positioned for one stage drifts
   * out of alignment at every other stage.
   */
  glow?: boolean;
  /** White ring around the glow circle — used for celebration pop-ins, not the ambient Progress-tab tree. */
  frame?: boolean;
  /** Streak-broken state (see isTreeDead above). Recolors every element to the shared gray-brown
   *  DEAD_GRADIENT, drops glossy highlights/dew/fruit, and tints the glow gray instead of green
   *  (when `glow` is also on) — see TreeHeroCard for how "dead" itself gets computed. */
  dead?: boolean;
};

export function TreeDecal({ growthDays, width = REF_W, idleSway = false, glow = false, frame = false, dead = false }: TreeDecalProps) {
  const stage = stageForStreak(growthDays);
  const growthScale = growthScaleForStreak(growthDays);
  const scale = (width / REF_W) * growthScale;
  const height = (REF_H * width) / REF_W;

  const sway = useSharedValue(0);
  useEffect(() => {
    if (!idleSway) return;
    sway.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1, { duration: 2200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, [idleSway, sway]);

  // Scale and sway must live in the same transform array — RN style arrays don't merge
  // `transform` across entries, the last one silently wins outright, so a separate static
  // `{ transform: [{ scale }] }` object would wipe out the animated sway.
  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scale }, { rotate: `${sway.value * 1.5}deg` }],
  }));

  return (
    // True centering, both axes: refBox is a fixed 140×160 layout box that only gets *visually*
    // scaled via transform (transforms don't change layout size), so whenever the caller's `width`
    // differs from REF_W there's real slack in this outer box. That's safe to center now — each
    // stage's own content is pre-shifted (STAGE_OFFSET_Y) to be centered within refBox itself, and
    // refBox scales around its own true center (centerAnchored below), so refBox's visual center
    // stays fixed at REF_CENTER_Y regardless of growthScale. Centering the box then lines that
    // fixed point up with the outer box's center for any width.
    <View style={[{ width, height }, styles.centerContent]}>
      <Animated.View style={[styles.refBox, styles.centerAnchored, boxStyle]}>
        {glow ? (
          // The clip circle sits at (GLOW_TOP, GLOW_LEFT) in the REF_W×REF_H box, so its own
          // internal coordinate space is offset from that box's origin. Nesting a full REF_W×REF_H
          // inner view at the exact inverse offset (-GLOW_TOP, -GLOW_LEFT) cancels that back out,
          // so TreeContent's existing pixel coordinates line up correctly without any changes —
          // anything that falls outside the circle just gets clipped by its overflow:'hidden'.
          <View style={[styles.glowClip, frame && styles.glowFrame]}>
            <LinearGradient
              pointerEvents="none"
              colors={dead ? [DEAD_LIGHT, DEAD_DARK] : ['#3a8f56', '#134d27']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={styles.glowInner}>
              <TreeContent stage={stage} dead={dead} />
            </View>
          </View>
        ) : (
          <TreeContent stage={stage} dead={dead} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  refBox: {
    width: REF_W,
    height: REF_H,
  },
  // Scale anchors on refBox's true center (not the bottom — there's no ground line to grow up
  // from anymore) so a shrunk stage's already-centered content stays centered as it scales.
  centerAnchored: {
    transformOrigin: '50% 50%',
  },
  glowClip: {
    position: 'absolute',
    top: GLOW_TOP,
    left: GLOW_LEFT,
    width: GLOW_SIZE,
    height: GLOW_SIZE,
    borderRadius: GLOW_SIZE / 2,
    overflow: 'hidden',
  },
  glowFrame: {
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  // Counter-offset so TreeContent's existing REF_W×REF_H-relative coordinates still land in the
  // right place once nested inside glowClip — see the comment above where this is used.
  glowInner: {
    position: 'absolute',
    top: -GLOW_TOP,
    left: -GLOW_LEFT,
    width: REF_W,
    height: REF_H,
  },
  trunk: {
    position: 'absolute',
    borderRadius: 4,
  },
  trunkGrain: {
    position: 'absolute',
    width: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  // Stage 0 — seed: a gradient-shaded body with a seam line and highlight for a rounder, less
  // flat-looking shape than a plain filled oval. No soil mound — nothing is rooted in ground now.
  seed: {
    position: 'absolute',
    top: 122,
    left: 60,
    width: 20,
    height: 16,
    borderRadius: 9,
  },
  seedSeam: {
    position: 'absolute',
    top: 124,
    left: 69.5,
    width: 1.2,
    height: 12,
    borderRadius: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  seedHighlight: {
    position: 'absolute',
    top: 125,
    left: 63,
    width: 7,
    height: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  // Stage 1 — sprout: taller curved stem, fuller leaves with veins, a growing-tip bud.
  stem: {
    position: 'absolute',
    borderRadius: 3,
  },
  stemLower: {
    top: 110,
    left: 66,
    width: 6,
    height: 26,
    backgroundColor: '#4fae5c',
    transform: [{ rotate: '-5deg' }],
  },
  stemUpper: {
    top: 90,
    left: 69,
    width: 5,
    height: 22,
    backgroundColor: '#5fbf6a',
    transform: [{ rotate: '7deg' }],
  },
  leaf: {
    position: 'absolute',
    backgroundColor: '#6fcf7a',
  },
  leafLeft: {
    top: 82,
    left: 32,
    width: 30,
    height: 18,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 1,
    transform: [{ rotate: '-42deg' }],
  },
  leafRight: {
    top: 78,
    left: 78,
    width: 27,
    height: 16,
    backgroundColor: '#7ad684',
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 13,
    transform: [{ rotate: '40deg' }],
  },
  leafVein: {
    position: 'absolute',
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(47, 122, 65, 0.55)',
  },
  leafLeftVein: {
    top: 89,
    left: 36,
    width: 22,
    transform: [{ rotate: '-42deg' }],
  },
  leafRightVein: {
    top: 84,
    left: 83,
    width: 19,
    transform: [{ rotate: '40deg' }],
  },
  topBud: {
    position: 'absolute',
    top: 64,
    left: 62.5,
    width: 15,
    height: 22,
    backgroundColor: '#8fe39a',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 2,
  },
  dewSparkle: {
    position: 'absolute',
    top: 80,
    left: 42,
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  // Canopy — stages 2-4 (colors now come from the LinearGradient `colors` prop, GRADIENTS above,
  // not backgroundColor — these styles are shape/position only).
  canopyCircle: {
    position: 'absolute',
    borderRadius: 999,
  },
  canopyHighlight: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  // Stage 2 — sapling: a real small two-blob canopy cluster (was a single flat circle — the
  // weakest-looking stage, read as a lollipop) plus one short branch stub, same visual language as
  // the young/full tree just smaller, so growth reads as continuous rather than a shape swap.
  // Horizontal positions tuned so the back+front blob pair averages to REF_W/2 (70), same as every
  // other stage's canopy.
  saplingBack: {
    top: 62,
    left: 42,
    width: 44,
    height: 44,
  },
  saplingFront: {
    top: 76,
    left: 57,
    width: 36,
    height: 36,
  },
  saplingHighlight: {
    top: 82,
    left: 65,
    width: 14,
    height: 9,
  },
  saplingBranch: {
    top: 100,
    left: 58,
    width: 16,
    transform: [{ rotate: '14deg' }],
  },
  branch: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8a5a34',
  },
  canopy3Back: {
    top: 26,
    left: 35,
    width: 70,
    height: 70,
  },
  canopy3Left: {
    top: 50,
    left: 12,
    width: 50,
    height: 50,
  },
  canopy3Right: {
    top: 50,
    left: 78,
    width: 50,
    height: 50,
  },
  canopy3Highlight: {
    top: 38,
    left: 55,
    width: 22,
    height: 14,
  },
  branch3Left: {
    top: 76,
    left: 46,
    width: 22,
    transform: [{ rotate: '18deg' }],
  },
  branch3Right: {
    top: 76,
    left: 72,
    width: 22,
    transform: [{ rotate: '-18deg' }],
  },
  canopy4Back: {
    top: 4,
    left: 28,
    width: 84,
    height: 84,
  },
  canopy4Left: {
    top: 30,
    left: 4,
    width: 60,
    height: 60,
  },
  canopy4Right: {
    top: 30,
    left: 76,
    width: 60,
    height: 60,
  },
  canopy4Top: {
    top: 0,
    left: 50,
    width: 40,
    height: 40,
  },
  canopy4Front: {
    top: 42,
    left: 36,
    width: 68,
    height: 68,
  },
  canopy4Highlight: {
    top: 30,
    left: 52,
    width: 26,
    height: 16,
  },
  branch4Left: {
    top: 92,
    left: 42,
    width: 26,
    transform: [{ rotate: '20deg' }],
  },
  branch4Right: {
    top: 92,
    left: 72,
    width: 26,
    transform: [{ rotate: '-20deg' }],
  },
  fruit: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  fruit1: {
    top: 48,
    left: 48,
    backgroundColor: '#ff6b6b',
  },
  fruit2: {
    top: 58,
    left: 82,
    backgroundColor: '#ffd166',
  },
  fruit3: {
    top: 34,
    left: 66,
    backgroundColor: '#ff8fa3',
  },
});
