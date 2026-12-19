// 게임 분석 폰 알림 보내기
// 사용: node send.mjs <brief|deadline|review|test> [--dry]
//   brief    월요일: 최신 주차 브리핑 요약
//   article  화~일 아침: 최신 주차 기사 중 '오늘의 기사' 하나 (분류를 돌아가며)
//   deadline 매일 아침: 내일 마감인 신입 공고 (없으면 보내지 않음)
//   review   매일 저녁: 오늘 복습할 지표 카드 안내
//   test     시험 알림
// 비밀 키는 GitHub Secrets의 FIREBASE_SERVICE_ACCOUNT(서비스 계정 JSON)로만 받습니다.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const kind = process.argv[2] || 'test';
const dry = process.argv.includes('--dry');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const block = id => {
  const m = html.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`));
  return m ? JSON.parse(m[1]) : {};
};
const B = block('briefing-data'), R = block('reaction-data');

// 서울 날짜
const kst = (addDays = 0) => {
  const d = new Date(Date.now() + 9 * 3600e3 + addDays * 864e5);
  return d.toISOString().slice(0, 10);
};
const plain = s => String(s || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const firstSentence = s => (plain(s).match(/^.*?(?:다\.|요\.|\.)(?=\s|$)/) || [plain(s)])[0];

function build(){
  if (kind === 'brief') {
    const w = (B.weeks || [])[0];
    if (!w) return null;
    // 범위 끝날짜(예: 2026.12.07 – 12.13)가 8일보다 오래됐으면 아직 업데이트 전으로 봅니다
    const y = (w.range.match(/^(\d{4})/) || [])[1], end = (w.range.match(/(\d{1,2})\.(\d{1,2})\s*$/) || []);
    const endIso = y && end[1] ? `${y}-${end[1].padStart(2, '0')}-${end[2].padStart(2, '0')}` : '';
    const stale = endIso && endIso < kst(-8);
    if (stale) return {title: '이번 주 브리핑이 아직 올라오지 않았습니다', body: `지금 보이는 최신 브리핑은 ${w.label}(${w.range})입니다.`, url: './#briefing', tag: 'brief'};
    const lines = (w.summary || []).slice(0, 3).map(s => '· ' + cut(firstSentence(s).replace(/^[^:]{1,12}:\s*/, ''), 60));
    return {title: `${w.label} 게임 브리핑`, body: lines.join('\n'), url: './#briefing', tag: 'brief'};
  }
  if (kind === 'article') {
    const w = (B.weeks || [])[0], items = (w && w.items) || [];
    if (!items.length) return null;
    // 분류별로 한 건씩 번갈아 놓은 순서에서, 월요일=0 기준 오늘 요일 번째 기사를 고릅니다 (화요일=1번째)
    const order = ['mmo', 'gacha', 'mobile', 'pc', 'biz'], by = {};
    items.forEach(x => (by[x.cat] = by[x.cat] || []).push(x));
    const cats = [...order.filter(c => by[c]), ...Object.keys(by).filter(c => !order.includes(c))], mix = [];
    for (let i = 0; mix.length < items.length; i++) cats.forEach(c => by[c][i] && mix.push(by[c][i]));
    const dow = (new Date(Date.now() + 9 * 3600e3).getUTCDay() + 6) % 7;   // 월0 … 일6
    const x = mix[(Math.max(dow, 1) - 1) % mix.length];
    return {title: `오늘의 기사 · ${cut(plain(x.title), 40)}`, body: cut(firstSentence(x.sum), 90) + (x.src ? ` (${x.src} ${x.date || ''})`.replace(' )', ')') : ''), url: './#briefing', tag: 'article'};
  }
  if (kind === 'deadline') {
    const tmr = kst(1), hits = [];
    for (const c of (R.companies || {}).list || []) for (const j of c.jobs || []) if (j[3] === tmr) hits.push(`${c.name} · ${plain(j[0])}`);
    if (!hits.length) { console.log(`내일(${tmr}) 마감인 신입 공고가 없어 보내지 않습니다.`); return null; }
    return {title: `내일 마감 신입 공고 ${hits.length}건`, body: hits.slice(0, 3).map(s => '· ' + cut(s, 60)).join('\n') + (hits.length > 3 ? `\n외 ${hits.length - 3}건` : ''), url: './#jobs', tag: 'deadline'};
  }
  if (kind === 'review') {
    const terms = Object.keys(R.termCards || {});
    const t = terms.length ? terms[Math.floor(Date.now() / 864e5) % terms.length] : '';
    return {title: '오늘 복습할 지표 카드가 있어요', body: t ? `오늘의 용어: ${t}. 눌러서 몇 장 남았는지 확인해 보세요.` : '눌러서 몇 장 남았는지 확인해 보세요.', url: './#cards', tag: 'review'};
  }
  if (kind === 'test') return {title: '게임 분석 알림 시험', body: '알림이 잘 도착했습니다. 누르면 사이트가 열립니다.', url: './', tag: 'test'};
  throw new Error(`알 수 없는 종류: ${kind}`);
}

const note = build();
if (!note) process.exit(0);
console.log(`[${kind}] ${note.title}\n${note.body}\n→ ${note.url}`);
if (dry) process.exit(0);

const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!sa) { console.log('::error::GitHub Secrets에 FIREBASE_SERVICE_ACCOUNT가 없습니다.'); process.exit(1); }
const {initializeApp, cert} = await import('firebase-admin/app');
const {getMessaging} = await import('firebase-admin/messaging');
const {getFirestore} = await import('firebase-admin/firestore');
initializeApp({credential: cert(JSON.parse(sa))});
const db = getFirestore();
const snap = await db.collection('pushTokens').get();
const docs = snap.docs.filter(d => !Array.isArray(d.get('topics')) || kind === 'test' || d.get('topics').includes(kind));
if (!docs.length) {
  console.log('::warning::알림을 켠 기기가 없습니다. 폰에서 사이트의 "알림 받기"를 먼저 눌러 주세요.');
  process.exit(kind === 'test' ? 1 : 0);
}
const res = await getMessaging().sendEach(docs.map(d => ({
  token: d.id,
  data: note,
  webpush: {headers: {Urgency: 'high', TTL: '86400'}}
})));
let gone = 0;
await Promise.all(res.responses.map(async (r, i) => {
  if (r.success) return;
  const code = r.error && r.error.code;
  console.log(`실패: ${code} ${r.error && r.error.message}`);
  if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token' || code === 'messaging/invalid-argument') { gone++; await docs[i].ref.delete(); }
}));
console.log(`보냄 ${res.successCount}대 · 실패 ${res.failureCount}대${gone ? ` (만료된 기기 ${gone}대 정리)` : ''}`);
if (!res.successCount) process.exit(1);
