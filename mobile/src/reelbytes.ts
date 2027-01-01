// Части видео рилсов (reels/{id}/parts/{000..}) читаем и пишем через REST API Firestore, а не через SDK.
// Причина: SDK Firestore в React Native декодирует поле Bytes через String.fromCharCode.apply(...)
// с массивом в ~1 млн элементов — на телефоне это «Maximum call stack size exceeded» (ошибка b815),
// после которой весь Firestore перестаёт работать. Документы частей SDK не должен видеть вообще.
import { auth } from './firebase';
import { FIREBASE } from './config';

const EMU = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR;
const BASE = (EMU ? `http://${EMU}:8080` : 'https://firestore.googleapis.com')
  + `/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOK = new Uint8Array(256);
for (let i = 0; i < 64; i++) LOOK[A.charCodeAt(i)] = i;
LOOK['-'.charCodeAt(0)] = 62; LOOK['_'.charCodeAt(0)] = 63; // на случай base64url

export function b64decode(s: string): Uint8Array {
  s = s.replace(/[^A-Za-z0-9+/\-_]/g, '');
  const n = s.length, out = new Uint8Array(Math.floor(n * 3 / 4));
  let o = 0, i = 0;
  for (; i + 4 <= n; i += 4) {
    const v = (LOOK[s.charCodeAt(i)] << 18) | (LOOK[s.charCodeAt(i + 1)] << 12) | (LOOK[s.charCodeAt(i + 2)] << 6) | LOOK[s.charCodeAt(i + 3)];
    out[o++] = v >> 16; out[o++] = (v >> 8) & 255; out[o++] = v & 255;
  }
  const r = n - i;
  if (r >= 2) {
    const v = (LOOK[s.charCodeAt(i)] << 18) | (LOOK[s.charCodeAt(i + 1)] << 12) | (r === 3 ? LOOK[s.charCodeAt(i + 2)] << 6 : 0);
    out[o++] = v >> 16; if (r === 3) out[o++] = (v >> 8) & 255;
  }
  return out.subarray(0, o);
}

export function b64encode(b: Uint8Array): string {
  const chunks: string[] = []; let cur: string[] = [];
  let i = 0;
  for (; i + 3 <= b.length; i += 3) {
    const v = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
    cur.push(A[v >> 18] + A[(v >> 12) & 63] + A[(v >> 6) & 63] + A[v & 63]);
    if (cur.length === 8192) { chunks.push(cur.join('')); cur = []; }
  }
  const r = b.length - i;
  if (r) {
    const v = (b[i] << 16) | (r === 2 ? b[i + 1] << 8 : 0);
    cur.push(A[v >> 18] + A[(v >> 12) & 63] + (r === 2 ? A[(v >> 6) & 63] : '=') + '=');
  }
  chunks.push(cur.join(''));
  return chunks.join('');
}

async function headers(): Promise<Record<string, string>> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const u = auth.currentUser;
  if (u) h.Authorization = 'Bearer ' + await u.getIdToken();
  return h;
}
const partUrl = (id: string, i: number) => `${BASE}/reels/${encodeURIComponent(id)}/parts/${String(i).padStart(3, '0')}`;

async function check(res: Response) {
  if (res.ok) return;
  let msg = 'HTTP ' + res.status;
  try { const j = await res.json(); msg = j?.error?.message || msg; } catch { /* пусто */ }
  throw Object.assign(new Error(msg), { code: res.status === 403 ? 'permission-denied' : 'http-' + res.status });
}

export async function readPart(id: string, i: number): Promise<Uint8Array> {
  const res = await fetch(partUrl(id, i) + '?mask.fieldPaths=d', { headers: await headers() });
  await check(res);
  const j = await res.json();
  const b = j?.fields?.d?.bytesValue;
  if (typeof b !== 'string') throw new Error('incomplete');
  return b64decode(b);
}

export async function writePart(id: string, i: number, bytes: Uint8Array) {
  const res = await fetch(partUrl(id, i), {
    method: 'PATCH', headers: await headers(),
    body: JSON.stringify({ fields: { d: { bytesValue: b64encode(bytes) } } }),
  });
  await check(res);
}

export async function deletePart(id: string, i: number) {
  const res = await fetch(partUrl(id, i), { method: 'DELETE', headers: await headers() });
  if (res.status !== 404) await check(res);
}
