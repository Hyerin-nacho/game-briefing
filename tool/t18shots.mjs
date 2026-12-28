import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const html = readFileSync('after.html', 'utf8'); mkdirSync('out', {recursive: true});
const browser = await chromium.launch(); const errs = [];
async function mk(app){
  const ctx = await browser.newContext({serviceWorkers: 'block', viewport: app ? {width: 360, height: 780} : {width: 1280, height: 860}, deviceScaleFactor: app ? 2 : 1, isMobile: app, hasTouch: app, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
  const page = await ctx.newPage(); await page.clock.setFixedTime(new Date('2026-12-28T20:30:00+09:00'));
  await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/') || u.pathname.includes('/data/')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('https://hyerin-nacho.github.io/game-briefing/' + (app ? '?app=1' : '?me=1'), {waitUntil: 'networkidle'}); await page.waitForTimeout(500); return page;
}
const p = await mk(true);
await p.screenshot({path: 'out/t18-a1home.png'});
await p.evaluate(() => { location.hash = '#find'; }); await p.waitForTimeout(300); await p.screenshot({path: 'out/t18-a2find.png'});
await p.fill('#fdQ', '도깨비의세계'); await p.waitForTimeout(300); await p.screenshot({path: 'out/t18-a3game.png'});
await p.fill('#fdQ', '리텐션'); await p.waitForTimeout(300); await p.screenshot({path: 'out/t18-a4term.png'});
await p.evaluate(() => { location.hash = '#read'; }); await p.waitForTimeout(400); await p.evaluate(() => { const t = document.querySelector('#reader .rd-terms details'); if (t) t.open = true; const c = document.querySelector('#reader .rd-card'); if (c) c.scrollTop = 9999; }); await p.waitForTimeout(200); await p.screenshot({path: 'out/t18-a5reader.png'});
const sw1 = await p.evaluate(() => document.documentElement.scrollWidth);
const q = await mk(false);
await q.screenshot({path: 'out/t18-p1top.png'});
await q.click('header .hfind'); await q.waitForTimeout(300); await q.fill('#fdQ', '로스트아크'); await q.waitForTimeout(300); await q.screenshot({path: 'out/t18-p2find.png'});
appendFileSync('out/t18.txt', 'errs=' + errs.join('|') + ' sw=' + sw1 + '\n');
await browser.close();
