// Заставка UiGo: лампа опускается и качается, свет мигает, луч и буквы проявляются (~3.7 с).
// Та же картинка, что в веб-версии (SVG), анимация — через Animated. Цвета — дизайн v8: мягкий жёлтый фон, белый свет, как у карточки промокода в «Акциях».
import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, F, LOGO_INK, LOGO_BG } from '../theme';
import { LETTERS } from './logo';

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
  const pivot = { x: (454 - OX) * k, y: (-60 - OY) * k };
  const bulb = { x: (454 - OX) * k, y: (432 - OY) * k };
  const rot = swing.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: ['0deg', '5deg', '-3.5deg', '2deg', '-1deg', '0deg'] });
  const ty = drop.interpolate({ inputRange: [0, 1], outputRange: [-520 * k, 0] });
  const layer = StyleSheet.absoluteFill;


  return (
    <Animated.View onLayout={() => setLaid(true)} style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: LOGO_BG, alignItems: 'center', justifyContent: 'center', opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} accessibilityLabel="Пропустить заставку" />
      <View pointerEvents="none" style={{ width: W, height: H }}>
        {/* луч */}
        <Animated.View style={[layer, { opacity: light, transformOrigin: `${bulb.x}px ${bulb.y}px`, transform: [{ rotate: rot }] }]}>
          <Svg width={W} height={H} viewBox={VB}>
            <Defs>
              <LinearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#fff" stopOpacity={0.95} /><Stop offset="1" stopColor="#fff" stopOpacity={0} />
              </LinearGradient>
              <ClipPath id="cc"><Path d="M376 432H532L700 780H208Z" /></ClipPath>
            </Defs>
            <Path d="M376 432H532L700 780H208Z" fill="url(#cone)" />
            <G clipPath="url(#cc)" fill={ACC} opacity={0.8}>
              <Circle cx="400" cy="560" r="3" /><Circle cx="470" cy="610" r="2.2" /><Circle cx="350" cy="660" r="2.6" /><Circle cx="520" cy="690" r="2" /><Circle cx="300" cy="720" r="2.4" />
            </G>
          </Svg>
        </Animated.View>
        {/* буквы UiGo */}
        {LETTERS.map((d, i) => (
          <Animated.View key={d} style={[layer, { opacity: letters[i], transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [60 * k, 0] }) }, { scale: letters[i].interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
            <Svg width={W} height={H} viewBox={VB}>
              <G transform="translate(170 720) scale(0.291)"><Path d={d} fill={LOGO_INK} /></G>
            </Svg>
          </Animated.View>
        ))}
        {/* лампа */}
        <Animated.View style={[layer, { transformOrigin: `${pivot.x}px ${pivot.y}px`, transform: [{ translateY: ty }, { rotate: rot }] }]}>
          {/* шнур обычной полосой: он тянется выше рисунка, до верха экрана, а Svg обрезал бы его */}
          <View style={{ position: 'absolute', left: pivot.x - 3 * k, top: -1000, width: 6 * k, height: 1000 + (310 - OY) * k, backgroundColor: LOGO_INK }} />
          <Animated.View style={[layer, { opacity: Animated.multiply(light, pulse) }]}>
            <Svg width={W} height={H} viewBox={VB}>
              <Defs>
                <RadialGradient id="glow"><Stop offset="0" stopColor="#fff" stopOpacity={0.9} /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></RadialGradient>
              </Defs>
              <Circle cx="454" cy="440" r="120" fill="url(#glow)" />
            </Svg>
          </Animated.View>
          <Svg width={W} height={H} viewBox={VB} style={layer}><Circle cx="454" cy="432" r="27" fill="#B98A2B" /></Svg>
          <Animated.View style={[layer, { opacity: light }]}>
            <Svg width={W} height={H} viewBox={VB}><Circle cx="454" cy="432" r="27" fill="#fff" /></Svg>
          </Animated.View>
          <Svg width={W} height={H} viewBox={VB} style={layer}><Path d="M362 433a92 112 0 0 1 184 0z" fill={ACC} /><Path d="M438 306h32v22h-32z" fill={LOGO_INK} /></Svg>
        </Animated.View>
      </View>
      <Pressable onPress={finish} style={{ position: 'absolute', right: 16, top: ins.top + 14, padding: 8 }}>
        <Text style={{ color: LOGO_INK, fontFamily: F.m, fontSize: 14 }}>Пропустить</Text>
      </Pressable>
    </Animated.View>
  );
}
