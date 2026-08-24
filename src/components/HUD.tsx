import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme/colors';
import { GravityDir } from '../types/game';

const GRAVITY_ARROW: Record<GravityDir, string> = {
  down: '↓',
  up: '↑',
  left: '←',
  right: '→',
};

interface Props {
  movesLeft: number;
  techPoints: number;
  gravity: GravityDir;
  pulseHammerCharges: number;
  hammerActive: boolean;
  onHammerPress: () => void;
}

// Sector name and objective progress live on the RubbleReveal panel, so this
// bar carries only the live counters and the power-up.
export default function HUD({
  movesLeft,
  techPoints,
  gravity,
  pulseHammerCharges,
  hammerActive,
  onHammerPress,
}: Props) {
  const low = movesLeft <= 3;

  return (
    <View style={styles.container}>
      <View style={[styles.chip, low && styles.chipDanger]}>
        <Text style={styles.chipLabel}>MOVES</Text>
        <Text style={[styles.chipValue, low && { color: colors.danger }]}>{movesLeft}</Text>
      </View>

      <View style={styles.chip}>
        <Text style={styles.chipLabel}>TECH</Text>
        <Text style={[styles.chipValue, { color: colors.gold }]}>{techPoints}</Text>
      </View>

      <View style={styles.chip}>
        <Text style={styles.chipLabel}>GRAVITY</Text>
        <Text style={[styles.chipValue, { color: colors.accent }]}>{GRAVITY_ARROW[gravity]}</Text>
      </View>

      <Pressable
        testID="pulse-hammer"
        disabled={pulseHammerCharges <= 0}
        onPress={onHammerPress}
        style={[
          styles.hammer,
          hammerActive && styles.hammerActive,
          pulseHammerCharges <= 0 && styles.hammerDisabled,
        ]}
      >
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            d="M13.5 2 L6 13.5 h4.5 L9.5 22 L18 10.5 h-4.5 z"
            fill={hammerActive ? colors.background : colors.accentWarm}
          />
        </Svg>
        <Text style={[styles.hammerCount, hammerActive && { color: colors.background }]}>
          {pulseHammerCharges}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  chip: {
    flex: 1,
    backgroundColor: colors.panel,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 5,
    alignItems: 'center',
  },
  chipDanger: {
    borderColor: colors.danger,
  },
  chipLabel: {
    color: colors.textSecondary,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  chipValue: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 22,
  },
  hammer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.panel,
    borderColor: colors.accentWarm,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  hammerActive: {
    backgroundColor: colors.accentWarm,
  },
  hammerDisabled: {
    opacity: 0.35,
  },
  hammerCount: {
    color: colors.accentWarm,
    fontWeight: '900',
    fontSize: 14,
  },
});
