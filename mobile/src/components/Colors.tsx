// Цвет товара: кружок, кнопки выбора и шторка для товаров с несколькими цветами
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { COLORS, colorsOf, keyOf, type Product } from '../data';
import { useShop } from '../store';
import { Btn, Chips, ProductImage, Qty, Sheet, T } from './ui';

// У своего цвета, которого нет в списке, кружка нет: показываем только название
export function Dot({ n, size = 18 }: { n: string; size?: number }) {
  const c = COLORS.find(x => x[0] === n);
  return c ? <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c[1], borderWidth: 1, borderColor: 'rgba(0,0,0,.22)' }} /> : null;
}
export function ColorName({ n }: { n: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 2 }}><Dot n={n} size={14} /><T m size={13} style={{ flexShrink: 1 }}>{n}</T></View>;
}
export function ColorChips({ colors, on = [], note, onPress }: { colors: string[]; on?: string[]; note?: (c: string) => string; onPress: (c: string) => void }) {
  const t = useTheme();
  return (
    <Chips wrap>{colors.map(c => {
      const a = on.includes(c);
      return (
        <Pressable key={c} onPress={() => onPress(c)} accessibilityRole="button" accessibilityState={{ selected: a }} accessibilityLabel={c}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: a ? t.chipOn : t.card, borderRadius: 12, paddingHorizontal: 13, minHeight: 44, borderWidth: 1.5, borderColor: a ? t.chipOn : t.line }}>
          <Dot n={c} /><T m size={15} color={a ? t.chipOnInk : t.ink}>{c}{note ? note(c) : ''}</T>
        </Pressable>
      );
    })}</Chips>
  );
}
export function ColorSheet({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  return (
    <Sheet visible={!!p} onClose={onClose} title="Выберите цвет">
      {p && <T mute size={14}>{p.name}</T>}
      {p && <View>{colorsOf(p).map(c => {
        const k = keyOf(p.id, c);
        return (
          <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: 1, borderColor: t.line }}>
            {(!!p.pics || !!p.imgColor) && <ProductImage p={p} color={c} radius={10} style={{ width: 48 }} />}
            <Dot n={c} size={22} /><T m style={{ flex: 1 }}>{c}</T>
            <Qty small value={s.cart[k] || 0} onChange={n => s.setCart(k, n)} />
          </View>
        );
      })}</View>}
      <Btn title="Готово" onPress={onClose} />
    </Sheet>
  );
}
