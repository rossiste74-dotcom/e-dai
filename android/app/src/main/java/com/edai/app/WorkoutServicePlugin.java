package com.edai.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WorkoutService")
public class WorkoutServicePlugin extends Plugin {

    private BroadcastReceiver receiver;

    @Override
    public void load() {
        super.load();
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String action = intent.getAction();
                if (WorkoutForegroundService.BROADCAST_TICK.equals(action)) {
                    JSObject data = new JSObject();
                    data.put("blockIndex", intent.getIntExtra("blockIndex", 0));
                    data.put("remainingSeconds", intent.getIntExtra("remainingSeconds", 0));
                    data.put("elapsedSeconds", intent.getIntExtra("elapsedSeconds", 0));
                    data.put("isPaused", intent.getBooleanExtra("isPaused", false));
                    notifyListeners("workoutTick", data);
                } else if (WorkoutForegroundService.BROADCAST_FINISHED.equals(action)) {
                    notifyListeners("workoutFinished", new JSObject());
                }
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(WorkoutForegroundService.BROADCAST_TICK);
        filter.addAction(WorkoutForegroundService.BROADCAST_FINISHED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(receiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (receiver != null) {
            try {
                getContext().unregisterReceiver(receiver);
            } catch (Exception ignored) {}
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void startWorkout(PluginCall call) {
        String title = call.getString("title", "Allenamento e-Dai");
        String discipline = call.getString("discipline", "bodyweight");
        JSArray blocks = call.getArray("blocks", new JSArray());

        Intent intent = new Intent(getContext(), WorkoutForegroundService.class);
        intent.setAction(WorkoutForegroundService.ACTION_START);
        intent.putExtra("title", title);
        intent.putExtra("discipline", discipline);
        intent.putExtra("blocksJson", blocks.toString());

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(intent);
        } else {
            getContext().startService(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void pauseWorkout(PluginCall call) {
        sendControlAction(WorkoutForegroundService.ACTION_PAUSE);
        call.resolve();
    }

    @PluginMethod
    public void resumeWorkout(PluginCall call) {
        sendControlAction(WorkoutForegroundService.ACTION_RESUME);
        call.resolve();
    }

    @PluginMethod
    public void skipBlock(PluginCall call) {
        sendControlAction(WorkoutForegroundService.ACTION_SKIP);
        call.resolve();
    }

    @PluginMethod
    public void stopWorkout(PluginCall call) {
        sendControlAction(WorkoutForegroundService.ACTION_STOP);
        call.resolve();
    }

    private void sendControlAction(String action) {
        Intent intent = new Intent(getContext(), WorkoutForegroundService.class);
        intent.setAction(action);
        getContext().startService(intent);
    }
}
