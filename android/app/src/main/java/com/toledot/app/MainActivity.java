package com.toledot.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Contenedor Android de Toledot: carga la aplicación web en un WebView a
 * pantalla completa y permite cambiar la dirección del servidor si la IP de
 * la computadora cambia. Sin dependencias externas (solo SDK de Android).
 */
public class MainActivity extends Activity {
    /** Dirección por defecto: servidor Toledot en la red local (misma Wi-Fi). */
    private static final String DEFAULT_SERVER_URL = "http://192.168.100.22:3000";
    private static final String PREFS = "toledot_prefs";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String UA_SUFFIX = " ToledotAndroid/1.0.0";

    private static final int MENU_RELOAD = 1;
    private static final int MENU_HOME = 2;
    private static final int MENU_SERVER = 3;
    private static final int MENU_BROWSER = 4;

    private SharedPreferences prefs;
    private WebView webView;
    private View errorView;
    private EditText serverInput;
    private TextView errorDetail;
    private String serverUrl;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        String saved = cleanServerUrl(prefs.getString(KEY_SERVER_URL, DEFAULT_SERVER_URL));
        serverUrl = saved != null ? saved : DEFAULT_SERVER_URL;
        setTitle(R.string.app_name);

        getWindow().setStatusBarColor(getColor(R.color.brand_dark));
        getWindow().setNavigationBarColor(getColor(R.color.brand_dark));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.page_background));

        webView = new WebView(this);
        configureWebView();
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
            loadServerHome();
        }
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + UA_SUFFIX);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setBackgroundColor(getColor(R.color.page_background));
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(
                new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                        return handleUri(request.getUrl());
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
                                && errorResponse.getStatusCode() >= 500) {
                            showError("HTTP " + errorResponse.getStatusCode());
                        }
                    }
                });
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if (scheme != null) {
            scheme = scheme.toLowerCase();
            if (scheme.equals("about")
                    || scheme.equals("data")
                    || scheme.equals("blob")
                    || scheme.equals("javascript")) {
                return false;
            }
        }
        if (isInternalUri(uri)) return false;
        openExternal(uri);
        return true;
    }

    private boolean isInternalUri(Uri uri) {
        String scheme = uri.getScheme();
        if (scheme == null) return true;
        scheme = scheme.toLowerCase();
        if (!scheme.equals("http") && !scheme.equals("https")) return false;
        Uri base = Uri.parse(serverUrl);
        String host = uri.getHost();
        if (host == null || base.getHost() == null) return false;
        return host.equalsIgnoreCase(base.getHost())
                && effectivePort(uri) == effectivePort(base);
    }

    private static int effectivePort(Uri uri) {
        int port = uri.getPort();
        if (port != -1) return port;
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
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
        title.setText("No se pudo conectar con Toledot");
        title.setTextColor(getColor(R.color.text_primary));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 23);
        title.setTypeface(Typeface.create("serif", Typeface.BOLD));
        box.addView(title);

        TextView help = new TextView(this);
        help.setText(
                "Comprueba que Toledot esté encendido en la computadora y que este teléfono "
                        + "esté conectado a la misma red Wi-Fi. Si cambió la dirección IP de tu "
                        + "equipo, escríbela aquí abajo y pulsa «Guardar y reintentar».");
        help.setTextColor(getColor(R.color.text_muted));
        help.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        help.setLineSpacing(dp(3), 1f);
        LinearLayout.LayoutParams helpParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        helpParams.topMargin = dp(12);
        box.addView(help, helpParams);

        TextView label = new TextView(this);
        label.setText("Dirección del servidor");
        label.setTextColor(getColor(R.color.brand));
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        label.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams labelParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        labelParams.topMargin = dp(28);
        box.addView(label, labelParams);

        serverInput = new EditText(this);
        serverInput.setHint("http://192.168.1.10:3000");
        serverInput.setInputType(
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        serverInput.setSingleLine(true);
        serverInput.setTextColor(getColor(R.color.text_primary));
        serverInput.setHintTextColor(getColor(R.color.text_muted));
        serverInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        LinearLayout.LayoutParams inputParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        inputParams.topMargin = dp(6);
        box.addView(serverInput, inputParams);

        Button retry = new Button(this);
        retry.setText("Guardar y reintentar");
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
                        applyServerFromInput();
                    }
                });

        Button reload = new Button(this);
        reload.setText("Recargar");
        reload.setAllCaps(false);
        reload.setTextColor(getColor(R.color.brand));
        reload.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        reload.setTypeface(Typeface.DEFAULT_BOLD);
        reload.setBackground(roundedBackground(getColor(R.color.brand_soft), 12));
        reload.setPadding(dp(16), dp(12), dp(16), dp(12));
        LinearLayout.LayoutParams reloadParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        reloadParams.topMargin = dp(10);
        box.addView(reload, reloadParams);
        reload.setOnClickListener(
                new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        loadServerHome();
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

    private void applyServerFromInput() {
        String cleaned = cleanServerUrl(serverInput.getText().toString());
        if (cleaned == null) {
            Toast.makeText(
                            this,
                            "Escribe una dirección válida, por ejemplo http://192.168.1.10:3000",
                            Toast.LENGTH_LONG)
                    .show();
            return;
        }
        saveServerUrl(cleaned);
        loadServerHome();
    }

    private void saveServerUrl(String url) {
        serverUrl = url;
        prefs.edit().putString(KEY_SERVER_URL, serverUrl).apply();
        if (serverInput != null) serverInput.setText(serverUrl);
    }

    private void loadServerHome() {
        showWebView();
        String target = serverUrl.endsWith("/") ? serverUrl : serverUrl + "/";
        webView.loadUrl(target);
    }

    private void showError(String detail) {
        if (serverInput != null) serverInput.setText(serverUrl);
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
        menu.add(Menu.NONE, MENU_SERVER, 2, "Cambiar servidor…")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        menu.add(Menu.NONE, MENU_BROWSER, 3, "Abrir en el navegador")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        switch (item.getItemId()) {
            case MENU_RELOAD:
                if (errorView != null && errorView.getVisibility() == View.VISIBLE) {
                    loadServerHome();
                } else {
                    webView.reload();
                }
                return true;
            case MENU_HOME:
                loadServerHome();
                return true;
            case MENU_SERVER:
                showServerDialog();
                return true;
            case MENU_BROWSER:
                String current = webView.getUrl();
                openExternal(Uri.parse(current != null ? current : serverUrl + "/"));
                return true;
            default:
                return super.onOptionsItemSelected(item);
        }
    }

    private void showServerDialog() {
        final EditText input = new EditText(this);
        input.setInputType(
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setSingleLine(true);
        input.setText(serverUrl);
        input.setSelection(input.getText().length());
        input.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);

        FrameLayout wrap = new FrameLayout(this);
        int pad = dp(20);
        wrap.setPadding(pad, dp(4), pad, 0);
        wrap.addView(
                input,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT));

        final AlertDialog dialog =
                new AlertDialog.Builder(this)
                        .setTitle("Cambiar servidor")
                        .setMessage(
                                "Escribe la dirección donde está encendido Toledot en tu "
                                        + "computadora (misma red Wi-Fi). Ejemplo: "
                                        + "http://192.168.1.10:3000")
                        .setView(wrap)
                        .setPositiveButton("Guardar", null)
                        .setNegativeButton("Cancelar", null)
                        .create();
        dialog.setOnShowListener(
                new android.content.DialogInterface.OnShowListener() {
                    @Override
                    public void onShow(android.content.DialogInterface d) {
                        if (dialog.getWindow() != null) {
                            dialog.getWindow()
                                    .setSoftInputMode(
                                            WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
                        }
                        input.requestFocus();
                        dialog.getButton(AlertDialog.BUTTON_POSITIVE)
                                .setOnClickListener(
                                        new View.OnClickListener() {
                                            @Override
                                            public void onClick(View v) {
                                                String cleaned =
                                                        cleanServerUrl(input.getText().toString());
                                                if (cleaned == null) {
                                                    Toast.makeText(
                                                                    MainActivity.this,
                                                                    "Escribe una dirección válida, por ejemplo http://192.168.1.10:3000",
                                                                    Toast.LENGTH_LONG)
                                                            .show();
                                                    return;
                                                }
                                                saveServerUrl(cleaned);
                                                dialog.dismiss();
                                                loadServerHome();
                                            }
                                        });
                    }
                });
        dialog.show();
    }

    private static String cleanServerUrl(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.isEmpty()) return null;
        if (!value.matches("(?i)^[a-z][a-z0-9+.-]*://.*")) {
            value = "http://" + value;
        }
        Uri uri = Uri.parse(value);
        String scheme = uri.getScheme();
        if (scheme == null) return null;
        scheme = scheme.toLowerCase();
        if (!scheme.equals("http") && !scheme.equals("https")) return null;
        if (uri.getHost() == null || uri.getHost().isEmpty()) return null;
        String authority = uri.getAuthority();
        if (authority == null || authority.isEmpty()) return null;
        return scheme + "://" + authority;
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
        CookieManager.getInstance().flush();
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
