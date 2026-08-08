import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Spacing } from '@/constants/theme';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';
import type { Challenge } from '@/types/habits';
import { challengeXpReward } from '@/utils/streaks';

// Brighter/more saturated than the previous '#f2b705' — reported as too close to the habit
// badges' own restrained accent, part of making the challenge card read as its own distinct thing
// rather than "just another habit-ish card."
const GOLD = '#FFD60A';
const GOLD_DEEP = '#C9960A';
const RADIUS = 20;
// Same restrained dark base as DailyScoreCard/HabitListGroup — all three top-section cards share
// this recipe now: a near-black charcoal fill, one soft low-opacity accent wash, a razor-thin
// low-opacity accent-colored border.
const CARD_BASE_DARK = '#16161a';

type ChallengeBannerProps = {
  challenge: Challenge;
};

export function ChallengeBanner({ challenge }: ChallengeBannerProps) {
  const theme = useTheme();
  const colorScheme = useResolvedColorScheme();
  const dayNumber = Math.min(challenge.completedDates.length + 1, challenge.targetDays);
  const daysLeft = challenge.targetDays - challenge.completedDates.length;
  const isFinalDay = daysLeft <= 1;
  const contextLine = isFinalDay ? 'Finish today to complete the challenge' : `${daysLeft} days left`;

  // Every active challenge reads as a "premium status widget" — a mostly-dark card with a faint
  // gold wash and a crisp, low-opacity gold border (matching the same recipe as the other two
  // top-section cards) — the final day just gets a visibly stronger version of the same treatment
  // so it still stands out as the moment that matters most.
  const washColors = [isFinalDay ? 'rgba(255, 214, 10, 0.22)' : 'rgba(255, 214, 10, 0.14)', 'rgba(255, 214, 10, 0)'] as const;
  const borderColor = isFinalDay ? 'rgba(255, 214, 10, 0.5)' : 'rgba(255, 214, 10, 0.18)';
  const baseColor = colorScheme === 'dark' ? CARD_BASE_DARK : theme.backgroundElement;

  return (
    <Link href="/challenges" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={`${challenge.name}, day ${dayNumber} of ${challenge.targetDays}`}>
        {({ pressed }) => (
          <View style={[styles.shadowWrap, pressed && styles.pressed]}>
            <View style={[styles.banner, { backgroundColor: baseColor, borderColor }]}>
              <LinearGradient
                pointerEvents="none"
                colors={washColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={styles.headerRow}>
                {/* A gold gradient badge — the same "physical button" language as a habit's own
                    icon badge (see habit-row.tsx's Badge) but in this card's own gold, rather than
                    a bare floating icon — gives the challenge card its own hero element instead of
                    reading as a plain text row with an icon glyph next to it. */}
                <View style={[styles.trophyBadge, { shadowColor: GOLD_DEEP }]}>
                  <LinearGradient colors={[GOLD, GOLD_DEEP]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.trophyBadgeInner}>
                    <View pointerEvents="none" style={styles.trophyHighlight} />
                    <IconSymbol name="trophy.fill" size={17} color="#3a2a00" />
                  </LinearGradient>
                </View>
                <View style={styles.textWrap}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {challenge.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.metaText}>
                    {contextLine}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary" style={styles.metaText}>
                  Day {dayNumber}/{challenge.targetDays}
                </ThemedText>
              </View>
              <View style={styles.footerRow}>
                <View style={styles.dots}>
                  {Array.from({ length: challenge.targetDays }).map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.dot,
                        { backgroundColor: index < challenge.completedDates.length ? GOLD : theme.backgroundSelected },
                      ]}
                    />
                  ))}
                </View>
                <ThemedText type="small" style={[styles.rewardText, styles.metaText]}>
                  +{challengeXpReward(challenge)} XP on completion
                </ThemedText>
              </View>
            </View>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  // Same shadow-vs-overflow:'hidden' split as the other top-section widgets — shadow on this
  // outer wrapper, clipping (for the gradient wash) on the inner `banner` view.
  shadowWrap: {
    borderRadius: RADIUS,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.85,
  },
  // Padding/gap trimmed from Spacing.four/two — part of the general "more compact" pass, and
  // specifically here so the card reads lighter/smaller than a habit row rather than equal to it.
  banner: {
    gap: Spacing.one,
    borderRadius: RADIUS,
    borderWidth: 1,
    padding: Spacing.three,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  trophyBadge: {
    width: 34,
    height: 34,
    borderRadius: 13,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  trophyBadgeInner: {
    flex: 1,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  trophyHighlight: {
    position: 'absolute',
    top: 3,
    left: 5,
    right: 5,
    height: '42%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  textWrap: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  rewardText: {
    color: GOLD,
  },
  // Metadata — kept small and muted so it never competes with the challenge name.
  metaText: {
    fontSize: 13,
  },
});
