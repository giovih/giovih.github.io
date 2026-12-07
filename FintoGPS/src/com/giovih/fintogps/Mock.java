package com.giovih.fintogps;

import android.content.Context;
import android.content.SharedPreferences;
import android.location.Criteria;
import android.location.Location;
import android.location.LocationManager;
import android.os.SystemClock;

import java.util.Random;

/** Registra i provider di prova e invia loro la posizione scelta. */
final class Mock {
    static final String[] PROVIDERS = { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER };
    private static final Random RND = new Random();

    private Mock() {}

    /**
     * Prepara i provider finti. Lancia SecurityException se l'app non è scelta come
     * "app per posizioni fittizie" nelle Opzioni sviluppatore.
     */
    static void setup(LocationManager lm) {
        for (String p : PROVIDERS) {
            try { lm.removeTestProvider(p); } catch (Exception ignored) { }
            try {
                lm.addTestProvider(p, false, false, false, false, true, true, true,
                        Criteria.POWER_LOW, Criteria.ACCURACY_FINE);
                lm.setTestProviderEnabled(p, true);
            } catch (SecurityException e) {
                throw e;
            } catch (Exception e) {
                // il provider "network" può non essere sostituibile su alcuni dispositivi: si va avanti col GPS
                if (LocationManager.GPS_PROVIDER.equals(p)) throw new RuntimeException(e);
            }
        }
    }

    static void push(LocationManager lm, double lat, double lon) {
        for (String p : PROVIDERS) {
            Location l = new Location(p);
            // piccolissimo tremolio (meno di un metro) come un vero GPS fermo
            l.setLatitude(lat + (RND.nextDouble() - 0.5) * 0.000008);
            l.setLongitude(lon + (RND.nextDouble() - 0.5) * 0.000008);
            l.setAccuracy(3f + RND.nextFloat() * 4f);
            l.setAltitude(40 + RND.nextDouble() * 2);
            l.setSpeed(0f);
            l.setBearing(0f);
            l.setTime(System.currentTimeMillis());
            l.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
            try { lm.setTestProviderLocation(p, l); } catch (Exception ignored) { }
        }
    }

    static void teardown(LocationManager lm) {
        for (String p : PROVIDERS) {
            try { lm.setTestProviderEnabled(p, false); } catch (Exception ignored) { }
            try { lm.removeTestProvider(p); } catch (Exception ignored) { }
        }
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("stato", Context.MODE_PRIVATE);
    }
}
