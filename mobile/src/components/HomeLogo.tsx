// Логотип с живой лампой, как на сайте: лампа всё время качается и время от времени мигает.
// Картинки те же, что у сайта: icons/hl-text.png (буквы), hl-shade.png (абажур), hl-glow.png (свет).
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, View } from 'react-native';

export function HomeLogo({ h = 52 }: { h?: number }) {
  const w = h * 240 / 161;
  const swing = useRef(new Animated.Value(0)).current; // −1 … 1
  const glow = useRef(new Animated.Value(1)).current;
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (reduce) { swing.setValue(0); glow.setValue(1); return; }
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
  }, [reduce]);
  const rot = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] });
  const dark = glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const abs = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };
  return (
    <View style={{ width: w, height: h }} accessibilityRole="image" accessibilityLabel="UiGo">
      <Image source={require('../../assets/icons/hl-text.png')} style={abs} />
      <Animated.View style={[abs, { transformOrigin: '35% 0%', transform: [{ rotate: rot }] }]}>
        <Image source={require('../../assets/icons/hl-shade.png')} style={abs} />
        <Animated.Image source={require('../../assets/icons/hl-shade.png')} style={[abs, { tintColor: '#3a1a10', opacity: dark }]} />
        <Animated.Image source={require('../../assets/icons/hl-glow.png')} style={[abs, { opacity: glow }]} />
      </Animated.View>
    </View>
  );
}
