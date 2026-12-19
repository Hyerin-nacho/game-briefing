// 매일 읽기 시안: 홈(오늘 할 일)·넘기며 읽기·공고 스크랩·브리핑 저장 버튼
import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const html = readFileSync('after.html', 'utf8');
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
const ctx = await browser.newContext({viewport: {width: 360, height: 800}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
const page = await ctx.newPage(); await page.clock.setFixedTime(new Date('2026-12-20T09:30:00+09:00'));
await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/') || u.pathname.includes('/data/')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
await page.addInitScript(() => {
  window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}};
  if (!localStorage.getItem('gb-daily')) {
    localStorage.setItem('gb-daily', JSON.stringify({'2026-12-17': {art: 3, rank: 1, job: 1}, '2026-12-18': {art: 4, rank: 1, job: 1}, '2026-12-19': {art: 3, rank: 1, job: 1}, '2026-12-20': {art: 1, rank: 1}}));
    localStorage.setItem('gb-jobs', JSON.stringify([{id: '1', u: 'https://www.gamejob.co.kr', t: '2027 신입 사업PM (예시)', co: '예시 회사', due: '2026-12-23', at: '2026-12-19'}, {id: '2', u: '', t: '라이브 운영 신입 (예시)', co: '예시 회사 2', due: '2027-01-08', at: '2026-12-19'}]));
  }
});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto('https://hyerin-nacho.github.io/game-briefing/?app=1', {waitUntil: 'networkidle'}); await page.waitForTimeout(800);
await page.screenshot({path: 'out/t10-home.png'});
await page.locator('.rdgo').tap(); await page.waitForTimeout(500); await page.screenshot({path: 'out/t10-reader.png'});
await page.locator('[data-next]').tap(); await page.waitForTimeout(300); await page.screenshot({path: 'out/t10-reader2.png'});
await page.locator('[data-x]').tap(); await page.waitForTimeout(400);
await page.evaluate(() => { location.hash = '#jobs'; }); await page.waitForTimeout(500); await page.screenshot({path: 'out/t10-jobs.png'});
await page.evaluate(() => { location.hash = '#briefing'; }); await page.waitForTimeout(500);
await page.locator('section.week:not([hidden]) .cat').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({path: 'out/t10-brief.png'});
appendFileSync('out/t10.txt', 'errs=' + errs.join('|') + ' sw=' + await page.evaluate(() => document.documentElement.scrollWidth) + '\n');
await browser.close();
