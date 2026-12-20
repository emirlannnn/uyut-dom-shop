// Рилсы: короткие видео о товарах. Покупатели листают ленту, владелец загружает, меняет и удаляет.
// Те же данные, что на сайте: коллекция reels {title, pid, poster, url | parts}.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { ACC, INK, NAVY, useTheme } from '../theme';
import { abs, type Product, type Reel } from '../data';
import { useShop } from '../store';
import { Btn, Empty, Field, Glyph, Icon, imgSource, T, Sheet } from '../components/ui';

// ---- источник видео: ссылка или файл, собранный из частей в Firestore
const srcCache: Record<string, Promise<string>> = {};
function useReelSource(r: Reel, want: boolean) {
  const s = useShop();
  const [src, setSrc] = useState<string | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!want || src) return;
    let live = true;
    if (r.url) { setSrc(abs(r.url)); return; }
    if (!r.parts) { setErr('Видео не найдено'); return; }
    srcCache[r.id] = srcCache[r.id] || (async () => {
      const f = new File(Paths.cache, 'reel-' + r.id + '.mp4');
      if (f.exists && f.size) return f.uri;
      const parts = await s.reelParts(r);
      const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
      let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
      if (f.exists) f.delete();
      f.create(); f.write(all);
      return f.uri;
    })().catch(e => { delete srcCache[r.id]; throw e; });
    srcCache[r.id].then(u => live && setSrc(u), e => { console.error(e); live && setErr('Не удалось загрузить видео'); });
    return () => { live = false; };
  }, [want, r.id, r.url, r.parts]);
  return { src, err };
}

function ReelItem({ r, h, active, near, sound, setSound, onEdit }: {
  r: Reel; h: number; active: boolean; near: boolean; sound: boolean; setSound: (v: boolean) => void; onEdit?: () => void;
}) {
  const s = useShop();
  const nav = useNavigation<any>();
  const ins = useSafeAreaInsets();
  const { src, err } = useReelSource(r, near);
  const player = useVideoPlayer(src ? { uri: src } : null, p => { p.loop = true; p.muted = !sound; p.audioMixingMode = 'doNotMix'; p.timeUpdateEventInterval = 0.25; });
  const [paused, setPaused] = useState(false);
  const [prog, setProg] = useState(0);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const a = player.addListener('timeUpdate', e => setProg(player.duration ? e.currentTime / player.duration : 0));
    const b = player.addListener('statusChange', e => setBusy(e.status === 'loading' || e.status === 'idle'));
    return () => { a.remove(); b.remove(); };
  }, [player]);
  useEffect(() => { player.muted = !sound; }, [sound, player]);
  useEffect(() => {
    if (active && !paused && src) player.play(); else player.pause();
    if (!active) setPaused(false);
  }, [active, paused, src, player]);
  const p: Product | undefined = r.pid ? s.P(r.pid) : undefined;
  const pSrc = p ? imgSource(p) : null;
  return (
    <View style={{ height: h, backgroundColor: '#000' }}>
      {r.poster ? <Image source={{ uri: abs(r.poster) }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      {near && src && <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setPaused(x => !x)} accessibilityLabel="Пауза или воспроизведение" />
      {(paused || (!src && !err)) && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        {paused ? <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' }}><Icon n="play" size={34} color="#fff" fill="#fff" /></View>
          : active && <ActivityIndicator color="#fff" />}
      </View>}
      {active && busy && !!src && !paused && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><ActivityIndicator color="#fff" /></View>}
      {!!err && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><T b color="#fff">{err}</T></View>}
      <View style={{ position: 'absolute', right: 12, bottom: 120, gap: 14 }}>
        <Side n={sound ? 'vol' : 'mute'} label="Звук" onPress={() => setSound(!sound)} />
        {onEdit && <Side n="edit" label="Изменить" onPress={onEdit} />}
      </View>
      <View style={{ position: 'absolute', left: 16, right: 76, bottom: 24, gap: 10 }}>
        {!!r.title && <T b size={17} color="#fff" style={{ textShadowColor: 'rgba(0,0,0,.6)', textShadowRadius: 6 }}>{r.title}</T>}
        {p && (
          <Pressable onPress={() => nav.navigate('Product', { id: p.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,.94)', borderRadius: 16, padding: 8 }}>
            <View style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden', backgroundColor: '#FFF6DD', alignItems: 'center', justifyContent: 'center' }}>
              {pSrc ? <Image source={pSrc} style={{ width: '100%', height: '100%' }} /> : <Glyph cat={p.cat} size={30} />}
            </View>
            <View style={{ flex: 1 }}>
              <T b size={13} color={INK} numberOfLines={1}>{p.name}</T>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'baseline' }}>
                <T xb size={14} color={INK}>{s.money(s.retail(p))}</T>
                {!!p.disc && <T size={12} color="#6e7891" style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
              </View>
            </View>
            <View style={{ backgroundColor: ACC, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}><T b size={13} color={INK}>Купить</T></View>
          </Pressable>
        )}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,.25)' }}>
        <View style={{ height: 3, width: `${Math.round(prog * 100)}%`, backgroundColor: ACC }} />
      </View>
    </View>
  );
}
function Side({ n, label, onPress }: { n: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,.4)', alignItems: 'center', justifyContent: 'center' }}>
      <Icon n={n} color="#fff" />
    </Pressable>
  );
}

export function Reels({ route, navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const focused = useIsFocused();
  const [h, setH] = useState(0);
  const [idx, setIdx] = useState(0);
  const [sound, setSound] = useState(true); // звук включён сразу (Emir 18.12); на iPhone играет и при беззвучном режиме — expo-video ставит категорию .playback
  const [form, setForm] = useState<Reel | 'new' | null>(null);
  const list = useRef<FlatList<Reel>>(null);
  const a = s.reels;
  // переход к конкретному рилсу (из карточки товара или с главной)
  const want = route?.params?.id as string | undefined;
  useEffect(() => {
    if (!want || !h || !a.length) return;
    const i = Math.max(0, a.findIndex(r => r.id === want));
    setIdx(i);
    setTimeout(() => list.current?.scrollToOffset({ offset: i * h, animated: false }), 0);
    navigation.setParams({ id: undefined });
  }, [want, h, a.length]);
  const onView = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    const v = viewableItems.find(x => x.isViewable);
    if (v && v.index != null) setIdx(v.index);
  }).current;

  const top = (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: ins.top + 6, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }} pointerEvents="box-none">
      <T xb size={22} color={a.length ? '#fff' : t.ink} style={a.length ? { textShadowColor: 'rgba(0,0,0,.5)', textShadowRadius: 6 } : undefined}>Рилсы</T>
      {s.owner && <Pressable onPress={() => setForm('new')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: ACC, borderRadius: 999, paddingHorizontal: 14, minHeight: 38 }}>
        <Icon n="plus" size={18} color={INK} /><T b size={14} color={INK}>Загрузить</T>
      </Pressable>}
    </View>
  );

  if (!a.length) return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top + 50, paddingHorizontal: 20 }}>
      <Empty icon="film" title={s.owner ? 'Пока нет ни одного рилса' : 'Скоро здесь появятся видео'}
        text={s.owner ? 'Загрузите короткое вертикальное видео о товаре. Покупатели увидят его здесь и на главной.' : 'Здесь будут короткие видео о наших товарах.'}>
        {s.owner && <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 8 }}>
          <Btn icon="plus" title="Загрузить рилс" onPress={() => setForm('new')} />
          <Btn kind="ghost" title="Добавить 4 примера" onPress={s.seedReels} />
        </View>}
      </Empty>
      {top}
      <ReelForm r={form} onClose={() => setForm(null)} onDone={id => { const i = s.reels.findIndex(x => x.id === id); if (i >= 0) navigation.setParams({ id }); }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={e => setH(e.nativeEvent.layout.height)}>
      {h > 0 && <FlatList
        ref={list}
        data={a}
        keyExtractor={r => r.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: h, offset: h * i, index: i })}
        onViewableItemsChanged={onView}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        windowSize={3}
        renderItem={({ item, index }) => (
          <ReelItem r={item} h={h} active={focused && index === idx} near={Math.abs(index - idx) <= 1} sound={sound} setSound={setSound}
            onEdit={s.owner ? () => setForm(item) : undefined} />
        )}
      />}
      {top}
      <ReelForm r={form} onClose={() => setForm(null)} onDone={id => navigation.setParams({ id })} />
    </View>
  );
}

// ---- загрузка и правка рилса (только владелец)
function ReelForm({ r, onClose, onDone }: { r: Reel | 'new' | null; onClose: () => void; onDone: (id: string) => void }) {
  const s = useShop();
  const t = useTheme();
  const isNew = r === 'new';
  const [title, setTitle] = useState(''), [pid, setPid] = useState('');
  const [vid, setVid] = useState<{ uri: string; size: number; dur: number; type: string; name: string; poster: string } | null>(null);
  const [prog, setProg] = useState<number | null>(null), [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!r) return;
    setSure(false); setProg(null); setVid(null);
    if (r === 'new') { setTitle(''); setPid(''); } else { setTitle(r.title || ''); setPid(r.pid || ''); }
  }, [r]);
  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const x = res.assets[0];
    const size = x.fileSize || new File(x.uri).size || 0;
    if (size > 200 * 1048576) { s.toast('Видео больше 200 МБ. Обрежьте или сожмите его.'); return; }
    let poster = '';
    try {
      const th = await VideoThumbnails.getThumbnailAsync(x.uri, { time: Math.min(1000, (x.duration || 3000) / 3) });
      const ctx = ImageManipulator.manipulate(th.uri);
      ctx.resize(th.width / th.height > 270 / 480 ? { height: 480 } : { width: 270 });
      const img = await (await ctx.renderAsync()).saveAsync({ compress: 0.72, format: SaveFormat.JPEG, base64: true });
      poster = 'data:image/jpeg;base64,' + img.base64;
    } catch (e) { console.warn('poster', e); }
    const name = x.fileName || 'video.mp4';
    setVid({ uri: x.uri, size, dur: (x.duration || 0) / 1000, type: x.mimeType || 'video/mp4', name, poster });
  }
  async function publish() {
    if (!vid) { s.toast('Выберите видео'); return; }
    setBusy(true); setProg(0);
    try {
      const bytes = new Uint8Array(await new File(vid.uri).arrayBuffer());
      const ext = ((vid.name.match(/\.\w+$/) || ['.mp4'])[0]).toLowerCase();
      const id = await s.uploadReel(bytes, vid.type, ext, { title: title.trim(), pid, poster: vid.poster, dur: Math.round(vid.dur) }, p => setProg(p));
      s.toast('Рилс опубликован'); onClose(); onDone(id);
    } catch (e: any) {
      console.error(e);
      s.toast(e.big ? 'Видео больше 200 МБ. Обрежьте или сожмите его.' : e.bigfs ? 'Видео больше 40 МБ. Пока хранилище не подключено, можно до 40 МБ: обрежьте или сожмите видео.'
        : /permission/i.test(String(e.message)) ? 'Нет прав: обновите правила базы' : 'Не удалось загрузить видео. Проверьте интернет.');
    } finally { setBusy(false); setProg(null); }
  }
  const prods = [...s.products].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const m = vid ? Math.floor(vid.dur / 60) : 0, sec = vid ? Math.round(vid.dur % 60) : 0;
  return (
    <Sheet visible={!!r} onClose={onClose} lock={busy} title={isNew ? 'Новый рилс' : 'Изменить рилс'}>
      {isNew && <>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 54, height: 96, borderRadius: 10, backgroundColor: t.tile, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {vid?.poster ? <Image source={{ uri: vid.poster }} style={{ width: '100%', height: '100%' }} /> : <Icon n="film" color={t.mute} />}
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <T mute size={13}>{vid ? `${vid.name}\n${(vid.size / 1048576).toFixed(1)} МБ${vid.dur ? ` · ${m}:${String(sec).padStart(2, '0')}` : ''}` : 'Лучше вертикальное видео 9:16, до 1–2 минут.'}</T>
            <Btn kind="ghost" icon="film" title={vid ? 'Другое видео' : 'Выбрать видео'} onPress={pick} disabled={busy} />
          </View>
        </View>
      </>}
      <Field label="Подпись" value={title} onChangeText={setTitle} maxLength={120} placeholder="Например: как раскладывается сушилка" />
      <T m size={14}>Товар из видео</T>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 220, borderWidth: 1, borderColor: t.line, borderRadius: 12 }} contentContainerStyle={{ paddingHorizontal: 12 }}>
        {[{ id: '', name: 'Без товара' }, ...prods].map(p => (
          <Pressable key={p.id || 'none'} onPress={() => setPid(p.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.btn, alignItems: 'center', justifyContent: 'center' }}>{pid === p.id && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: t.btn }} />}</View>
            <T m size={14} style={{ flex: 1 }}>{p.name}</T>
          </Pressable>
        ))}
      </ScrollView>
      {prog !== null && <View style={{ gap: 6 }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.tile }}><View style={{ height: 8, borderRadius: 4, backgroundColor: ACC, width: `${Math.round(prog * 100)}%` }} /></View>
        <T mute size={13}>Загружено {Math.round(prog * 100)}%</T>
      </View>}
      {isNew
        ? <Btn title={busy ? 'Загружаем…' : 'Опубликовать'} loading={busy} onPress={publish} />
        : <Btn title="Сохранить" loading={busy} onPress={async () => { if (r && typeof r !== 'string') { setBusy(true); const ok = await s.updateReel(r.id, title.trim(), pid); setBusy(false); if (ok) onClose(); } }} />}
      {!isNew && r && <Btn kind="red" title={sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить рилс'} onPress={async () => {
        if (!sure) { setSure(true); return; }
        setBusy(true); const ok = await s.deleteReel(r as Reel); setBusy(false); if (ok) onClose();
      }} />}
      {!busy && <Btn kind="ghost" title="Отмена" onPress={onClose} />}
    </Sheet>
  );
}

// ---- ряд рилсов на главной и кнопка в карточке товара
export function ReelsRow() {
  const s = useShop();
  const nav = useNavigation<any>();
  const a = s.reels.slice(0, 12);
  if (!a.length) return null;
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 }}>
        <T b size={18}>Рилсы</T>
        <Pressable onPress={() => nav.navigate('Reels')} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 }}><T b size={14}>Все</T></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
        {a.map(r => (
          <Pressable key={r.id} onPress={() => nav.navigate('Reels', { id: r.id })} accessibilityLabel={r.title || 'Видео'}
            style={{ width: 118, height: 210, borderRadius: 18, overflow: 'hidden', backgroundColor: NAVY }}>
            {!!r.poster && <Image source={{ uri: abs(r.poster) }} style={StyleSheet.absoluteFill} />}
            <View style={{ position: 'absolute', top: 8, left: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' }}><Icon n="play" size={14} color="#fff" fill="#fff" /></View>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: 'rgba(0,0,0,.35)' }}>
              <T b size={12} color="#fff" numberOfLines={2}>{r.title}</T>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

export function ReelButton({ p }: { p: Product }) {
  const s = useShop();
  const t = useTheme();
  const nav = useNavigation<any>();
  const a = s.reels.filter(r => r.pid === p.id);
  if (!a.length) return null;
  return (
    <Pressable onPress={() => nav.navigate('Tabs', { screen: 'Reels', params: { id: a[0].id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.tile, borderRadius: 16, padding: 10, marginTop: 14 }}>
      <View style={{ width: 44, height: 60, borderRadius: 10, overflow: 'hidden', backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}>
        {!!a[0].poster && <Image source={{ uri: abs(a[0].poster) }} style={StyleSheet.absoluteFill} />}
        <Icon n="play" size={18} color="#fff" fill="#fff" />
      </View>
      <T b style={{ flex: 1 }}>Смотреть видео о товаре{a.length > 1 ? ` (${a.length})` : ''}</T>
      <Icon n="chev" color={t.mute} />
    </Pressable>
  );
}
