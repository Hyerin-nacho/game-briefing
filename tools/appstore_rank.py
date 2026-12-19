# 앱스토어 한국 게임 매출 순위 50위를 애플 공개 순위 피드(공식 RSS)에서 받아 data/appstore.json에 저장합니다.
# 사이트 본문(index.html)은 건드리지 않아 월요일 브리핑 루틴과 겹치지 않습니다.
import json, re, urllib.request, datetime, os, sys
URL = 'https://itunes.apple.com/kr/rss/topgrossingapplications/limit=50/genre=6014/json'
OUT = 'data/appstore.json'
KST = datetime.timezone(datetime.timedelta(hours=9))
req = urllib.request.Request(URL, headers={'User-Agent': 'game-briefing-rank/1.0'})
feed = json.load(urllib.request.urlopen(req, timeout=30))['feed']
entries = feed.get('entry') or []
if len(entries) < 20: sys.exit('순위가 너무 적게 왔습니다: %d' % len(entries))
# 장르는 사이트에 이미 있는 순위(모바일인덱스)에서 같은 이름을 찾아 씁니다. 없으면 '기타'
genre = {}
try:
    h = open('index.html', encoding='utf-8').read()
    b = json.loads(re.search(r'<script[^>]*id="briefing-data"[^>]*>(.*?)</script>', h, re.S).group(1))
    for key in ('ios', 'mobile'):
        for r in (b.get('ranks', {}).get(key, {}).get('list') or []):
            if len(r) > 2: genre.setdefault(r[1], r[2])
except Exception as e: print('장르 표 읽기 실패', e)
def norm(s): return re.sub(r'[\s:()（）\-·]|\(.*?\)', '', s).lower()
gn = {norm(k): v for k, v in genre.items()}
def short(name):  # '가십하버: 합성 & 스토리 게임' 같은 부제는 앞부분만
    base = re.split(r'\s*[:：\-–]\s*', name)[0] if len(name) > 14 else name
    return re.sub(r'\s*\((?:Roblox|[A-Za-z ]+)\)$', '', base).strip() or name
lst = []
for i, e in enumerate(entries, 1):
    full = e['im:name']['label']; name = short(full); pub = e['im:artist']['label']
    g = genre.get(full) or genre.get(name) or gn.get(norm(name)) or next((v for k, v in gn.items() if k and (k in norm(full) or norm(name) in k)), '기타')
    lst.append([i, name, g, pub])
old = {}
if os.path.exists(OUT):
    try: old = json.load(open(OUT, encoding='utf-8'))
    except Exception: old = {}
now = datetime.datetime.now(KST)
data = {'label': '앱스토어', 'asof': now.strftime('%Y.%m.%d %H:%M'), 'note': '앱스토어 매출 순위 · 매일 갱신',
        'url': 'https://apps.apple.com/kr/charts/iphone/top-grossing-games/6014', 'source': '애플 공개 순위 피드', 'list': lst}
if old.get('list') and old.get('asof', '')[:10] != data['asof'][:10]:
    data['prev'] = [r[:2] for r in old['list']]; data['prevAsof'] = old['asof']
elif old.get('prev'):
    data['prev'] = old['prev']; data['prevAsof'] = old.get('prevAsof')
os.makedirs('data', exist_ok=True)
json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('저장', data['asof'], len(lst), lst[:3])
