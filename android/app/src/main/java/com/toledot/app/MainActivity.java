package com.toledot.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Contenedor Android autónomo de Toledot: toda la aplicación (interfaz,
 * genealogías y el texto bíblico RVR1960) viaja dentro de la APK, en
 * assets/www, y se sirve al WebView desde un origen local seguro
 * (https://appassets.androidplatform.net). No necesita la computadora,
 * servidor ni conexión a Internet.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_START_URL = "https://" + APP_HOST + "/index.html";
    private static final String ASSET_ROOT = "www";
    private static final String UA_SUFFIX = " ToledotAndroid/1.5.5";

    private static final int MENU_RELOAD = 1;
    private static final int MENU_HOME = 2;
    private static final int MENU_ABOUT = 3;

    private static final int REQ_EXPORT_BACKUP = 1001;
    private static final int REQ_IMPORT_BACKUP = 1002;

    private WebView webView;
    private View errorView;
    private TextView errorDetail;
    private String pendingExportContent;
    private ValueCallback<Uri[]> fileChooserCallback;

    /**
     * Puente mínimo para que «Mi espacio → Copia de seguridad» use el selector
     * nativo de archivos de Android al exportar (el WebView no descarga blob:).
     * La importación usa el selector de archivos del WebChromeClient.
     */
    private final class BackupBridge {
        @JavascriptInterface
        public void exportBackup(final String filename, final String content) {
            runOnUiThread(
                    new Runnable() {
                        @Override
                        public void run() {
                            requestExportBackup(filename, content);
                        }
                    });
        }

        @JavascriptInterface
        public boolean shareImage(final String base64Png, final String filename, final String text) {
            if (base64Png == null || base64Png.isEmpty()) return false;
            final byte[] bytes;
            try {
                bytes = Base64.decode(base64Png, Base64.DEFAULT);
            } catch (IllegalArgumentException error) {
                return false;
            }
            runOnUiThread(
                    new Runnable() {
                        @Override
                        public void run() {
                            doShareImage(bytes, filename, text);
                        }
                    });
            return true;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setTitle(R.string.app_name);

        getWindow().setStatusBarColor(getColor(R.color.brand_dark));
        getWindow().setNavigationBarColor(getColor(R.color.brand_dark));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.page_background));

        webView = new WebView(this);
        configureWebView();
        webView.addJavascriptInterface(new BackupBridge(), "ToledotAndroid");
        root.addView(
                webView,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT));

        errorView = buildErrorView();
        errorView.setVisibility(View.GONE);
        root.addView(
                errorView,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);

        if (savedInstanceState != null && webView.restoreState(savedInstanceState) != null) {
            showWebView();
        } else {
            loadAppHome();
        }
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setTextZoom(100);
        settings.setUserAgentString(settings.getUserAgentString() + UA_SUFFIX);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(false);
        cookies.setAcceptThirdPartyCookies(webView, false);

        webView.setBackgroundColor(getColor(R.color.page_background));
        webView.setWebChromeClient(
                new WebChromeClient() {
                    @Override
                    public boolean onShowFileChooser(
                            WebView view,
                            ValueCallback<Uri[]> callback,
                            FileChooserParams params) {
                        return openImportPicker(callback);
                    }
                });
        webView.setWebViewClient(
                new WebViewClient() {
                    @Override
                    public WebResourceResponse shouldInterceptRequest(
                            WebView view, WebResourceRequest request) {
                        if (request == null || request.getUrl() == null) return null;
                        Uri uri = request.getUrl();
                        if (!isAppUri(uri)) return null;
                        return serveAsset(uri);
                    }

                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                        return request == null || handleUri(request.getUrl());
                    }

                    @Override
                    public void onPageStarted(WebView view, String url, Bitmap favicon) {
                        showWebView();
                    }

                    @Override
                    public void onReceivedError(
                            WebView view, WebResourceRequest request, WebResourceError error) {
                        if (request != null && request.isForMainFrame()) {
                            String detail = error != null ? String.valueOf(error.getDescription()) : "";
                            showError(detail);
                        }
                    }

                    @Override
                    public void onReceivedHttpError(
                            WebView view,
                            WebResourceRequest request,
                            WebResourceResponse errorResponse) {
                        if (request != null
                                && request.isForMainFrame()
                                && errorResponse != null
                                && errorResponse.getStatusCode() >= 400) {
                            showError("HTTP " + errorResponse.getStatusCode());
                        }
                    }
                });
    }

    /** ¿Es una dirección interna de la aplicación empaquetada? */
    private boolean isAppUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        String host = uri.getHost();
        return scheme != null
                && host != null
                && "https".equalsIgnoreCase(scheme)
                && APP_HOST.equalsIgnoreCase(host);
    }

    /**
     * Sirve un archivo de assets/www con su tipo MIME. Los archivos se abren
     * directamente desde la APK: no hay red, servidor ni computadora de por medio.
     */
    private WebResourceResponse serveAsset(Uri uri) {
        String path = uri.getPath();
        if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
        while (path.startsWith("/")) path = path.substring(1);

        // Seguridad: nada de rutas relativas que intenten salir de assets/www.
        String[] parts = path.split("/");
        for (String part : parts) {
            if (part.isEmpty() || ".".equals(part) || "..".equals(part) || part.indexOf('\\') >= 0) {
                return notFound();
            }
        }

        String assetPath = ASSET_ROOT + "/" + path;
        AssetManager assets = getAssets();
        InputStream stream;
        try {
            stream = assets.open(assetPath, AssetManager.ACCESS_STREAMING);
        } catch (IOException missing) {
            return notFound();
        }

        String mime = mimeTypeFor(path);
        String encoding = isTextMime(mime) ? "utf-8" : null;
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        headers.put("X-Content-Type-Options", "nosniff");
        return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
    }

    private WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        InputStream empty = new ByteArrayInputStream("No encontrado".getBytes(StandardCharsets.UTF_8));
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, empty);
    }

    private static String mimeTypeFor(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".txt")) return "text/plain";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || mime.equals("application/javascript")
                || mime.equals("application/json")
                || mime.equals("image/svg+xml")
                || mime.equals("application/manifest+json");
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if (scheme == null) return true;
        scheme = scheme.toLowerCase(Locale.ROOT);
        if (scheme.equals("about")
                || scheme.equals("data")
                || scheme.equals("blob")
                || scheme.equals("javascript")) {
            return false;
        }
        if (isAppUri(uri)) return false;
        openExternal(uri);
        return true;
    }

    private void openExternal(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException error) {
            Toast.makeText(
                            this,
                            "No hay ninguna aplicación para abrir este enlace.",
                            Toast.LENGTH_SHORT)
                    .show();
        }
    }

    /** Comparte una imagen PNG (con letras rojas) por WhatsApp. */
    private void doShareImage(byte[] bytes, String filename, String text) {
        try {
            File dir = new File(getCacheDir(), "shared");
            if (!dir.exists() && !dir.mkdirs() && !dir.isDirectory()) {
                throw new IOException("Sin carpeta para compartir");
            }
            String safeName =
                    filename == null || filename.trim().isEmpty()
                            ? "toledot-pasaje.png"
                            : filename.trim().replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase(Locale.ROOT).endsWith(".png")) safeName += ".png";
            File target = new File(dir, safeName);
            FileOutputStream out = new FileOutputStream(target);
            try {
                out.write(bytes);
                out.flush();
            } finally {
                out.close();
            }
            Uri uri =
                    new Uri.Builder()
                            .scheme("content")
                            .authority(ShareFileProvider.AUTHORITY)
                            .appendPath(safeName)
                            .build();
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("image/png");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.trim().isEmpty()) {
                send.putExtra(Intent.EXTRA_TEXT, text);
            }
            send.setClipData(ClipData.newRawUri("", uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent whatsapp = new Intent(send);
            whatsapp.setPackage("com.whatsapp");
            try {
                startActivity(whatsapp);
            } catch (ActivityNotFoundException | SecurityException notWhatsApp) {
                startActivity(Intent.createChooser(send, "Compartir por WhatsApp"));
            }
        } catch (IOException | ActivityNotFoundException | SecurityException error) {
            Toast.makeText(
                            this,
                            "No se pudo compartir la imagen por WhatsApp.",
                            Toast.LENGTH_LONG)
                    .show();
        }
    }

    /** Exporta una copia de seguridad con el selector nativo «Guardar en…». */
    private void requestExportBackup(String filename, String content) {
        if (content == null) return;
        pendingExportContent = content;
        String safeName =
                filename == null || filename.trim().isEmpty()
                        ? "toledot-copia.json"
                        : filename.trim().replace('/', '_').replace('\\', '_');
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, safeName);
        try {
            startActivityForResult(intent, REQ_EXPORT_BACKUP);
        } catch (ActivityNotFoundException | SecurityException error) {
            pendingExportContent = null;
            Toast.makeText(
                            this,
                            "No hay un selector de archivos disponible en este teléfono.",
                            Toast.LENGTH_LONG)
                    .show();
        }
    }

    /** Abre el selector de archivos para restaurar una copia JSON. */
    private boolean openImportPicker(ValueCallback<Uri[]> callback) {
        if (fileChooserCallback != null) {
            fileChooserCallback.onReceiveValue(null);
        }
        fileChooserCallback = callback;
        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        intent.putExtra(
                Intent.EXTRA_MIME_TYPES,
                new String[] {"application/json", "text/plain", "application/octet-stream"});
        try {
            startActivityForResult(
                    Intent.createChooser(intent, "Elegir copia de seguridad"), REQ_IMPORT_BACKUP);
            return true;
        } catch (ActivityNotFoundException | SecurityException error) {
            fileChooserCallback = null;
            Toast.makeText(
                            this,
                            "No hay un selector de archivos disponible en este teléfono.",
                            Toast.LENGTH_LONG)
                    .show();
            return false;
        }
    }

    private void writeExport(Uri uri) {
        String content = pendingExportContent;
        pendingExportContent = null;
        if (uri == null || content == null) return;
        OutputStream out = null;
        try {
            out = getContentResolver().openOutputStream(uri, "wt");
            if (out == null) throw new IOException("Sin salida");
            out.write(content.getBytes(StandardCharsets.UTF_8));
            out.flush();
            Toast.makeText(this, "Copia de seguridad guardada.", Toast.LENGTH_SHORT).show();
        } catch (IOException | SecurityException error) {
            Toast.makeText(
                            this,
                            "No se pudo guardar la copia de seguridad.",
                            Toast.LENGTH_LONG)
                    .show();
        } finally {
            if (out != null) {
                try {
                    out.close();
                } catch (IOException ignored) {
                    /* nada que hacer */
                }
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_EXPORT_BACKUP) {
            writeExport(resultCode == RESULT_OK && data != null ? data.getData() : null);
        } else if (requestCode == REQ_IMPORT_BACKUP) {
            ValueCallback<Uri[]> callback = fileChooserCallback;
            fileChooserCallback = null;
            if (callback == null) return;
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[] {data.getData()};
            }
            callback.onReceiveValue(result);
        }
    }

    private View buildErrorView() {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(getColor(R.color.page_background));

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(24), dp(36), dp(24), dp(28));
        scroll.addView(
                box,
                new ScrollView.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT));

        TextView title = new TextView(this);
        title.setText("No se pudo abrir Toledot");
        title.setTextColor(getColor(R.color.text_primary));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 23);
        title.setTypeface(Typeface.create("serif", Typeface.BOLD));
        box.addView(title);

        TextView help = new TextView(this);
        help.setText(
                "La aplicación se guarda completa dentro de este teléfono y no necesita "
                        + "conexión. Pulsa «Reintentar»; si el problema continúa, cierra la "
                        + "aplicación por completo y vuelve a abrirla.");
        help.setTextColor(getColor(R.color.text_muted));
        help.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        help.setLineSpacing(dp(3), 1f);
        LinearLayout.LayoutParams helpParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        helpParams.topMargin = dp(12);
        box.addView(help, helpParams);

        Button retry = new Button(this);
        retry.setText("Reintentar");
        retry.setAllCaps(false);
        retry.setTextColor(Color.WHITE);
        retry.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        retry.setTypeface(Typeface.DEFAULT_BOLD);
        retry.setBackground(roundedBackground(getColor(R.color.brand), 12));
        retry.setPadding(dp(16), dp(13), dp(16), dp(13));
        LinearLayout.LayoutParams retryParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        retryParams.topMargin = dp(22);
        box.addView(retry, retryParams);
        retry.setOnClickListener(
                new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        loadAppHome();
                    }
                });

        errorDetail = new TextView(this);
        errorDetail.setTextColor(getColor(R.color.text_muted));
        errorDetail.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        LinearLayout.LayoutParams detailParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        detailParams.topMargin = dp(18);
        box.addView(errorDetail, detailParams);

        return scroll;
    }

    private void loadAppHome() {
        showWebView();
        webView.loadUrl(APP_START_URL);
    }

    private void showError(String detail) {
        if (errorDetail != null) {
            errorDetail.setText(
                    detail == null || detail.trim().isEmpty()
                            ? ""
                            : "Detalle técnico: " + detail.trim());
        }
        errorView.setVisibility(View.VISIBLE);
        webView.setVisibility(View.INVISIBLE);
    }

    private void showWebView() {
        if (errorView != null) errorView.setVisibility(View.GONE);
        if (webView != null) webView.setVisibility(View.VISIBLE);
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        menu.add(Menu.NONE, MENU_RELOAD, 0, "Recargar")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        menu.add(Menu.NONE, MENU_HOME, 1, "Ir al inicio")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        menu.add(Menu.NONE, MENU_ABOUT, 2, "Acerca de Toledot")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        switch (item.getItemId()) {
            case MENU_RELOAD:
                if (errorView != null && errorView.getVisibility() == View.VISIBLE) {
                    loadAppHome();
                } else {
                    webView.reload();
                }
                return true;
            case MENU_HOME:
                loadAppHome();
                return true;
            case MENU_ABOUT:
                showAboutDialog();
                return true;
            default:
                return super.onOptionsItemSelected(item);
        }
    }

    private void showAboutDialog() {
        new AlertDialog.Builder(this)
                .setTitle("Toledot 1.5.5")
                .setMessage(
                        "Genealogías, cronología y texto bíblico RVR1960 funcionando sin conexión "
                                + "dentro de este teléfono.\n\n"
                                + "Tus favoritos, notas, colecciones y planes se guardan solo en "
                                + "este dispositivo; no se envían a ningún servidor.\n\n"
                                + "Texto bíblico: Reina-Valera 1960 (RVR1960), © 1960 Sociedades "
                                + "Bíblicas en América Latina; renovado © 1988 Sociedades Bíblicas "
                                + "Unidas. Uso privado y personal.")
                .setPositiveButton("Cerrar", null)
                .show();
    }

    private GradientDrawable roundedBackground(int color, int radiusDp) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setShape(GradientDrawable.RECTANGLE);
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radiusDp));
        return drawable;
    }

    private int dp(int value) {
        return Math.round(
                TypedValue.applyDimension(
                        TypedValue.COMPLEX_UNIT_DIP,
                        value,
                        getResources().getDisplayMetrics()));
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
