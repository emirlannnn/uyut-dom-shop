// Отзывы (оценка 1–5 звёзд) и история покупок — как на сайте
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ACC, INK, NAVY, useTheme } from '../theme';
import { cardKey, colorsOf, plural, type Product, type Review } from '../data';
import { useShop } from '../store';
import { Btn, card, Empty, Field, Hr, Icon, Lbl, Pill, ProductImage, Screen, Bar, Sheet, T } from '../components/ui';
import { ColorSheet } from '../components/Colors';

const GOLD = '#F5B52E', GREY = '#E3D9C6';
const RSTX = ['Нажмите на звезду', 'Очень плохо', 'Плохо', 'Нормально', 'Хорошо', 'Отлично!'];

export function Stars({ v, size = 16 }: { v: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }} accessibilityLabel={`Оценка ${v.toFixed(1)} из 5`}>
      {[1, 2, 3, 4, 5].map(i => <T key={i} size={size} color={v >= i - 0.5 ? GOLD : GREY} style={{ lineHeight: size + 2 }}>★</T>)}
    </View>
  );
}

// Маленькая строка рейтинга для карточки товара в каталоге
export function RatingLine({ pid }: { pid: string }) {
  const s = useShop();
  const x = s.rstat(pid);
  if (!x.n) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <T size={13} color={GOLD}>★</T><T xb size={12}>{x.r.toFixed(1)}</T><T mute size={12}>({x.n})</T>
    </View>
  );
}

// Шторка «Оцените товар»
export function ReviewSheet({ pid, onClose }: { pid: string | null; onClose: () => void }) {
  const s = useShop();
  const p = pid ? s.P(pid) : undefined;
  const m = pid ? s.myRev(pid) : null;
  const [stars, setStars] = useState(0), [text, setText] = useState(''), [busy, setBusy] = useState(false), [for_, setFor] = useState<string | null>(null);
  if (pid !== for_) { setFor(pid); setStars(m ? m.stars : 0); setText(m ? m.text : ''); }
  return (
    <Sheet visible={!!p} onClose={onClose} title={m ? 'Ваш отзыв' : 'Оцените товар'}>
      {p && <>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <ProductImage p={p} radius={14} style={{ width: 64 }} /><T b size={14} style={{ flex: 1 }}>{p.name}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} accessibilityRole="radiogroup">
          {[1, 2, 3, 4, 5].map(i => (
            <Pressable key={i} onPress={() => setStars(i)} accessibilityLabel={`${i} из 5`} hitSlop={4} style={({ pressed }) => ({ transform: [{ scale: pressed ? 1.2 : 1 }] })}>
              <T size={42} color={stars >= i ? GOLD : GREY} style={{ lineHeight: 48 }}>★</T>
            </Pressable>
          ))}
        </View>
        <T mute style={{ textAlign: 'center', marginTop: -6 }}>{RSTX[stars]}</T>
        <Field label="Отзыв — необязательно" multiline maxLength={1000} value={text} onChangeText={setText} placeholder="Что понравилось, что нет? Это поможет другим покупателям" />
        <Btn title={m ? 'Сохранить' : 'Отправить отзыв'} loading={busy} onPress={async () => {
          if (!stars) { s.toast('Поставьте оценку от 1 до 5 звёзд'); return; }
          setBusy(true); const ok = await s.saveReview(p.id, stars, text); setBusy(false); if (ok) onClose();
        }} />
        <Btn kind="ghost" title="Отмена" onPress={onClose} />
      </>}
    </Sheet>
  );
}

function ReviewItem({ r, mine }: { r: Review; mine: boolean }) {
  const s = useShop();
  const t = useTheme();
  const [sure, setSure] = useState(false);
  return (
    <View style={{ gap: 6, paddingVertical: 14, borderBottomWidth: 1, borderColor: t.line }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}><T xb color={ACC}>{(r.name || '?')[0]}</T></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><T b>{r.name || 'Покупатель'}</T>{mine && <Pill>ваш отзыв</Pill>}</View>
          <T mute size={12}>{new Date(r.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })} · купил(а) в UiGo</T>
        </View>
      </View>
      <Stars v={r.stars} size={14} />
      {!!r.text && <T size={15} style={{ lineHeight: 21 }}>{r.text}</T>}
      {(s.owner || mine) && (
        <Pressable onPress={() => { if (!sure) { setSure(true); return; } s.deleteReview(r.id); }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderColor: t.ink, borderRadius: 999, paddingHorizontal: 12, minHeight: 34 }}>
          <Icon n="trash" size={16} /><T b size={13}>{sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить'}</T>
        </Pressable>
      )}
    </View>
  );
}

// Блок «Отзывы» на странице товара
export function ReviewsBlock({ p }: { p: Product }) {
  const s = useShop();
  const t = useTheme();
  const [all, setAll] = useState(false), [open, setOpen] = useState<string | null>(null);
  const x = s.rstat(p.id), a = s.revsOf(p.id), mine = s.myRev(p.id), cust = !!s.session && s.session.role === 'user', ok = cust && !!s.boughtIn(p.id);
  return (
    <View>
      <Hr />
      <Lbl style={{ marginTop: 0 }}>{`Отзывы${x.n ? ` · ${x.n}` : ''}`}</Lbl>
      {x.n ? (
        <View style={[card(t), { flexDirection: 'row', gap: 18, alignItems: 'center', padding: 16, marginBottom: 12 }]}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <T xb size={34} style={{ lineHeight: 38 }}>{x.r.toFixed(1)}</T><Stars v={x.r} /><T mute size={12}>{x.n} {plural(x.n, 'оценка', 'оценки', 'оценок')}</T>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            {[5, 4, 3, 2, 1].map(i => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T mute size={12} style={{ width: 10 }}>{i}</T>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: t.tile, overflow: 'hidden' }}><View style={{ width: `${Math.round(x.c[i - 1] / x.n * 100)}%`, height: '100%', backgroundColor: GOLD }} /></View>
                <T mute size={12} style={{ width: 20 }}>{x.c[i - 1]}</T>
              </View>
            ))}
          </View>
        </View>
      ) : <T mute style={{ marginBottom: 10 }}>Отзывов пока нет.</T>}
      {!s.owner && (mine
        ? <Btn kind="ghost" icon="edit" title="Изменить мой отзыв" onPress={() => setOpen(p.id)} />
        : ok ? <Btn title="Оценить товар" onPress={() => setOpen(p.id)} />
        : <View style={{ backgroundColor: t.tile, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}><T size={14}>{cust ? 'Оценить товар можно после того, как заказ с ним будет доставлен.' : 'Отзывы оставляют покупатели после доставки заказа.'}</T></View>)}
      {(all ? a : a.slice(0, 3)).map(r => <ReviewItem key={r.id} r={r} mine={!!mine && r.id === mine.id} />)}
      {a.length > 3 && !all && <Btn kind="ghost" style={{ marginTop: 12 }} title={`Показать все ${a.length} ${plural(a.length, 'отзыв', 'отзыва', 'отзывов')}`} onPress={() => setAll(true)} />}
      <ReviewSheet pid={open} onClose={() => setOpen(null)} />
    </View>
  );
}

// Кнопки «Оценить» для товаров доставленного заказа
export function RateButtons({ pids, onRate }: { pids: { pid: string; name: string }[]; onRate: (pid: string) => void }) {
  const s = useShop();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      {pids.filter(i => s.P(i.pid)).map(i => {
        const rv = s.myRev(i.pid);
        return <SmallBtn key={i.pid} hl={!rv} title={`${rv ? 'Ваша оценка ' + rv.stars : 'Оценить'}: ${i.name.length > 22 ? i.name.slice(0, 22) + '…' : i.name}`} onPress={() => onRate(i.pid)} />;
      })}
    </View>
  );
}

export function SmallBtn({ title, onPress, hl, icon, disabled }: { title: string; onPress: () => void; hl?: boolean; icon?: string; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: hl ? ACC : t.line, backgroundColor: hl ? ACC : t.card, borderRadius: 10, paddingHorizontal: 12, minHeight: 40, opacity: disabled ? 0.5 : 1 }}>
      {icon && <Icon n={icon} size={16} color={icon === 'wa' ? undefined : INK} />}<T b size={13} color={INK}>{title}</T>
    </Pressable>
  );
}

// Экран «История покупок»: товары из доставленных заказов
export function History({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  const [buy, setBuy] = useState<Product | null>(null);
  if (!s.session || s.owner) return (
    <Screen><Bar title="История покупок" /><Empty icon="orders" title="Войдите, чтобы видеть покупки">
      <Btn title="Войти" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Tabs', { screen: 'Me' })} />
    </Empty></Screen>
  );
  const done = s.orders.filter(o => o.status === 'done').sort((a, b) => b.date - a.date);
  const m: Record<string, { pid: string; name: string; qty: number; times: number; last: number }> = {};
  done.forEach(o => (o.items || []).forEach(i => {
    const x = m[i.pid] || (m[i.pid] = { pid: i.pid, name: i.name, qty: 0, times: 0, last: o.date });
    x.qty += i.qty; x.times++;
  }));
  const a = Object.values(m).sort((x, y) => y.last - x.last), spent = done.reduce((x, o) => x + o.total, 0);
  return (
    <Screen>
      <Bar title="История покупок" />
      {!a.length ? (
        <Empty icon="orders" title="Покупок пока нет" text="Здесь появятся товары из доставленных заказов. Их можно будет купить снова в одно касание и оценить.">
          <Btn title="За покупками" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Tabs', { screen: 'Home' })} />
        </Empty>
      ) : <>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {([[String(done.length), plural(done.length, 'заказ', 'заказа', 'заказов')], [String(a.length), plural(a.length, 'товар', 'товара', 'товаров')], [s.money(spent), 'потрачено']] as const).map(([b, l]) => (
            <View key={l} style={{ flex: 1, backgroundColor: t.tile, borderRadius: 16, padding: 12, alignItems: 'center', gap: 2 }}><T xb size={16} numberOfLines={1}>{b}</T><T mute size={12}>{l}</T></View>
          ))}
        </View>
        {a.map(x => {
          const p = s.P(x.pid), rv = s.myRev(x.pid);
          return (
            <View key={x.pid} style={[card(t), { flexDirection: 'row', gap: 12, padding: 12, marginBottom: 12 }]}>
              {p ? <Pressable onPress={() => navigation.navigate('Product', { id: p.id })}><ProductImage p={p} radius={16} style={{ width: 88 }} /></Pressable> : <View style={{ width: 88, height: 88, borderRadius: 16, backgroundColor: t.tile }} />}
              <View style={{ flex: 1, gap: 4 }}>
                <T b size={14} onPress={p ? () => navigation.navigate('Product', { id: p.id }) : undefined}>{x.name}</T>
                <T mute size={12}>Последний раз {new Date(x.last).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · всего {x.qty} шт{x.times > 1 ? ` · ${x.times} ${plural(x.times, 'раз', 'раза', 'раз')}` : ''}</T>
                {p ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <SmallBtn icon="cart" disabled={p.stock <= 0} title={p.stock > 0 ? 'Купить снова' : 'Нет в наличии'} onPress={() => { if (colorsOf(p).length > 1) { setBuy(p); return; } const k = cardKey(p); if (s.setCart(k, (s.cart[k] || 0) + 1)) s.toast('Добавлено в корзину'); }} />
                    <SmallBtn hl={!rv} title={rv ? `Ваша оценка ${rv.stars}` : 'Оценить'} onPress={() => setOpen(p.id)} />
                  </View>
                ) : <T mute size={12}>Товара больше нет в магазине</T>}
              </View>
            </View>
          );
        })}
      </>}
      <ReviewSheet pid={open} onClose={() => setOpen(null)} />
      <ColorSheet p={buy} onClose={() => setBuy(null)} />
    </Screen>
  );
}
