// 실제 배포된 사이트를 앱 모드로 열어 반응 탭을 여러 폭에서 찍고, 게임 칩을 하나씩 눌러 가로 넘침을 찾습니다.
import {chromium} from 'playwright';
import {mkdirSync, appendFileSync} from 'node:fs';
const WS = (process.env.W || '320,360,375,390,412,430').split(',').map(Number);
const browser = await chromium.launch();
mkdirSync('out', {recursive: true});
const log = s => appendFileSync('out/live.txt', s + '\n');
const diagFn = () => { const W = innerWidth, o = [`sw=${document.documentElement.scrollWidth} iw=${W} mode=${document.documentElement.dataset.mode} hash=${location.hash}`]; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; let clipped = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') { clipped = true; break; } } if (!clipped && (r.right > W + 1 || r.left < -1) && o.length < 20) o.push(`  OUT ${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0,30)} l=${Math.round(r.left)} r=${Math.round(r.right)}`); }); const vis = [...document.querySelectorAll('.view')].filter(v => v.offsetParent).map(v => v.id); o.push(`  visible views=${vis}`); return o.join('\n'); };
for (const W of WS) {
  for (const zoom of [1, 1.3]) {
    const ctx = await browser.newContext({viewport: {width: W, height: 800}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36'});
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
    if (zoom !== 1) await page.addInitScript(z => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = `html{-webkit-text-size-adjust:${z*100}%;text-size-adjust:${z*100}%}`; document.head.appendChild(s); document.querySelectorAll('*').forEach(()=>{}); }); }, zoom);
    await page.goto(`https://hyerin-nacho.github.io/game-briefing/?app=1&t=${Date.now()}`, {waitUntil: 'networkidle'});
    if (zoom !== 1) await page.evaluate(z => { for (const e of document.querySelectorAll('body *')) { const fs = parseFloat(getComputedStyle(e).fontSize); e.dataset.fs = fs; } for (const e of document.querySelectorAll('body *')) e.style.fontSize = (parseFloat(e.dataset.fs) * z) + 'px'; }, zoom);
    const has = await page.evaluate(() => document.documentElement.outerHTML.includes('.gtabs button,.rolebar'));
    log(`== W=${W} zoom=${zoom} fixDeployed=${has}`);
    // 아래 탭 바에서 반응 누르기 (실제 손가락처럼)
    const tab = page.locator('nav button, nav a, .tabs button, .tabs a').filter({hasText: '반응'}).first();
    if (await tab.count()) await tab.tap(); else await page.evaluate(() => location.hash = '#reaction');
    await page.waitForTimeout(600);
    log(await page.evaluate(diagFn));
    await page.screenshot({path: `out/live-${W}-z${zoom}-react.png`, fullPage: true});
    await page.screenshot({path: `out/live-${W}-z${zoom}-react-top.png`});
    const chips = await page.locator('#v-reaction .gtabs button:visible, .gtabs button:visible').count();
    log(`  chips=${chips}`);
    for (let i = 0; i < Math.min(chips, 12); i++) {
      await page.locator('.gtabs button:visible').nth(i).tap().catch(e => log('  tapfail ' + e.message.slice(0,80)));
      await page.waitForTimeout(300);
      const d = await page.evaluate(diagFn);
      const name = await page.locator('.gtabs button:visible').nth(i).innerText().catch(() => '?');
      log(`  chip ${i} ${name.replace(/\s+/g,' ').slice(0,20)} :: ${d.split('\n')[0]}${d.includes('OUT') ? '\n' + d : ''}`);
      if (W === 360 && zoom === 1) await page.screenshot({path: `out/live-360-chip${i}.png`, fullPage: true});
    }
    // 검색창에 글자 입력
    const q = page.locator('input[type=search]:visible, input:visible').first();
    if (await q.count()) { await q.tap(); await q.fill('리니지'); await page.waitForTimeout(300); log('  after search :: ' + (await page.evaluate(diagFn)).split('\n')[0]); if (W === 360) await page.screenshot({path: `out/live-${W}-z${zoom}-search.png`}); }
    if (errs.length) log('  ERRORS ' + errs.slice(0,5).join(' | '));
    await ctx.close();
  }
}
await browser.close();
