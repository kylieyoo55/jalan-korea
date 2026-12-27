// Interactive Home Header 3D Korean Baby Tiger mascot (waves/bounces when tapped, breathes gently).
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable } from 'react-native';
import { IMG } from '../images';
import { Bit, Floaty } from './CuteTiger';

const ND = Platform.OS !== 'web';
const BITS: Bit[] = [
  { icon: 'sparkles', color: '#FFFBEB', x: 0.05, size: 18, delay: 400, dur: 2900 },
  { icon: 'heart', color: '#E0F2FE', x: 0.94, size: 17, delay: 1400, dur: 2700 },
  { icon: 'star', color: '#FEF08A', x: 0.86, size: 14, delay: 2500, dur: 3100 },
];

const to = (v: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.sin)) =>
  Animated.timing(v, { toValue, duration, easing, useNativeDriver: ND });

export function HomeTiger({ space }: { space: number }) {
  const cap = space >= 560 ? 186 : 156;
  const width = Math.min(space * 0.44, cap);
  const h = width / IMG.tiger_wave.ar;
  const [enter] = useState(() => new Animated.Value(0));
  const [breath] = useState(() => new Animated.Value(0));
  const [tilt] = useState(() => new Animated.Value(0));
  const [jump] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 5, tension: 65, useNativeDriver: ND }).start();
    const idle = [
      Animated.loop(Animated.sequence([to(breath, 1, 1500), to(breath, 0, 1500)])),
      Animated.loop(Animated.sequence([to(tilt, 1, 1750), to(tilt, -1, 1750)])),
    ];
    idle.forEach((a) => a.start());
    return () => { idle.forEach((a) => a.stop()); };
  }, [enter, breath, tilt]);

  const hello = () => {
    jump.setValue(0);
    Animated.sequence([
      to(jump, 1, 180, Easing.out(Easing.quad)),
      Animated.spring(jump, { toValue: 0, friction: 4, tension: 120, useNativeDriver: ND }),
    ]).start();
  };

  return (
    <Pressable onPress={hello} accessibilityRole="image" accessibilityLabel="Korean baby tiger waving hello" style={{ width, height: h }}>
      {BITS.map((b, i) => <Floaty key={i} bit={b} w={width} h={h} />)}
      <Animated.View
        style={{
          width, height: h, transformOrigin: 'bottom',
          transform: [
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [h * 0.55, 0] }) },
            { translateY: jump.interpolate({ inputRange: [0, 1], outputRange: [0, -h * 0.1] }) },
            { rotate: tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-2.5deg', '2.5deg'] }) },
            { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) },
          ],
        }}
      >
        <Image source={IMG.tiger_wave.src} resizeMode="contain" style={{ width, height: h }} />
      </Animated.View>
    </Pressable>
  );
}
