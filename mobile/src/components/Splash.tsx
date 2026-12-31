// Заставка UiGo: тот же логотип крупно, как в веб-версии. Лампа опускается, загорается и качается, буквы проявляются (~3.7 с).
import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, LOGO_INK, LOGO_BG } from '../theme';
import { GLOW, LAMP, LAMP_OFF, LETTERS, RATIO } from './HomeLogo';

export function Splash({ onDone, onStart }: { onDone: () => void; onStart?: () => void }) {
  const { width, height } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const W = Math.min(width * 0.76, 380), H = W / RATIO;
  const drop = useRef(new Animated.Value(0)).current;      // 0 → 1: лампа сверху вниз
  const swing = useRef(new Animated.Value(-1)).current;    // −1 … 1
  const light = useRef(new Animated.Value(0)).current;     // свет (мигание)
  const text = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(0)).current;
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    Animated.timing(out, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => onDone());
  };

  const [laid, setLaid] = useState(false);
  // Старт — только когда заставка уже нарисована: прячем системную заставку и через кадр запускаем анимацию.
  useEffect(() => {
    if (!laid) return;
    let tm: any, alive = true;
    SplashScreen.hideAsync().catch(() => {});
    const to = (v: number) => Animated.timing(swing, { toValue: v, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const sw = Animated.loop(Animated.sequence([to(1), to(-1)]));
    const raf = requestAnimationFrame(() => alive && AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (!alive) return;
      const step = (v: number, d: number) => Animated.timing(light, { toValue: v, duration: 0, delay: d, useNativeDriver: true });
      sw.start();
      // «Уменьшение движения»: лампа не падает и буквы не вылетают, но лампа качается и мигает (просьба владельца)
      if (reduce) { drop.setValue(1); text.setValue(1); }
      Animated.parallel([
        Animated.timing(drop, { toValue: 1, duration: 900, easing: Easing.bezier(0.2, 0.9, 0.3, 1.1), useNativeDriver: true }),
        Animated.sequence([Animated.delay(1050), step(1, 0), step(0, 108), step(0.8, 90), step(0, 72), step(1, 90)]),
        Animated.timing(text, { toValue: 1, duration: 700, delay: 1450, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: true }),
      ]).start();
      tm = setTimeout(finish, reduce ? 2600 : 3700);
      onStart && onStart();
    }));
    const safety = setTimeout(finish, 8000);
    return () => { alive = false; sw.stop(); cancelAnimationFrame(raf); clearTimeout(tm); clearTimeout(safety); };
  }, [laid]);

  const rot = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-2.6deg', '2.6deg'] });
  const ty = drop.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] });
  const layer = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };

  return (
    <Animated.View onLayout={() => setLaid(true)} style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: LOGO_BG, alignItems: 'center', justifyContent: 'center', opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} accessibilityLabel="Пропустить заставку" />
      <View pointerEvents="none" style={{ width: W, height: H }}>
        <Animated.Image source={GLOW} fadeDuration={0} style={[layer, { opacity: light }]} />
        <Animated.Image source={LETTERS} fadeDuration={0} style={[layer, { opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]} />
        <Animated.View style={[layer, { transform: [{ translateY: ty }] }]}>
          <Animated.View style={[layer, { transformOrigin: `${W * 0.499}px ${-H * 0.9}px`, transform: [{ rotate: rot }] }]}>
            {/* шнур продолжается выше картинки, до верха экрана */}
            <View style={{ position: 'absolute', left: W * 0.486, top: 1 - height, width: W * 0.026, height, backgroundColor: '#6A3E1E' }} />
            <Image source={LAMP_OFF} fadeDuration={0} style={layer} />
            <Animated.Image source={LAMP} fadeDuration={0} style={[layer, { opacity: light }]} />
          </Animated.View>
        </Animated.View>
      </View>
      <Pressable onPress={finish} style={{ position: 'absolute', right: 16, top: ins.top + 14, padding: 8 }}>
        <Text style={{ color: LOGO_INK, fontFamily: F.m, fontSize: 14 }}>Пропустить</Text>
      </Pressable>
    </Animated.View>
  );
}
