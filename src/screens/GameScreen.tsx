import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { GRAVITY_SHIFT_INTERVAL } from '../data/sectors';
import { randomRexLine } from '../data/rexLines';
import BoardView from '../components/BoardView';
import HUD from '../components/HUD';
import RexBubble from '../components/RexBubble';
import RexCharacter, { RexState } from '../components/RexCharacter';
import RubbleReveal from '../components/RubbleReveal';
import Confetti from '../components/Confetti';
import { SwipeDir } from '../components/TileView';
import {
  applyGravity,
  clearArea,
  createBoard,
  isAdjacent,
  resolveBoard,
  seedHazards,
  swapCells,
} from '../engine/board';
import { spreadPlasma } from '../engine/hazards';
import { Grid, GravityDir, GRAVITY_ORDER, Position, Sector } from '../types/game';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  sector: Sector;
  onExit: (result: { won: boolean; techPointsEarned: number }) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DIR_OFFSET: Record<SwipeDir, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

export default function GameScreen({ sector, onExit }: Props) {
  const level = sector.level;
  const cellSize = Math.floor(Math.min(SCREEN_WIDTH - 32, 420) / level.cols);

  const [grid, setGrid] = useState<Grid>(() =>
    seedHazards(createBoard(level.rows, level.cols), level.plasmaSeeds, level.iceSeeds, level.debrisSeeds)
  );
  const [selected, setSelected] = useState<Position | null>(null);
  const [movesLeft, setMovesLeft] = useState(level.moveLimit);
  const [movesMade, setMovesMade] = useState(0);
  const [gravity, setGravity] = useState<GravityDir>('down');
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [techPointsEarned, setTechPointsEarned] = useState(0);
  const [rexMessage, setRexMessage] = useState(randomRexLine('greeting'));
  const [rexState, setRexState] = useState<RexState>('trouble');
  const [hammerActive, setHammerActive] = useState(false);
  const [hammerCharges, setHammerCharges] = useState(level.pulseHammerCharges);
  const [busy, setBusy] = useState(false);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);
  const [shake, setShake] = useState<{ positions: Position[]; token: number }>({ positions: [], token: 0 });

  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Rex greets you looking worried about the mess, then settles into idle.
  useEffect(() => {
    const t = setTimeout(() => setRexState('idle'), 1400);
    return () => clearTimeout(t);
  }, []);

  const objectiveKey = useCallback((hazard?: string, kind?: string) => {
    return hazard ? `hazard:${hazard}` : `kind:${kind}`;
  }, []);

  const overallProgress = useMemo(() => {
    if (level.objectives.length === 0) return 0;
    const total = level.objectives.reduce((sum, o) => {
      const key = objectiveKey(o.hazard, o.kind);
      const current = Math.min(progress[key] ?? 0, o.target);
      return sum + current / o.target;
    }, 0);
    return total / level.objectives.length;
  }, [progress, level.objectives, objectiveKey]);

  const objectiveSummary = useMemo(
    () =>
      level.objectives
        .map((o) => {
          const key = objectiveKey(o.hazard, o.kind);
          const current = Math.min(progress[key] ?? 0, o.target);
          const label =
            o.type === 'clearHazard'
              ? o.hazard === 'plasma'
                ? 'Contain plasma'
                : o.hazard === 'ice'
                  ? 'Thaw ice'
                  : 'Clear debris'
              : `Collect ${o.kind}`;
          return `${label} ${current}/${o.target}`;
        })
        .join('   ·   '),
    [level.objectives, progress, objectiveKey]
  );

  const checkObjectives = useCallback(
    (nextProgress: Record<string, number>) => {
      return level.objectives.every((o) => {
        const key = objectiveKey(o.hazard, o.kind);
        return (nextProgress[key] ?? 0) >= o.target;
      });
    },
    [level.objectives, objectiveKey]
  );

  const applyResolution = useCallback(
    (startGrid: Grid, dir: GravityDir) => {
      const result = resolveBoard(startGrid, dir);

      const nextProgress = { ...progressRef.current };
      for (const [kind, count] of Object.entries(result.clearedByKind)) {
        const key = objectiveKey(undefined, kind);
        nextProgress[key] = (nextProgress[key] ?? 0) + (count ?? 0);
      }
      if (result.hazardHits.plasmaCleared > 0) {
        const key = objectiveKey('plasma');
        nextProgress[key] = (nextProgress[key] ?? 0) + result.hazardHits.plasmaCleared;
      }
      if (result.hazardHits.iceCleared > 0) {
        const key = objectiveKey('ice');
        nextProgress[key] = (nextProgress[key] ?? 0) + result.hazardHits.iceCleared;
      }
      if (result.hazardHits.debrisCleared > 0) {
        const key = objectiveKey('debris');
        nextProgress[key] = (nextProgress[key] ?? 0) + result.hazardHits.debrisCleared;
      }
      progressRef.current = nextProgress;
      setProgress(nextProgress);

      if (result.cascades > 0) {
        Haptics.impactAsync(
          result.cascades >= 3 ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light
        ).catch(() => {});
      }

      if (result.cascades >= 3) {
        setRexMessage(randomRexLine('bigCascade'));
      } else if (result.hazardHits.plasmaCleared > 0) {
        setRexMessage(randomRexLine('plasmaCleared'));
      } else if (result.hazardHits.iceCleared > 0) {
        setRexMessage(randomRexLine('iceCleared'));
      } else if (result.hazardHits.debrisCleared > 0) {
        setRexMessage(randomRexLine('debrisCleared'));
      } else if (result.hazardHits.iceHit > 0) {
        setRexMessage(randomRexLine('iceCracked'));
      }

      setTechPointsEarned((prev) => prev + result.cascades * 5);

      return { grid: result.grid, nextProgress };
    },
    [objectiveKey]
  );

  const finishMove = useCallback(
    (settledGrid: Grid, nextProgress: Record<string, number>, newMovesLeft: number) => {
      // Plasma spreads once the board has settled.
      const spreadResult = spreadPlasma(settledGrid);

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setGrid(spreadResult.grid);

      const won = checkObjectives(nextProgress);
      if (won) {
        setGameOver('won');
        setRexState('celebrate');
        setRexMessage(randomRexLine('levelWon'));
        setTechPointsEarned((prev) => prev + level.techPointReward);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBusy(false);
        return;
      }

      if (newMovesLeft <= 0) {
        setGameOver('lost');
        setRexState('defeated');
        setRexMessage(randomRexLine('levelLost'));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setBusy(false);
        return;
      }

      if (newMovesLeft <= 3) {
        setRexState('worried');
        setRexMessage(randomRexLine('lowMoves'));
      } else {
        setRexState('idle');
      }

      setBusy(false);
    },
    [checkObjectives, level.techPointReward]
  );

  // Shared by both tap-to-select and drag-to-swap: try swapping two
  // adjacent cells, committing the move if it produces a match, or
  // bouncing back with a shake if it doesn't.
  const attemptSwap = useCallback(
    (a: Position, b: Position) => {
      if (busy || gameOver) return;
      if (!isAdjacent(a, b)) {
        setSelected(b);
        return;
      }

      const swapped = swapCells(grid, a, b);
      const matchedAfterSwap = resolveBoard(swapped, gravity).cascades > 0;
      setSelected(null);

      if (!matchedAfterSwap) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
        setShake({ positions: [a, b], token: Date.now() });
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        setGrid(swapped);
        setTimeout(() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
          setGrid(grid);
        }, 140);
        return;
      }

      setBusy(true);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setGrid(swapped);

      const newMovesMade = movesMade + 1;
      const newMovesLeft = movesLeft - 1;
      setMovesMade(newMovesMade);
      setMovesLeft(newMovesLeft);

      let nextGravity = gravity;
      if (newMovesMade % GRAVITY_SHIFT_INTERVAL === 0) {
        const idx = GRAVITY_ORDER.indexOf(gravity);
        nextGravity = GRAVITY_ORDER[(idx + 1) % GRAVITY_ORDER.length];
        setGravity(nextGravity);
        setRexMessage(randomRexLine('gravityShift'));
      }

      const { grid: resolvedGrid, nextProgress } = applyResolution(swapped, nextGravity);
      finishMove(resolvedGrid, nextProgress, newMovesLeft);
    },
    [busy, gameOver, grid, gravity, movesLeft, movesMade, applyResolution, finishMove]
  );

  const handleHammerTap = useCallback(
    (tapped: Position) => {
      setHammerActive(false);
      setHammerCharges((c) => c - 1);
      setBusy(true);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      const cleared = clearArea(grid, tapped);
      const settled = applyGravity(cleared.grid, gravity);
      const { grid: resolvedGrid, nextProgress } = applyResolution(settled, gravity);

      const newMovesMade = movesMade + 1;
      const newMovesLeft = movesLeft; // Pulse Hammer doesn't cost a move-limit tick
      setMovesMade(newMovesMade);

      let nextGravity = gravity;
      if (newMovesMade % GRAVITY_SHIFT_INTERVAL === 0) {
        const idx = GRAVITY_ORDER.indexOf(gravity);
        nextGravity = GRAVITY_ORDER[(idx + 1) % GRAVITY_ORDER.length];
        setGravity(nextGravity);
        setRexMessage(randomRexLine('gravityShift'));
      }

      finishMove(resolvedGrid, nextProgress, newMovesLeft);
    },
    [grid, gravity, movesLeft, movesMade, applyResolution, finishMove]
  );

  const handleTilePress = useCallback(
    (row: number, col: number) => {
      if (busy || gameOver) return;
      const tapped: Position = { row, col };

      if (hammerActive) {
        handleHammerTap(tapped);
        return;
      }

      if (!selected) {
        setSelected(tapped);
        return;
      }

      if (selected.row === tapped.row && selected.col === tapped.col) {
        setSelected(null);
        return;
      }

      attemptSwap(selected, tapped);
    },
    [busy, gameOver, hammerActive, selected, attemptSwap, handleHammerTap]
  );

  const handleTileSwipe = useCallback(
    (row: number, col: number, dir: SwipeDir) => {
      if (busy || gameOver) return;
      if (hammerActive) {
        handleHammerTap({ row, col });
        return;
      }
      const { dr, dc } = DIR_OFFSET[dir];
      const target: Position = { row: row + dr, col: col + dc };
      if (target.row < 0 || target.row >= level.rows || target.col < 0 || target.col >= level.cols) {
        return;
      }
      attemptSwap({ row, col }, target);
    },
    [busy, gameOver, hammerActive, level.rows, level.cols, attemptSwap, handleHammerTap]
  );

  const objectivesProgress = useMemo(() => progress, [progress]);

  return (
    <View style={styles.container}>
      <RubbleReveal
        progress={overallProgress}
        rexState={rexState}
        sectorName={sector.name}
        objectiveLabel={objectiveSummary}
      />

      <HUD
        movesLeft={movesLeft}
        techPoints={techPointsEarned}
        gravity={gravity}
        pulseHammerCharges={hammerCharges}
        hammerActive={hammerActive}
        onHammerPress={() => setHammerActive((v) => !v)}
      />

      <View style={styles.boardArea}>
        <BoardView
          grid={grid}
          cellSize={cellSize}
          selected={selected}
          shake={shake}
          onTilePress={handleTilePress}
          onTileSwipe={handleTileSwipe}
        />
      </View>

      <RexBubble message={rexMessage} state={rexState} />

      <View style={styles.spacer} />

      <Confetti active={gameOver === 'won'} />

      {gameOver && (
        <View style={styles.overlay}>
          <View style={styles.overlayCard}>
            <RexCharacter state={gameOver === 'won' ? 'celebrate' : 'defeated'} size={72} />
            <Text style={styles.overlayTitle}>
              {gameOver === 'won' ? 'SECTOR REPAIRED' : 'OUT OF MOVES'}
            </Text>
            <Text style={styles.overlayBody}>
              {gameOver === 'won'
                ? `+${techPointsEarned} Tech Points earned`
                : 'The station will hold. Give it another shot.'}
            </Text>
            <Pressable
              style={styles.overlayButton}
              onPress={() => onExit({ won: gameOver === 'won', techPointsEarned })}
            >
              <Text style={styles.overlayButtonText}>
                {gameOver === 'won' ? 'Continue' : 'Back to Station Map'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <Pressable style={styles.exitButton} onPress={() => onExit({ won: false, techPointsEarned: 0 })}>
        <Text style={styles.exitText}>Abort mission</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boardArea: {
    alignItems: 'center',
    marginTop: 2,
  },
  spacer: {
    flex: 1,
  },
  exitButton: {
    alignSelf: 'center',
    marginBottom: 8,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  exitText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(4,8,16,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayCard: {
    backgroundColor: colors.panel,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    width: '80%',
    alignItems: 'center',
  },
  overlayTitle: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 8,
    letterSpacing: 1,
  },
  overlayBody: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  overlayButton: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  overlayButtonText: {
    color: colors.background,
    fontWeight: '800',
  },
});
