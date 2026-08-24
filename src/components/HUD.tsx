import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { GravityDir, Objective } from '../types/game';

const GRAVITY_ARROW: Record<GravityDir, string> = {
  down: '↓',
  up: '↑',
  left: '←',
  right: '→',
};

function objectiveLabel(o: Objective): string {
  if (o.type === 'clearHazard') {
    return o.hazard === 'plasma' ? 'Plasma leaks' : 'Coolant ice';
  }
  return o.kind ?? 'items';
}

interface Props {
  sectorName: string;
  movesLeft: number;
  techPoints: number;
  gravity: GravityDir;
  objectives: Objective[];
  progress: Record<string, number>;
  pulseHammerCharges: number;
  hammerActive: boolean;
  onHammerPress: () => void;
}

export default function HUD({
  sectorName,
  movesLeft,
  techPoints,
  gravity,
  objectives,
  progress,
  pulseHammerCharges,
  hammerActive,
  onHammerPress,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.sectorName}>{sectorName}</Text>
        <View style={styles.gravityBadge}>
          <Text style={styles.gravityText}>{GRAVITY_ARROW[gravity]} gravity</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>MOVES</Text>
          <Text style={styles.statValue}>{movesLeft}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>TECH PTS</Text>
          <Text style={[styles.statValue, { color: colors.gold }]}>{techPoints}</Text>
        </View>
      </View>

      <View style={styles.objectivesRow}>
        {objectives.map((o, i) => {
          const key = o.type === 'clearHazard' ? `hazard:${o.hazard}` : `kind:${o.kind}`;
          const current = Math.min(progress[key] ?? 0, o.target);
          return (
            <View key={i} style={styles.objectivePill}>
              <Text style={styles.objectiveText}>
                {objectiveLabel(o)} {current}/{o.target}
              </Text>
            </View>
          );
        })}
      </View>

      <Pressable
        disabled={pulseHammerCharges <= 0}
        onPress={onHammerPress}
        style={[
          styles.hammerButton,
          hammerActive && styles.hammerButtonActive,
          pulseHammerCharges <= 0 && styles.hammerButtonDisabled,
        ]}
      >
        <Text style={styles.hammerText}>
          Pulse Hammer ({pulseHammerCharges}) {hammerActive ? '— tap a tile' : ''}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectorName: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  gravityBadge: {
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  gravityText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  stat: {
    marginRight: 24,
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    letterSpacing: 1,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  objectivesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  objectivePill: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  objectiveText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  hammerButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  hammerButtonActive: {
    borderColor: colors.accentWarm,
    backgroundColor: '#2A2113',
  },
  hammerButtonDisabled: {
    opacity: 0.4,
  },
  hammerText: {
    color: colors.accentWarm,
    fontSize: 12,
    fontWeight: '700',
  },
});
