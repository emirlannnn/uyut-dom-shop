// Фото на странице товара: листаются пальцем, под ними миниатюры. При выборе цвета открывается фото этого цвета.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { GUT, useTheme } from '../theme';
import type { Product } from '../data';
import { usePics, useShop } from '../store';
import { Photo, ProductImage, T } from './ui';

export function Gallery({ p, color }: { p: Product; color: string }) {
  const s = useShop();
  const t = useTheme();
  usePics(p, true);
  const a = s.photosOf(p), n = a.length;
  const [w, setW] = useState(0), [sel, setSel] = useState(0);
  const big = useRef<ScrollViewInstance>(null), small = useRef<ScrollViewInstance>(null);
  const i = Math.min(sel, Math.max(0, n - 1));
  const go = (x: number) => { setSel(x); big.current?.scrollTo({ x: x * w, animated: false }); };
  // выбран цвет или догрузились фото: показываем фото этого цвета, без него — главное
  const byColor = color ? Math.max(0, a.findIndex(x => x.c === color)) : 0;
  useEffect(() => { if (w) go(byColor); }, [color, n, w]);
  useEffect(() => { small.current?.scrollTo({ x: Math.max(0, i * 72 - w / 2 + 52), animated: true }); }, [i, w]);
  if (n < 2) return <View style={{ marginHorizontal: GUT, borderRadius: 18, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}><ProductImage p={p} style={{ width: '100%', aspectRatio: 1.12, maxHeight: 440, padding: 12, backgroundColor: '#fff' }} /></View>;
  const h = Math.min(w / 1.12, 440);
  return (
    <View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: GUT, borderRadius: 18, overflow: 'hidden' }}>
      <ScrollView ref={big} onContentSizeChange={() => big.current?.scrollTo({ x: i * w, animated: false })} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} style={{ height: h }}
        onScroll={e => { if (w) setSel(Math.max(0, Math.min(n - 1, Math.round(e.nativeEvent.contentOffset.x / w)))); }}>
        {a.map((x, k) => (
          <View key={k} style={{ width: w, height: h, padding: 12 }} accessible accessibilityRole="image" accessibilityLabel={`${p.name}, фото ${k + 1}${x.c ? ', ' + x.c : ''}`}><Photo uri={x.img} /></View>
        ))}
      </ScrollView>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 1, borderColor: t.line, borderRadius: 18 }]} />
      </View>
      {!!a[i].c && <View pointerEvents="none" style={{ position: 'absolute', right: GUT + 12, top: h - 40, backgroundColor: t.bg, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 }}><T m size={13}>{a[i].c}</T></View>}
      <ScrollView ref={small} horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ paddingHorizontal: GUT, gap: 8 }}>
        {a.map((x, k) => (
          <Pressable key={k} onPress={() => go(k)} accessibilityRole="button" accessibilityLabel={`Фото ${k + 1}${x.c ? ', ' + x.c : ''}`} accessibilityState={{ selected: k === i }}
            style={{ width: 64, height: 64, borderRadius: 14, padding: 2, borderWidth: 2, borderColor: k === i ? t.ink : 'transparent' }}>
            <View style={{ flex: 1, borderRadius: 14, overflow: 'hidden' }}><Photo uri={x.img} /></View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
