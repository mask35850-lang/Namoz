package uz.namoz.vaqtlari;

import android.Manifest;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/** Илова (сайт) созламаларини қабул қилади: namozapp://set?on=1&la=..&lo=..&o=0.10&j=1&l=cyr&t=1 */
public class SetActivity extends Activity {
    private boolean test;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Uri u = getIntent() != null ? getIntent().getData() : null;
        if (u == null) { finish(); return; }
        SharedPreferences.Editor e = Alarms.prefs(this).edit();
        boolean on = "1".equals(u.getQueryParameter("on"));
        e.putBoolean("on", on);
        try { e.putLong("la", Double.doubleToLongBits(Double.parseDouble(u.getQueryParameter("la")))); } catch (Exception ignored) { }
        try { e.putLong("lo", Double.doubleToLongBits(Double.parseDouble(u.getQueryParameter("lo")))); } catch (Exception ignored) { }
        String o = u.getQueryParameter("o"); if (o != null) e.putString("o", o);
        e.putBoolean("j", "1".equals(u.getQueryParameter("j")));
        String l = u.getQueryParameter("l"); if (l != null) e.putString("l", l);
        String cn = u.getQueryParameter("c"); if (cn != null) e.putString("c", cn);
        e.apply();
        test = "1".equals(u.getQueryParameter("t"));
        if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
            return;
        }
        done();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) { done(); }

    private void done() {
        Alarms.schedule(this);
        NamozWidget.refresh(this);
        if (test) {
            String[] tx = Alarms.text(this, 0, 0, 0, false, true);
            Alarms.show(this, tx[0], tx[1], 99);
        } else {
            String l = Alarms.prefs(this).getString("l", "cyr");
            boolean on = Alarms.prefs(this).getBoolean("on", false);
            String msg = "ru".equals(l) ? (on ? "Напоминания включены" : "Напоминания выключены") : "lat".equals(l) ? (on ? "Eslatmalar yoqildi" : "Eslatmalar o‘chirildi") : (on ? "Эслатмалар ёқилди" : "Эслатмалар ўчирилди");
            Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
        }
        finish();
        overridePendingTransition(0, 0);
    }
}
