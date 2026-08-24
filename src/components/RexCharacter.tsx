import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { colors } from '../theme/colors';

export type RexState = 'idle' | 'trouble' | 'celebrate' | 'worried' | 'defeated';

const AG = Animated.createAnimatedComponent(G);

// Rex-42, drawn as vector art rather than a placeholder shape. Public API
// (the `state` prop) is designed to stay stable if this is ever swapped for
// a Rive character — see docs/RIVE_SPEC.md.
export default function RexCharacter({ state, size = 88 }: { state: RexState; size?: number }) {
  const bob = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const squash = useRef(new Animated.Value(1)).current;
  const armSwing = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const all = [bob, tilt, squash, armSwing, glow];
    all.forEach((v) => v.stopAnimation());
    tilt.setValue(0);
    armSwing.setValue(0);

    const loops: Animated.CompositeAnimation[] = [];

    if (state === 'idle') {
      bob.setValue(0);
      squash.setValue(1);
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(bob, { toValue: -4, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(bob, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ])
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
            Animated.timing(glow, { toValue: 0.35, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
          ])
        )
      );
    } else if (state === 'trouble') {
      // Frantic struggling — fast shake, arms flailing, panic glow.
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(tilt, { toValue: 1, duration: 70, useNativeDriver: true }),
            Animated.timing(tilt, { toValue: -1, duration: 70, useNativeDriver: true }),
            Animated.timing(tilt, { toValue: 1, duration: 70, useNativeDriver: true }),
            Animated.timing(tilt, { toValue: -0.4, duration: 70, useNativeDriver: true }),
            Animated.timing(tilt, { toValue: 0.4, duration: 70, useNativeDriver: true }),
            Animated.delay(260),
          ])
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(armSwing, { toValue: 1, duration: 150, useNativeDriver: false }),
            Animated.timing(armSwing, { toValue: -1, duration: 150, useNativeDriver: false }),
          ])
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, { toValue: 1, duration: 240, useNativeDriver: false }),
            Animated.timing(glow, { toValue: 0.3, duration: 240, useNativeDriver: false }),
          ])
        )
      );
    } else if (state === 'worried') {
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(tilt, { toValue: 0.5, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(tilt, { toValue: -0.5, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ])
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, { toValue: 0.9, duration: 500, useNativeDriver: false }),
            Animated.timing(glow, { toValue: 0.4, duration: 500, useNativeDriver: false }),
          ])
        )
      );
    } else if (state === 'celebrate') {
      // Squash-and-stretch jump — the satisfying one.
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.parallel([
              Animated.timing(squash, { toValue: 0.82, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(squash, { toValue: 1.14, duration: 200, easing: Easing.out(Easing.back(3)), useNativeDriver: true }),
              Animated.timing(bob, { toValue: -18, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
              Animated.timing(armSwing, { toValue: -1, duration: 200, useNativeDriver: false }),
            ]),
            Animated.parallel([
              Animated.timing(squash, { toValue: 1, duration: 260, easing: Easing.bounce, useNativeDriver: true }),
              Animated.timing(bob, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: true }),
            ]),
            Animated.delay(180),
          ])
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, { toValue: 1, duration: 300, useNativeDriver: false }),
            Animated.timing(glow, { toValue: 0.5, duration: 300, useNativeDriver: false }),
          ])
        )
      );
    } else if (state === 'defeated') {
      Animated.parallel([
        Animated.timing(bob, { toValue: 8, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(squash, { toValue: 0.9, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(tilt, { toValue: 0.55, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.15, duration: 500, useNativeDriver: false }),
      ]).start();
    }

    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [state]);

  const rotate = tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-11deg', '11deg'] });
  // SVG props animate on the JS thread, so these use plain numeric degrees.
  const armRotate = armSwing.interpolate({ inputRange: [-1, 1], outputRange: [-38, 38] });
  const armRotateMirror = armSwing.interpolate({ inputRange: [-1, 1], outputRange: [38, -38] });
  const eyeColor = state === 'trouble' ? colors.hazardPlasma : state === 'celebrate' ? colors.gold : colors.accent;

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        transform: [{ translateY: bob }, { rotate }, { scaleY: squash }, { scaleX: squash.interpolate({ inputRange: [0.8, 1, 1.2], outputRange: [1.12, 1, 0.93] }) }],
      }}
    >
      <Svg viewBox="0 0 100 106" width="100%" height="100%">
        <Defs>
          <LinearGradient id="rexBody" x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.45" stopColor="#DCE7F5" />
            <Stop offset="1" stopColor="#8EA3C0" />
          </LinearGradient>
          <LinearGradient id="rexVisor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#16233A" />
            <Stop offset="1" stopColor="#080D18" />
          </LinearGradient>
          <LinearGradient id="rexTread" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#55637C" />
            <Stop offset="1" stopColor="#2B3446" />
          </LinearGradient>
        </Defs>

        {/* soft ground shadow */}
        <Ellipse cx="50" cy="101" rx="27" ry="4.5" fill="#000" opacity={0.35} />

        {/* antenna */}
        <Path d="M50 17 L50 7" stroke="#8EA3C0" strokeWidth="3" strokeLinecap="round" />
        <Circle cx="50" cy="5" r="4.5" fill={eyeColor} />

        {/* arms — animated swing, anchored at the shoulders */}
        <AG originX={16} originY={57} rotation={armRotate}>
          <Rect x="10" y="55" width="12" height="27" rx="6" fill="url(#rexBody)" stroke="#7C8FAB" strokeWidth="1.5" />
        </AG>
        <AG originX={84} originY={57} rotation={armRotateMirror}>
          <Rect x="78" y="55" width="12" height="27" rx="6" fill="url(#rexBody)" stroke="#7C8FAB" strokeWidth="1.5" />
        </AG>

        {/* tread base */}
        <Rect x="24" y="86" width="52" height="15" rx="7.5" fill="url(#rexTread)" stroke="#1D2534" strokeWidth="1.5" />
        <Circle cx="35" cy="93.5" r="3" fill="#151E2E" />
        <Circle cx="50" cy="93.5" r="3" fill="#151E2E" />
        <Circle cx="65" cy="93.5" r="3" fill="#151E2E" />

        {/* body */}
        <Rect x="21" y="52" width="58" height="38" rx="14" fill="url(#rexBody)" stroke="#7C8FAB" strokeWidth="1.8" />
        {/* chest core light */}
        <AnimatedCircle cx="50" cy="70" r="8" fill={eyeColor} opacity={glow} />
        <Circle cx="50" cy="70" r="8" fill="none" stroke="#7C8FAB" strokeWidth="1.5" />
        <Circle cx="50" cy="70" r="3" fill="#FFF" opacity={0.85} />

        {/* head */}
        <Rect x="25" y="16" width="50" height="37" rx="13" fill="url(#rexBody)" stroke="#7C8FAB" strokeWidth="1.8" />
        {/* visor */}
        <Rect x="31" y="23" width="38" height="22" rx="10" fill="url(#rexVisor)" />

        <Eyes state={state} color={eyeColor} />
      </Svg>
    </Animated.View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function Eyes({ state, color }: { state: RexState; color: string }) {
  if (state === 'celebrate') {
    // happy upward arcs
    return (
      <G>
        <Path d="M36 37 Q41 28 46 37" stroke={color} strokeWidth="3.6" fill="none" strokeLinecap="round" />
        <Path d="M54 37 Q59 28 64 37" stroke={color} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      </G>
    );
  }
  if (state === 'defeated') {
    return (
      <G stroke={color} strokeWidth="3.2" strokeLinecap="round" opacity={0.75}>
        <Path d="M37 30 L45 39 M45 30 L37 39" />
        <Path d="M55 30 L63 39 M63 30 L55 39" />
      </G>
    );
  }
  if (state === 'trouble') {
    // wide panicked eyes + angled worry brows
    return (
      <G>
        <Circle cx="41" cy="35" r="6.4" fill={color} />
        <Circle cx="59" cy="35" r="6.4" fill={color} />
        <Circle cx="42.6" cy="33" r="2.2" fill="#FFF" />
        <Circle cx="60.6" cy="33" r="2.2" fill="#FFF" />
        {/* inner ends raised — distressed, not angry */}
        <Path d="M34 29.5 L46 25.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        <Path d="M66 29.5 L54 25.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      </G>
    );
  }
  if (state === 'worried') {
    return (
      <G>
        <Ellipse cx="41" cy="36" rx="5" ry="5.6" fill={color} />
        <Ellipse cx="59" cy="36" rx="5" ry="5.6" fill={color} />
        <Circle cx="42.4" cy="34.2" r="1.8" fill="#FFF" />
        <Circle cx="60.4" cy="34.2" r="1.8" fill="#FFF" />
        <Path d="M35 30.5 L46 27.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <Path d="M65 30.5 L54 27.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </G>
    );
  }
  // idle
  return (
    <G>
      <Ellipse cx="41" cy="34.5" rx="5.4" ry="6" fill={color} />
      <Ellipse cx="59" cy="34.5" rx="5.4" ry="6" fill={color} />
      <Circle cx="42.8" cy="32.4" r="2" fill="#FFF" />
      <Circle cx="60.8" cy="32.4" r="2" fill="#FFF" />
    </G>
  );
}
