package uz.namoz.vaqtlari;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Телефон қайта ёқилганда ёки вақт ўзгарганда эслатмаларни қайта қўяди. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) { Alarms.schedule(c);
        NamozWidget.refresh(c); }
}
