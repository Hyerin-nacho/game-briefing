package io.github.hyerinnacho.gameanalysis;

import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

/** 위젯의 이번 주 순위 목록(위아래로 밀어 46위까지). */
public class GemWidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) { return new Factory(getApplicationContext()); }

    static class Factory implements RemoteViewsFactory {
        final Context ctx; JSONArray list = new JSONArray();
        Factory(Context ctx) { this.ctx = ctx; }
        @Override public void onCreate() { load(); }
        @Override public void onDataSetChanged() { load(); }
        void load() {
            JSONObject r = GemWidget.data(ctx).optJSONObject("rank");
            list = r != null && r.optJSONArray("list") != null ? r.optJSONArray("list") : new JSONArray();
        }
        @Override public void onDestroy() {}
        @Override public int getCount() { return list.length(); }
        @Override public RemoteViews getViewAt(int pos) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.gem_widget_rank);
            JSONArray r = list.optJSONArray(pos);
            if (r == null) return v;
            v.setTextViewText(R.id.n, String.valueOf(r.optInt(0)));
            v.setTextColor(R.id.n, pos == 0 ? 0xFF2F56E0 : 0xFF141414);
            String c = r.optString(3, "");
            v.setTextViewText(R.id.c, c);
            v.setTextColor(R.id.c, c.startsWith("▲") ? 0xFFE0473E : c.startsWith("▼") ? 0xFF2F7BE0 : c.equals("NEW") ? 0xFF2F56E0 : 0xFF9A9A93);
            v.setTextViewText(R.id.g, r.optString(1));
            v.setTextViewText(R.id.k, r.optString(2));
            v.setOnClickFillInIntent(R.id.row, new Intent().putExtra("hash", "#briefing"));
            return v;
        }
        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 1; }
        @Override public long getItemId(int pos) { return pos; }
        @Override public boolean hasStableIds() { return true; }
    }
}
