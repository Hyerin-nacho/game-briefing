// 보관함 시안: 홈·넘겨 읽기·보관함(기사/공고/용어)·공고 스크랩
import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const html = readFileSync('after.html', 'utf8');
const browser = await chromium.launch(); mkdirSync('out', {recursive: true}); appendFileSync('out/t17.txt', 'start\n');
const ctx = await browser.newContext({serviceWorkers: 'block', viewport: {width: 360, height: 780}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
const page = await ctx.newPage(); await page.clock.setFixedTime(new Date('2026-12-28T20:30:00+09:00'));
await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (!process.env.LIVE && (u.pathname.endsWith('/') || u.pathname.endsWith('index.html'))) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/') || u.pathname.includes('/data/')) return r.continue(); return process.env.LIVE ? r.continue() : r.fulfill({status: 404, body: ''}); });
await page.addInitScript(() => {
  window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}};
});
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push('C:' + m.text().slice(0, 200)); });
const U = 'https://hyerin-nacho.github.io/game-briefing/?app=1';
await page.goto(U, {waitUntil: 'networkidle'});
// 예시 기록 심기 (실제 기사 데이터에서 골라 저장·읽음)
await page.evaluate(() => {
  const B = JSON.parse(document.getElementById('briefing-data').textContent), it = B.weeks[0].items, p = s => String(s || '').replace(/\*\*/g, '');
  const r = {}; it.slice(0, 2).forEach(i => r[i.url] = '2026-12-28'); B.weeks[1].items.slice(0, 9).forEach(i => r[i.url] = '2026-12-26');
  localStorage.setItem('gb-read', JSON.stringify(r));
  localStorage.setItem('gb-saved', JSON.stringify([it[1], it[4], B.weeks[1].items[2]].map(i => ({u: i.url, t: p(i.title), s: i.src, d: i.date, at: '2026-12-27'})).map((x, k) => k === 0 ? Object.assign(x, {m: '부담을 줄인다는 공지 뒤에 보상을 바로 붙여 이탈을 막는 운영 순서가 눈에 띔'}) : k === 1 ? Object.assign(x, {m: '신규 이용자가 따라잡는 기간을 숫자로 보여 주면 복귀 유저 설득에 좋겠음'}) : x)));
  localStorage.setItem('gb-daily', JSON.stringify({'2026-12-16': {art: 3, rank: 1, job: 1}, '2026-12-17': {art: 3, rank: 1, job: 1}, '2026-12-26': {art: 4, rank: 1, job: 1}, '2026-12-19': {art: 3, rank: 1, job: 1}, '2026-12-28': {art: 2, rank: 1}}));
  localStorage.setItem('gb-jobs', JSON.stringify([{id: '1', u: 'https://www.gamejob.co.kr', t: '2027 신입 사업PM (예시)', co: '예시 회사 A', due: '2026-12-23', at: '2026-12-26', st: 1}, {id: '2', u: '', t: '라이브 운영 신입 (예시)', co: '예시 회사 B', due: '2027-01-12', at: '2026-12-27', st: 0}, {id: '3', u: '', t: '게임 마케팅 인턴 (예시)', co: '예시 회사 C', due: '2026-12-12', at: '2026-12-05', st: 2}]));
  const T = Object.keys(JSON.parse(document.getElementById('reaction-data').textContent).termCards || {});
  const fs = {}; T.slice(0, 3).forEach((t, i) => fs[t] = {box: 2, due: i < 2 ? '2026-12-24' : '2026-12-19'}); localStorage.setItem('game-analysis-cards-v1', JSON.stringify(fs));
});
await page.goto(U, {waitUntil: 'networkidle'}); await page.waitForTimeout(700);
try {
const shot = async n => { await page.waitForTimeout(350); await page.screenshot({path: `out/t17-${n}.png`}); };
appendFileSync('out/t17.txt', 'dbg=' + await page.evaluate(() => [typeof window.gbTodoHTML, typeof window.gbVault, typeof window.gbJobRow, [...document.scripts].filter(x => x.textContent.includes('매일 읽게')).length, document.documentElement.outerHTML.length].join(',')) + ' errs=' + errs.join('|') + '\n'); appendFileSync('out/t17.txt', 'td=' + await page.evaluate(() => document.querySelectorAll('.td').length + ' hash=' + location.hash + ' home=' + (document.getElementById('v-home') || {}).hidden) + '\n'); await page.evaluate(() => window.scrollTo(0, 0)); await shot('1home');
await page.evaluate(() => { const v = document.querySelector('a.vault'); if (v) { v.scrollIntoView({block: 'end'}); window.scrollBy(0, 40); } }); await shot('2home2');
await page.evaluate(() => { location.hash = '#read'; }); await page.waitForTimeout(300); for (let k = 0; k < 25; k++) { if (await page.locator('#reader textarea[data-memo]').count()) break; await page.locator('#reader [data-next]').tap(); await page.waitForTimeout(80); } await shot('3reader');
await page.evaluate(() => { location.hash = '#saved'; }); await shot('4vault-art');
await page.locator('#vault [data-seg=job]').tap(); await shot('5vault-job');
await page.locator('#vault [data-seg=card]').tap(); await shot('6vault-card');
await page.evaluate(() => { location.hash = '#jobs'; }); await page.waitForTimeout(300); await page.evaluate(() => window.scrollTo(0, 0)); await shot('7jobs');
} catch (e) { errs.push('STEP ' + e.message.split('\n')[0]); appendFileSync('out/t17.txt', 'dom=' + await page.evaluate(() => ['#vault', '#reader', '.td', 'a.vault', '#scrap'].map(q => q + ':' + document.querySelectorAll(q).length).join(',') + ' mode=' + document.documentElement.dataset.mode + ' hash=' + location.hash) + '\n'); }
const sw = await page.evaluate(() => document.documentElement.scrollWidth);
appendFileSync('out/t17.txt', 'errs=' + errs.join('|') + ' sw=' + sw + '\n');
await browser.close();
