package com.edai.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class WorkoutForegroundService extends Service {

    public static final String CHANNEL_ID = "edai_workout_channel";
    public static final int NOTIFICATION_ID = 4102;

    public static final String ACTION_START = "com.edai.app.action.WORKOUT_START";
    public static final String ACTION_PAUSE = "com.edai.app.action.WORKOUT_PAUSE";
    public static final String ACTION_RESUME = "com.edai.app.action.WORKOUT_RESUME";
    public static final String ACTION_SKIP = "com.edai.app.action.WORKOUT_SKIP";
    public static final String ACTION_STOP = "com.edai.app.action.WORKOUT_STOP";

    public static final String BROADCAST_TICK = "com.edai.app.broadcast.WORKOUT_TICK";
    public static final String BROADCAST_FINISHED = "com.edai.app.broadcast.WORKOUT_FINISHED";

    private static class BlockItem {
        String label;
        int durationSeconds;
        String zone;
        String cadenceRpm;
    }

    private final List<BlockItem> blocks = new ArrayList<>();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock wakeLock;
    private TextToSpeech tts;
    private ToneGenerator toneGenerator;

    private String workoutTitle = "Allenamento e-Dai";
    private String discipline = "bodyweight";
    private int currentIndex = 0;
    private int remainingSeconds = 0;
    private int elapsedSeconds = 0;
    private boolean isPaused = false;
    private boolean isRunning = false;

    private final Runnable tickRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning) return;
            if (!isPaused) {
                elapsedSeconds++;
                if (remainingSeconds <= 4 && remainingSeconds > 1) {
                    playBeep(ToneGenerator.TONE_PROP_BEEP, 80);
                }
                if (remainingSeconds > 1) {
                    remainingSeconds--;
                } else {
                    advanceBlock();
                    return;
                }
                updateNotification();
                broadcastTick();
            }
            handler.postDelayed(this, 1000L);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        toneGenerator = new ToneGenerator(AudioManager.STREAM_MUSIC, 85);
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.ITALIAN);
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) return START_NOT_STICKY;
        String action = intent.getAction();

        switch (action) {
            case ACTION_START:
                workoutTitle = intent.getStringExtra("title");
                if (workoutTitle == null) workoutTitle = "Allenamento e-Dai";
                discipline = intent.getStringExtra("discipline");
                if (discipline == null) discipline = "bodyweight";
                parseBlocks(intent.getStringExtra("blocksJson"));
                if (!blocks.isEmpty()) {
                    currentIndex = 0;
                    remainingSeconds = blocks.get(0).durationSeconds;
                    elapsedSeconds = 0;
                    isPaused = false;
                    isRunning = true;
                    acquireWakeLock();
                    startForeground(NOTIFICATION_ID, buildNotification());
                    announceCurrentBlock();
                    handler.removeCallbacks(tickRunnable);
                    handler.postDelayed(tickRunnable, 1000L);
                    broadcastTick();
                }
                break;

            case ACTION_PAUSE:
                isPaused = true;
                updateNotification();
                broadcastTick();
                break;

            case ACTION_RESUME:
                isPaused = false;
                updateNotification();
                broadcastTick();
                break;

            case ACTION_SKIP:
                advanceBlock();
                break;

            case ACTION_STOP:
                stopWorkoutInternal(false);
                break;
        }
        return START_NOT_STICKY;
    }

    private void parseBlocks(String json) {
        blocks.clear();
        if (json == null) return;
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                BlockItem item = new BlockItem();
                item.label = o.optString("label", "Blocco " + (i + 1));
                item.durationSeconds = Math.max(5, o.optInt("durationSeconds", 60));
                item.zone = o.optString("zone", "");
                item.cadenceRpm = o.optString("cadenceRpm", "");
                blocks.add(item);
            }
        } catch (Exception ignored) {}
    }

    private void advanceBlock() {
        playBeep(ToneGenerator.TONE_PROP_ACK, 180);
        if (currentIndex + 1 < blocks.size()) {
            currentIndex++;
            remainingSeconds = blocks.get(currentIndex).durationSeconds;
            announceCurrentBlock();
            updateNotification();
            broadcastTick();
            handler.removeCallbacks(tickRunnable);
            handler.postDelayed(tickRunnable, 1000L);
        } else {
            speak("Allenamento completato. Ottimo lavoro!");
            stopWorkoutInternal(true);
        }
    }

    private void announceCurrentBlock() {
        if (currentIndex >= blocks.size()) return;
        BlockItem b = blocks.get(currentIndex);
        StringBuilder sb = new StringBuilder();
        sb.append(b.label);
        if (b.zone != null && !b.zone.isEmpty()) {
            sb.append(", zona ").append(b.zone);
        }
        // Generalizzazione disciplina: annuncia cadenza solo nel ciclismo
        if ("cycling".equals(discipline) && b.cadenceRpm != null && !b.cadenceRpm.isEmpty()) {
            sb.append(", cadenza ").append(b.cadenceRpm);
        }
        speak(sb.toString());
    }

    private void speak(String text) {
        if (tts != null) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "edai_tts_" + System.currentTimeMillis());
        }
    }

    private void playBeep(int tone, int durationMs) {
        try {
            if (toneGenerator != null) toneGenerator.startTone(tone, durationMs);
        } catch (Exception ignored) {}
    }

    private void stopWorkoutInternal(boolean finished) {
        isRunning = false;
        handler.removeCallbacks(tickRunnable);
        releaseWakeLock();
        if (finished) {
            Intent done = new Intent(BROADCAST_FINISHED);
            done.setPackage(getPackageName());
            sendBroadcast(done);
        }
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void broadcastTick() {
        Intent i = new Intent(BROADCAST_TICK);
        i.setPackage(getPackageName());
        i.putExtra("blockIndex", currentIndex);
        i.putExtra("remainingSeconds", remainingSeconds);
        i.putExtra("elapsedSeconds", elapsedSeconds);
        i.putExtra("isPaused", isPaused);
        sendBroadcast(i);
    }

    private Notification buildNotification() {
        StringBuilder bigText = new StringBuilder();
        for (int i = 0; i < blocks.size(); i++) {
            BlockItem b = blocks.get(i);
            String prefix = i < currentIndex ? "✓ " : (i == currentIndex ? "▶ " : "⏳ ");
            bigText.append(prefix).append(b.label);
            if (b.zone != null && !b.zone.isEmpty()) bigText.append(" [").append(b.zone).append("]");
            if (i < blocks.size() - 1) bigText.append("\n");
        }

        String curLabel = currentIndex < blocks.size() ? blocks.get(currentIndex).label : workoutTitle;
        String clock = String.format(Locale.ITALIAN, "%02d:%02d", remainingSeconds / 60, remainingSeconds % 60);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(workoutTitle + " • " + clock)
            .setContentText(curLabel)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(bigText.toString()))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true);

        if (isPaused) {
            builder.addAction(0, "Riprendi", serviceActionPendingIntent(ACTION_RESUME, 1));
        } else {
            builder.addAction(0, "Pausa", serviceActionPendingIntent(ACTION_PAUSE, 2));
        }
        builder.addAction(0, "Salta", serviceActionPendingIntent(ACTION_SKIP, 3));
        builder.addAction(0, "Termina", serviceActionPendingIntent(ACTION_STOP, 4));

        return builder.build();
    }

    private PendingIntent serviceActionPendingIntent(String action, int reqCode) {
        Intent i = new Intent(this, WorkoutForegroundService.class);
        i.setAction(action);
        return PendingIntent.getService(
            this,
            reqCode,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void updateNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_ID, buildNotification());
        }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Allenamento e-Dai",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void acquireWakeLock() {
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null && wakeLock == null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "edai:workout_wakelock");
            wakeLock.acquire(4L * 60L * 60L * 1000L); // max 4h
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        wakeLock = null;
    }

    @Override
    public void onDestroy() {
        releaseWakeLock();
        handler.removeCallbacks(tickRunnable);
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (toneGenerator != null) {
            toneGenerator.release();
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
