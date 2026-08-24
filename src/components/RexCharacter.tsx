import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export type RexState = 'idle' | 'trouble' | 'celebrate' | 'worried' | 'defeated';

// Placeholder mascot built with RN's Animated API. Public API (the `state`
// prop) is designed to stay stable when this is swapped for a real Rive
// character — see docs/RIVE_SPEC.md.
export default function RexCharacter({ state, size = 88 }: { state: RexState; size?: number }) {
  const bob = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    bob.stopAnimation();
    shake.stopAnimation();
    scale.stopAnimation();
    spin.stopAnimation();
    bob.setValue(0);
    shake.setValue(0);
    scale.setValue(1);
    spin.setValue(0);

    if (state === 'idle') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: -6, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      ).start();
    } else if (state === 'trouble') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(shake, { toValue: 1, duration: 80, useNativeDriver: true }),
          Animated.timing(shake, { toValue: -1, duration: 80, useNativeDriver: true }),
          Animated.timing(shake, { toValue: 1, duration: 80, useNativeDriver: true }),
          Animated.timing(shake, { toValue: 0, duration: 80, useNativeDriver: true }),
          Animated.delay(500),
        ])
      ).start();
    } else if (state === 'worried') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(shake, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.timing(shake, { toValue: -1, duration: 250, useNativeDriver: true }),
        ])
      ).start();
    } else if (state === 'celebrate') {
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scale, { toValue: 1.2, duration: 250, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(spin, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          ]),
          Animated.timing(scale, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.delay(200),
        ])
      ).start();
    } else if (state === 'defeated') {
      Animated.timing(bob, { toValue: 10, duration: 400, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      Animated.timing(scale, { toValue: 0.92, duration: 400, useNativeDriver: true }).start();
    }
  }, [state]);

  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] });
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glowColor =
    state === 'trouble' ? colors.hazardPlasma : state === 'celebrate' ? colors.gold : colors.accent;

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          transform: [
            { translateY: bob },
            { rotate: state === 'celebrate' ? spinDeg : rotate },
            { scale },
          ],
        },
      ]}
    >
      <View style={[styles.body, { width: size, height: size, borderColor: glowColor, shadowColor: glowColor }]}>
        <Text style={[styles.face, { fontSize: size * 0.4 }]}>{faceForState(state)}</Text>
      </View>
      {state === 'trouble' && <Text style={styles.sparkLeft}>✦</Text>}
      {state === 'trouble' && <Text style={styles.sparkRight}>✦</Text>}
    </Animated.View>
  );
}

function faceForState(state: RexState): string {
  switch (state) {
    case 'idle':
      return '◕‿◕';
    case 'trouble':
      return '◉_◉!';
    case 'celebrate':
      return '★‿★';
    case 'worried':
      return '◔_◔';
    case 'defeated':
      return '×_×';
  }
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    borderRadius: 999,
    borderWidth: 3,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 8,
  },
  face: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  sparkLeft: {
    position: 'absolute',
    left: -6,
    top: 8,
    color: colors.hazardPlasma,
    fontSize: 16,
  },
  sparkRight: {
    position: 'absolute',
    right: -6,
    bottom: 8,
    color: colors.hazardPlasma,
    fontSize: 16,
  },
});
