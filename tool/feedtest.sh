set -x
mkdir -p out
curl -s -m 20 -A "Mozilla/5.0" "https://itunes.apple.com/kr/rss/topgrossingapplications/limit=50/genre=6014/json" -o out/legacy_grossing.json; echo "legacy $? $(wc -c < out/legacy_grossing.json)"
curl -s -m 20 "https://rss.marketingtools.apple.com/api/v2/kr/apps/top-free/25/apps.json" -o out/new_free.json; echo "new $? $(wc -c < out/new_free.json)"
python3 - <<'PY'
import json
try:
  d=json.load(open('out/legacy_grossing.json')); es=d['feed']['entry']
  print('updated',d['feed']['updated']['label'])
  for i,e in enumerate(es[:12],1): print(i,e['im:name']['label'],'|',e['category']['attributes']['label'],'|',e['im:artist']['label'])
except Exception as ex: print('legacy parse fail',ex, open('out/legacy_grossing.json').read()[:300])
PY
curl -s -m 20 -o /dev/null -w "playstore games page %{http_code}\n" "https://play.google.com/store/games?hl=ko&gl=KR"
