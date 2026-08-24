import React, { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
import { colors } from '../theme/colors';
import { Tile, TileKind } from '../types/game';

// Each kind gets a light/dark pair so tiles read as glossy volumes rather
// than flat swatches.
const KIND_TONE: Record<TileKind, [string, string]> = {
  energy: ['#7FF0FF', '#0E8FB8'],
  repairkit: ['#8CF3B4', '#18A85C'],
  dronecore: ['#D3B4FF', '#7A3FD4'],
  wiring: ['#FFE49A', '#D99512'],
  coolant: ['#C3ECFF', '#3C8FC9'],
  plasmavial: ['#FFA8C8', '#D9376F'],
};

const KIND_ICON: Record<TileKind, React.ReactNode> = {
  energy: <Path d="M13.5 2 L6 13.5 h4.5 L9.5 22 L18 10.5 h-4.5 z" fill="#fff" />,
  repairkit: (
    <Path
      d="M15.6 4.2a5 5 0 0 0-6.3 6.3L4 15.8 8.2 20l5.3-5.3a5 5 0 0 0 6.3-6.3l-2.9 2.9-2.6-.7-.7-2.6z"
      fill="#fff"
    />
  ),
  dronecore: (
    <G>
      <Path d="M12 2.5 L20.5 7.5 v9 L12 21.5 L3.5 16.5 v-9 z" fill="#fff" />
      <Circle cx="12" cy="12" r="3.2" fill="#7A3FD4" />
    </G>
  ),
  wiring: (
    <Path
      d="M3 9 h4.5 l2.5 6 l3-9 l2.5 6 H21"
      stroke="#fff"
      strokeWidth="2.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  coolant: (
    <G stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
      <Path d="M12 3 V21 M4.2 7.5 L19.8 16.5 M19.8 7.5 L4.2 16.5" />
      <Path d="M12 7 L9.4 4.6 M12 7 L14.6 4.6 M12 17 L9.4 19.4 M12 17 L14.6 19.4" strokeWidth="1.9" />
    </G>
  ),
  plasmavial: (
    <Path d="M12 2.5 C12 2.5 4.8 11.5 4.8 15.8 a7.2 7.2 0 0 0 14.4 0 C19.2 11.5 12 2.5 12 2.5 z" fill="#fff" />
  ),
};

export type SwipeDir = 'up' | 'down' | 'left' | 'right';

interface Props {
  tile: Tile;
  size: number;
  row: number;
  col: number;
  selected: boolean;
  shakeToken: number; // increments to trigger a brief "that didn't work" shake
  /** Increments when this tile takes part in a match (or a splash hit on
   * adjacent debris) — triggers a bright flash a beat before it clears, so
   * the link is visible before the board eats it. */
  flashToken: number;
  flashKind: 'match' | 'splash' | null;
  onPress: (row: number, col: number) => void;
  onSwipe: (row: number, col: number, dir: SwipeDir) => void;
}

const SWIPE_THRESHOLD = 12;

function TileView({ tile, size, row, col, selected, shakeToken, flashToken, flashKind, onPress, onSwipe }: Props) {
  const gap = 3;
  const cell = size - gap * 2;

  const pulse = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const spawn = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const flashPop = useRef(new Animated.Value(1)).current;

  // Tiles pop into place instead of appearing instantly.
  useEffect(() => {
    Animated.spring(spawn, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (selected) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.13, duration: 320, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 320, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulse.stopAnimation();
      Animated.spring(pulse, { toValue: 1, friction: 7, useNativeDriver: true }).start();
    }
  }, [selected]);

  useEffect(() => {
    if (!flashToken) return;
    flash.setValue(0);
    flashPop.setValue(1);
    Animated.timing(flash, { toValue: 1, duration: 90, useNativeDriver: true }).start(() => {
      Animated.timing(flash, { toValue: 0, duration: 140, useNativeDriver: true }).start();
    });
    Animated.sequence([
      Animated.timing(flashPop, { toValue: 1.16, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(flashPop, { toValue: 1, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [flashToken]);

  useEffect(() => {
    if (!shakeToken) return;
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 42, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 42, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 42, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 42, useNativeDriver: true }),
    ]).start();
  }, [shakeToken]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderGrant: () => {
        Animated.spring(press, { toValue: 0.88, friction: 6, useNativeDriver: true }).start();
      },
      onPanResponderRelease: (_e, g) => {
        Animated.spring(press, { toValue: 1, friction: 5, useNativeDriver: true }).start();
        const { dx, dy } = g;
        const ax = Math.abs(dx);
        const ay = Math.abs(dy);
        if (ax < SWIPE_THRESHOLD && ay < SWIPE_THRESHOLD) {
          onPress(row, col);
          return;
        }
        if (ax > ay) onSwipe(row, col, dx > 0 ? 'right' : 'left');
        else onSwipe(row, col, dy > 0 ? 'down' : 'up');
      },
      onPanResponderTerminate: () => {
        Animated.spring(press, { toValue: 1, friction: 5, useNativeDriver: true }).start();
      },
    })
  ).current;

  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] });
  const [light, dark] = KIND_TONE[tile.kind];
  const gid = `t${tile.id}`;
  const iced = tile.hazard?.type === 'ice';
  const plasma = tile.hazard?.type === 'plasma';
  const debris = tile.hazard?.type === 'debris';

  return (
    <View style={[styles.cell, { width: size, height: size, top: row * size, left: col * size }]}>
      <Animated.View
        testID={`tile-${row}-${col}`}
        {...panResponder.panHandlers}
        style={{
          width: cell,
          height: cell,
          transform: [
            { scale: Animated.multiply(Animated.multiply(Animated.multiply(pulse, press), spawn), flashPop) },
            { rotate },
          ],
        }}
      >
        <Svg width={cell} height={cell} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`${gid}f`} x1="0" y1="0" x2="0.2" y2="1">
              <Stop offset="0" stopColor={light} />
              <Stop offset="1" stopColor={dark} />
            </LinearGradient>
            <LinearGradient id={`${gid}g`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* drop shadow slab under the tile face */}
          <Rect x="6" y="10" width="88" height="86" rx="22" fill="#000" opacity={0.32} />
          {/* body */}
          <Rect x="5" y="5" width="90" height="88" rx="22" fill={`url(#${gid}f)`} />
          {/* gloss */}
          <Rect x="13" y="11" width="74" height="38" rx="17" fill={`url(#${gid}g)`} />
          {/* rim */}
          <Rect
            x="5"
            y="5"
            width="90"
            height="88"
            rx="22"
            fill="none"
            stroke={selected ? colors.accent : '#000'}
            strokeOpacity={selected ? 1 : 0.28}
            strokeWidth={selected ? 6 : 3}
          />

          <G x={22} y={21} scale={2.3}>
            {KIND_ICON[tile.kind]}
          </G>

          {iced && (
            <G>
              <Rect x="5" y="5" width="90" height="88" rx="22" fill="#CDEEFF" opacity={0.42} />
              {/* faceted frost so thickness is readable at a glance */}
              <Path
                d={
                  tile.hazard!.hp >= 2
                    ? 'M5 34 L30 5 M46 5 L95 52 M5 60 L44 95 M70 95 L95 70 M20 78 L52 44 L78 70'
                    : 'M12 30 L38 8 M62 90 L90 66'
                }
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinecap="round"
                opacity={0.9}
              />
              <Rect
                x="5"
                y="5"
                width="90"
                height="88"
                rx="22"
                fill="none"
                stroke="#EAF8FF"
                strokeWidth="4"
                opacity={0.85}
              />
            </G>
          )}

          {debris && (
            <G>
              <Defs>
                <LinearGradient id={`${gid}d`} x1="0" y1="0" x2="0.4" y2="1">
                  <Stop offset="0" stopColor="#8A755A" />
                  <Stop offset="1" stopColor="#3B3126" />
                </LinearGradient>
              </Defs>
              {/* rubble slab covering the tile; cracks show it is nearly free */}
              <Path
                d="M8 24 L26 8 L52 4 L78 12 L95 32 L92 62 L74 90 L44 96 L16 84 L4 56 Z"
                fill={`url(#${gid}d)`}
                stroke="#16110C"
                strokeWidth="3"
              />
              <Path
                d={
                  tile.hazard!.hp >= 2
                    ? 'M30 16 L40 44 L22 58 M62 12 L58 40 L84 52'
                    : 'M26 20 L48 50 L30 72 M66 22 L60 46 L86 58 M12 52 L34 62'
                }
                stroke="#1C150F"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                opacity={0.8}
              />
              {tile.hazard!.hp < 2 && (
                <Path
                  d="M26 20 L48 50 L30 72 M66 22 L60 46 L86 58"
                  stroke="#E8C98A"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                  opacity={0.9}
                />
              )}
            </G>
          )}

          {plasma && (
            <G>
              <Rect x="5" y="5" width="90" height="88" rx="22" fill={colors.hazardPlasma} opacity={0.42} />
              <Circle cx="78" cy="22" r="15" fill={colors.hazardPlasma} stroke="#fff" strokeWidth="3" />
              <Circle cx="78" cy="22" r="5" fill="#fff" />
            </G>
          )}

          {/* match flash — bright pulse a beat before this tile clears,
              so the link is visible instead of tiles just vanishing */}
          <AnimatedRect
            x="2"
            y="2"
            width="96"
            height="96"
            rx="24"
            fill={flashKind === 'splash' ? colors.accentWarm : '#FFFFFF'}
            opacity={flash}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

export default React.memo(TileView);

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
