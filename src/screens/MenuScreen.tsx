import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { SECTORS } from '../data/sectors';
import { Sector } from '../types/game';

interface Props {
  techPoints: number;
  completedSectorIds: Set<string>;
  onSelectSector: (sector: Sector) => void;
}

export default function MenuScreen({ techPoints, completedSectorIds, onSelectSector }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>ORBITAL STATION ECHO-7</Text>
        <Text style={styles.subtitle}>Station Repair Map</Text>
        <View style={styles.techBadge}>
          <Text style={styles.techBadgeText}>⚙ {techPoints} Tech Points</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {SECTORS.map((sector) => {
          const unlocked = techPoints >= sector.unlockCost;
          const completed = completedSectorIds.has(sector.id);
          return (
            <Pressable
              key={sector.id}
              disabled={!unlocked}
              onPress={() => onSelectSector(sector)}
              style={[styles.card, !unlocked && styles.cardLocked]}
            >
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{sector.name}</Text>
                {completed && <Text style={styles.completedBadge}>✓ REPAIRED</Text>}
              </View>
              <Text style={styles.cardBlurb}>{sector.blurb}</Text>
              {!unlocked && (
                <Text style={styles.lockText}>
                  🔒 Requires {sector.unlockCost} Tech Points
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
  },
  title: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  techBadge: {
    marginTop: 12,
    backgroundColor: colors.panel,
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
  list: {
    paddingHorizontal: 16,
    paddingBottom: 40,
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
