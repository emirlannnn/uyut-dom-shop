// «Новинки» на главной: карусель, листается сама раз в 5 секунд. Кольцо на кнопке показывает, сколько осталось до смены.
// Стоит, пока экран закрыт, пальцем держат товар или прокрутку выключили; при «Уменьшении движения» по умолчанию выключена.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ACC, INK, useTheme } from '../theme';
import type { Product } from '../data';
import { useShop } from '../store';
import { Glyph, Icon, imgSource, Photo, T, type ScrollRef } from './ui';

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
  const i = Math.min(at, n - 1), paused = stop ?? reduced, run = many && w > 0 && !paused && !touching && focused && awake;

  const go = (d: number) => {
    const to = (i + d + n) % n;
    rail.current?.scrollTo({ x: to * w, animated: !reduced && Math.abs(to - i) === 1 });
    setTick(x => x + 1);
  };
  const next = useRef(go);
  useEffect(() => { next.current = go; });
  useEffect(() => { const sub = AppState.addEventListener('change', x => setAwake(x === 'active')); return () => sub.remove(); }, []);
  // повернули экран или товаров стало меньше: возвращаем карточку на место
  useEffect(() => { if (w) rail.current?.scrollTo({ x: i * w, animated: false }); }, [w, n]);
  useEffect(() => {
    ring.setValue(0);
    if (!run) return;
    // кольцо и есть таймер: дошло до конца — следующий товар
    const a = Animated.timing(ring, { toValue: 1, duration: DELAY, easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => { if (finished) next.current(1); });
    return () => a.stop();
  }, [run, i, tick, ring]);

  const inset = Math.max(16, Math.min(36, width * 0.048)), tight = width <= 370;
  const nb = { width: tight ? 38 : 44, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel="Новинки" style={{ backgroundColor: t.btn, borderRadius: 18, overflow: 'hidden' }}>
      {w > 0 && <ScrollView ref={rail} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
        onScroll={e => setAt(Math.max(0, Math.min(n - 1, Math.round(e.nativeEvent.contentOffset.x / w))))}
        onTouchStart={() => setTouching(true)} onTouchEnd={() => setTouching(false)} onTouchCancel={() => setTouching(false)} onScrollBeginDrag={() => setTouching(true)} onScrollEndDrag={() => setTouching(false)}>
        {items.map((p, k) => {
          const src = imgSource(p), hid = k !== i;
          return (
            <Pressable key={p.id} onPress={() => nav.navigate('Product', { id: p.id })} accessibilityRole="button" accessibilityLabel={`${p.name}, ${s.money(s.retail(p))}`}
              accessibilityElementsHidden={hid} importantForAccessibility={hid ? 'no-hide-descendants' : 'auto'}
              style={{ width: w, minHeight: many ? 194 : 158, paddingTop: 50, paddingBottom: many ? 62 : 24, paddingLeft: inset, justifyContent: 'center' }}>
              <View style={{ width: '54%', gap: 7 }}>
                <T h size={Math.max(19, Math.min(32, width * 0.054))} numberOfLines={2} style={{ lineHeight: Math.round(Math.max(19, Math.min(32, width * 0.054)) * 1.15) }}>{p.name}</T>
                <T b size={Math.max(16, Math.min(24, width * 0.045))}>{s.money(s.retail(p))}</T>
              </View>
              <View style={{ position: 'absolute', right: w * 0.03, width: w * (tight ? 0.36 : 0.39), top: '7%', bottom: '7%', borderRadius: 14, overflow: 'hidden', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                {src ? <Photo uri={src.uri} /> : <Glyph cat={p.cat} size={w * 0.28} />}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>}
      <Pressable onPress={onAll} accessibilityRole="button" accessibilityLabel="Все новинки" style={{ position: 'absolute', top: 5, left: inset, minHeight: 44, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: INK, borderRadius: 20, paddingVertical: 5, paddingLeft: 12, paddingRight: 8 }}><T b size={13} color="#fff">Новинки</T><Icon n="chev" size={15} sw={2} color="#fff" /></View>
      </Pressable>
      {many && <View style={{ position: 'absolute', left: tight ? 10 : inset, bottom: 11, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8DF', borderRadius: 24 }}>
        <Pressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel="Предыдущая новинка" style={nb}><Icon n="back" size={20} sw={2.25} /></Pressable>
        <T mute size={13} style={{ minWidth: 36, textAlign: 'center' }} accessibilityLabel={`${i + 1} из ${n}`}><T xb size={16}>{i + 1}</T> / {n}</T>
        <Pressable onPress={() => go(1)} accessibilityRole="button" accessibilityLabel="Следующая новинка" style={nb}><Icon n="chev" size={20} sw={2.25} /></Pressable>
        <Pressable onPress={() => setStop(!paused)} accessibilityRole="button" accessibilityLabel={paused ? 'Включить прокрутку' : 'Остановить прокрутку'} style={nb}>
          <Svg width={36} height={36} viewBox="0 0 36 36">
            <Circle cx={18} cy={18} r={18} fill={INK} />
            <Ring cx={18} cy={18} r={15} fill="none" stroke={ACC} strokeWidth={2} strokeLinecap="round" strokeDasharray={[LEN, LEN]} opacity={run ? 1 : 0}
              strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [LEN, 0] })} transform="rotate(-90 18 18)" />
            <Path d={paused ? 'M14 11.5v13L25 18Z' : 'M13 12h3.5v12H13zM19.5 12H23v12h-3.5z'} fill="#fff" />
          </Svg>
        </Pressable>
      </View>}
    </View>
  );
}
