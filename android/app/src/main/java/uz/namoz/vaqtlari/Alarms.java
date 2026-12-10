package uz.namoz.vaqtlari;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;
import java.util.TimeZone;

/** Интернетсиз эслатмалар: кейинги намоз вақтини ҳисоблаб, телефон соатига қўяди. */
final class Alarms {
    static final String PREFS = "namoz";
    private static final String CH = "namoz_vaqt";
    private static final long TZ_MS = 5 * 3600000L;
    // 0=fajr 2=dhuhr 3=asr 4=magh 5=isha (1=quyosh — eslatma yo'q)
    private static final int[] PR = {0, 2, 3, 4, 5};

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    private static PendingIntent pi(Context c, Intent extras) {
        Intent i = new Intent(c, AlarmReceiver.class);
        if (extras != null) i.putExtras(extras);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, 7, i, fl);
    }

    static void cancel(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pi(c, null));
    }

    /** Кейинги эслатмани ҳисоблаб қўяди. */
    static void schedule(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("on", false)) { cancel(c); return; }
        double lat = Double.longBitsToDouble(p.getLong("la", Double.doubleToLongBits(41.30)));
        double lng = Double.longBitsToDouble(p.getLong("lo", Double.doubleToLongBits(69.24)));
        int[] offs = parseOffs(p.getString("o", "0"));
        boolean juma = p.getBoolean("j", false);
        long now = System.currentTimeMillis();
        long best = Long.MAX_VALUE; int bk = -1, bo = 0, bt = 0; boolean bj = false;
        Calendar cal = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        for (int dd = 0; dd < 3; dd++) {
            cal.setTimeInMillis(now + TZ_MS + dd * 86400000L);
            int y = cal.get(Calendar.YEAR), m = cal.get(Calendar.MONTH) + 1, d = cal.get(Calendar.DAY_OF_MONTH);
            cal.set(y, m - 1, d, 0, 0, 0); cal.set(Calendar.MILLISECOND, 0);
            long dayStart = cal.getTimeInMillis() - TZ_MS;
            int[] tt = PrayerCalc.calc(y, m, d, lat, lng);
            for (int k : PR) for (int o : offs) {
                long at = dayStart + (tt[k] - o) * 60000L;
                if (at > now + 20000 && at < best) { best = at; bk = k; bo = o; bt = tt[k]; bj = false; }
            }
            if (juma && cal.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) {
                long at = dayStart + 600 * 60000L;
                if (at > now + 20000 && at < best) { best = at; bk = -1; bo = 0; bt = 600; bj = true; }
            }
        }
        if (best == Long.MAX_VALUE) return;
        Intent ex = new Intent();
        ex.putExtra("k", bk); ex.putExtra("o", bo); ex.putExtra("t", bt); ex.putExtra("j", bj);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent op = pi(c, ex);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best, op);
            else if (Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best, op);
            else am.setExact(AlarmManager.RTC_WAKEUP, best, op);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, best, op);
        }
    }

    static int[] parseOffs(String s) {
        String[] a = s.split("\\.");
        int n = 0; int[] r = new int[a.length];
        for (String x : a) { try { int v = Integer.parseInt(x.trim()); if (v >= 0 && v <= 60) r[n++] = v; } catch (Exception ignored) { } }
        if (n == 0) return new int[]{0};
        int[] o = new int[n]; System.arraycopy(r, 0, o, 0, n); return o;
    }

    private static String hm(int m) { m = ((m % 1440) + 1440) % 1440; return String.format(java.util.Locale.US, "%02d:%02d", m / 60, m % 60); }

    private static final String[][] NAMES = {
            {"Бомдод", "Қуёш", "Пешин", "Аср", "Шом", "Хуфтон"},
            {"Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton"},
            {"Фаджр", "Восход", "Зухр", "Аср", "Магриб", "Иша"}};

    /** [сарлавҳа, матн] */
    static String[] text(Context c, int k, int o, int t, boolean juma, boolean test) {
        String l = prefs(c).getString("l", "cyr");
        int li = "lat".equals(l) ? 1 : "ru".equals(l) ? 2 : 0;
        if (test) return new String[][]{{"Намоз вақтлари", "Эслатмалар интернетсиз ишлаяпти ✓"}, {"Namoz vaqtlari", "Eslatmalar internetsiz ishlayapti ✓"}, {"Время намаза", "Уведомления работают без интернета ✓"}}[li];
        if (juma) return new String[][]{{"Бугун жума", "Жума намозига тайёргарлик кўринг. Ғусл қилиб, масжидга эртароқ боринг."}, {"Bugun juma", "Juma namoziga tayyorgarlik ko‘ring. G‘usl qilib, masjidga ertaroq boring."}, {"Сегодня пятница", "Готовьтесь к пятничному намазу: совершите гусль и придите в мечеть пораньше."}}[li];
        String n = NAMES[li][k];
        if (o == 0) return new String[][]{{n + " вақти кирди", n + " намозини ўқиб олинг."}, {n + " vaqti kirdi", n + " namozini o‘qib oling."}, {"Время намаза: " + n, "Наступило время намаза " + n + "."}}[li];
        return new String[][]{{n + " вақтига " + o + " дақиқа қолди", n + " вақти " + hm(t) + " да киради."}, {n + " vaqtiga " + o + " daqiqa qoldi", n + " vaqti " + hm(t) + " da kiradi."}, {n + " через " + o + " мин", "Время намаза " + n + " — " + hm(t) + "."}}[li];
    }

    static void show(Context c, String title, String body, int id) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Намоз вақтлари", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Намоз вақти эслатмалари");
            nm.createNotificationChannel(ch);
        }
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent pi = open == null ? null : PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentText(body).setAutoCancel(true)
                .setStyle(new Notification.BigTextStyle().bigText(body)).setColor(0xFFE8A22A);
        if (Build.VERSION.SDK_INT < 26) { b.setPriority(Notification.PRIORITY_HIGH); b.setDefaults(Notification.DEFAULT_ALL); }
        if (pi != null) b.setContentIntent(pi);
        try { nm.notify(id, b.build()); } catch (SecurityException ignored) { }
    }
}
