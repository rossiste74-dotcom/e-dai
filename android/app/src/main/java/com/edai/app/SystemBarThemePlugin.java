package com.edai.app;

import android.app.Activity;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemBarTheme")
public class SystemBarThemePlugin extends Plugin {

    @PluginMethod
    public void setStyle(PluginCall call) {
        String mode = call.getString("mode", "dark");
        boolean isLight = "light".equals(mode);

        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            applySystemBarStyle(activity, isLight);
            call.resolve();
        });
    }

    public static void applySystemBarStyle(Activity activity, boolean isLight) {
        int bgColor = Color.parseColor(isLight ? "#f4f4f5" : "#09090b");
        Window window = activity.getWindow();
        if (window == null) return;

        window.setStatusBarColor(bgColor);
        window.setNavigationBarColor(bgColor);

        View content = activity.findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(bgColor);
        }

        View decorView = window.getDecorView();
        decorView.post(() -> {
            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, decorView);
            if (controller != null) {
                // true = dark icons on light background; false = white icons on dark background
                controller.setAppearanceLightStatusBars(isLight);
                controller.setAppearanceLightNavigationBars(isLight);
            }
        });
    }
}
