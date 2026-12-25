// Логотип с живой лампой, как на сайте: лампа всё время качается и время от времени мигает.
// Качается и при «Уменьшении движения» на телефоне: так просил владелец, движение маленькое.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ACC, LOGO_INK } from '../theme';
import { LETTERS } from './logo';

const VB = '-20 -1150 2580 1180', DOME = 'M816-622a160 190 0 0 1 320 0z';

export function HomeLogo({ h = 52 }: { h?: number }) {
  const w = h * 2580 / 1180;
  const swing = useRef(new Animated.Value(0)).current; // −1 … 1
  const glow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const to = (v: number) => Animated.timing(swing, { toValue: v, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const light = (v: number) => Animated.timing(glow, { toValue: v, duration: 60, useNativeDriver: true });
    swing.setValue(-1);
    const sw = Animated.loop(Animated.sequence([to(1), to(-1)]));
    // раз в 7 секунд свет дважды гаснет, абажур при этом темнеет
    const bl = Animated.loop(Animated.sequence([
      Animated.delay(4900), light(0), Animated.delay(150), light(1), Animated.delay(380), light(0), Animated.delay(280), light(1), Animated.delay(1050),
    ]));
    sw.start(); bl.start();
    return () => { sw.stop(); bl.stop(); };
  }, []);
  const rot = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] });
  const dark = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const abs = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };
  const hang = [abs, { transformOrigin: `${w * 996 / 2580}px 0px`, transform: [{ rotate: rot }] }];
  return (
    <View style={{ width: w, height: h }} accessibilityRole="image" accessibilityLabel="UiGo">
      {/* свет — за буквами */}
      <Animated.View style={[hang, { opacity: glow }]}>
        <Svg width={w} height={h} viewBox={VB}>
          <Circle cx={976} cy={-560} r={250} fill={ACC} opacity={0.22} /><Circle cx={976} cy={-580} r={165} fill={ACC} opacity={0.32} />
        </Svg>
      </Animated.View>
      <Svg width={w} height={h} viewBox={VB} style={abs}>
        {LETTERS.map(d => <Path key={d} d={d} fill={LOGO_INK} stroke={LOGO_INK} strokeWidth={14} strokeLinejoin="round" />)}
      </Svg>
      <Animated.View style={hang}>
        <Svg width={w} height={h} viewBox={VB} style={abs}><Path d="M976-1400v620" stroke={LOGO_INK} strokeWidth={32} /></Svg>
        <Animated.View style={[abs, { opacity: glow }]}><Svg width={w} height={h} viewBox={VB}><Circle cx={976} cy={-622} r={54} fill="#fff" /></Svg></Animated.View>
        <Svg width={w} height={h} viewBox={VB} style={abs}><Path d={DOME} fill={ACC} /><Path d="M946-836h60v42h-60z" fill={LOGO_INK} /></Svg>
        <Animated.View style={[abs, { opacity: dark }]}><Svg width={w} height={h} viewBox={VB}><Path d={DOME} fill="#B98A2B" /></Svg></Animated.View>
      </Animated.View>
    </View>
  );
}
