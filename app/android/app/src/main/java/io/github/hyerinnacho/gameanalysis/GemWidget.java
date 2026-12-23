package io.github.hyerinnacho.gameanalysis;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/** 겜노트 홈 화면 위젯: 위 탭(순위·지표·일정)으로 넘겨 보고, 아래 줄 오늘의 기사는 6초마다 바뀝니다. */
public class GemWidget extends AppWidgetProvider {
    static final String ACT_TAB = "io.github.hyerinnacho.gameanalysis.WIDGET_TAB";
    static final String PREF = "gemnote_widget";
    static final String DATA_URL = "https://hyerin-nacho.github.io/game-briefing/data/widget.json";
    static final int[] TABS = {R.id.tab0, R.id.tab1, R.id.tab2};
    static final int[] PAGES = {R.id.page0, R.id.page1, R.id.page2};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        renderAll(ctx);
        fetch(ctx, goAsync());
        GemDaily.schedule(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (ACT_TAB.equals(intent.getAction())) {
            prefs(ctx).edit().putInt("page", intent.getIntExtra("page", 0)).apply();
            renderAll(ctx);
            return;
        }
        super.onReceive(ctx, intent);
    }

    static SharedPreferences prefs(Context ctx) { return ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE); }

    static JSONObject data(Context ctx) {
        try { return new JSONObject(prefs(ctx).getString("json", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    /** 앱을 열 때도 새 데이터를 받아 위젯을 고칩니다. */
    static void refresh(Context ctx) {
        new Thread(() -> { download(ctx); renderAll(ctx); }).start();
    }

    static void fetch(Context ctx, PendingResult pr) {
        new Thread(() -> {
            try { download(ctx); renderAll(ctx); } finally { if (pr != null) pr.finish(); }
        }).start();
    }

    static void download(Context ctx) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(DATA_URL + "?t=" + System.currentTimeMillis()).openConnection();
            c.setConnectTimeout(8000); c.setReadTimeout(8000); c.setUseCaches(false);
            if (c.getResponseCode() != 200) return;
            StringBuilder sb = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
                String line; while ((line = r.readLine()) != null) sb.append(line);
            }
            JSONObject j = new JSONObject(sb.toString());
            if (!j.has("rank")) return;
            prefs(ctx).edit().putString("json", sb.toString()).apply();
        } catch (Exception ignored) {
        } finally { if (c != null) c.disconnect(); }
    }

    static void renderAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, GemWidget.class));
        for (int id : ids) mgr.updateAppWidget(id, build(ctx, id));
        mgr.notifyAppWidgetViewDataChanged(ids, R.id.rank_list);
    }

    static PendingIntent openApp(Context ctx, String hash, int code) {
        Intent i = new Intent(ctx, MainActivity.class).putExtra("hash", hash)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static long daysUntil(String iso) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA);
            Date d = f.parse(iso), t = f.parse(f.format(new Date()));
            return TimeUnit.MILLISECONDS.toDays(d.getTime() - t.getTime());
        } catch (Exception e) { return -1; }
    }

    static RemoteViews build(Context ctx, int id) {
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.gem_widget);
        JSONObject d = data(ctx);
        int page = prefs(ctx).getInt("page", 0);
        rv.setTextViewText(R.id.date, new SimpleDateFormat("M월 d일", Locale.KOREA).format(new Date()));
        rv.setOnClickPendingIntent(R.id.logo, openApp(ctx, "#home", 10));
        for (int i = 0; i < 3; i++) {
            boolean on = i == page;
            rv.setInt(TABS[i], "setBackgroundResource", on ? R.drawable.gem_tab_on : R.drawable.gem_tab_off);
            rv.setTextColor(TABS[i], on ? 0xFFFFFFFF : 0xFF6B6B65);
            rv.setViewVisibility(PAGES[i], on ? android.view.View.VISIBLE : android.view.View.GONE);
            Intent t = new Intent(ctx, GemWidget.class).setAction(ACT_TAB).putExtra("page", i);
            rv.setOnClickPendingIntent(TABS[i], PendingIntent.getBroadcast(ctx, 100 + i, t, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        // 1) 이번 주 순위 (스크롤 목록)
        JSONObject rank = d.optJSONObject("rank");
        if (rank != null) {
            rv.setTextViewText(R.id.rank_title, rank.optString("title", "이번 주 매출 순위"));
            rv.setTextViewText(R.id.rank_src, rank.optString("src", ""));
        }
        Intent svc = new Intent(ctx, GemWidgetService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        svc.setData(Uri.parse("gemnote://widget/" + id));
        rv.setRemoteAdapter(R.id.rank_list, svc);
        rv.setEmptyView(R.id.rank_list, R.id.rank_empty);
        Intent tpl = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        rv.setPendingIntentTemplate(R.id.rank_list, PendingIntent.getActivity(ctx, 20, tpl, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE));
        rv.setOnClickPendingIntent(R.id.rank_head, openApp(ctx, "#briefing", 21));
        // 2) 오늘의 지표 (날마다 다른 용어)
        JSONArray terms = d.optJSONArray("terms");
        if (terms != null && terms.length() > 0) {
            JSONObject t = terms.optJSONObject(Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % terms.length());
            rv.setTextViewText(R.id.term, t.optString("t"));
            rv.setTextViewText(R.id.term_tip, t.optString("tip"));
            rv.setTextViewText(R.id.term_f, t.optString("f"));
        } else rv.setTextViewText(R.id.term, "불러오는 중");
        rv.setOnClickPendingIntent(R.id.term_btn, openApp(ctx, "#cards", 30));
        rv.setOnClickPendingIntent(R.id.page1, openApp(ctx, "#cards", 31));
        // 3) 다가오는 일정 (D-day)
        int[][] rows = {{R.id.s0, R.id.s0d, R.id.s0t, R.id.s0s}, {R.id.s1, R.id.s1d, R.id.s1t, R.id.s1s}, {R.id.s2, R.id.s2d, R.id.s2t, R.id.s2s}};
        JSONArray sc = d.optJSONArray("sched");
        int n = 0;
        if (sc != null) for (int i = 0; i < sc.length() && n < 3; i++) {
            JSONObject e = sc.optJSONObject(i); long dd = daysUntil(e.optString("d"));
            if (dd < 0) continue;
            int[] r = rows[n++];
            rv.setViewVisibility(r[0], android.view.View.VISIBLE);
            rv.setTextViewText(r[1], dd == 0 ? "오늘" : "D-" + dd);
            rv.setTextViewText(r[2], e.optString("t"));
            String date = e.optString("d"); if (date.length() >= 10) date = date.substring(5).replace('-', '.');
            rv.setTextViewText(r[3], date + " · " + e.optString("k"));
        }
        if (n < 3 && d.has("jobsOpen")) {
            int[] r = rows[n++];
            rv.setViewVisibility(r[0], android.view.View.VISIBLE);
            rv.setTextViewText(r[1], "");
            rv.setTextViewText(r[2], "신입 공고 " + d.optInt("jobsOpen") + "건 진행 중");
            rv.setTextViewText(r[3], "가까운 마감은 앱 채용에서");
        }
        for (; n < 3; n++) rv.setViewVisibility(rows[n][0], android.view.View.GONE);
        rv.setOnClickPendingIntent(R.id.page2, openApp(ctx, "#analysis", 40));
        // 아래 줄: 오늘의 기사 (6초마다 바뀜, 누르면 원문)
        rv.removeAllViews(R.id.flipper);
        JSONArray arts = d.optJSONArray("arts");
        int start = arts != null && arts.length() > 0 ? Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % arts.length() : 0;
        for (int k = 0; arts != null && k < Math.min(arts.length(), 12); k++) {
            JSONObject a = arts.optJSONObject((start + k) % arts.length());
            RemoteViews c = new RemoteViews(ctx.getPackageName(), R.layout.gem_widget_art);
            c.setTextViewText(R.id.art, a.optString("t"));
            String u = a.optString("u");
            if (u.startsWith("https://") || u.startsWith("http://")) {
                Intent v = new Intent(Intent.ACTION_VIEW, Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.setOnClickPendingIntent(R.id.art, PendingIntent.getActivity(ctx, 200 + k, v, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
            rv.addView(R.id.flipper, c);
        }
        if (arts == null || arts.length() == 0) {
            RemoteViews c = new RemoteViews(ctx.getPackageName(), R.layout.gem_widget_art);
            c.setTextViewText(R.id.art, "기사를 불러오는 중입니다");
            rv.addView(R.id.flipper, c);
        }
        return rv;
    }
}
