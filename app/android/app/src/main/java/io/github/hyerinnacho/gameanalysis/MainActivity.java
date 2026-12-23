package io.github.hyerinnacho.gameanalysis;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        goHash(getIntent(), 2500);
        GemWidget.refresh(getApplicationContext());   // 앱을 열 때 위젯도 새 내용으로
        GemDaily.schedule(getApplicationContext());   // 매일 앱스토어 순위 변동 알림 (한 시간쯤마다 확인)
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        goHash(intent, 300);
    }

    /** 위젯에서 누른 화면(#briefing, #cards …)으로 이동 */
    private void goHash(Intent intent, long delay) {
        if (intent == null) return;
        final String h = intent.getStringExtra("hash");
        if (h == null || !h.matches("#[A-Za-z0-9-]+")) return;
        intent.removeExtra("hash");
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (getBridge() != null && getBridge().getWebView() != null)
                getBridge().getWebView().evaluateJavascript("location.hash='" + h + "'", null);
        }, delay);
    }
}
