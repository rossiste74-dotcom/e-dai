package com.edai.app;

import android.content.Context;
import android.content.Intent;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ElevationGainedRecord;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.OxygenSaturationRecord;
import android.health.connect.datatypes.RespiratoryRateRecord;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.SpeedRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.TotalCaloriesBurnedRecord;
import android.health.connect.datatypes.units.Energy;
import android.health.connect.datatypes.units.Length;
import android.health.connect.datatypes.units.Velocity;
import android.net.Uri;
import android.os.Build;
import android.os.OutcomeReceiver;
import android.provider.Settings;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "HealthConnectLauncher")
public class HealthConnectLauncherPlugin extends Plugin {

    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    @PluginMethod
    public void openHealthConnectSettings(PluginCall call) {
        Context ctx = getContext();
        String[] actions = new String[] {
            "android.health.connect.action.HEALTH_CONNECT_SETTINGS",
            "androidx.health.ACTION_HEALTH_CONNECT_SETTINGS"
        };
        for (String action : actions) {
            try {
                Intent intent = new Intent(action);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                call.resolve();
                return;
            } catch (Exception ignored) {
                // fallback to next level
            }
        }
        try {
            Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            details.setData(Uri.fromParts("package", ctx.getPackageName(), null));
            details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(details);
            call.resolve();
        } catch (Exception e) {
            call.reject("Unable to open Health Connect settings: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getHealthConnectWorkouts(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            call.reject("ANDROID_14_REQUIRED");
            return;
        }
        HealthConnectManager manager =
            getContext().getSystemService(HealthConnectManager.class);
        if (manager == null) {
            call.reject("HEALTH_CONNECT_UNAVAILABLE");
            return;
        }

        Set<String> existingIds = new HashSet<>();
        Set<String> existingStarts = new HashSet<>();
        try {
            JSArray idsArr = call.getArray("existingIds", new JSArray());
            for (int i = 0; i < idsArr.length(); i++) {
                existingIds.add(idsArr.getString(i));
            }
            JSArray startsArr = call.getArray("existingStartTimes", new JSArray());
            for (int i = 0; i < startsArr.length(); i++) {
                existingStarts.add(startsArr.getString(i));
            }
        } catch (JSONException ignored) {}

        fetchAllExerciseSessions(manager, Instant.EPOCH, Instant.now(), null, new ArrayList<>())
            .thenCompose(sessions -> {
                List<CompletableFuture<JSObject>> futures = new ArrayList<>();
                for (ExerciseSessionRecord rec : sessions) {
                    String id = rec.getMetadata().getId();
                    String startIso = rec.getStartTime().toString();
                    if (existingIds.contains(id) || existingStarts.contains(startIso)) {
                        continue;
                    }
                    futures.add(enrichExerciseSession(manager, rec));
                }
                return CompletableFuture.allOf(futures.toArray(new CompletableFuture[0]))
                    .thenApply(v -> {
                        JSArray out = new JSArray();
                        for (CompletableFuture<JSObject> f : futures) {
                            JSObject obj = f.join();
                            if (obj != null) out.put(obj);
                        }
                        return out;
                    });
            })
            .whenComplete((arr, err) -> {
                if (err != null) {
                    if (isSecurityError(err)) {
                        call.reject("PERMISSIONS_REQUIRED");
                    } else {
                        call.reject("HEALTH_CONNECT_ERROR: " + err.getMessage());
                    }
                } else {
                    JSObject ret = new JSObject();
                    ret.put("workouts", arr);
                    call.resolve(ret);
                }
            });
    }

    @PluginMethod
    public void getHealthConnectVitalsAndSleep(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            call.reject("ANDROID_14_REQUIRED");
            return;
        }
        HealthConnectManager manager =
            getContext().getSystemService(HealthConnectManager.class);
        if (manager == null) {
            call.reject("HEALTH_CONNECT_UNAVAILABLE");
            return;
        }

        Instant end = Instant.now();
        Instant start = end.minus(Duration.ofDays(14));
        ZoneId zone = ZoneId.systemDefault();

        CompletableFuture<JSArray> sleepF = readSleep14d(manager, start, end, zone);
        CompletableFuture<JSArray> rhrF = readRhr14d(manager, start, end, zone);
        CompletableFuture<JSArray> hrvF = readHrv14d(manager, start, end, zone);
        CompletableFuture<JSArray> spo2F = readSpo214d(manager, start, end, zone);
        CompletableFuture<JSArray> rrF = readRespiratory14d(manager, start, end, zone);
        CompletableFuture<JSArray> stepsF = readSteps14d(manager);

        CompletableFuture.allOf(sleepF, rhrF, hrvF, spo2F, rrF, stepsF)
            .whenComplete((v, err) -> {
                if (err != null) {
                    if (isSecurityError(err)) {
                        call.reject("PERMISSIONS_REQUIRED");
                    } else {
                        call.reject("VITALS_ERROR: " + err.getMessage());
                    }
                } else {
                    JSObject ret = new JSObject();
                    ret.put("sleep", sleepF.join());
                    ret.put("rhr", rhrF.join());
                    ret.put("hrv", hrvF.join());
                    ret.put("spo2", spo2F.join());
                    ret.put("respiratoryRate", rrF.join());
                    ret.put("steps", stepsF.join());
                    call.resolve(ret);
                }
            });
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<List<ExerciseSessionRecord>> fetchAllExerciseSessions(
        HealthConnectManager manager,
        Instant start,
        Instant end,
        Long pageToken,
        List<ExerciseSessionRecord> acc
    ) {
        CompletableFuture<List<ExerciseSessionRecord>> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters.Builder<ExerciseSessionRecord> builder =
            new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder()
                    .setStartTime(start)
                    .setEndTime(end)
                    .build())
                .setPageSize(1000);
        if (pageToken != null) {
            builder.setPageToken(pageToken);
        }

        manager.readRecords(builder.build(), executor, new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<ExerciseSessionRecord> result) {
                acc.addAll(result.getRecords());
                long next = result.getNextPageToken();
                if (next != -1L && !result.getRecords().isEmpty()) {
                    fetchAllExerciseSessions(manager, start, end, next, acc)
                        .whenComplete((list, err) -> {
                            if (err != null) future.completeExceptionally(err);
                            else future.complete(list);
                        });
                } else {
                    future.complete(acc);
                }
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                future.completeExceptionally(error);
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private <T> CompletableFuture<AggregateRecordsResponse<T>> runAggregate(
        HealthConnectManager manager,
        AggregateRecordsRequest<T> req
    ) {
        CompletableFuture<AggregateRecordsResponse<T>> f = new CompletableFuture<>();
        manager.aggregate(req, executor, new OutcomeReceiver<AggregateRecordsResponse<T>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull AggregateRecordsResponse<T> response) {
                f.complete(response);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                f.complete(null);
            }
        });
        return f;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSObject> enrichExerciseSession(
        HealthConnectManager manager,
        ExerciseSessionRecord rec
    ) {
        Instant start = rec.getStartTime();
        Instant end = rec.getEndTime();
        TimeInstantRangeFilter range = new TimeInstantRangeFilter.Builder()
            .setStartTime(start)
            .setEndTime(end)
            .build();

        CompletableFuture<AggregateRecordsResponse<Length>> lenF = runAggregate(
            manager,
            new AggregateRecordsRequest.Builder<Length>(range)
                .addAggregationType(DistanceRecord.DISTANCE_TOTAL)
                .addAggregationType(ElevationGainedRecord.ELEVATION_GAINED_TOTAL)
                .build()
        );

        CompletableFuture<AggregateRecordsResponse<Long>> hrF = runAggregate(
            manager,
            new AggregateRecordsRequest.Builder<Long>(range)
                .addAggregationType(HeartRateRecord.BPM_AVG)
                .addAggregationType(HeartRateRecord.BPM_MAX)
                .build()
        );

        CompletableFuture<AggregateRecordsResponse<Velocity>> speedF = runAggregate(
            manager,
            new AggregateRecordsRequest.Builder<Velocity>(range)
                .addAggregationType(SpeedRecord.SPEED_AVG)
                .build()
        );

        CompletableFuture<AggregateRecordsResponse<Energy>> energyF = runAggregate(
            manager,
            new AggregateRecordsRequest.Builder<Energy>(range)
                .addAggregationType(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
                .build()
        );

        CompletableFuture<JSArray> histF = readHrHistogram(manager, start, end);

        return CompletableFuture.allOf(lenF, hrF, speedF, energyF, histF).thenApply(v -> {
            JSObject obj = new JSObject();
            long durMin = Math.max(1L, Duration.between(start, end).toMinutes());
            String[] mapped = mapExerciseType(rec.getExerciseType());

            obj.put("id", rec.getMetadata().getId());
            obj.put("sportType", mapped[0]);
            obj.put("sportLabel", mapped[1]);
            obj.put("title", rec.getTitle() != null ? rec.getTitle().toString() : mapped[1]);
            obj.put("startTime", start.toString());
            obj.put("endTime", end.toString());
            obj.put("durationMinutes", durMin);

            Length dist = null;
            AggregateRecordsResponse<Length> lenAgg = lenF.join();
            if (lenAgg != null) {
                dist = lenAgg.get(DistanceRecord.DISTANCE_TOTAL);
                if (dist != null) {
                    obj.put("distanceKm", dist.getInMeters() / 1000.0);
                }
                Length elev = lenAgg.get(ElevationGainedRecord.ELEVATION_GAINED_TOTAL);
                if (elev != null) {
                    obj.put("elevationGainM", Math.round(elev.getInMeters()));
                }
            }

            AggregateRecordsResponse<Long> hrAgg = hrF.join();
            if (hrAgg != null) {
                Long avgHr = hrAgg.get(HeartRateRecord.BPM_AVG);
                if (avgHr != null) obj.put("avgHr", avgHr);
                Long maxHr = hrAgg.get(HeartRateRecord.BPM_MAX);
                if (maxHr != null) obj.put("maxHr", maxHr);
            }

            AggregateRecordsResponse<Velocity> speedAgg = speedF.join();
            Velocity speed = speedAgg != null ? speedAgg.get(SpeedRecord.SPEED_AVG) : null;
            if (speed != null) {
                obj.put("avgSpeedKmh", speed.getInMetersPerSecond() * 3.6);
            } else if (dist != null && durMin > 0) {
                obj.put("avgSpeedKmh", (dist.getInMeters() / 1000.0) / (durMin / 60.0));
            }

            AggregateRecordsResponse<Energy> energyAgg = energyF.join();
            Energy energy = energyAgg != null ? energyAgg.get(TotalCaloriesBurnedRecord.ENERGY_TOTAL) : null;
            if (energy != null) {
                double kcal = energy.getInCalories();
                if (kcal > 10000.0) kcal = kcal / 1000.0;
                obj.put("caloriesKcal", Math.round(kcal));
            }

            JSArray hist = histF.join();
            if (hist != null && hist.length() > 0) {
                obj.put("hrHistogram", hist);
            }
            return obj;
        });
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readHrHistogram(
        HealthConnectManager manager,
        Instant start,
        Instant end
    ) {
        return readHrPages(manager, start, end, null, 0, new ArrayList<>()).thenApply(samples -> {
            if (samples.size() < 2) return new JSArray();
            samples.sort(Comparator.comparing(HeartRateRecord.HeartRateSample::getTime));

            Map<Integer, Double> bins = new HashMap<>();
            for (int i = 0; i < samples.size() - 1; i++) {
                HeartRateRecord.HeartRateSample cur = samples.get(i);
                HeartRateRecord.HeartRateSample next = samples.get(i + 1);
                long bpm = cur.getBeatsPerMinute();
                if (bpm < 35 || bpm > 230) continue;
                long dtSec = Duration.between(cur.getTime(), next.getTime()).getSeconds();
                if (dtSec <= 0 || dtSec > 300) continue;
                int bin = ((int) (bpm / 2)) * 2;
                bins.put(bin, bins.getOrDefault(bin, 0.0) + (dtSec / 60.0));
            }

            JSArray arr = new JSArray();
            for (Map.Entry<Integer, Double> e : bins.entrySet()) {
                JSObject o = new JSObject();
                o.put("bpm", e.getKey());
                o.put("minutes", Math.round(e.getValue() * 100.0) / 100.0);
                arr.put(o);
            }
            return arr;
        });
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<List<HeartRateRecord.HeartRateSample>> readHrPages(
        HealthConnectManager manager,
        Instant start,
        Instant end,
        Long pageToken,
        int pageCount,
        List<HeartRateRecord.HeartRateSample> acc
    ) {
        CompletableFuture<List<HeartRateRecord.HeartRateSample>> future = new CompletableFuture<>();
        if (pageCount >= 5) {
            future.complete(acc);
            return future;
        }
        ReadRecordsRequestUsingFilters.Builder<HeartRateRecord> builder =
            new ReadRecordsRequestUsingFilters.Builder<>(HeartRateRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder()
                    .setStartTime(start)
                    .setEndTime(end)
                    .build())
                .setPageSize(1000);
        if (pageToken != null) builder.setPageToken(pageToken);

        manager.readRecords(builder.build(), executor, new OutcomeReceiver<ReadRecordsResponse<HeartRateRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<HeartRateRecord> result) {
                for (HeartRateRecord r : result.getRecords()) {
                    acc.addAll(r.getSamples());
                }
                long next = result.getNextPageToken();
                if (next != -1L && !result.getRecords().isEmpty()) {
                    readHrPages(manager, start, end, next, pageCount + 1, acc)
                        .whenComplete((list, err) -> future.complete(acc));
                } else {
                    future.complete(acc);
                }
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                future.complete(acc);
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readSleep14d(
        HealthConnectManager manager, Instant start, Instant end, ZoneId zone
    ) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters<SleepSessionRecord> req =
            new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .build();

        manager.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<SleepSessionRecord> res) {
                JSArray arr = new JSArray();
                for (SleepSessionRecord r : res.getRecords()) {
                    long total = Math.max(0, Duration.between(r.getStartTime(), r.getEndTime()).toMinutes());
                    long deep = 0, rem = 0, light = 0, awake = 0;
                    for (SleepSessionRecord.Stage st : r.getStages()) {
                        long m = Math.max(0, Duration.between(st.getStartTime(), st.getEndTime()).toMinutes());
                        int type = st.getType();
                        if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP) deep += m;
                        else if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) rem += m;
                        else if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT) light += m;
                        else if (type == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE
                            || type == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED) awake += m;
                    }
                    JSObject o = new JSObject();
                    o.put("date", r.getEndTime().atZone(zone).toLocalDate().toString());
                    o.put("totalMinutes", total);
                    o.put("deepSleepMinutes", deep);
                    o.put("remSleepMinutes", rem);
                    o.put("lightSleepMinutes", light);
                    o.put("awakeMinutes", awake);
                    arr.put(o);
                }
                future.complete(arr);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                if (isSecurityError(error)) future.completeExceptionally(error);
                else future.complete(new JSArray());
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readRhr14d(
        HealthConnectManager manager, Instant start, Instant end, ZoneId zone
    ) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters<RestingHeartRateRecord> req =
            new ReadRecordsRequestUsingFilters.Builder<>(RestingHeartRateRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .build();
        manager.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<RestingHeartRateRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<RestingHeartRateRecord> res) {
                JSArray arr = new JSArray();
                for (RestingHeartRateRecord r : res.getRecords()) {
                    JSObject o = new JSObject();
                    o.put("date", r.getTime().atZone(zone).toLocalDate().toString());
                    o.put("bpm", r.getBeatsPerMinute());
                    arr.put(o);
                }
                future.complete(arr);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                if (isSecurityError(error)) future.completeExceptionally(error);
                else future.complete(new JSArray());
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readHrv14d(
        HealthConnectManager manager, Instant start, Instant end, ZoneId zone
    ) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters<HeartRateVariabilityRmssdRecord> req =
            new ReadRecordsRequestUsingFilters.Builder<>(HeartRateVariabilityRmssdRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .build();
        manager.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<HeartRateVariabilityRmssdRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<HeartRateVariabilityRmssdRecord> res) {
                JSArray arr = new JSArray();
                for (HeartRateVariabilityRmssdRecord r : res.getRecords()) {
                    JSObject o = new JSObject();
                    o.put("date", r.getTime().atZone(zone).toLocalDate().toString());
                    o.put("hrvMillis", r.getHeartRateVariabilityMillis());
                    arr.put(o);
                }
                future.complete(arr);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                if (isSecurityError(error)) future.completeExceptionally(error);
                else future.complete(new JSArray());
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readSpo214d(
        HealthConnectManager manager, Instant start, Instant end, ZoneId zone
    ) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters<OxygenSaturationRecord> req =
            new ReadRecordsRequestUsingFilters.Builder<>(OxygenSaturationRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .build();
        manager.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<OxygenSaturationRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<OxygenSaturationRecord> res) {
                JSArray arr = new JSArray();
                for (OxygenSaturationRecord r : res.getRecords()) {
                    JSObject o = new JSObject();
                    o.put("date", r.getTime().atZone(zone).toLocalDate().toString());
                    o.put("percentage", r.getPercentage().getValue());
                    arr.put(o);
                }
                future.complete(arr);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                if (isSecurityError(error)) future.completeExceptionally(error);
                else future.complete(new JSArray());
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readRespiratory14d(
        HealthConnectManager manager, Instant start, Instant end, ZoneId zone
    ) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        ReadRecordsRequestUsingFilters<RespiratoryRateRecord> req =
            new ReadRecordsRequestUsingFilters.Builder<>(RespiratoryRateRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .build();
        manager.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<RespiratoryRateRecord>, HealthConnectException>() {
            @Override
            public void onResult(@NonNull ReadRecordsResponse<RespiratoryRateRecord> res) {
                JSArray arr = new JSArray();
                for (RespiratoryRateRecord r : res.getRecords()) {
                    JSObject o = new JSObject();
                    o.put("date", r.getTime().atZone(zone).toLocalDate().toString());
                    o.put("rate", r.getRate());
                    arr.put(o);
                }
                future.complete(arr);
            }

            @Override
            public void onError(@NonNull HealthConnectException error) {
                if (isSecurityError(error)) future.completeExceptionally(error);
                else future.complete(new JSArray());
            }
        });
        return future;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private CompletableFuture<JSArray> readSteps14d(HealthConnectManager manager) {
        CompletableFuture<JSArray> future = new CompletableFuture<>();
        LocalDate today = LocalDate.now();
        LocalDateTime startLocal = today.minusDays(13).atStartOfDay();
        LocalDateTime endLocal = today.plusDays(1).atStartOfDay();

        AggregateRecordsRequest<Long> req = new AggregateRecordsRequest.Builder<Long>(
            new LocalTimeRangeFilter.Builder()
                .setStartTime(startLocal)
                .setEndTime(endLocal)
                .build()
        ).addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();

        manager.aggregateGroupByPeriod(
            req,
            Period.ofDays(1),
            executor,
            new OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<Long>>, HealthConnectException>() {
                @Override
                public void onResult(@NonNull List<AggregateRecordsGroupedByPeriodResponse<Long>> res) {
                    JSArray arr = new JSArray();
                    for (AggregateRecordsGroupedByPeriodResponse<Long> bucket : res) {
                        Long count = bucket.get(StepsRecord.STEPS_COUNT_TOTAL);
                        JSObject o = new JSObject();
                        o.put("date", bucket.getStartTime().toLocalDate().toString());
                        o.put("count", count != null ? count : 0L);
                        arr.put(o);
                    }
                    future.complete(arr);
                }

                @Override
                public void onError(@NonNull HealthConnectException error) {
                    if (isSecurityError(error)) future.completeExceptionally(error);
                    else future.complete(new JSArray());
                }
            }
        );
        return future;
    }

    private boolean isSecurityError(Throwable t) {
        Throwable cur = t;
        while (cur != null) {
            if (cur instanceof SecurityException) return true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
                && cur instanceof HealthConnectException) {
                int code = ((HealthConnectException) cur).getErrorCode();
                if (code == HealthConnectException.ERROR_SECURITY) return true;
            }
            cur = cur.getCause();
        }
        return false;
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private String[] mapExerciseType(int type) {
        switch (type) {
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING:
                return new String[] { "biking", "Ciclismo" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING_STATIONARY:
                return new String[] { "biking_stationary", "Ciclismo Indoor" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING:
                return new String[] { "running", "Corsa" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL:
                return new String[] { "running_treadmill", "Tapis Roulant" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING:
                return new String[] { "walking", "Camminata" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_HIKING:
                return new String[] { "hiking", "Trekking" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_CALISTHENICS:
                return new String[] { "calisthenics", "Corpo Libero" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING:
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_WEIGHTLIFTING:
                return new String[] { "strength_training", "Forza / Palestra" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING:
                return new String[] { "hiit", "HIIT / Tabata" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_YOGA:
                return new String[] { "yoga", "Yoga" };
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_PILATES:
                return new String[] { "pilates", "Pilates" };
            default:
                return new String[] { "other", "Allenamento" };
        }
    }
}
