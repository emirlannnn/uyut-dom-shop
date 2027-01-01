// «Новинки» на главной: карусель, листается сама раз в 5 секунд. Кольцо на кнопке показывает, сколько осталось до смены.
// Стоит, пока экран закрыт, пальцем держат товар или прокрутку выключили; при «Уменьшении движения» по умолчанию выключена.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ACC, GOLD, GUT, HOT, INK, TEAL, useTheme } from '../theme';
import type { Product } from '../data';
import { useShop } from '../store';
import { Glyph, Grad, Icon, imgSource, Photo, T, type ScrollRef } from './ui';

const DELAY = 5000, LEN = 2 * Math.PI * 15;
const Ring = Animated.createAnimatedComponent(Circle);

export function useReducedMotion() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setOn).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}

export function Arrivals({ items, onAll }: { items: Product[]; onAll: () => void }) {
  const s = useShop(), nav = useNavigation<any>(), t = useTheme(), { width } = useWindowDimensions();
  const focused = useIsFocused(), reduced = useReducedMotion();
  const n = items.length, many = n > 1;
  const [w, setW] = useState(0), [at, setAt] = useState(0), [tick, setTick] = useState(0);
  const [stop, setStop] = useState<boolean | null>(null), [touching, setTouching] = useState(false), [awake, setAwake] = useState(true);
  const rail = useRef<ScrollRef>(null), ring = useRef(new Animated.Value(0)).current;
  const sw = (w - GUT * 2) * (many ? 0.95 : 1), step = sw + 10; // справа виден край следующего слайда
  const i = Math.min(at, n - 1), paused = stop ?? reduced, run = many && w > 0 && !paused && !touching && focused && awake;

  const go = (d: number) => {
    const to = (i + d + n) % n;
    rail.current?.scrollTo({ x: to * step, animated: !reduced && Math.abs(to - i) === 1 });
    setTick(x => x + 1);
  };
  const next = useRef(go);
  useEffect(() => { next.current = go; });
  useEffect(() => { const sub = AppState.addEventListener('change', x => setAwake(x === 'active')); return () => sub.remove(); }, []);
  // повернули экран или товаров стало меньше: возвращаем карточку на место
  useEffect(() => { if (w) rail.current?.scrollTo({ x: i * step, animated: false }); }, [w, n]);
  useEffect(() => {
    ring.setValue(0);
    if (!run) return;
    // кольцо и есть таймер: дошло до конца — следующий товар
    const a = Animated.timing(ring, { toValue: 1, duration: DELAY, easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => { if (finished) next.current(1); });
    return () => a.stop();
  }, [run, i, tick, ring]);

  const size = Math.max(20, Math.min(32, width * 0.058)), pic = Math.min(172, sw * 0.39);
  const nb = { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel="Новинки" style={{ marginHorizontal: -GUT, marginBottom: -12 }}>
      {w > 0 && <ScrollView ref={rail} horizontal snapToInterval={step} decelerationRate="fast" disableIntervalMomentum showsHorizontalScrollIndicator={false} scrollEventThrottle={32} contentContainerStyle={{ gap: 10, paddingHorizontal: GUT }}
        onScroll={e => setAt(Math.max(0, Math.min(n - 1, Math.round(e.nativeEvent.contentOffset.x / step))))}
        onTouchStart={() => setTouching(true)} onTouchEnd={() => setTouching(false)} onTouchCancel={() => setTouching(false)} onScrollBeginDrag={() => setTouching(true)} onScrollEndDrag={() => setTouching(false)}>
        {items.map((p, k) => {
          const src = imgSource(p), hid = k !== i, fg = k % 3 === 2 ? INK : '#fff';
          return (
            <Pressable key={p.id} onPress={() => nav.navigate('Product', { id: p.id })} accessibilityRole="button" accessibilityLabel={`${p.name}, ${s.money(s.retail(p))}`}
              accessibilityElementsHidden={hid} importantForAccessibility={hid ? 'no-hide-descendants' : 'auto'}
              style={{ width: sw, minHeight: 204, padding: 18, borderRadius: 28, overflow: 'hidden' }}>
              <Grad c={[HOT, TEAL, GOLD][k % 3]} />
              <View style={{ width: '53%', flexGrow: 1, alignItems: 'flex-start' }}>
                <T m size={14} color={fg}>Новинка</T>
                <T h size={size} color={fg} numberOfLines={3} style={{ lineHeight: Math.round(size * 1.12), marginTop: 4, marginBottom: 6 }}>{p.name}</T>
                <T xb size={17} color={fg} style={{ marginBottom: 12 }}>{s.money(s.retail(p))}</T>
                <View style={{ marginTop: 'auto', backgroundColor: '#fff', borderRadius: 13, paddingHorizontal: 18, paddingVertical: 10 }}><T xb color={INK}>Смотреть</T></View>
              </View>
              <View style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
                <View style={{ width: pic, height: pic, borderRadius: 22, overflow: 'hidden', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                  {src ? <Photo uri={src.uri} /> : <Glyph cat={p.cat} size={pic * 0.7} />}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: GUT }}>
        <Pressable onPress={onAll} accessibilityRole="button" style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 }}><T m size={14} color="#555148">Все новинки</T><Icon n="chev" size={18} color={t.mute} /></Pressable>
        {many && <>
          {/* программа чтения экрана листает новинки жестом вверх и вниз */}
          <View accessible accessibilityRole="adjustable" accessibilityLabel="Новинка" accessibilityValue={{ text: `${i + 1} из ${n}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => go(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 }}>
            {n > 7 ? <T mute size={14}><T xb size={14}>{i + 1}</T> / {n}</T> : items.map((p, k) => <View key={p.id} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: k === i ? INK : '#CFC8C2' }} />)}
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end', marginRight: -8 }}>
            <Pressable onPress={() => setStop(!paused)} accessibilityRole="button" accessibilityLabel={paused ? 'Включить прокрутку' : 'Остановить прокрутку'} style={nb}>
              <Svg width={34} height={34} viewBox="0 0 36 36">
                <Circle cx={18} cy={18} r={15} fill="none" stroke={t.line} strokeWidth={2.5} />
                <Ring cx={18} cy={18} r={15} fill="none" stroke={ACC} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={[LEN, LEN]} opacity={run ? 1 : 0}
                  strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [LEN, 0] })} transform="rotate(-90 18 18)" />
                <Path d={paused ? 'M14 11.5v13L25 18Z' : 'M13 12h3.5v12H13zM19.5 12H23v12h-3.5z'} fill={INK} />
              </Svg>
            </Pressable>
          </View>
        </>}
      </View>
    </View>
  );
}
