// Расчёты в приложении должны совпадать с сайтом: сравниваем копию shop-core.js с опубликованной
import { readFileSync } from 'node:fs';
const url = 'https://raw.githubusercontent.com/emirlannnn/uyut-dom-shop/main/shop-core.js';
const r = await fetch(url);
if (!r.ok) throw new Error(url + ': ' + r.status);
if (await r.text() !== readFileSync(new URL('../src/shop-core.js', import.meta.url), 'utf8')) { console.error('src/shop-core.js отличается от сайта: ' + url); process.exit(1); }
console.log('shop-core.js совпадает с сайтом');
