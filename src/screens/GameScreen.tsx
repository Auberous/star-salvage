import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { GRAVITY_SHIFT_INTERVAL, LOAD_PER_DEBRIS_CLEARED } from '../data/sectors';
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
  dropSurgeDebris,
  isAdjacent,
  resolveBoardSteps,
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

const FLASH_DURATION = 190;
const FALL_DURATION = 230;
const DANGER_FRACTION = 0.72;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GameOverReason = 'won' | 'crushed' | 'outOfMoves' | null;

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
  const [load, setLoad] = useState(level.startLoad);
  const [techPointsEarned, setTechPointsEarned] = useState(0);
  const [rexMessage, setRexMessage] = useState(randomRexLine('trapped'));
  const [rexState, setRexState] = useState<RexState>('trouble');
  const [hammerActive, setHammerActive] = useState(false);
  const [hammerCharges, setHammerCharges] = useState(level.pulseHammerCharges);
  const [busy, setBusy] = useState(false);
  const [gameOver, setGameOver] = useState<GameOverReason>(null);
  const [shake, setShake] = useState<{ positions: Position[]; token: number }>({ positions: [], token: 0 });
  const [flash, setFlash] = useState<{ matched: Position[]; splashed: Position[]; token: number }>({
    matched: [],
    splashed: [],
    token: 0,
  });

  // Rex greets you straining under the pile, then settles into idle.
  useEffect(() => {
    const t = setTimeout(() => setRexState('idle'), 1400);
    return () => clearTimeout(t);
  }, []);

  const capacityFraction = load / level.capacity;
  const danger = capacityFraction >= DANGER_FRACTION;
  const freedProgress = Math.min(1, Math.max(0, 1 - load / level.startLoad));
  const loadLabel = `${Math.max(0, Math.round(load))} / ${level.capacity} LOAD`;

  // Runs one full move: the swap/hammer clear, every cascade it triggers
  // (flashing the match, then the fall), plasma spread, and finally the
  // ceiling's drip + any surge — all values are passed in explicitly so nothing
  // here depends on stale state read after an await.
  const runMove = useCallback(
    async (opts: {
      swappedGrid: Grid;
      dir: GravityDir;
      movesMadeStart: number;
      movesLeftStart: number;
      loadStart: number;
      costsMove: boolean;
    }) => {
      const { swappedGrid, dir, movesMadeStart, movesLeftStart, loadStart, costsMove } = opts;

      setBusy(true);
      setSelected(null);

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setGrid(swappedGrid);
      await sleep(110);

      let currentGrid = swappedGrid;
      let currentLoad = loadStart;
      let cascades = 0;
      let debrisClearedTotal = 0;
      let plasmaClearedTotal = 0;
      let iceClearedTotal = 0;
      let iceHitTotal = 0;

      const steps = resolveBoardSteps(swappedGrid, dir);
      for (const step of steps) {
        cascades++;

        if (step.matchedPositions.length > 0 || step.splashedPositions.length > 0) {
          setFlash({
            matched: step.matchedPositions,
            splashed: step.splashedPositions,
            token: Date.now() + cascades,
          });
          await sleep(FLASH_DURATION);
        }

        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setGrid(step.grid);
        setFlash({ matched: [], splashed: [], token: 0 });

        const stepDebris = step.hazardHits.debrisCleared;
        if (stepDebris > 0) {
          currentLoad = Math.max(0, currentLoad - stepDebris * LOAD_PER_DEBRIS_CLEARED);
          setLoad(currentLoad);
          debrisClearedTotal += stepDebris;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        plasmaClearedTotal += step.hazardHits.plasmaCleared;
        iceClearedTotal += step.hazardHits.iceCleared;
        iceHitTotal += step.hazardHits.iceHit;

        currentGrid = step.grid;
        await sleep(FALL_DURATION);
      }

      // Plasma spreads once the board has settled.
      const spreadResult = spreadPlasma(currentGrid);
      if (spreadResult.spread > 0) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setGrid(spreadResult.grid);
      currentGrid = spreadResult.grid;

      // The ceiling doesn't care whether that was a swap or a power-up — it
      // keeps shedding weight on a fixed cadence.
      const newMovesMade = movesMadeStart + 1;
      currentLoad = currentLoad + level.dripPerMove;

      let surged = false;
      let nextGravity = dir;
      if (newMovesMade % GRAVITY_SHIFT_INTERVAL === 0) {
        const idx = GRAVITY_ORDER.indexOf(dir);
        nextGravity = GRAVITY_ORDER[(idx + 1) % GRAVITY_ORDER.length];
        setGravity(nextGravity);
      }

      if (newMovesMade % level.surgeEvery === 0) {
        surged = true;
        currentLoad += level.surgeAmount;
        const dropped = dropSurgeDebris(currentGrid, level.surgeDebris);
        currentGrid = dropped;
        await sleep(120);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        setGrid(currentGrid);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }

      setLoad(currentLoad);
      setMovesMade(newMovesMade);
      const newMovesLeft = costsMove ? movesLeftStart - 1 : movesLeftStart;
      if (costsMove) setMovesLeft(newMovesLeft);
      setTechPointsEarned((prev) => prev + cascades * 5 + debrisClearedTotal * 2);

      // Resolve the level outcome.
      if (currentLoad <= 0) {
        setGameOver('won');
        setRexState('celebrate');
        setRexMessage(randomRexLine('freed'));
        setTechPointsEarned((prev) => prev + level.techPointReward);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBusy(false);
        return;
      }

      if (currentLoad >= level.capacity) {
        setGameOver('crushed');
        setRexState('defeated');
        setRexMessage(randomRexLine('crushed'));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setBusy(false);
        return;
      }

      if (newMovesLeft <= 0) {
        setGameOver('outOfMoves');
        setRexState('defeated');
        setRexMessage(randomRexLine('outOfMoves'));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setBusy(false);
        return;
      }

      // Not over — pick the most relevant thing for Rex to say, and set his
      // mood from how close the pile is to crushing him.
      const fraction = currentLoad / level.capacity;
      if (fraction >= 0.85) setRexState('trouble');
      else if (fraction >= 0.55) setRexState('worried');
      else setRexState('idle');

      if (surged) {
        setRexMessage(randomRexLine('surgeWarning'));
      } else if (newMovesMade % GRAVITY_SHIFT_INTERVAL === 0) {
        setRexMessage(randomRexLine('gravityShift'));
      } else if (cascades >= 3) {
        setRexMessage(randomRexLine('bigCascade'));
      } else if (debrisClearedTotal > 0) {
        setRexMessage(randomRexLine('debrisCleared'));
      } else if (plasmaClearedTotal > 0) {
        setRexMessage(randomRexLine('plasmaCleared'));
      } else if (iceClearedTotal > 0) {
        setRexMessage(randomRexLine('iceCleared'));
      } else if (iceHitTotal > 0) {
        setRexMessage(randomRexLine('iceCracked'));
      } else if (fraction >= 0.6) {
        setRexMessage(randomRexLine('danger'));
      } else if (newMovesLeft <= 3) {
        setRexMessage(randomRexLine('lowMoves'));
      }

      setBusy(false);
    },
    [level]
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
      const matchedAfterSwap = resolveBoardSteps(swapped, gravity).length > 0;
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

      runMove({
        swappedGrid: swapped,
        dir: gravity,
        movesMadeStart: movesMade,
        movesLeftStart: movesLeft,
        loadStart: load,
        costsMove: true,
      });
    },
    [busy, gameOver, grid, gravity, movesLeft, movesMade, load, runMove]
  );

  // DEV-ONLY: lets scratch/shoot.js drive a swap directly, bypassing the
  // web PanResponder/click-simulation gap. Harmless no-op on native.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as any).__debugSwap = (a: Position, b: Position) => attemptSwap(a, b);
    (window as any).__debugFindMatch = () => {
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols - 1; c++) {
          const a = { row: r, col: c };
          const b = { row: r, col: c + 1 };
          const swapped = swapCells(grid, a, b);
          if (resolveBoardSteps(swapped, gravity).length > 0) return { a, b };
        }
      }
      return null;
    };
  }, [attemptSwap, grid, gravity, level.rows, level.cols]);

  const handleHammerTap = useCallback(
    (tapped: Position) => {
      setHammerActive(false);
      setHammerCharges((c) => c - 1);

      const cleared = clearArea(grid, tapped);
      const settled = applyGravity(cleared.grid, gravity);

      runMove({
        swappedGrid: settled,
        dir: gravity,
        movesMadeStart: movesMade,
        movesLeftStart: movesLeft,
        loadStart: load,
        costsMove: false, // Pulse Hammer doesn't cost a move-limit tick
      });
    },
    [grid, gravity, movesLeft, movesMade, load, runMove]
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

  const overlayCopy = useMemo(() => {
    switch (gameOver) {
      case 'won':
        return { title: 'REX IS FREE', body: `+${techPointsEarned} Tech Points earned`, button: 'Continue' };
      case 'crushed':
        return {
          title: 'PILE WON THIS ROUND',
          body: 'The load got too heavy. Give it another shot.',
          button: 'Back to Station Map',
        };
      case 'outOfMoves':
        return {
          title: 'OUT OF MOVES',
          body: 'Still pinned — but the station will hold. Try again?',
          button: 'Back to Station Map',
        };
      default:
        return null;
    }
  }, [gameOver, techPointsEarned]);

  return (
    <View style={styles.container}>
      <RubbleReveal
        progress={freedProgress}
        rexState={rexState}
        sectorName={sector.name}
        loadLabel={loadLabel}
        danger={danger && !gameOver}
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
          flash={flash}
          onTilePress={handleTilePress}
          onTileSwipe={handleTileSwipe}
        />
      </View>

      <RexBubble message={rexMessage} state={rexState} />

      <View style={styles.spacer} />

      <Confetti active={gameOver === 'won'} />

      {gameOver && overlayCopy && (
        <View style={styles.overlay}>
          <View style={styles.overlayCard}>
            <RexCharacter state={gameOver === 'won' ? 'celebrate' : 'defeated'} size={72} />
            <Text style={styles.overlayTitle}>{overlayCopy.title}</Text>
            <Text style={styles.overlayBody}>{overlayCopy.body}</Text>
            <Pressable
              style={styles.overlayButton}
              onPress={() => onExit({ won: gameOver === 'won', techPointsEarned })}
            >
              <Text style={styles.overlayButtonText}>{overlayCopy.button}</Text>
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
