import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import RexCharacter, { RexState } from './RexCharacter';

interface ChunkLayout {
  style: { top: number; left: number; width: number; height: number; rotate: string };
  driftX: number;
  driftY: number;
  driftRotate: number;
}

// Debris chunks arranged to visually bury Rex-42 at the start of a level.
// Each one flies away as objective progress crosses its threshold — this is
// the "rocks collapsing to reveal the King" beat from Royal Match.
const CHUNKS: ChunkLayout[] = [
  { style: { top: 4, left: 10, width: 46, height: 34, rotate: '-8deg' }, driftX: -70, driftY: -60, driftRotate: -50 },
  { style: { top: 0, left: 66, width: 50, height: 30, rotate: '6deg' }, driftX: 80, driftY: -70, driftRotate: 60 },
  { style: { top: 40, left: 0, width: 34, height: 60, rotate: '3deg' }, driftX: -90, driftY: 20, driftRotate: -40 },
  { style: { top: 36, left: 100, width: 36, height: 58, rotate: '-4deg' }, driftX: 90, driftY: 10, driftRotate: 45 },
  { style: { top: 70, left: 40, width: 60, height: 30, rotate: '2deg' }, driftX: 20, driftY: 90, driftRotate: 30 },
];

export default function RubbleReveal({ progress, rexState }: { progress: number; rexState: RexState }) {
  const anims = useRef(CHUNKS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    CHUNKS.forEach((_, i) => {
      const threshold = (i + 1) / CHUNKS.length;
      if (progress >= threshold) {
        Animated.timing(anims[i], {
          toValue: 1,
          duration: 500,
          delay: i * 70,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }
    });
  }, [progress]);

  return (
    <View style={styles.container}>
      <View style={styles.rexWrap}>
        <RexCharacter state={rexState} size={72} />
      </View>

      {CHUNKS.map((chunk, i) => {
        const anim = anims[i];
        const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, chunk.driftX] });
        const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, chunk.driftY] });
        const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${chunk.driftRotate}deg`] });
        const opacity = anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] });
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.chunk,
              {
                top: chunk.style.top,
                left: chunk.style.left,
                width: chunk.style.width,
                height: chunk.style.height,
                opacity,
                transform: [
                  { translateX },
                  { translateY },
                  { rotate: chunk.style.rotate },
                  { rotate },
                ],
              },
            ]}
          />
        );
      })}

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.min(100, Math.round(progress * 100))}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 150,
    marginHorizontal: 16,
    marginBottom: 6,
    borderRadius: 18,
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.panelBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rexWrap: {
    marginTop: -6,
  },
  chunk: {
    position: 'absolute',
    backgroundColor: '#3A4459',
    borderWidth: 2,
    borderColor: colors.accentWarm,
    borderRadius: 6,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    right: 20,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.panel,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
});
