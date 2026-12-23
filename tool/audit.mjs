// 디자인·속도 점검: 작은 글씨, 작은 터치 영역, 대비 부족, DOM 수, 로딩 시간
import {chromium} from 'playwright';
import {mkdirSync, writeFileSync} from 'node:fs';
const SRC = process.env.SRC || 'live';
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
const res = {};
for (const [name, vw, app] of [['app360', 360, true], ['pc1280', 1280, false]]) {
  const ctx = await browser.newContext({serviceWorkers: 'block', viewport: {width: vw, height: 800}, deviceScaleFactor: 1, isMobile: app, hasTouch: app, locale: 'ko-KR', timezoneId: 'Asia/Seoul'});
  const page = await ctx.newPage();
  if (app) await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
  if (SRC !== 'live') { const {readFileSync} = await import('node:fs'); const html = readFileSync(SRC, 'utf8'); await page.route(u => u.pathname === '/game-briefing/', r => r.fulfill({contentType: 'text/html; charset=utf-8', body: html})); }
  const t0 = Date.now(); await page.goto('https://hyerin-nacho.github.io/game-briefing/' + (app ? '?app=1' : '?me=1'), {waitUntil: 'load'}); const tLoad = Date.now() - t0;
  const perf = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}, p = performance.getEntriesByName('first-contentful-paint')[0]; return {dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), fcp: Math.round(p ? p.startTime : 0), bytes: n.transferSize || 0, html: document.documentElement.outerHTML.length, nodes: document.getElementsByTagName('*').length, styles: [...document.querySelectorAll('style')].reduce((a, s) => a + s.textContent.length, 0), scripts: [...document.querySelectorAll('script')].reduce((a, s) => a + s.textContent.length, 0), fonts: performance.getEntriesByType('resource').filter(r => /woff|font/.test(r.name)).map(r => r.name.split('/').pop() + ':' + Math.round(r.transferSize / 1024) + 'KB')}; });
  const tabs = app ? ['#home', '#briefing', '#reaction', '#analysis', '#terms', '#jobs'] : ['#briefing', '#reaction', '#analysis', '#jobs', '#terms'];
  const out = {tLoad, perf, tabs: {}};
  for (const h of tabs) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(500); await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({path: `out/${SRC === 'live' ? 'b' : 'a'}-${name}-${h.slice(1)}.png`}); if (h === '#briefing') await page.screenshot({path: `out/${SRC === 'live' ? 'b' : 'a'}-${name}-briefing-full.png`, fullPage: true});
    out.tabs[h] = await page.evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden],details:not([open]) > :not(summary)'); };
      const rgb = c => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
      const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if ((c[3] ?? 1) > .5) return c; } return [239, 238, 233]; };
      const small = {}, low = {}, tiny = []; let texts = 0;
      const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      while (W.nextNode()) { const t = W.currentNode; if (!t.textContent.trim()) continue; const e = t.parentElement; if (!e || seen.has(e) || !vis(e) || e.closest('script,style')) continue; seen.add(e); texts++;
        const s = getComputedStyle(e), fs = parseFloat(s.fontSize), key = (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.tagName.toLowerCase());
        if (fs < 13) small[key + ' ' + fs] = (small[key + ' ' + fs] || 0) + 1;
        const fg = rgb(s.color), bg = bgOf(e), a = fg[3] ?? 1, mix = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a)), op = parseFloat(s.opacity);
        const L1 = lum(mix), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
        const need = (fs >= 18.66 || (fs >= 14 && +s.fontWeight >= 700)) ? 3 : 4.5;
        if (cr < need || op < .7) low[key + ' ' + cr.toFixed(2)] = (low[key + ' ' + cr.toFixed(2)] || 0) + 1; }
      document.querySelectorAll('a,button,summary,select,input,[role=tab]').forEach(e => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.height < 40 && !e.closest('p,li.inl')) tiny.push((e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.tagName.toLowerCase()) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
      const tc = {}; tiny.forEach(k => { const kk = k.replace(/ \d+x/, ' x'); tc[kk] = (tc[kk] || 0) + 1; });
      return {texts, small, low, tiny: tc, sw: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight};
    });
  }
  res[name] = out; await ctx.close();
}
if (SRC === 'live') { const c = await browser.newContext({serviceWorkers: 'block', viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul'}); const pg = await c.newPage(); await pg.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; }); await pg.goto('https://hyerin-nacho.github.io/game-briefing/?app=1#briefing', {waitUntil: 'networkidle'}); await pg.waitForTimeout(1500); res.check = await pg.evaluate(() => ({order: [...document.querySelector('#v-brief section.week').children].slice(0, 4).map(e => e.className).join('|'), m: (document.getElementById('mAsof') || {}).textContent, rk5: (document.querySelector('.rk5s') || {}).textContent, ios: window.gbRankLabel && window.gbIos ? window.gbRankLabel('ios', window.gbIos) : 'none'})); await c.close(); }
writeFileSync('out/audit-' + (SRC === 'live' ? 'live' : 'new') + '.json', JSON.stringify(res, null, 1));
await browser.close();
