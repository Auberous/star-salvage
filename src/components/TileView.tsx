import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

interface Props {
  tile: Tile;
  size: number;
  row: number;
  col: number;
  selected: boolean;
  onPress: (row: number, col: number) => void;
}

function TileView({ tile, size, row, col, selected, onPress }: Props) {
  const inset = 4;
  const cellSize = size - inset * 2;

  return (
    <View
      style={[
        styles.cellWrap,
        { width: size, height: size, top: row * size, left: col * size },
      ]}
    >
      <Pressable
        onPress={() => onPress(row, col)}
        style={[
          styles.tile,
          {
            width: cellSize,
            height: cellSize,
            backgroundColor: KIND_COLOR[tile.kind],
            borderColor: selected ? colors.accent : 'transparent',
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
      </Pressable>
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
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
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
