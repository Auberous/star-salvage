import React, { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { Tile, TileKind } from '../types/game';

const KIND_COLOR: Record<TileKind, string> = {
  energy: colors.tileEnergy,
  repairkit: colors.tileRepairKit,
  dronecore: colors.tileDroneCore,
  wiring: colors.tileWiring,
  coolant: colors.tileCoolant,
  plasmavial: colors.tilePlasmaVial,
};

const KIND_GLYPH: Record<TileKind, string> = {
  energy: '⚡',
  repairkit: '🛠',
  dronecore: '◈',
  wiring: '⌁',
  coolant: '❄',
  plasmavial: '☣',
};

export type SwipeDir = 'up' | 'down' | 'left' | 'right';

interface Props {
  tile: Tile;
  size: number;
  row: number;
  col: number;
  selected: boolean;
  shakeToken: number; // increments to trigger a brief "that didn't work" shake
  onPress: (row: number, col: number) => void;
  onSwipe: (row: number, col: number, dir: SwipeDir) => void;
}

const SWIPE_THRESHOLD = 14;

function TileView({ tile, size, row, col, selected, shakeToken, onPress, onSwipe }: Props) {
  const inset = 4;
  const cellSize = size - inset * 2;

  const pulse = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (selected) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.1, duration: 380, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 380, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulse.stopAnimation();
      pulse.setValue(1);
    }
  }, [selected]);

  useEffect(() => {
    if (!shakeToken) return;
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  }, [shakeToken]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6,
      onPanResponderGrant: () => {
        Animated.timing(pop, { toValue: 0.9, duration: 80, useNativeDriver: true }).start();
      },
      onPanResponderRelease: (_evt, gesture) => {
        Animated.timing(pop, { toValue: 1, duration: 100, useNativeDriver: true }).start();
        const { dx, dy } = gesture;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        if (absX < SWIPE_THRESHOLD && absY < SWIPE_THRESHOLD) {
          onPress(row, col);
          return;
        }

        if (absX > absY) {
          onSwipe(row, col, dx > 0 ? 'right' : 'left');
        } else {
          onSwipe(row, col, dy > 0 ? 'down' : 'up');
        }
      },
      onPanResponderTerminate: () => {
        Animated.timing(pop, { toValue: 1, duration: 100, useNativeDriver: true }).start();
      },
    })
  ).current;

  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] });

  return (
    <View
      style={[
        styles.cellWrap,
        { width: size, height: size, top: row * size, left: col * size },
      ]}
    >
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.tile,
          {
            width: cellSize,
            height: cellSize,
            backgroundColor: KIND_COLOR[tile.kind],
            borderColor: selected ? colors.accent : 'transparent',
            borderWidth: selected ? 3 : 2,
            shadowColor: selected ? colors.accent : '#000',
            shadowOpacity: selected ? 0.9 : 0.3,
            shadowRadius: selected ? 8 : 3,
            transform: [{ scale: Animated.multiply(pulse, pop) }, { rotate }],
          },
        ]}
      >
        <Text style={styles.glyph}>{KIND_GLYPH[tile.kind]}</Text>
        {tile.hazard?.type === 'plasma' && (
          <View style={[styles.hazardBadge, { backgroundColor: colors.hazardPlasma }]}>
            <Text style={styles.hazardGlyph}>☣</Text>
          </View>
        )}
        {tile.hazard?.type === 'ice' && (
          <View style={styles.iceOverlay}>
            <Text style={styles.hazardGlyph}>{tile.hazard.hp >= 2 ? '❆❆' : '❆'}</Text>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

export default React.memo(TileView);

const styles = StyleSheet.create({
  cellWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  glyph: {
    fontSize: 18,
  },
  hazardBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hazardGlyph: {
    fontSize: 9,
  },
  iceOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(165, 232, 255, 0.55)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
