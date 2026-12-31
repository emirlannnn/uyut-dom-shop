// Состояние магазина и работа с Firebase. Логика перенесена из index.html веб-версии,
// данные те же: коллекции products, orders, users, meta/settings.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword, fetchSignInMethodsForEmail, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateEmail, type User,
} from 'firebase/auth';
import {
  collection, deleteDoc, deleteField, doc, FieldPath, getDoc, getDocFromServer, getDocs, onSnapshot, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref as sref, uploadBytesResumable } from 'firebase/storage';
import { auth, db, storage } from './firebase';
import { deletePart, readPart, writePart } from './reelbytes';
import { OWNER_HASH } from './config';
import { catOf, cardKey, colOf, colorsOf, keyOf, pidOf,
  DEFAULT_SETTINGS, PAY, shipOf, shipBook, termOf, STAT, SMSG, WA_DEF, isDemo,
  type Addr, type Order, type Review, type OrderItem, type Product, type Reel, type Settings, type Status, type Supplier, okPics, type Pic, type TermKey,
} from './data';
import { OLD, SAFE, authMsg, cleanOrd, firstOnly, MAX_LINES, MAX_QTY, mailOf, mailPh, normPh, okQty, once, sortJ, sha, uid as mkId } from './util';

// подтверждение номера: сеанс мессенджера (sid) или код из SMS (code)
export type Proof = { sid?: string; code?: string };
import { buzz, notify, scheduleRemind, cancelRemind, setBadge } from './notify';

export type Session = { role: 'user' | 'owner'; phone: string; uid: string } | null;
export type Filters = { cats: string[]; min: string; max: string; sort: 'pop' | 'new' | 'cheap' | 'exp' | 'disc'; sale: boolean; neu: boolean; stock: boolean };
export type Checkout = { addr: string | null; ship: string; promo: string; pay: string };
type Local = {
  carts: Record<string, Record<string, number>>;
  favs: Record<string, string[]>;
  addrs: Record<string, Addr[]>;
  recent: Record<string, string[]>;
};

const LKEY = 'uigo_mobile_v1';
// Поиск: все слова запроса, «ё» = «е», последняя буква длинных слов не важна («пледы» найдёт «плед»)
const nrm = (x: string) => String(x || '').toLowerCase().replace(/ё/g, 'е');
const words = (q: string) => nrm(q).split(/[\s,.]+/).filter(Boolean).map(w => (w.length > 4 ? w.slice(0, -1) : w));
export const hit = (p: Product, q: string) => { const t = nrm(p.name + ' ' + p.desc + ' ' + catOf(p.cat).n + ' ' + colorsOf(p).join(' ')); return words(q).every(w => t.includes(w)); };
export const countF = (f: Filters) => (f.cats.length > 1 ? f.cats.length : 0) + [f.sale, f.neu, f.stock, f.min !== '', f.max !== ''].filter(Boolean).length;
export const EMPTY_F: Filters = { cats: [], min: '', max: '', sort: 'pop', sale: false, neu: false, stock: false };
// Себестоимость видит только владелец: служебный документ в закрытой коллекции suppliers (как на сайте, см. index.html).
// costs[id товара] = {время: цена}: новая закупочная цена не меняет прибыль старых заказов.
const COSTS = 'costs-book', DAY = 864e5;
type Costs = Record<string, Record<string, number>>;
const clean = (p: Partial<Product>) => { const o: any = { ...p }; delete o.id; return JSON.parse(JSON.stringify(o)); };

function useShopState() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fresh, setFresh] = useState({ p: false, s: false }); // пришли ли товары и настройки с сервера, а не из кэша
  const [loadErr, setLoadErr] = useState('');
  const [reelsRaw, setReels] = useState<Reel[]>([]);
  const [sups, setSups] = useState<Supplier[]>([]);
  const [costs, setCosts] = useState<Costs>({});
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [session, setSession] = useState<Session>(null);
  const [profile, setProfile] = useState<{ name: string; phone: string }>({ name: '', phone: '' });
  const [local, setLocal] = useState<Local>({ carts: {}, favs: {}, addrs: {}, recent: {} });
  const [f, setF] = useState<Filters>(EMPTY_F);
  const [ck, setCk] = useState<Checkout>({ addr: null, ship: 'std', promo: '', pay: 'cash' });
  const [toastMsg, setToastMsg] = useState<{ t: string; k: number; undo?: () => void } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const pendReg = useRef<{ ph: string; nm: string } | null>(null);
  const localRef = useRef(local); localRef.current = local;
  const sessRef = useRef(session); sessRef.current = session;
  const productsRef = useRef(products); productsRef.current = products;
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const ordersRef = useRef(orders); ordersRef.current = orders;
  const localLoaded = useRef(false);

  // undo — кнопка «Вернуть» в сообщении
  const toast = useCallback((t: string, undo?: () => void) => setToastMsg({ t, k: Date.now(), undo }), []);
  // гость нажал «Оформить»: после входа вернуть его в корзину, а не на главную
  const toCart = useRef(false);

  // ---- локальное хранение (корзина, избранное гостя, история поиска)
  useEffect(() => {
    AsyncStorage.getItem(LKEY).then(s => {
      if (s) try { const d = JSON.parse(s); setLocal(l => ({ carts: { ...d.carts, ...l.carts }, favs: { ...d.favs, ...l.favs }, addrs: { ...d.addrs, ...l.addrs }, recent: { ...d.recent, ...l.recent } })); } catch {}
      localLoaded.current = true;
    });
  }, []);
  const profT = useRef<any>(null);
  useEffect(() => {
    if (!localLoaded.current) return;
    AsyncStorage.setItem(LKEY, JSON.stringify(local)).catch(() => {});
    const s = sessRef.current;
    if (s && s.uid && s.role === 'user') {
      clearTimeout(profT.current);
      profT.current = setTimeout(() => {
        const k = s.phone;
        setDoc(doc(db, 'users', s.uid), { favs: local.favs[k] || [], addrs: local.addrs[k] || [], recent: local.recent[k] || [] }, { merge: true }).catch(() => {});
      }, 600);
    }
  }, [local]);

  const key = session && session.role === 'user' ? session.phone : 'guest';
  const cart = local.carts[key] || {};
  const favs = local.favs[key] || [];
  const addrs = local.addrs[key] || [];
  const recent = local.recent[key] || [];
  const owner = !!session && session.role === 'owner';

  // ---- расчёты цен (как в веб-версии)
  const P = useCallback((id: string) => products.find(p => p.id === id), [products]);
  const money = useCallback((n: number) => Math.round(n).toLocaleString('ru-RU').replace(/\u202f|\u00a0/g, ' ') + ' ' + settings.cur, [settings.cur]);
  const retail = (p: Product) => Math.round(p.price * (1 - (p.disc || 0) / 100));
  const unitFor = (p: Product, q: number) => (q >= settings.th && p.whole > 0 ? Math.min(Math.round(p.whole), retail(p)) : retail(p));
  const isNew = (p: Product) => Date.now() - p.created < settings.newDays * 864e5;
  const soldMap = useMemo(() => {
    const m: Record<string, number> = {};
    orders.filter(o => o.status !== 'cancel').forEach(o => (o.items || []).forEach(i => { m[i.pid] = (m[i.pid] || 0) + i.qty; }));
    return m;
  }, [orders]);
  const sold = (id: string) => soldMap[id] || 0;
  const promos = useMemo(() => String(settings.promos || '').split('\n').map(l => l.trim().match(/^(\S+)\s+(\d+)\s*(.*)$/)).filter(Boolean)
    .map(m => ({ code: m![1].toUpperCase(), pct: Math.min(90, +m![2]), d: m![3] || '' })), [settings.promos]);
  // Строки корзины. q — сколько войдёт в заказ с учётом общего остатка; pick — цвет не выбран или его больше нет
  const left0: Record<string, number> = {};
  const lines = Object.keys(cart).filter(k => P(pidOf(k))).map(k => {
    const p = P(pidOf(k))!, cs = colorsOf(p), col = colOf(k), pick = cs.length > 0 && !cs.includes(col);
    if (!(p.id in left0)) left0[p.id] = Math.max(0, Math.floor(p.stock));
    const q = pick ? 0 : Math.max(0, Math.min(Math.floor(cart[k]) || 0, left0[p.id]));
    left0[p.id] -= q;
    return { k, p, col: cs.length ? col : '', pick, q };
  });
  // сколько товара в корзине, кроме строки except (все цвета вместе)
  const inCart = (pid: string, except?: string | null) => lines.filter(l => l.p.id === pid && l.k !== except).reduce((a, l) => a + l.q, 0);
  const cartCount = lines.reduce((a, l) => a + (l.pick ? Math.min(cart[l.k], Math.max(0, l.p.stock)) : l.q), 0);
  // Цвет не выбран: оформить нельзя, выбрать можно прямо в корзине
  const needColor = () => { const l = lines.find(x => x.pick && x.p.stock > 0); if (l) toast('Выберите цвет: ' + l.p.name); return !!l; };

  function filtered(q: string, fl: Filters = f) {
    const a = products.filter(p => (!fl.cats.length || fl.cats.includes(p.cat)) && (!fl.sale || p.disc > 0) && (!fl.neu || isNew(p)) && (!fl.stock || p.stock > 0)
      && (fl.min === '' || retail(p) >= +fl.min) && (fl.max === '' || retail(p) <= +fl.max)
      && hit(p, q));
    const s = {
      pop: (x: Product, y: Product) => sold(y.id) - sold(x.id) || +(y.stock > 0) - +(x.stock > 0),
      new: (x: Product, y: Product) => y.created - x.created,
      cheap: (x: Product, y: Product) => retail(x) - retail(y),
      exp: (x: Product, y: Product) => retail(y) - retail(x),
      disc: (x: Product, y: Product) => (y.disc || 0) - (x.disc || 0),
    }[fl.sort];
    return a.sort(s);
  }
  const fCount = countF(f);

  function calc() {
    let goods = 0; const items: OrderItem[] = [], by: Record<string, OrderItem> = {};
    // одна строка на товар, цвета внутри неё
    lines.forEach(({ p, col, q }) => {
      if (!(q > 0)) return;
      let i = by[p.id]; if (!i) items.push(i = by[p.id] = { pid: p.id, name: p.name, qty: 0, unit: 0, opt: false });
      i.qty += q; if (col) (i.colors || (i.colors = [])).push({ n: col, q });
    });
    items.forEach(i => { const p = P(i.pid)!; i.unit = unitFor(p, i.qty); i.opt = i.qty >= settings.th && p.whole > 0 && i.unit < retail(p); goods += i.unit * i.qty; });
    const sh = shipOf(settings, ck.ship), pr = promos.find(x => x.code === ck.promo);
    goods = Math.round(goods); const disc = pr ? Math.round(goods * pr.pct / 100) : 0;
    const ship = sh.id === 'pick' ? 0 : sh.p;
    return { items, goods, ship, sh, pr, disc, total: goods - disc + ship };
  }

  // ---- изменения локальных данных
  const upd = (fn: (l: Local) => void) => setLocal(l => { const n: Local = JSON.parse(JSON.stringify(l)); fn(n); return n; });
  const toggleFav = (id: string) => {
    const had = favs.includes(id);
    upd(l => { const a = l.favs[key] || (l.favs[key] = []); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); });
    toast(had ? 'Убрано из избранного' : 'Добавлено в избранное');
  };
  // id — ключ корзины: товар или товар|цвет
  const setCart = (id: string, q: number) => {
    const p = P(pidOf(id)); if (!p) return false;
    if (owner) { toast('Владелец не оформляет заказы. Войдите как покупатель.'); return false; }
    q = Math.floor(q) || 0; oidRef.current = '';
    const oth = inCart(p.id, id), mx = Math.max(0, Math.floor(p.stock) - oth), nq = Math.max(0, Math.min(mx, q));
    upd(l => { const c = l.carts[key] || (l.carts[key] = {}); if (nq <= 0) delete c[id]; else c[id] = nq; });
    if (q > mx) { toast(`На складе только ${p.stock} шт${oth ? `, других цветов в корзине ${oth}` : ''}`); return false; }
    return true;
  };
  const pickColor = (k: string, col: string) => {
    const p = P(pidOf(k)), n = cart[k]; if (!p || !n) return;
    const nk = keyOf(p.id, col), q = Math.min((cart[nk] || 0) + n, Math.floor(p.stock) - inCart(p.id, nk));
    oidRef.current = '';
    upd(l => { const c = l.carts[key] || (l.carts[key] = {}); delete c[k]; if (q > 0) c[nk] = q; });
  };
  // Убираем сразу, без лишнего вопроса: в сообщении есть «Вернуть»
  const removeFromCart = (id: string) => {
    const q = cart[id]; if (!q) return;
    oidRef.current = '';
    upd(l => { delete (l.carts[key] || {})[id]; });
    toast('Убрали из корзины', () => { oidRef.current = ''; upd(l => { (l.carts[key] || (l.carts[key] = {}))[id] = q; }); });
  };
  const repeatOrder = (o: Order) => {
    const have = (o.items || []).filter(i => { const p = P(i.pid); return p && p.stock > 0; });
    if (!have.length) { toast('Этих товаров сейчас нет в наличии'); return false; }
    oidRef.current = '';
    upd(l => { const c = l.carts[key] || (l.carts[key] = {}); have.forEach(i => {
      const p = P(i.pid)!;
      (i.colors?.length && colorsOf(p).length ? i.colors : [{ n: '', q: i.qty }]).forEach(x => { const k = x.n ? keyOf(p.id, x.n) : cardKey(p); c[k] = Math.min(Math.floor(p.stock), (c[k] || 0) + x.q); });
    }); });
    toast(have.length < o.items.length ? 'Добавили в корзину, кроме закончившихся' : 'Товары из заказа в корзине');
    return true;
  };
  const addRecent = (q: string) => {
    q = q.trim(); if (!q) return;
    upd(l => { const r = l.recent[key] || (l.recent[key] = []); const i = r.indexOf(q); if (i >= 0) r.splice(i, 1); r.unshift(q); r.length = Math.min(r.length, 8); });
  };
  const delRecent = (i: number) => upd(l => { (l.recent[key] || []).splice(i, 1); });
  const clearRecent = () => upd(l => { l.recent[key] = []; });
  const addAddr = (name: string, text: string, extra: Partial<Addr> = {}) => {
    const a: Addr = { ...extra, id: mkId(), name, text };
    upd(l => { (l.addrs[key] || (l.addrs[key] = [])).push(a); });
    setCk(c => ({ ...c, addr: a.id }));
    toast('Адрес сохранён');
  };

  const delAddr = (id: string) => {
    upd(l => { l.addrs[key] = (l.addrs[key] || []).filter(a => a.id !== id); });
    if (ck.addr === id) setCk(c => ({ ...c, addr: null }));
    toast('Адрес удалён');
  };

  // ---- Отзывы и история покупок
  const revsOf = (pid: string) => reviews.filter(r => r.pid === pid).sort((a, b) => b.date - a.date);
  const rstat = (pid: string) => {
    const a = reviews.filter(r => r.pid === pid), c = [0, 0, 0, 0, 0];
    a.forEach(r => { if (r.stars >= 1 && r.stars <= 5) c[r.stars - 1]++; });
    return { n: a.length, r: a.length ? a.reduce((x, r) => x + r.stars, 0) / a.length : 0, c };
  };
  const myRev = (pid: string) => (session && session.role === 'user' ? reviews.find(r => r.id === pid + '_' + session.uid) || null : null);
  const boughtIn = (pid: string) => (session && session.role === 'user'
    ? orders.filter(o => o.status === 'done' && (o.items || []).some(i => i.pid === pid)).sort((a, b) => b.date - a.date)[0] || null : null);
  async function saveReview(pid: string, stars: number, text: string) {
    const s = sessRef.current; if (!s || s.role !== 'user') { toast('Войдите, чтобы оставить отзыв'); return false; }
    const o = boughtIn(pid), m = myRev(pid);
    if (!o && !m) { toast('Оценить можно после доставки заказа'); return false; }
    const r = { pid, uid: s.uid, name: String(profile.name || 'Покупатель').trim().split(/\s+/)[0].slice(0, 40), stars: Math.round(stars), text: text.trim().slice(0, 1000), date: Date.now(), oid: o ? o.id : (m && m.oid) || '' };
    try { await setDoc(doc(db, 'reviews', pid + '_' + s.uid), r); toast(m ? 'Отзыв обновлён' : 'Спасибо за отзыв!'); return true; } catch (e) { cErr(e); return false; }
  }
  async function deleteReview(id: string) {
    try { await deleteDoc(doc(db, 'reviews', id)); toast('Отзыв удалён'); } catch (e) { cErr(e); }
  }

  // ---- Firebase: товары и настройки
  useEffect(() => {
    const slow = setTimeout(() => setLoadErr(e => e || 'slow'), 12000);
    const u1 = onSnapshot(collection(db, 'products'), q => {
      setProducts(q.docs.map(d => ({ ...(d.data() as any), id: d.id })));
      setLoaded(true); setLoadErr(''); clearTimeout(slow);
      if (!q.metadata.fromCache) setFresh(f => (f.p ? f : { ...f, p: true }));
    }, e => { console.error(e); setLoaded(true); setLoadErr(String(e && (e as any).code || e)); clearTimeout(slow); });
    // рилсы читают все; если правила базы ещё не обновлены, раздел просто пуст
    const u4 = onSnapshot(collection(db, 'reviews'), q => setReviews(q.docs.map(d => ({ ...(d.data() as any), id: d.id }))), e => console.warn('reviews', e));
    const u3 = onSnapshot(collection(db, 'reels'), q => setReels(q.docs.map(d => ({ ...(d.data() as any), id: d.id }))), e => console.warn('reels', e));
    const u2 = onSnapshot(doc(db, 'meta', 'settings'), d => {
      if (d.exists()) setSettings(s => { const n = { ...s, ...(d.data() as any) }; if (n.name === 'Уютный дом') n.name = 'UiGo'; return n; });
      if (!d.metadata.fromCache) setFresh(f => (f.s ? f : { ...f, s: true }));
    }, () => {});
    return () => { u1(); u2(); u3(); u4(); clearTimeout(slow); };
  }, []);

  // ---- уведомления владельцу: значок и ежечасное напоминание
  const nNew = owner ? orders.filter(o => o.status === 'new').length : 0;
  const nAct = owner ? orders.filter(o => !['done', 'cancel'].includes(o.status)).length : 0;
  useEffect(() => {
    if (!owner) return;
    setBadge(nNew);
    scheduleRemind(nAct, nNew);
  }, [owner, nNew, nAct]);

  // ---- вход и выход
  // Пока идёт регистрация, смену пользователя обрабатываем сами, а потом release()
  const hold = useRef(false);
  // Только что вошли по паролю: можно сменить служебный адрес. safe — что мешает владельцу уйти с чужого домена
  const justIn = useRef(false);
  const [safe, setSafe] = useState<'' | 'ok' | 'rules' | 'toggle' | 'busy'>('');
  // Владелец — аккаунт, чей uid записан в meta/owner. Адрес на phone.uyut.app для этого не годится: домен чужой.
  // Пока документа нет, узнаём по старому адресу (OWNER_HASH) и сразу создаём его.
  async function isOwn(user: User) {
    const ref = doc(db, 'meta', 'owner');
    let d: any = null;
    try { d = await getDoc(ref); } catch (e) { console.error('owner', e); }
    if (d && d.exists()) return d.data().uid === user.uid;
    const ok = (await sha(user.email || '')) === OWNER_HASH;
    if (ok && d) await setDoc(ref, { uid: user.uid }).catch(e => console.error('owner', e));
    return ok;
  }
  const onUserRef = useRef<(u: User | null) => void>(() => {});
  const release = () => { hold.current = false; onUserRef.current(auth.currentUser); };

  useEffect(() => {
    let unsubO: null | (() => void) = null, unsubS: null | (() => void) = null;
    const handler = async (user: User | null) => {
      if (unsubO) { unsubO(); unsubO = null; }
      if (unsubS) { unsubS(); unsubS = null; }
      setOrders([]); setSups([]); setCosts({});
      if (!user) { setSession(null); setProfile({ name: '', phone: '' }); setAuthReady(true); setBadge(0); cancelRemind(); return; }
      const em = user.email || '';
      const isO = await isOwn(user);
      let x: any = {};
      let bad = false;
      try { const d = await getDoc(doc(db, 'users', user.uid)); if (d.exists()) x = d.data(); } catch (e) { console.error(e); bad = true; }
      if (!isO && !x.phone && !pendReg.current && !mailPh(em)) {
        signOut(auth); toast(bad ? 'Не удалось загрузить профиль. Проверьте интернет и войдите снова' : 'Войдите или зарегистрируйтесь по номеру телефона'); return;
      }
      const phone: string = x.phone || (pendReg.current && pendReg.current.ph) || mailPh(em);
      if (!x.name && pendReg.current) x.name = pendReg.current.nm;
      pendReg.current = null;
      setProfile({ name: x.name || '', phone });
      upd(l => {
        l.favs[phone] = [...new Set([...(x.favs || []), ...(l.favs.guest || [])])];
        l.addrs[phone] = x.addrs || [];
        l.recent[phone] = x.recent || [];
        const g = l.carts.guest || {}, c = l.carts[phone] || (l.carts[phone] = {});
        for (const k in g) c[k] = (c[k] || 0) + g[k];
        delete l.carts.guest; delete l.favs.guest;
      });
      setSession({ role: isO ? 'owner' : 'user', phone, uid: user.uid });
      setAuthReady(true);
      if (isO) unsubS = onSnapshot(collection(db, 'suppliers'), q => {
        const a = q.docs.map(d => ({ ...(d.data() as any), id: d.id }));
        setSups(a.filter(x => x.id !== COSTS)); setCosts(a.find(x => x.id === COSTS)?.costs || {});
      }, e => console.warn('suppliers', e));
      const oq = isO ? collection(db, 'orders') : query(collection(db, 'orders'), where('uid', '==', user.uid));
      let first = true;
      const sk = 'uigo_st_' + user.uid;
      unsubO = onSnapshot(oq, async q => {
        const list = q.docs.map(d => cleanOrd({ ...(d.data() as any), id: d.id })) as Order[];
        setOrders(list);
        if (isO) {
          if (!first) q.docChanges().forEach(c => {
            const o = c.doc.data() as Order;
            if (c.type === 'added' && o.status === 'new') {
              buzz();
              toast('Новый заказ №' + o.num + ' на ' + Math.round(o.total).toLocaleString('ru-RU') + ' ' + settingsRef.current.cur);
              notify('Новый заказ №' + o.num, (o.name || 'Покупатель') + ' · ' + Math.round(o.total).toLocaleString('ru-RU') + ' ' + settingsRef.current.cur + ' · ' + (o.items || []).length + ' поз.');
            }
          });
          else {
            const a = list.filter(o => !['done', 'cancel'].includes(o.status)).length, n = list.filter(o => o.status === 'new').length;
            if (a) setTimeout(() => toast('Незавершённых заказов: ' + a + (n ? ' (новых: ' + n + ')' : '')), 1200);
          }
        } else {
          let was: Record<string, string> = {};
          try { was = JSON.parse((await AsyncStorage.getItem(sk)) || '{}'); } catch {}
          const ch = list.filter(o => was[o.id] && was[o.id] !== o.status);
          const say = (o: Order) => { buzz(); toast('Заказ №' + o.num + ': ' + STAT[o.status]); notify('Заказ №' + o.num + ': ' + STAT[o.status], SMSG[o.status] || ''); };
          if (first) { if (ch.length) setTimeout(() => (ch.length === 1 ? say(ch[0]) : toast('Статус изменился у заказов: ' + ch.length)), 1200); }
          else ch.forEach(say);
          const now: Record<string, string> = {}; list.forEach(o => { now[o.id] = o.status; });
          AsyncStorage.setItem(sk, JSON.stringify(now)).catch(() => {});
        }
        first = false;
      }, e => console.error(e));
      toast(isO ? 'Вы вошли как владелец' : 'Здравствуйте' + (x.name ? ', ' + x.name : '') + '!');
      if (em.endsWith(SAFE)) setSafe('ok'); else toSafe(user, isO, phone);
    };
    onUserRef.current = handler;
    const off = onAuthStateChanged(auth, u => { if (!hold.current) handler(u); });
    return () => { off(); if (unsubO) unsubO(); if (unsubS) unsubS(); };
  }, []);

  // Сначала пробуем новый адрес номера, потом старый; владелец — наоборот: на новом адресе его номер мог занять чужой.
  // Самые старые аккаунты заведены на настоящий email: если ввести его в поле телефона, вход сработает, а дальше будет по номеру
  async function login(phIn: string, pw: string, own = false) {
    const id = phIn.trim(), a = id.includes('@') ? [id] : [mailOf(id), mailOf(id, OLD)];
    if (own) a.reverse();
    for (let i = 0; i < a.length; i++) {
      try { justIn.current = true; await signInWithEmailAndPassword(auth, a[i], pw); return true; }
      catch (e: any) {
        justIn.current = false;
        if (i === a.length - 1 || !/invalid-(login-)?cred|wrong-password|user-not-found/.test(e && e.code)) { toast(authMsg(e)); return false; }
      }
    }
    return false;
  }
  // Сразу после входа переводим аккаунт с чужого домена (или с настоящего email) на адрес номера. Пароль и заказы остаются
  async function toSafe(user: User, isO: boolean, phone: string) {
    if (!justIn.current || !/^996\d{9}$/.test(phone)) return;
    justIn.current = false; setSafe('');
    // У владельца адрес меняем, только когда правила базы уже узнают его по uid: иначе он потеряет панель
    if (isO) try { await getDocFromServer(doc(db, 'ownerCheck', 'x')); } catch (e: any) { if (/permission/i.test(e && e.code)) setSafe('rules'); return; }
    const was = mailPh(user.email || '');
    try { await updateEmail(user, mailOf(phone)); setSafe('ok'); if (!was) toast('Теперь вы входите по номеру телефона'); }
    catch (e: any) { console.warn('адрес', e && e.code); setSafe(/operation-not-allowed/.test(e && e.code) ? 'toggle' : /already/.test(e && e.code) ? 'busy' : ''); }
  }
  async function register(nmIn: string, phIn: string, pwIn: string, pw2: string) {
    const nm = nmIn.trim(), ph = normPh(phIn), pw = pwIn.trim();
    if (!nm) { toast('Введите имя'); return; }
    if (!/^996\d{9}$/.test(ph)) { toast('Введите номер полностью'); return; }
    if (pw.length < 6) { toast('Пароль — минимум 6 символов'); return; }
    if (pw !== pw2.trim()) { toast('Пароли не совпадают'); return; }
    hold.current = true;
    try {
      // номер мог быть занят ещё на старом адресе (Firebase отвечает, только если выключена защита от перебора)
      if ((await fetchSignInMethodsForEmail(auth, mailOf(ph, OLD)).catch(() => [])).length) throw { code: 'auth/email-already-in-use' };
      const { user } = await createUserWithEmailAndPassword(auth, mailOf(ph), pw);
      pendReg.current = { ph, nm };
      await setDoc(doc(db, 'users', user.uid), { name: nm, phone: ph, favs: localRef.current.favs.guest || [], addrs: [], recent: [] }, { merge: true }).catch(e => console.warn('profile', e));
      release();
      toast('Аккаунт создан');
    } catch (e) { hold.current = false; toast(authMsg(e)); }
  }
  // ---- подтверждение номера: регистрация и новый пароль через наш сервис (sms-worker: Cloudflare Workers).
  // Способы: Telegram-бот и WhatsApp (бесплатно) или код из SMS (SMSPRO Nikita).
  // Адрес сервиса владелец вписывает в Настройки (settings.smsApi); пусто — регистрация без подтверждения
  const smsApi = String(settings.smsApi || '').trim().replace(/\/+$/, '');
  const smsOn = !!smsApi;
  async function smsCall(path: string, body: any) {
    let r: Response, j: any = {};
    try { r = await fetch(smsApi + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json(); }
    catch { throw { code: 'sms/network' }; }
    if (!j.ok) throw { code: 'sms/' + (j.error || r.status) };
    return j;
  }
  const smsSend = (ph: string, purpose: 'reg' | 'reset') => smsCall('/send', { phone: ph, purpose });
  const smsCheck = (ph: string, code: string) => smsCall('/check', { phone: ph, code });
  // какие способы включены в сервисе: {sms, tg, wa}
  async function vConfig(): Promise<{ sms: boolean; tg: boolean; wa: boolean }> {
    try { const j = await (await fetch(smsApi + '/config')).json(); return { sms: !!j.sms, tg: !!j.tg, wa: !!j.wa }; }
    catch { throw { code: 'sms/network' }; }
  }
  // сеанс подтверждения: ссылки на бота и в WhatsApp; потом спрашиваем /status, пока не подтвердят
  const vStart = (ph: string, purpose: 'reg' | 'reset'): Promise<{ sid: string; tg: string; wa: string; code: string }> => smsCall('/start', { phone: ph, purpose });
  const vStatus = (ph: string, sid: string): Promise<{ verified: boolean; error?: string }> => smsCall('/status', { phone: ph, sid });
  // Уведомления о заказах в Telegram: приходят и при закрытом приложении, их шлёт sms-worker.
  // link — личная ссылка на бота, привязанная к аккаунту; null — сервис не настроен или нет связи
  async function tgNotify(op: 'link' | 'off'): Promise<{ on: boolean; link?: string } | null> {
    const u = auth.currentUser;
    if (!u || !smsOn) return null;
    try { return await smsCall('/notify', { idToken: await u.getIdToken(), op }); } catch { return null; }
  }
  // Проверка формы регистрации. Вернёт номер (996...), если можно отправлять SMS
  function regCheck(nmIn: string, phIn: string, pwIn: string, pw2: string): string | null {
    const ph = normPh(phIn), pw = pwIn.trim();
    if (!nmIn.trim()) { toast('Введите имя'); return null; }
    if (!/^996\d{9}$/.test(ph)) { toast('Введите номер полностью'); return null; }
    if (pw.length < 6) { toast('Пароль — минимум 6 символов'); return null; }
    if (pw !== pw2.trim()) { toast('Пароли не совпадают'); return null; }
    return ph;
  }
  // Номер подтверждён (proof: {sid} мессенджера или {code} из SMS): сервис создаёт аккаунт, дальше обычный вход по паролю
  async function registerSms(nmIn: string, ph: string, pwIn: string, proof: Proof) {
    const nm = nmIn.trim(), pw = pwIn.trim();
    await smsCall('/register', { phone: ph, password: pw, ...proof });
    hold.current = true;
    try {
      pendReg.current = { ph, nm };
      const { user } = await signInWithEmailAndPassword(auth, mailOf(ph), pw);
      await setDoc(doc(db, 'users', user.uid), { name: nm, phone: ph, favs: localRef.current.favs.guest || [], addrs: [], recent: [] }, { merge: true }).catch(e => console.warn('profile', e));
      release();
      toast('Аккаунт создан');
    } catch (e) { hold.current = false; throw e; }
  }
  // Номер подтверждён: сервис меняет пароль (и старым аккаунтам тоже), потом входим
  async function resetSms(ph: string, proof: Proof, pw: string) {
    await smsCall('/reset', { phone: ph, password: pw.trim(), ...proof });
    toast('Пароль изменён');
    await login(ph, pw.trim());
  }

  async function logout() { await cancelRemind(); await setBadge(0); await signOut(auth); toast('Вы вышли'); }

  function cErr(e: any) { console.warn(e); toast(/permission/i.test(e && e.message) ? 'Нет прав на это действие' : 'Ошибка сети, попробуйте ещё раз'); }

  // ---- заказ
  const placing = useRef(false), oidRef = useRef('');
  async function placeOrder(): Promise<string | null> {
    const a = ck.ship === 'pick' ? { id: '', name: 'Самовывоз', text: 'покупатель заберёт сам' } : addrs.find(x => x.id === ck.addr) || addrs[0];
    if (!a) { toast('Добавьте адрес доставки'); return null; }
    if (needColor()) return null;
    const k = calc(); if (!k.items.length) { toast('Товаров нет в наличии'); return null; }
    if (!session) return null;
    if (placing.current) return null;
    if (k.items.length > MAX_LINES) { toast('В одном заказе может быть до ' + MAX_LINES + ' разных товаров. Остальные оформите вторым заказом'); return null; }
    if (k.items.some(i => i.qty > MAX_QTY)) { toast('Не больше ' + MAX_QTY + ' шт одного товара в заказе. Для большей партии напишите нам'); return null; }
    placing.current = true;
    // Номер попытки: повторная отправка того же заказа не создаст второй
    const oid = oidRef.current || (oidRef.current = doc(collection(db, 'orders')).id);
    try {
      let num: string;
      try {
        num = await safePlace(k, a, oid);
      } catch (e: any) {
        if (!/permission/i.test((e && e.code) + ' ' + (e && e.message))) throw e;
        // В базе ещё старые правила: оформляем по-старому. Новые правила этот путь закрывают.
        num = await directPlace(k, a, oid);
      }
      oidRef.current = '';
      upd(l => { l.carts[key] = {}; });
      setCk(c => ({ ...c, promo: '' }));
      return num;
    } catch (e: any) {
      const m = String(e && e.message || '');
      toast(m.startsWith('stock:') ? 'Не хватает на складе: ' + m.slice(6) : m.startsWith('say:') ? m.slice(4)
        : /permission/i.test((e && e.code) + ' ' + m) ? 'Магазин не принял заказ: цены могли измениться. Откройте приложение заново и попробуйте ещё раз' : 'Не удалось оформить заказ. Проверьте интернет');
      if (!m.startsWith('stock:')) console.error(e);
      return null;
    } finally { placing.current = false; }
  }
  // Заказ проверяют правила базы (firestore.rules.example на сайте): цены и промокоды они сверяют с meta/prices
  async function safePlace(k: ReturnType<typeof calc>, a: Addr, oid: string): Promise<string> {
    const me = session!, code = k.pr ? k.pr.code : '', first = firstOnly(k.pr), num = String(Date.now()).slice(-6);
    const ref = doc(db, 'orders', oid), lock = doc(db, 'orderLocks', me.uid), use = once(k.pr) ? doc(db, 'promoUses', me.uid + '_' + code) : null;
    const tel = (auth.currentUser?.phoneNumber || '').replace(/\D/g, '');
    const firstMsg = 'say:Промокод ' + code + ' действует только на первый заказ. Уберите его и оформите снова';
    if (first && orders.some(o => o.status !== 'cancel')) throw new Error(firstMsg);
    await runTransaction(db, async tr => {
      const refs = k.items.map(i => doc(db, 'products', i.pid));
      const lk = await tr.get(lock), us = use ? await tr.get(use) : null, snaps = await Promise.all(refs.map(r => tr.get(r)));
      if (us && us.exists()) throw new Error('say:Вы уже использовали промокод ' + code + '. Уберите его и оформите снова');
      if (first && lk.exists()) throw new Error(firstMsg);
      const L: any = lk.exists() ? lk.data() : null, same = L && Date.now() - L.start.toMillis() < 3600e3;
      if (same && L.n >= 10) throw new Error('say:Слишком много заказов подряд. Попробуйте через час');
      snaps.forEach((s, j) => { if (!(s.exists() && (s.data() as any).stock >= k.items[j].qty)) throw new Error('stock:' + k.items[j].name); });
      snaps.forEach((s, j) => tr.update(refs[j], { stock: (s.data() as any).stock - k.items[j].qty, lastOrder: oid }));
      tr.set(lock, same ? { start: L.start, n: L.n + 1, oid } : { start: serverTimestamp(), n: 1, oid });
      if (use) tr.set(use, { uid: me.uid, oid });
      // те же строки картами: по ним правила сверяют цены и количество (w — только опт)
      const q: Record<string, number> = {}, u: Record<string, number> = {}, wq: Record<string, number> = {}, wu: Record<string, number> = {};
      k.items.forEach(i => { q[i.pid] = i.qty; u[i.pid] = i.unit; if (i.qty >= settings.th && (P(i.pid)?.whole || 0) > 0) { wq[i.pid] = i.qty; wu[i.pid] = i.unit; } });
      tr.set(ref, {
        num, uid: me.uid, phone: tel || me.phone, contact: tel || me.phone, phoneOk: !!tel, name: (profile.name || '').slice(0, 60), addr: (a.name + ': ' + a.text).slice(0, 500),
        items: k.items, pids: k.items.map(i => i.pid), q, u, wq, wu, goods: k.goods, ship: k.ship, shipName: k.sh.n, promo: code, disc: k.disc,
        payName: (PAY.find(x => x.id === ck.pay) || PAY[0]).n, total: k.total, status: 'new', date: Date.now(), at: serverTimestamp(),
      });
    });
    return num;
  }
  // Владелец: держим meta/prices в точности как витрина, так же как сайт (syncPrices в index.html)
  useEffect(() => {
    if (!owner || !fresh.p || !fresh.s) return;
    const t = setTimeout(async () => {
      try {
        const r: Record<string, number> = {}, w: Record<string, number> = {}, promo: Record<string, any> = {};
        products.forEach(p => { if (p.price > 0) { r[p.id] = retail(p); if (p.whole > 0) w[p.id] = Math.min(Math.round(p.whole), retail(p)); } });
        promos.forEach(x => { if (!x.code.includes('/') && !promo[x.code]) promo[x.code] = { pct: x.pct, once: once(x), first: firstOnly(x) }; });
        const th = Math.min(MAX_QTY, +settings.th || 10), qn = Array.from({ length: MAX_QTY }, (_, i) => i + 1);
        const b = { r, w, th, qn, big: qn.slice(th - 1), promo, ship: shipBook(settings) }, ref = doc(db, 'meta', 'prices'), d = await getDocFromServer(ref);
        if (!d.exists() || sortJ(d.data()) !== sortJ(b)) await setDoc(ref, b);
      } catch (e) { console.warn('prices', e); }
    }, 500);
    return () => clearTimeout(t);
  }, [owner, products, settings, fresh]);
  async function directPlace(k: ReturnType<typeof calc>, a: Addr, oid: string): Promise<string> {
    const ref = doc(db, 'orders', oid), num = String(Date.now()).slice(-6), session0 = session!;
    await runTransaction(db, async tr => {
      const refs = k.items.map(i => doc(db, 'products', i.pid)), snaps = [];
      for (const r of refs) snaps.push(await tr.get(r));
      snaps.forEach((s, j) => { const have = s.exists() ? (s.data() as any).stock : 0; if (have < k.items[j].qty) throw new Error('stock:' + k.items[j].name); });
      snaps.forEach((s, j) => tr.update(refs[j], { stock: (s.data() as any).stock - k.items[j].qty }));
      tr.set(ref, {
        num, uid: session0.uid, phone: session0.phone, name: profile.name || '', contact: session0.phone, addr: a.name + ': ' + a.text,
        items: k.items, goods: k.goods, ship: k.ship, shipName: k.sh.n, promo: k.pr ? k.pr.code : '', disc: k.disc,
        payName: (PAY.find(x => x.id === ck.pay) || PAY[0]).n, total: k.total, status: 'new', date: Date.now(),
      });
    });
    return num;
  }

  // ---- владелец
  async function setStatus(o: Order, st: Status) {
    const was = o.status; if (was === st) return;
    const b = writeBatch(db);
    b.update(doc(db, 'orders', o.id), { status: st, stAt: serverTimestamp() });
    if ((o as any).at && o.promo && st === 'cancel') b.delete(doc(db, 'promoUses', (o as any).uid + '_' + o.promo));
    if ((st === 'cancel') !== (was === 'cancel')) o.items.forEach(i => {
      const p = productsRef.current.find(x => x.id === i.pid); if (!p || !okQty(i.qty)) return;
      b.update(doc(db, 'products', p.id), { stock: st === 'cancel' ? p.stock + i.qty : Math.max(0, p.stock - i.qty) });
    });
    try { await b.commit(); toast('Статус: ' + STAT[st]); } catch (e) { cErr(e); }
  }
  // ---- дополнительные фото товара: грузим, только когда их нужно показать
  const picC = useRef<Record<string, { at?: number; list: Pic[]; pr: Promise<Pic[]> }>>({}).current;
  const [, picTick] = useState(0);
  const picRef = (id: string) => doc(db, 'meta', 'photos_' + id);
  function loadPics(p: Product): Promise<Pic[]> {
    if (!p.pics) return Promise.resolve([]);
    const c = picC[p.id];
    if (c && c.at === p.picsAt) return c.pr;
    const n = picC[p.id] = { at: p.picsAt, list: c ? c.list : [], pr: Promise.resolve([] as Pic[]) };
    n.pr = getDoc(picRef(p.id)).then(d => { n.list = okPics(d.exists() && d.data().pics); picTick(x => x + 1); return n.list; });
    n.pr.catch(e => { console.warn('photos', e); if (picC[p.id] === n) delete picC[p.id]; });
    return n.pr;
  }
  const picsOf = (p: Product) => (p.pics && picC[p.id] ? picC[p.id].list : []);
  const photosOf = (p: Product): Pic[] => [...(p.img ? [{ img: p.img, c: p.imgColor || '' }] : []), ...picsOf(p)];
  // Фото выбранного цвета, а если его нет — главное
  const photoFor = (p: Product, c?: string) => (c && p.imgColor !== c && picsOf(p).find(x => x.c === c)?.img) || p.img || '';
  // pics — остальные фото; undefined — не трогаем то, что в базе
  async function saveProduct(id: string | null, data: Omit<Product, 'id' | 'created'> & { created?: number }, supId?: string, cost?: number, pics?: Pic[]) {
    const ref = id ? doc(db, 'products', id) : doc(collection(db, 'products'));
    const prev = id ? P(id) : null;
    const p = { ...(prev || {}), created: prev ? prev.created : Date.now(), ...data } as Product;
    const b = writeBatch(db), ch = !!pics && (pics.length > 0 || !!(prev && prev.pics));
    if (pics && ch) {
      p.pics = pics.length; p.picsAt = Date.now();
      if (pics.length) b.set(picRef(ref.id), { pics }); else b.delete(picRef(ref.id));
    }
    b.set(ref, clean(p));
    try {
      await b.commit();
      if (pics && ch) picC[ref.id] = { at: p.picsAt, list: pics, pr: Promise.resolve(pics) };
      if (supId !== undefined) await linkSup(ref.id, supId);
      if (cost !== undefined) await saveCost(ref.id, cost);
      toast(id ? 'Товар сохранён' : 'Товар добавлен'); return true;
    } catch (e) { cErr(e); return false; }
  }
  async function deleteProduct(id: string) {
    try {
      const b = writeBatch(db); b.delete(doc(db, 'products', id)); if (P(id)?.pics) b.delete(picRef(id));
      await b.commit(); await linkSup(id, ''); upd(l => { for (const k in l.carts) for (const x of Object.keys(l.carts[k])) if (pidOf(x) === id) delete l.carts[k][x]; }); toast('Товар удалён'); } catch (e) { cErr(e); }
  }

  // ---- себестоимость и прибыль (видит только владелец)
  const costOf = (pid: string) => { const h = costs[pid], k = h ? Object.keys(h).map(Number) : []; return k.length ? h[Math.max(...k)] : 0; };
  const costAt = (pid: string, t: number) => {
    const h = costs[pid]; if (!h) return 0;
    let c = 0;
    for (const x of Object.keys(h).map(Number).sort((a, b) => a - b)) if (!c || x <= t) c = h[x];
    return c;
  };
  async function saveCost(pid: string, c: number) {
    if (c === costOf(pid)) return;
    const h = { ...(costs[pid] || {}) }, now = Date.now(), last = Math.max(0, ...Object.keys(h).map(Number));
    // исправление в течение суток заменяет прошлую запись, а не создаёт новую
    if (c) h[last && now - last < DAY ? last : now] = c;
    await setDoc(doc(db, 'suppliers', COSTS), { name: 'Себестоимость (служебное)', pids: [], costs: { [pid]: c ? h : deleteField() } }, { mergeFields: ['name', 'pids', new FieldPath('costs', pid)] });
  }
  const wholeOf = (p: Product) => (p.whole > 0 ? Math.min(p.whole, retail(p)) : 0);
  // Выручка за товары без доставки, себестоимость и прибыль. Товары без себестоимости в прибыль не входят.
  // from и to — границы по дате заказа, без них считается всё время.
  function profitSum(from = 0, to = Infinity) {
    let rev = 0, cost = 0, miss = 0; const no = new Set<string>();
    orders.filter(o => o.status !== 'cancel' && o.date >= from && o.date < to).forEach(o => {
      const k = o.goods > 0 ? 1 - (o.disc || 0) / o.goods : 1;
      (o.items || []).forEach(i => { const c = costAt(i.pid, o.date), v = i.unit * i.qty * k; if (c) { rev += v; cost += c * i.qty; } else { miss += v; no.add(i.pid); } });
    });
    return { rev, cost, profit: rev - cost, miss, no: no.size };
  }
  // Садака: 10% от прибыли за неделю, с понедельника по воскресенье. ago — сколько недель назад. При убытке садака 0.
  function sadaka(ago: number) {
    const a = new Date(); a.setHours(0, 0, 0, 0); a.setDate(a.getDate() - (a.getDay() + 6) % 7 - ago * 7);
    const b = new Date(a); b.setDate(b.getDate() + 7);
    const x = profitSum(+a, +b);
    return { ...x, a, b, sum: Math.round(Math.max(0, x.profit) * 0.1) };
  }

  // ---- поставщики (видит только владелец; в товарах поставщик не хранится)
  const supsRef = useRef(sups); supsRef.current = sups;
  const supOf = (pid: string) => sups.find(x => (x.pids || []).includes(pid));
  const cleanSup = (o: Supplier) => clean(o as any);
  async function linkSup(pid: string, sid: string) {
    const list = supsRef.current, cur = list.find(x => (x.pids || []).includes(pid));
    if ((cur ? cur.id : '') === (sid || '')) return;
    const b = writeBatch(db); let n = 0;
    if (cur) { b.set(doc(db, 'suppliers', cur.id), cleanSup({ ...cur, pids: cur.pids.filter(x => x !== pid) })); n++; }
    const t = list.find(x => x.id === sid);
    if (t) { b.set(doc(db, 'suppliers', t.id), cleanSup({ ...t, pids: [...(t.pids || []), pid] })); n++; }
    if (n) await b.commit();
  }
  async function saveSupplier(id: string | null, data: Omit<Supplier, 'id' | 'created' | 'pids'>, pids: string[]) {
    const list = supsRef.current;
    const prev = id ? list.find(x => x.id === id) : null;
    const sid = id || doc(collection(db, 'suppliers')).id;
    const s: Supplier = { ...(prev || { created: Date.now() }), ...data, id: sid, pids: [...new Set(pids)] } as Supplier;
    const b = writeBatch(db);
    b.set(doc(db, 'suppliers', sid), cleanSup(s));
    list.forEach(o => { if (o.id !== sid && (o.pids || []).some(x => s.pids.includes(x))) b.set(doc(db, 'suppliers', o.id), cleanSup({ ...o, pids: o.pids.filter(x => !s.pids.includes(x)) })); });
    try { await b.commit(); toast(id ? 'Поставщик сохранён' : 'Поставщик добавлен'); return true; } catch (e) { cErr(e); return false; }
  }
  async function deleteSupplier(id: string) {
    try { await deleteDoc(doc(db, 'suppliers', id)); toast('Поставщик удалён. Товары остались в магазине.'); } catch (e) { cErr(e); }
  }

  // ---- рилсы
  const reels = useMemo(() => [...reelsRaw].sort((a, b) => b.created - a.created), [reelsRaw]);
  async function updateReel(id: string, title: string, pid: string) {
    try { await updateDoc(doc(db, 'reels', id), { title, pid }); toast('Сохранено'); return true; } catch (e) { cErr(e); return false; }
  }
  async function deleteReel(r: Reel) {
    const d = doc(db, 'reels', r.id);
    try {
      // части удаляем по номерам через REST: SDK не должен читать эти документы (см. reelbytes.ts)
      if (r.parts) for (let i = 0; i < r.parts; i++) await deletePart(r.id, i);
      if (r.path) await deleteObject(sref(storage, r.path)).catch(e => console.warn(e));
      await deleteDoc(d); toast('Рилс удалён'); return true;
    } catch (e) { cErr(e); return false; }
  }
  // Загрузка видео: сначала в Firebase Storage (нужен тариф Blaze), иначе частями в Firestore (до 40 МБ) — как на сайте
  async function uploadReel(bytes: Uint8Array, type: string, ext: string, meta: { title: string; pid: string; poster: string; dur: number }, onp: (p: number) => void) {
    const ref0 = doc(collection(db, 'reels')), id = ref0.id;
    const data: any = { ...meta, created: Date.now(), type, size: bytes.length };
    try {
      if (bytes.length > 200 * 1048576) throw Object.assign(new Error('big'), { big: 1 });
      const r = sref(storage, 'reels/' + id + ext);
      await new Promise<void>((ok, no) => {
        const task = uploadBytesResumable(r, bytes, { contentType: type, cacheControl: 'public,max-age=31536000' });
        task.on('state_changed', s => onp(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0), no, () => ok());
      });
      data.url = await getDownloadURL(r); data.path = r.fullPath;
    } catch (e: any) {
      if (e.big) throw e;
      console.warn('storage → firestore', e);
      if (bytes.length > 40 * 1048576) throw Object.assign(new Error('bigfs'), { bigfs: 1 });
      const PART = 950000, n = Math.ceil(bytes.length / PART); onp(0);
      for (let i = 0; i < n; i++) {
        await writePart(id, i, bytes.subarray(i * PART, (i + 1) * PART));
        onp((i + 1) / n);
      }
      data.parts = n;
    }
    await setDoc(ref0, data);
    return id;
  }
  async function reelParts(r: Reel): Promise<Uint8Array[]> {
    // через REST, по одной части: SDK Firestore в React Native падает на больших Bytes (см. reelbytes.ts)
    const out: Uint8Array[] = [];
    for (let i = 0; i < (r.parts || 0); i++) out.push(await readPart(r.id, i));
    return out;
  }
  async function saveSettings(s: Settings) {
    try { await setDoc(doc(db, 'meta', 'settings'), { ...s }); toast('Настройки сохранены'); } catch (e) { cErr(e); }
  }
  // ---- WhatsApp поддержки
  // ---- доставка и оплата: тексты и цены из настроек
  const term = (k: TermKey) => termOf(settings, k);
  const shipM = (id: string) => { const p = shipOf(settings, id).p; return p ? money(p) : 'бесплатно'; };
  const shipTx = () => `${term('dD')}, ${shipM('std')}. Экспресс ${term('eD')}, ${shipM('exp')}`;
  // Цены доставки можно менять, только когда правила базы читают их из meta/prices: старые отклонят заказ с другой ценой
  const [shipOk, setShipOk] = useState(false);
  useEffect(() => {
    setShipOk(false); if (!owner) return;
    let on = true;
    getDocFromServer(doc(db, 'shipCheck', 'x')).then(() => { if (on) setShipOk(true); }).catch(() => {});
    return () => { on = false; };
  }, [owner]);
  const waNum = () => { const d = normPh(settings.wa ?? WA_DEF); return d.length >= 10 ? d : ''; };
  const waUrl = (text: string) => 'https://wa.me/' + waNum() + (text ? '?text=' + encodeURIComponent(text) : '');
  // ---- демо-товары первой версии: удаляем из базы, когда входит владелец
  const cleaned = useRef(false);
  useEffect(() => {
    if (!owner || !loaded || cleaned.current) return;
    const a = products.filter(isDemo), r = reelsRaw.filter(x => String(x.id).startsWith('demo-'));
    cleaned.current = true;
    if (!a.length && !r.length) return;
    const b = writeBatch(db);
    a.forEach(p => b.delete(doc(db, 'products', p.id)));
    r.forEach(x => b.delete(doc(db, 'reels', x.id)));
    b.commit().then(() => toast('Демо-товары удалены: ' + a.length + ' шт')).catch(e => { cleaned.current = false; console.warn('clean', e); });
  }, [owner, loaded, products, reelsRaw]);

  return {
    products, loaded, loadErr, settings, reels, sups, supOf, costOf, wholeOf, profitSum, sadaka,
    saveSupplier, deleteSupplier, waNum, waUrl, term, shipM, shipTx, shipOk, updateReel, deleteReel, uploadReel, reelParts, orders, session, profile, owner, authReady, cart, favs, addrs, recent, cartCount, nNew,
    f, setF, ck, setCk, fCount, toastMsg, toast,
    P, money, retail, unitFor, isNew, sold, promos, filtered, calc,
    lines, inCart, needColor, pickColor, toggleFav, setCart, removeFromCart, repeatOrder, toCart, addRecent, delRecent, clearRecent, addAddr, delAddr,
    reviews, revsOf, rstat, myRev, boughtIn, saveReview, deleteReview,
    login, register, safe, logout, smsOn, smsSend, smsCheck, vConfig, vStart, vStatus, tgNotify, regCheck, registerSms, resetSms,
    placeOrder, setStatus, saveProduct, deleteProduct, saveSettings, loadPics, photosOf, photoFor,
  };
}

export type Shop = ReturnType<typeof useShopState>;
const Ctx = createContext<Shop | null>(null);
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const s = useShopState();
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}
export const useShop = () => useContext(Ctx)!;
// Загрузить остальные фото товара, когда экран показывает их (on)
export function usePics(p: Product | null | undefined, on: boolean) {
  const s = useShop();
  useEffect(() => { if (p && on && p.pics) s.loadPics(p).catch(() => {}); }, [p?.id, p?.picsAt, on]);
}
