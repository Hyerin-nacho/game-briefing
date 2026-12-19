// 휴대폰 폭 화면 캡처: before.html / after.html 를 GitHub 사이트 주소로 띄워 탭마다 찍습니다.
import {chromium} from 'playwright';
import {readFileSync, mkdirSync} from 'node:fs';
const WS = (process.env.W || '360').split(',').map(Number);
const files = (process.env.FILES || 'after').split(',');
const views = (process.env.ONLY ? [['react', '#reaction']] : [['brief', ''], ['react', '#reaction'], ['anal', '#analysis'], ['jobs', '#jobs'], ['terms', '#terms'], ['cards', '#cards']]);
const browser = await chromium.launch();
mkdirSync('out', {recursive: true});
for (const W of WS) { const H = W > 800 ? 900 : 812;
for (const f of files) {
  const html = readFileSync(`${f}.html`, 'utf8');
  for (const [name, hash] of views) {
    for (const mode of ['me', 'public', 'app']) {
      if (mode === 'app' && (name !== 'terms' || W > 800)) continue;
      if (mode === 'public' && !['brief', 'anal'].includes(name)) continue;
      const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: W > 800 ? 1 : 2, isMobile: W <= 800 && !process.env.NOMOB, hasTouch: W <= 800, locale: 'ko-KR', timezoneId: 'Asia/Seoul', userAgent: W > 800 ? undefined : 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});
      const page = await ctx.newPage();
      await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => {
        const u = new URL(r.request().url());
        if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html});
        if (u.pathname.includes('/icons/')) return r.fulfill({path: 'icons/' + u.pathname.split('/').pop()});
        return r.fulfill({status: 404, body: ''});
      });
      if (mode === 'app') await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
      const url = `https://hyerin-nacho.github.io/game-briefing/${mode === 'me' ? '?me=1' : mode === 'app' ? '?app=1' : '?me=0'}${hash}`;
      await page.goto(url, {waitUntil: 'networkidle'}).catch(() => {});
      await page.waitForTimeout(800);
      const diag = await page.evaluate(() => { const W = innerWidth, o = [`sw=${document.documentElement.scrollWidth} bw=${document.body.scrollWidth} iw=${W} vv=${visualViewport && visualViewport.scale}`]; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); let clipped = false; for (let a = e.parentElement; a; a = a.parentElement) { const ox = getComputedStyle(a).overflowX; if (a === document.body || a === document.documentElement) break; if (ox !== 'visible') { clipped = true; break; } } if (!clipped && r.right > W + 1 && o.length < 25) { const cs = getComputedStyle(e); o.push(`${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0,30)} w=${Math.round(r.width)} l=${Math.round(r.left)} disp=${cs.display} ov=${cs.overflowX} pos=${cs.position}`); } }); return o; });
      (await import('node:fs')).appendFileSync('out/diag.txt', `${f} ${mode} ${name} ${W}\n  ` + diag.join('\n  ') + '\n');
      const wide = await page.evaluate(() => { const W = innerWidth, out = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 0 && r.right > W + 1 && out.length < 12) out.push(`${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0,40)} w=${Math.round(r.width)} r=${Math.round(r.right)}`); }); return out; });
      if (wide.length) (await import('node:fs')).appendFileSync('out/wide.txt', `${f} ${mode} ${name}\n  ` + wide.join('\n  ') + '\n');
      await page.screenshot({path: `out/${f}-${W}-${mode}-${name}.png`, fullPage: true});
      if (name === 'anal' && mode === 'me') { await page.evaluate(() => document.querySelectorAll('details.fold').forEach(d => { if (d.querySelector('#anVs')) d.open = true; })); await page.waitForTimeout(300); await page.locator('#anVs').screenshot({path: `out/${f}-${W}-vs.png`}).catch(e => console.log(e.message)); }
      await ctx.close();
    }
  }
}
}
await browser.close();
