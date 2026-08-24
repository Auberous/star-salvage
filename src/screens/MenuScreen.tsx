import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { SECTORS } from '../data/sectors';
import { Sector } from '../types/game';
import RexCharacter from '../components/RexCharacter';

interface Props {
  techPoints: number;
  completedSectorIds: Set<string>;
  onSelectSector: (sector: Sector) => void;
}

export default function MenuScreen({ techPoints, completedSectorIds, onSelectSector }: Props) {
  const nextSector = useMemo(() => {
    return SECTORS.find(
      (s) => techPoints >= s.unlockCost && !completedSectorIds.has(s.id)
    );
  }, [techPoints, completedSectorIds]);

  const allDone = !nextSector;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero: what's broken, right now */}
        <View style={styles.hero}>
          <Text style={styles.stationName}>ORBITAL STATION ECHO-7</Text>

          <View style={styles.heroCard}>
            <RexCharacter state={allDone ? 'celebrate' : 'trouble'} size={96} />
            <Text style={styles.heroHeadline}>
              {allDone ? 'Station fully repaired!' : `${nextSector!.name} needs you!`}
            </Text>
            <Text style={styles.heroBlurb}>
              {allDone ? "Every sector is back online. You're incredible." : nextSector!.blurb}
            </Text>

            {!allDone && (
              <Pressable style={styles.ctaButton} onPress={() => onSelectSector(nextSector!)}>
                <Text style={styles.ctaText}>REPAIR NOW →</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.techBadge}>
            <Text style={styles.techBadgeText}>⚙ {techPoints} Tech Points</Text>
          </View>
        </View>

        {/* Secondary: full station map for revisiting sectors */}
        <Text style={styles.mapLabel}>STATION MAP</Text>
        <View style={styles.list}>
          {SECTORS.map((sector) => {
            const unlocked = techPoints >= sector.unlockCost;
            const completed = completedSectorIds.has(sector.id);
            const isNext = nextSector?.id === sector.id;
            return (
              <Pressable
                key={sector.id}
                disabled={!unlocked}
                onPress={() => onSelectSector(sector)}
                style={[
                  styles.card,
                  !unlocked && styles.cardLocked,
                  isNext && styles.cardHighlight,
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{sector.name}</Text>
                  {completed && <Text style={styles.completedBadge}>✓ REPAIRED</Text>}
                  {isNext && <Text style={styles.nextBadge}>▶ NEXT</Text>}
                </View>
                <Text style={styles.cardBlurb}>{sector.blurb}</Text>
                {!unlocked && (
                  <Text style={styles.lockText}>🔒 Requires {sector.unlockCost} Tech Points</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: 40,
  },
  hero: {
    paddingTop: 56,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  stationName: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 16,
  },
  heroCard: {
    width: '100%',
    backgroundColor: colors.panel,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  heroHeadline: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 14,
    textAlign: 'center',
  },
  heroBlurb: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  ctaButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    shadowColor: colors.accent,
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  ctaText: {
    color: colors.background,
    fontWeight: '900',
    fontSize: 15,
    letterSpacing: 1,
  },
  techBadge: {
    marginTop: 16,
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  techBadgeText: {
    color: colors.gold,
    fontWeight: '700',
    fontSize: 13,
  },
  mapLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 32,
    marginBottom: 10,
    marginLeft: 20,
  },
  list: {
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cardLocked: {
    opacity: 0.5,
  },
  cardHighlight: {
    borderColor: colors.accent,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  completedBadge: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  nextBadge: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  cardBlurb: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
  },
  lockText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 10,
  },
});
