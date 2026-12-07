package com.giovih.fintogps;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import java.util.Locale;

/** Servizio in primo piano che continua a inviare la posizione finta, anche con altre app aperte. */
public class MockService extends Service {
    static final String ACTION_START = "com.giovih.fintogps.START";
    static final String ACTION_STOP = "com.giovih.fintogps.STOP";
    static final String EXTRA_LAT = "lat";
    static final String EXTRA_LON = "lon";

    private static final String CHANNEL = "finto_gps";
    private static final int NOTIF_ID = 1;

    static volatile boolean running = false;
    static volatile String lastError = null;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private LocationManager lm;
    private PowerManager.WakeLock wakeLock;
    private volatile double lat, lon;
    private boolean providersReady = false;

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!running) return;
            try {
                Mock.push(lm, lat, lon);
            } catch (SecurityException e) {
                lastError = "permesso";
                stopEverything();
                return;
            }
            handler.postDelayed(this, 1000);
        }
    };

    static void start(Context c, double lat, double lon) {
        Intent i = new Intent(c, MockService.class).setAction(ACTION_START)
                .putExtra(EXTRA_LAT, lat).putExtra(EXTRA_LON, lon);
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
                return;
            } catch (Exception ignored) { }
        }
        c.startService(i);
    }

    static void stop(Context c) {
        c.startService(new Intent(c, MockService.class).setAction(ACTION_STOP));
    }

    @Override public void onCreate() {
        super.onCreate();
        lm = (LocationManager) getSystemService(LOCATION_SERVICE);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences sp = Mock.prefs(this);
        String action = intent != null ? intent.getAction() : null;

        if (ACTION_STOP.equals(action)) {
            // startForeground va comunque chiamato se il servizio è stato avviato in primo piano
            startForeground(NOTIF_ID, buildNotification());
            sp.edit().putBoolean("attivo", false).apply();
            stopEverything();
            return START_NOT_STICKY;
        }

        if (intent != null && ACTION_START.equals(action)) {
            lat = intent.getDoubleExtra(EXTRA_LAT, 0);
            lon = intent.getDoubleExtra(EXTRA_LON, 0);
        } else {
            // riavvio automatico dopo che il sistema ha chiuso il servizio
            if (!sp.getBoolean("attivo", false)) { stopSelf(); return START_NOT_STICKY; }
            lat = Double.longBitsToDouble(sp.getLong("lat", 0));
            lon = Double.longBitsToDouble(sp.getLong("lon", 0));
        }
        sp.edit().putBoolean("attivo", true)
                .putLong("lat", Double.doubleToRawLongBits(lat))
                .putLong("lon", Double.doubleToRawLongBits(lon)).apply();

        startForeground(NOTIF_ID, buildNotification());

        if (!providersReady) {
            try {
                Mock.setup(lm);
                providersReady = true;
            } catch (SecurityException e) {
                lastError = "permesso";
                sp.edit().putBoolean("attivo", false).apply();
                stopEverything();
                return START_NOT_STICKY;
            } catch (Exception e) {
                lastError = String.valueOf(e.getMessage());
                sp.edit().putBoolean("attivo", false).apply();
                stopEverything();
                return START_NOT_STICKY;
            }
        }

        lastError = null;
        if (wakeLock == null) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fintogps:mock");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire();
        }
        running = true;
        handler.removeCallbacks(tick);
        handler.post(tick);
        return START_STICKY;
    }

    private void stopEverything() {
        running = false;
        handler.removeCallbacks(tick);
        if (providersReady) { Mock.teardown(lm); providersReady = false; }
        if (wakeLock != null) { try { wakeLock.release(); } catch (Exception ignored) { } wakeLock = null; }
        stopForeground(true);
        stopSelf();
    }

    @Override public void onDestroy() {
        running = false;
        handler.removeCallbacks(tick);
        if (providersReady) { Mock.teardown(lm); providersReady = false; }
        if (wakeLock != null) { try { wakeLock.release(); } catch (Exception ignored) { } wakeLock = null; }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @SuppressWarnings("deprecation")
    private Notification buildNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder b = new Notification.Builder(this);
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                // NotificationChannel esiste solo da Android 8: lo si crea per riflessione
                Class<?> chCls = Class.forName("android.app.NotificationChannel");
                Object ch = chCls.getConstructor(String.class, CharSequence.class, int.class)
                        .newInstance(CHANNEL, "Posizione finta attiva", 2 /* IMPORTANCE_LOW */);
                NotificationManager.class.getMethod("createNotificationChannel", chCls).invoke(nm, ch);
                Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CHANNEL);
            } catch (Exception ignored) { }
        }
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000; // FLAG_IMMUTABLE
        PendingIntent open = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class), piFlags);
        PendingIntent stop = PendingIntent.getService(this, 1,
                new Intent(this, MockService.class).setAction(ACTION_STOP), piFlags);
        b.setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setContentTitle("Posizione finta attiva")
                .setContentText(String.format(Locale.US, "%.5f, %.5f", lat, lon))
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Ferma", stop);
        return b.build();
    }
}
