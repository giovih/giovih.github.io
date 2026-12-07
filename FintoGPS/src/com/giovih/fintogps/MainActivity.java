package com.giovih.fintogps;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Criteria;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.util.Locale;

public class MainActivity extends Activity {
    /** Indirizzo finto da cui la mappa viene servita (i file arrivano dalla cartella assets). */
    private static final String HOST = "fintogps.local";
    private static final String BASE = "https://" + HOST + "/";

    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                Uri u = Uri.parse(url);
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                try {
                    InputStream in = getAssets().open(path.substring(1));
                    return new WebResourceResponse(mime(path), "UTF-8", in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith(BASE)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
                return true;
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(BASE + "index.html");
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.aggiornaStato && aggiornaStato()", null);
    }

    @Override public void onBackPressed() {
        moveTaskToBack(true);
    }

    /** Funzioni chiamate dalla pagina della mappa. */
    private class Bridge {
        /** Restituisce "ok", "permesso" (app non scelta come posizione fittizia) o un messaggio di errore. */
        @JavascriptInterface public String avvia(double lat, double lon) {
            String check = verificaPermesso();
            if (!"ok".equals(check)) return check;
            MockService.lastError = null;
            MockService.start(MainActivity.this, lat, lon);
            return "ok";
        }

        @JavascriptInterface public void ferma() {
            MockService.stop(MainActivity.this);
        }

        @JavascriptInterface public String stato() {
            SharedPreferences sp = Mock.prefs(MainActivity.this);
            double lat = Double.longBitsToDouble(sp.getLong("lat", 0));
            double lon = Double.longBitsToDouble(sp.getLong("lon", 0));
            String err = MockService.lastError;
            MockService.lastError = null; // l'errore si mostra una volta sola
            return String.format(Locale.US, "{\"attivo\":%b,\"lat\":%s,\"lon\":%s,\"salvata\":%b,\"errore\":%s}",
                    MockService.running, lat, lon, sp.contains("lat"),
                    err == null ? "null" : "\"" + err.replace("\\", "\\\\").replace("\"", "'") + "\"");
        }

        @JavascriptInterface public void apriOpzioniSviluppatore() {
            runOnUiThread(new Runnable() { @Override public void run() {
                try {
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception e) {
                    apriInfoDispositivo();
                }
            }});
        }

        @JavascriptInterface public void apriInfoDispositivo() {
            runOnUiThread(new Runnable() { @Override public void run() {
                try {
                    startActivity(new Intent(Settings.ACTION_DEVICE_INFO_SETTINGS)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception e) {
                    startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                }
            }});
        }
    }

    /** Prova a creare un provider di prova temporaneo: se fallisce, l'app non è autorizzata. */
    private String verificaPermesso() {
        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        String test = "fintogps_test";
        try {
            try { lm.removeTestProvider(test); } catch (Exception ignored) { }
            lm.addTestProvider(test, false, false, false, false, false, false, false,
                    Criteria.POWER_LOW, Criteria.ACCURACY_FINE);
            lm.removeTestProvider(test);
            return "ok";
        } catch (SecurityException e) {
            return "permesso";
        } catch (Exception e) {
            return "ok"; // errori diversi dal permesso: si prova comunque col servizio
        }
    }
}
