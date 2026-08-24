import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors } from '../theme/colors';
import RexCharacter, { RexState } from './RexCharacter';

// Rock silhouettes are generated per chunk rather than reused from a small
// set, so the heap never reads as a repeating tile pattern.
function rockPath(rand: () => number): string {
  const points = 9 + Math.floor(rand() * 3);
  const pts: string[] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const r = 0.58 + rand() * 0.42;
    const x = 50 + Math.cos(a) * r * 48;
    const y = 50 + Math.sin(a) * r * 46;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

const PANEL_H = 172;

interface Rock {
  key: number;
  x: number;
  y: number;
  scale: number;
  rot: number;
  path: string;
  tone: number; // 0..1 => which gradient
  driftX: number;
  driftY: number;
  driftRot: number;
  threshold: number;
}

// Deterministic pseudo-random so the pile looks hand-placed but is stable
// across re-renders.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildRocks(width: number): Rock[] {
  const rand = rng(20260824);
  const rocks: Omit<Rock, 'threshold' | 'key'>[] = [];
  const rexCx = width / 2;
  const rexCy = PANEL_H * 0.56;

  // Dense overlapping heap. Rows are offset and oversized so chunks pile on
  // top of each other with no background showing through.
  const rows = [
    { y: -22, count: 6, size: 78 },
    { y: 6, count: 7, size: 74 },
    { y: 40, count: 7, size: 76 },
    { y: 74, count: 6, size: 80 },
    { y: 108, count: 7, size: 74 },
    { y: 138, count: 6, size: 70 },
  ];

  // Rex sits in a cleared pocket so he stays readable through the rubble —
  // trapped and framed by debris rather than hidden under it.
  const POCKET_RX = 46;
  const POCKET_RY = 54;
  const pocketCy = rexCy - 6;

  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const slot = width / (row.count - 1);
      const x = i * slot - row.size / 2 + (rand() - 0.5) * slot * 0.5;
      const y = row.y + (rand() - 0.5) * 20;
      const scale = (row.size / 100) * (0.85 + rand() * 0.5);

      const cx = x + (100 * scale) / 2;
      const cy = y + (100 * scale) / 2;
      const nx = (cx - rexCx) / POCKET_RX;
      const ny = (cy - pocketCy) / POCKET_RY;
      if (nx * nx + ny * ny < 1) continue; // inside the pocket — leave it clear

      rocks.push({
        x,
        y,
        scale,
        rot: rand() * 360,
        path: rockPath(rand),
        tone: rand(),
        driftX: 0,
        driftY: 0,
        driftRot: 0,
      });
    }
  }

  // Clear nearest-to-Rex first so he is progressively uncovered, and throw
  // each chunk outward along the vector away from him.
  const withDist = rocks.map((r) => {
    const cx = r.x + (100 * r.scale) / 2;
    const cy = r.y + (100 * r.scale) / 2;
    const dx = cx - rexCx;
    const dy = cy - rexCy;
    return { r, dist: Math.hypot(dx, dy), dx, dy };
  });
  withDist.sort((a, b) => a.dist - b.dist);

  return withDist.map(({ r, dx, dy, dist }, i) => {
    const len = Math.max(dist, 1);
    const push = 210 + Math.random() * 0;
    return {
      ...r,
      key: i,
      driftX: (dx / len) * push + (r.tone - 0.5) * 60,
      driftY: (dy / len) * push - 120, // bias upward so it reads as blasting away
      driftRot: (r.tone - 0.5) * 420,
      threshold: i / withDist.length,
    };
  });
}

interface Props {
  /** 0..1 — how much of Rex's starting load has been cleared. Rises and
   * falls live with every move (drip/surges push it back down). */
  progress: number;
  rexState: RexState;
  sectorName: string;
  loadLabel: string;
  /** True once load is closing in on capacity — pulses the frame red. */
  danger: boolean;
}

export default function RubbleReveal({ progress, rexState, sectorName, loadLabel, danger }: Props) {
  const [width, setWidth] = React.useState(0);
  const rocks = useMemo(() => (width > 0 ? buildRocks(width) : []), [width]);
  const anims = useRef<Animated.Value[]>([]);
  const barAnim = useRef(new Animated.Value(0)).current;
  const dangerAnim = useRef(new Animated.Value(0)).current;
  // Rocks only ever blow away — a surge pushing load back up must not undo
  // an already-played "freed" beat, so thresholds key off the best progress
  // reached so far, not the live value.
  const maxProgressRef = useRef(0);
  maxProgressRef.current = Math.max(maxProgressRef.current, progress);

  if (anims.current.length !== rocks.length) {
    anims.current = rocks.map((_, i) => anims.current[i] ?? new Animated.Value(0));
  }

  useEffect(() => {
    const best = maxProgressRef.current;
    rocks.forEach((rock, i) => {
      const anim = anims.current[i];
      if (!anim) return;
      // @ts-expect-error _value is the pragmatic way to avoid restarting a
      // chunk that has already blasted away.
      const already = anim.__getValue ? anim.__getValue() : 0;
      if (best >= rock.threshold && already < 1) {
        Animated.timing(anim, {
          toValue: 1,
          duration: 620,
          delay: 40,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }
    });
  }, [progress, rocks]);

  useEffect(() => {
    Animated.spring(barAnim, {
      toValue: Math.min(1, Math.max(0, progress)),
      friction: 9,
      tension: 60,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (danger) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(dangerAnim, { toValue: 1, duration: 420, useNativeDriver: false }),
          Animated.timing(dangerAnim, { toValue: 0, duration: 420, useNativeDriver: false }),
        ])
      ).start();
    } else {
      dangerAnim.setValue(0);
    }
  }, [danger]);

  const rexSize = Math.min(112, PANEL_H * 0.72);
  const borderColor = dangerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.panelBorder, colors.danger],
  });

  return (
    <Animated.View
      style={[styles.container, { borderColor }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {/* Rex sits behind the rubble so chunks genuinely occlude him */}
      <View style={styles.rexLayer} pointerEvents="none">
        <RexCharacter state={rexState} size={rexSize} />
      </View>

      {rocks.map((rock, i) => {
        const anim = anims.current[i];
        const w = 100 * rock.scale;
        const h = 100 * rock.scale;
        return (
          <Animated.View
            key={rock.key}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: rock.x,
              top: rock.y,
              width: w,
              height: h,
              opacity: anim.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, rock.driftX] }) },
                { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, rock.driftY] }) },
                {
                  rotate: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [`${rock.rot}deg`, `${rock.rot + rock.driftRot}deg`],
                  }),
                },
              ],
            }}
          >
            <Svg width={w} height={h} viewBox="0 0 100 100">
              <Defs>
                <LinearGradient id={`rk${rock.key}`} x1="0" y1="0" x2="0.4" y2="1">
                  <Stop offset="0" stopColor={rock.tone < 0.4 ? '#7A6650' : rock.tone < 0.75 ? '#626B7F' : '#8E7A5F'} />
                  <Stop offset="1" stopColor={rock.tone < 0.4 ? '#392E23' : rock.tone < 0.75 ? '#2A3140' : '#4A3D2E'} />
                </LinearGradient>
              </Defs>
              <Path d={rock.path} fill={`url(#rk${rock.key})`} stroke="#17130F" strokeWidth={0.8} />
              <Path d={rock.path} fill="none" stroke="#FFFFFF" strokeOpacity={0.16} strokeWidth={0.7} />
            </Svg>
          </Animated.View>
        );
      })}

      {/* framing + load readout */}
      <View style={styles.header} pointerEvents="none">
        <Text style={styles.sector}>{sectorName}</Text>
        <Text style={[styles.objective, danger && { color: colors.danger }]}>{loadLabel}</Text>
      </View>

      <View style={styles.progressTrack} pointerEvents="none">
        <Animated.View
          style={[
            styles.progressFill,
            danger && { backgroundColor: colors.danger },
            { width: barAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
          ]}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: PANEL_H,
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: 20,
    backgroundColor: '#0E1524',
    borderWidth: 1,
    borderColor: colors.panelBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rexLayer: {
    position: 'absolute',
    top: PANEL_H * 0.56 - 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute',
    top: 8,
    left: 12,
  },
  sector: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '900',
    textShadowColor: '#000',
    textShadowRadius: 6,
  },
  objective: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
    textShadowColor: '#000',
    textShadowRadius: 6,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 9,
    left: 14,
    right: 14,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: colors.panelBorder,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
