// Заставка UiGo: лампа опускается и качается, свет мигает, луч и буквы проявляются (~3.7 с).
// Та же картинка, что в веб-версии (SVG), анимация — через Animated. Цвета — дизайн v5: красный фон, тёплый свет.
import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F } from '../theme';

const VB = '140 -40 800 820';
const VW = 800, VH = 820, OX = 140, OY = -40;

export function Splash({ onDone, onStart }: { onDone: () => void; onStart?: () => void }) {
  const { width } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const W = Math.min(width * 0.88, 440), H = W * VH / VW, k = W / VW;
  const drop = useRef(new Animated.Value(0)).current;      // 0 → 1: лампа сверху вниз
  const swing = useRef(new Animated.Value(0)).current;     // покачивание
  const light = useRef(new Animated.Value(0)).current;     // свет (мигание)
  const pulse = useRef(new Animated.Value(1)).current;
  const letters = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;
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
    const raf = requestAnimationFrame(() => alive && AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      const step = (v: number, d: number) => Animated.timing(light, { toValue: v, duration: 0, delay: d, useNativeDriver: true });
      // «Уменьшение движения»: лампа не падает и буквы не вылетают, но лампа качается и мигает (просьба владельца)
      if (reduce) {
        drop.setValue(1); light.setValue(1); letters.forEach(l => l.setValue(1));
        Animated.parallel([
          Animated.timing(swing, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.sequence([Animated.delay(1050), step(0, 108), step(0.8, 90), step(0, 72), step(1, 90)]),
        ]).start();
        tm = setTimeout(finish, 2600);
        onStart && onStart();
        return;
      }
      Animated.parallel([
        Animated.timing(drop, { toValue: 1, duration: 900, easing: Easing.bezier(0.2, 0.9, 0.3, 1.15), useNativeDriver: true }),
        Animated.sequence([Animated.delay(850), Animated.timing(swing, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: true })]),
        Animated.sequence([Animated.delay(1050), step(1, 0), step(0, 108), step(0.8, 90), step(0, 72), step(1, 90)]),
        Animated.sequence([Animated.delay(2000), Animated.loop(Animated.sequence([
          Animated.timing(pulse, { toValue: 0.75, duration: 1200, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true })]))]),
        ...letters.map((l, i) => Animated.timing(l, { toValue: 1, duration: 700, delay: 1550 + i * 100, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: true })),
      ]).start();
      tm = setTimeout(finish, 3700);
      onStart && onStart();
    }));
    const safety = setTimeout(finish, 8000);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(tm); clearTimeout(safety); };
  }, [laid]);

  // точка подвеса лампы и центр лампочки в пикселях экрана
  const pivot = { x: (436 - OX) * k, y: (-60 - OY) * k };
  const bulb = { x: (436 - OX) * k, y: (432 - OY) * k };
  const rot = swing.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: ['0deg', '5deg', '-3.5deg', '2deg', '-1deg', '0deg'] });
  const ty = drop.interpolate({ inputRange: [0, 1], outputRange: [-520 * k, 0] });
  const layer = StyleSheet.absoluteFill;
  const LETTERS: [string, number][] = [['U', 188], ['ı', 398], ['G', 486], ['o', 702]];

  return (
    <Animated.View onLayout={() => setLaid(true)} style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: '#E53E2F', alignItems: 'center', justifyContent: 'center', opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
      {/* фон как на сайте: radial-gradient(120% 80% at 50% 40%, #F0584A, #E53E2F 55%, #C42F21) */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="bg" cx="50%" cy="40%" rx="120%" ry="80%" fx="50%" fy="40%">
            <Stop offset="0" stopColor="#F0584A" /><Stop offset="0.55" stopColor="#E53E2F" /><Stop offset="1" stopColor="#C42F21" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bg)" />
      </Svg>
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} accessibilityLabel="Пропустить заставку" />
      <View pointerEvents="none" style={{ width: W, height: H }}>
        {/* луч */}
        <Animated.View style={[layer, { opacity: light, transformOrigin: `${bulb.x}px ${bulb.y}px`, transform: [{ rotate: rot }] }]}>
          <Svg width={W} height={H} viewBox={VB}>
            <Defs>
              <LinearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFF3CF" stopOpacity={0.6} /><Stop offset="0.55" stopColor="#FFE7A3" stopOpacity={0.22} /><Stop offset="1" stopColor="#FFE7A3" stopOpacity={0} />
              </LinearGradient>
              <ClipPath id="cc"><Path d="M406 432 L466 432 L660 760 L212 760 Z" /></ClipPath>
            </Defs>
            <Path d="M406 432 L466 432 L660 760 L212 760 Z" fill="url(#cone)" />
            <G clipPath="url(#cc)" fill="#FFF3CF" opacity={0.8}>
              <Circle cx="400" cy="560" r="3" /><Circle cx="470" cy="610" r="2.2" /><Circle cx="350" cy="660" r="2.6" /><Circle cx="520" cy="690" r="2" /><Circle cx="300" cy="720" r="2.4" />
            </G>
          </Svg>
        </Animated.View>
        {/* буквы UiGo */}
        {LETTERS.map(([ch, x], i) => (
          <Animated.View key={ch} style={[layer, { opacity: letters[i], transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [60 * k, 0] }) }, { scale: letters[i].interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Svg width={W} height={H} viewBox={VB}>
              <SvgText x={x} y={720} fill="#fff" fontSize={292} fontWeight="800" fontFamily={F.logo}>{ch}</SvgText>
            </Svg>
          </Animated.View>
        ))}
        {/* лампа */}
        <Animated.View style={[layer, { transformOrigin: `${pivot.x}px ${pivot.y}px`, transform: [{ translateY: ty }, { rotate: rot }] }]}>
          <Svg width={W} height={H} viewBox={VB} style={layer}>
            <Line x1="436" y1="-60" x2="436" y2="330" stroke="#FFC72C" strokeWidth={12} />
          </Svg>
          <Animated.View style={[layer, { opacity: Animated.multiply(light, pulse) }]}>
            <Svg width={W} height={H} viewBox={VB}>
              <Defs>
                <RadialGradient id="glow"><Stop offset="0" stopColor="#FFE7A3" stopOpacity={0.9} /><Stop offset="0.4" stopColor="#FFC72C" stopOpacity={0.35} /><Stop offset="1" stopColor="#FFC72C" stopOpacity={0} /></RadialGradient>
              </Defs>
              <Circle cx="436" cy="440" r="120" fill="url(#glow)" />
            </Svg>
          </Animated.View>
          <Svg width={W} height={H} viewBox={VB} style={layer}><Circle cx="436" cy="432" r="30" fill="#9E2A1E" /></Svg>
          <Animated.View style={[layer, { opacity: light }]}>
            <Svg width={W} height={H} viewBox={VB}><Circle cx="436" cy="432" r="30" fill="#FFF3CF" /></Svg>
          </Animated.View>
          <Svg width={W} height={H} viewBox={VB} style={layer}><Path d="M352 432 A84 108 0 0 1 520 432 Z" fill="#FFC72C" /></Svg>
        </Animated.View>
      </View>
      <Pressable onPress={finish} style={{ position: 'absolute', right: 16, top: ins.top + 14, padding: 8 }}>
        <Text style={{ color: 'rgba(255,255,255,.65)', fontFamily: F.b, fontSize: 14 }}>Пропустить</Text>
      </Pressable>
    </Animated.View>
  );
}
