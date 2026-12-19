package uz.namoz.vaqtlari;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;
import java.util.TimeZone;

/** Экран виджети: кейинги намоз, қолган вақт ва бугунги беш вақт. Интернетсиз ишлайди. */
public class NamozWidget extends AppWidgetProvider {
    static final String TICK = "uz.namoz.vaqtlari.WIDGET_TICK";
    private static final long TZ_MS = 5 * 3600000L;
    private static final int[] PR = {0, 2, 3, 4, 5};
    private static final int[] CELL = {R.id.w_c0, R.id.w_c1, R.id.w_c2, R.id.w_c3, R.id.w_c4};
    private static final int[] NM = {R.id.w_n0, R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4};
    private static final int[] TM = {R.id.w_t0, R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4};
    private static final String[][] NAMES = {
            {"Бомдод", "Қуёш", "Пешин", "Аср", "Шом", "Хуфтон"},
            {"Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton"},
            {"Фаджр", "Восход", "Зухр", "Аср", "Магриб", "Иша"}};
    private static final String[] LEFT = {"гача қолди", "gacha qoldi", ": осталось"};

    private static String hm(int m) { m = ((m % 1440) + 1440) % 1440; return String.format(java.util.Locale.US, "%02d:%02d", m / 60, m % 60); }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        if (i != null && TICK.equals(i.getAction())) refresh(c);
    }

    /** Барча виджетларни янгилайди ва кейинги намоз вақтига ўзини қайта чақиртиради. */
    static void refresh(Context c) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(c);
            if (mgr == null) return;
            int[] ids = mgr.getAppWidgetIds(new ComponentName(c, NamozWidget.class));
            if (ids == null || ids.length == 0) return;
            SharedPreferences p = Alarms.prefs(c);
            double lat = Double.longBitsToDouble(p.getLong("la", Double.doubleToLongBits(41.30)));
            double lng = Double.longBitsToDouble(p.getLong("lo", Double.doubleToLongBits(69.24)));
            String l = p.getString("l", "cyr");
            int li = "lat".equals(l) ? 1 : "ru".equals(l) ? 2 : 0;
            String city = p.getString("c", "");

            long now = System.currentTimeMillis();
            Calendar cal = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
            cal.setTimeInMillis(now + TZ_MS);
            int y = cal.get(Calendar.YEAR), mo = cal.get(Calendar.MONTH) + 1, d = cal.get(Calendar.DAY_OF_MONTH);
            cal.set(y, mo - 1, d, 0, 0, 0); cal.set(Calendar.MILLISECOND, 0);
            long dayStart = cal.getTimeInMillis() - TZ_MS;
            int[] tt = PrayerCalc.calc(y, mo, d, lat, lng);

            int nk = -1; long nextAt = 0;
            for (int k : PR) { long at = dayStart + tt[k] * 60000L; if (at > now) { nk = k; nextAt = at; break; } }
            int nextMin;
            if (nk < 0) {
                cal.setTimeInMillis(now + TZ_MS + 86400000L);
                int[] t2 = PrayerCalc.calc(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH), lat, lng);
                nk = 0; nextMin = t2[0]; nextAt = dayStart + 86400000L + t2[0] * 60000L;
            } else nextMin = tt[nk];

            RemoteViews rv = new RemoteViews(c.getPackageName(), R.layout.widget);
            String nm = NAMES[li][nk];
            rv.setTextViewText(R.id.w_lbl, (city.length() > 0 ? city + " · " : "") + (li == 2 ? nm + LEFT[li] : nm + LEFT[li]));
            rv.setTextViewText(R.id.w_next, nm + "  " + hm(nextMin));
            if (Build.VERSION.SDK_INT >= 24) {
                rv.setViewVisibility(R.id.w_cd, View.VISIBLE);
                rv.setChronometerCountDown(R.id.w_cd, true);
                rv.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + (nextAt - now), null, true);
            } else rv.setViewVisibility(R.id.w_cd, View.GONE);
            for (int i = 0; i < 5; i++) {
                int k = PR[i]; boolean on = k == nk;
                rv.setTextViewText(NM[i], NAMES[li][k]);
                rv.setTextViewText(TM[i], hm(tt[k]));
                rv.setInt(CELL[i], "setBackgroundResource", on ? R.drawable.widget_on : 0);
                rv.setTextColor(NM[i], on ? 0xFF3A2400 : 0xCCFFFFFF);
                rv.setTextColor(TM[i], on ? 0xFF2A1A00 : 0xFFFFFFFF);
            }
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
            if (open != null) rv.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 2, open, fl));
            mgr.updateAppWidget(ids, rv);

            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am != null) {
                Intent t = new Intent(c, NamozWidget.class).setAction(TICK);
                am.set(AlarmManager.RTC, nextAt + 5000, PendingIntent.getBroadcast(c, 8, t, fl));
            }
        } catch (Exception ignored) { }
    }
}
