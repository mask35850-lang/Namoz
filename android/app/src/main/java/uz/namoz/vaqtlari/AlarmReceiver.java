package uz.namoz.vaqtlari;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Намоз вақти келганда: эслатма кўрсатади ва кейингисини қўяди. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int k = i.getIntExtra("k", -2), o = i.getIntExtra("o", 0), t = i.getIntExtra("t", 0);
        boolean j = i.getBooleanExtra("j", false);
        if (Alarms.prefs(c).getBoolean("on", false) && (k >= 0 || j)) {
            String[] tx = Alarms.text(c, Math.max(k, 0), o, t, j, false);
            Alarms.show(c, tx[0], tx[1], 100 + Math.max(k, 0) * 10 + (j ? 9 : 0));
        }
        Alarms.schedule(c);
        NamozWidget.refresh(c);
    }
}
