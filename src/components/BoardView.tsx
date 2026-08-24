import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { Grid, Position } from '../types/game';
import TileView, { SwipeDir } from './TileView';

interface FlashState {
  matched: Position[];
  splashed: Position[];
  token: number;
}

interface Props {
  grid: Grid;
  cellSize: number;
  selected: Position | null;
  shake: { positions: Position[]; token: number };
  flash: FlashState;
  onTilePress: (row: number, col: number) => void;
  onTileSwipe: (row: number, col: number, dir: SwipeDir) => void;
}

export default function BoardView({ grid, cellSize, selected, shake, flash, onTilePress, onTileSwipe }: Props) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  return (
    <View
      style={[
        styles.board,
        { width: cols * cellSize, height: rows * cellSize },
      ]}
    >
      {grid.map((rowArr, row) =>
        rowArr.map((tile, col) => {
          if (!tile) return null;
          const isShaking = shake.positions.some((p) => p.row === row && p.col === col);
          const isMatched = flash.matched.some((p) => p.row === row && p.col === col);
          const isSplashed = !isMatched && flash.splashed.some((p) => p.row === row && p.col === col);
          return (
            <TileView
              key={tile.id}
              tile={tile}
              size={cellSize}
              row={row}
              col={col}
              selected={!!selected && selected.row === row && selected.col === col}
              shakeToken={isShaking ? shake.token : 0}
              flashToken={isMatched || isSplashed ? flash.token : 0}
              flashKind={isMatched ? 'match' : isSplashed ? 'splash' : null}
              onPress={onTilePress}
              onSwipe={onTileSwipe}
            />
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    backgroundColor: colors.panel,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.panelBorder,
    alignSelf: 'center',
    overflow: 'hidden',
  },
});
