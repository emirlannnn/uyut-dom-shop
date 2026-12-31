// Логотип владельца с живой лампой, как на сайте: картинка разрезана на слои (свет, буквы, лампа без света, лампа со светом).
// Лампа всё время качается и время от времени мигает, и при «Уменьшении движения» тоже: так просил владелец.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';

export const GLOW = require('../../assets/logo/glow.png');
export const LETTERS = require('../../assets/logo/letters.png');
export const LAMP = require('../../assets/logo/lamp.png');
export const LAMP_OFF = require('../../assets/logo/lamp-off.png');
export const RATIO = 1.05;

// edge: левый край букв вровень с отступом страницы (слева от букв в картинке есть место под свет)
export function HomeLogo({ h = 92, edge = false }: { h?: number; edge?: boolean }) {
  const w = h * RATIO;
  const swing = useRef(new Animated.Value(0)).current; // −1 … 1
  const glow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const to = (v: number) => Animated.timing(swing, { toValue: v, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const light = (v: number) => Animated.timing(glow, { toValue: v, duration: 60, useNativeDriver: true });
    swing.setValue(-1);
    const sw = Animated.loop(Animated.sequence([to(1), to(-1)]));
    // раз в 7 секунд свет дважды гаснет, лампа при этом темнеет
    const bl = Animated.loop(Animated.sequence([
      Animated.delay(4900), light(0.08), Animated.delay(150), light(1), Animated.delay(380), light(0.08), Animated.delay(280), light(1), Animated.delay(1050),
    ]));
    sw.start(); bl.start();
    return () => { sw.stop(); bl.stop(); };
  }, []);
  const rot = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] });
  const layer = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };
  return (
    <View style={{ width: w, height: h, marginLeft: edge ? -w * 0.036 : 0 }} accessible accessibilityRole="image" accessibilityLabel="UiGo">
      <Animated.Image source={GLOW} fadeDuration={0} style={[layer, { opacity: glow }]} />
      <Image source={LETTERS} fadeDuration={0} style={layer} />
      <Animated.View style={[layer, { transformOrigin: `${w * 0.499}px 0px`, transform: [{ rotate: rot }] }]}>
        <Image source={LAMP_OFF} fadeDuration={0} style={layer} />
        <Animated.Image source={LAMP} fadeDuration={0} style={[layer, { opacity: glow }]} />
      </Animated.View>
    </View>
  );
}
