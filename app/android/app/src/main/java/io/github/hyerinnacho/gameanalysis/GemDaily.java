package io.github.hyerinnacho.gameanalysis;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * 매일 앱스토어 매출 변동 알림.
 * 한 시간쯤마다 data/widget.json 을 받아(위젯도 같이 새로 그림), 오늘 날짜의 'movers'(전날보다 크게 움직인 게임)가 있으면
 * 하루 한 번만 알림을 보냅니다. 밤 10시~아침 7시에는 보내지 않습니다.
 */
public class GemDaily extends BroadcastReceiver {
    static final String CH = "gemnote_rank";

    static void schedule(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 7001, new Intent(ctx, GemDaily.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + 60_000L, AlarmManager.INTERVAL_HOUR, pi);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        final PendingResult pr = goAsync();
        new Thread(() -> {
            try {
                GemWidget.download(ctx);
                GemWidget.renderAll(ctx);
                check(ctx);
            } catch (Exception ignored) {
            } finally { pr.finish(); }
        }).start();
    }

    static void check(Context ctx) {
        JSONObject j = GemWidget.data(ctx);
        if (j == null) return;
        JSONObject m = j.optJSONObject("movers");
        if (m == null) return;
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.KOREA);
        f.setTimeZone(TimeZone.getTimeZone("Asia/Seoul"));
        String today = f.format(new Date());
        if (!today.equals(m.optString("day"))) return;
        int hour = Integer.parseInt(new SimpleDateFormat("H", Locale.KOREA) {{ setTimeZone(TimeZone.getTimeZone("Asia/Seoul")); }}.format(new Date()));
        if (hour < 7 || hour >= 22) return;
        if (today.equals(GemWidget.prefs(ctx).getString("moversSent", ""))) return;
        if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null)
            nm.createNotificationChannel(new NotificationChannel(CH, "앱스토어 순위 변동", NotificationManager.IMPORTANCE_DEFAULT));
        String body = m.optString("text") + " (오늘 " + m.optString("time") + " 기준)";
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CH)
            .setSmallIcon(R.drawable.ic_stat_game)
            .setContentTitle(m.optString("title", "앱스토어 매출 변동"))
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(GemWidget.openApp(ctx, "#briefing", 7002))
            .setAutoCancel(true);
        try {
            NotificationManagerCompat.from(ctx).notify(7003, b.build());
            GemWidget.prefs(ctx).edit().putString("moversSent", today).apply();
        } catch (SecurityException ignored) { }
    }
}
