// Убирает фон у фото товара. Сама обработка идёт на странице сайта fon.html (тот же код, что в панели на сайте),
// приложение открывает её в невидимом WebView. Фото с телефона никуда не отправляется.
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE } from '../data';
import { PHBG } from '../theme';

export type CutResult = { url: string; plain: boolean };
export type Cutter = { cut: (img: string, mode: 'auto' | 'plain') => Promise<CutResult> };
type Job = { id: number; js: string; ok: (r: CutResult) => void; no: (e: Error) => void; tm: ReturnType<typeof setTimeout> };

export const BgCutter = forwardRef<Cutter>(function BgCutter(_, ref) {
  const web = useRef<WebView<{}>>(null), ready = useRef(false), n = useRef(0), jobs = useRef(new Map<number, Job>()).current;
  const end = (id: number, f: (j: Job) => void) => { const j = jobs.get(id); if (j) { clearTimeout(j.tm); jobs.delete(id); f(j); } };
  const fail = (m: string) => { ready.current = false; [...jobs.keys()].forEach(id => end(id, j => j.no(new Error(m)))); };
  useEffect(() => () => fail('closed'), []);
  useImperativeHandle(ref, () => ({
    cut: (img, mode) => new Promise((ok, no) => {
      const id = ++n.current;
      // если страница не открылась в прошлый раз, пробуем ещё
      if (!ready.current && id > 1) web.current?.reload();
      const tm = setTimeout(() => end(id, j => j.no(new Error('timeout'))), 120000);
      const js = `run(${id},${JSON.stringify(img)},${JSON.stringify(PHBG)},${JSON.stringify(mode)});true;`;
      jobs.set(id, { id, js, ok, no, tm });
      if (ready.current) web.current?.injectJavaScript(js);
    }),
  }), []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <WebView<{}> ref={web} source={{ uri: SITE + 'fon.html' }} originWhitelist={['https://*']} onError={() => fail('load')} onHttpError={() => fail('http')} onContentProcessDidTerminate={() => { fail('memory'); web.current?.reload(); }}
        onMessage={e => {
          let m: any; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
          if (m.ready) { ready.current = true; jobs.forEach(j => web.current?.injectJavaScript(j.js)); return; }
          if (!m.id) { fail(m.err || 'page'); return; }
          end(m.id, j => (m.err ? j.no(new Error(m.err)) : j.ok({ url: m.url || '', plain: !!m.plain })));
        }} />
    </View>
  );
});
