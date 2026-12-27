import Foundation
import UIKit
import HealthKit
import Capacitor

@objc(HealthKitBridgePlugin)
public class HealthKitBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HealthKitBridgePlugin"
    public let jsName = "HealthConnectLauncher"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "openHealthConnectSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getHealthConnectWorkouts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getHealthConnectVitalsAndSleep", returnType: CAPPluginReturnPromise)
    ]

    private let healthStore = HKHealthStore()
    private let isoFormatter: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()
    private let dayFormatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    private func readTypes() -> Set<HKObjectType> {
        var types = Set<HKObjectType>()
        types.insert(HKObjectType.workoutType())
        let quantityIds: [HKQuantityTypeIdentifier] = [
            .heartRate,
            .restingHeartRate,
            .heartRateVariabilitySDNN,
            .oxygenSaturation,
            .respiratoryRate,
            .stepCount,
            .bodyMass
        ]
        for id in quantityIds {
            if let q = HKObjectType.quantityType(forIdentifier: id) {
                types.insert(q)
            }
        }
        if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
            types.insert(sleep)
        }
        return types
    }

    private func requestAuth(completion: @escaping (Bool, Error?) -> Void) {
        guard HKHealthStore.isHealthDataAvailable() else {
            completion(false, NSError(domain: "HealthKit", code: 1, userInfo: [NSLocalizedDescriptionKey: "HealthKit non disponibile su questo dispositivo."]))
            return
        }
        healthStore.requestAuthorization(toShare: [], read: readTypes(), completion: completion)
    }

    @objc func openHealthConnectSettings(_ call: CAPPluginCall) {
        requestAuth { _, _ in
            DispatchQueue.main.async {
                if let url = URL(string: UIApplication.openSettingsURLString) {
                    UIApplication.shared.open(url, options: [:], completionHandler: nil)
                }
                call.resolve()
            }
        }
    }

    private func mapWorkoutType(_ type: HKWorkoutActivityType) -> (String, String) {
        switch type {
        case .cycling:
            return ("cycling", "Ciclismo")
        case .running:
            return ("running", "Corsa")
        case .traditionalStrengthTraining, .functionalStrengthTraining, .coreTraining:
            return ("strength_training", "Forza / Core")
        case .highIntensityIntervalTraining:
            return ("hiit", "HIIT")
        case .yoga, .pilates, .taiChi, .mindAndBody:
            return ("yoga", "Mobilità / Tai-Chi")
        case .walking, .hiking:
            return ("walking", "Camminata")
        default:
            return ("other", "Allenamento")
        }
    }

    @objc func getHealthConnectWorkouts(_ call: CAPPluginCall) {
        let existingIds = Set(call.getArray("existingIds", String.self) ?? [])
        let existingStarts = Set(call.getArray("existingStartTimes", String.self) ?? [])

        requestAuth { [weak self] granted, err in
            guard let self = self else { return }
            if let err = err {
                call.reject(err.localizedDescription)
                return
            }
            if !granted {
                call.reject("PERMISSIONS_REQUIRED")
                return
            }

            let now = Date()
            let start = Calendar.current.date(byAdding: .day, value: -30, to: now) ?? now
            let predicate = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: false)

            let query = HKSampleQuery(
                sampleType: HKObjectType.workoutType(),
                predicate: predicate,
                limit: 60,
                sortDescriptors: [sort]
            ) { [weak self] _, samples, qErr in
                guard let self = self else { return }
                if let qErr = qErr {
                    call.reject(qErr.localizedDescription)
                    return
                }

                let workouts = (samples as? [HKWorkout]) ?? []
                let group = DispatchGroup()
                let lock = NSLock()
                var payloads: [[String: Any]] = []

                for w in workouts {
                    let id = w.uuid.uuidString
                    let startIso = self.isoFormatter.string(from: w.startDate)
                    if existingIds.contains(id) || existingStarts.contains(startIso) {
                        continue
                    }

                    group.enter()
                    self.fetchHrSamples(start: w.startDate, end: w.endDate) { avgHr, maxHr, histogram in
                        let (sportType, sportLabel) = self.mapWorkoutType(w.workoutActivityType)
                        let durationMinutes = max(1, Int(round(w.duration / 60.0)))
                        var dict: [String: Any] = [
                            "id": id,
                            "sportType": sportType,
                            "sportLabel": sportLabel,
                            "title": sportLabel,
                            "startTime": startIso,
                            "endTime": self.isoFormatter.string(from: w.endDate),
                            "durationMinutes": durationMinutes
                        ]

                        if let dist = w.totalDistance?.doubleValue(for: .meter()), dist > 0 {
                            let km = round((dist / 1000.0) * 100.0) / 100.0
                            dict["distanceKm"] = km
                            if w.duration > 60 {
                                dict["avgSpeedKmh"] = round((km / (w.duration / 3600.0)) * 10.0) / 10.0
                            }
                        }
                        if let kcal = w.totalEnergyBurned?.doubleValue(for: .kilocalorie()), kcal > 0 {
                            dict["caloriesKcal"] = Int(round(kcal))
                        }
                        if let avgHr = avgHr { dict["avgHr"] = avgHr }
                        if let maxHr = maxHr { dict["maxHr"] = maxHr }
                        if !histogram.isEmpty { dict["hrHistogram"] = histogram }

                        lock.lock()
                        payloads.append(dict)
                        lock.unlock()
                        group.leave()
                    }
                }

                group.notify(queue: .main) {
                    call.resolve(["workouts": payloads])
                }
            }

            self.healthStore.execute(query)
        }
    }

    private func fetchHrSamples(
        start: Date,
        end: Date,
        completion: @escaping (Int?, Int?, [[String: Any]]) -> Void
    ) {
        guard let hrType = HKObjectType.quantityType(forIdentifier: .heartRate) else {
            completion(nil, nil, [])
            return
        }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)
        let query = HKSampleQuery(
            sampleType: hrType,
            predicate: predicate,
            limit: HKObjectQueryNoLimit,
            sortDescriptors: [sort]
        ) { _, samples, _ in
            guard let hrSamples = samples as? [HKQuantitySample], !hrSamples.isEmpty else {
                completion(nil, nil, [])
                return
            }
            let unit = HKUnit.count().unitDivided(by: .minute())
            var sum = 0.0
            var maxVal = 0.0
            var bins: [Int: Double] = [:]
            let sampleDurMin = max(0.05, (end.timeIntervalSince(start) / 60.0) / Double(hrSamples.count))

            for s in hrSamples {
                let bpm = s.quantity.doubleValue(for: unit)
                sum += bpm
                if bpm > maxVal { maxVal = bpm }
                let bucket = Int(round(bpm / 5.0) * 5.0)
                bins[bucket, default: 0.0] += sampleDurMin
            }
            let avg = Int(round(sum / Double(hrSamples.count)))
            let maxInt = Int(round(maxVal))
            let histogram = bins.keys.sorted().map { bpm -> [String: Any] in
                ["bpm": bpm, "minutes": round((bins[bpm] ?? 0) * 100.0) / 100.0]
            }
            completion(avg, maxInt, histogram)
        }
        healthStore.execute(query)
    }

    @objc func getHealthConnectVitalsAndSleep(_ call: CAPPluginCall) {
        requestAuth { [weak self] granted, err in
            guard let self = self else { return }
            if let err = err {
                call.reject(err.localizedDescription)
                return
            }
            if !granted {
                call.reject("PERMISSIONS_REQUIRED")
                return
            }

            let now = Date()
            let start = Calendar.current.date(byAdding: .day, value: -14, to: now) ?? now
            let group = DispatchGroup()

            var rhrList: [[String: Any]] = []
            var hrvList: [[String: Any]] = []
            var spo2List: [[String: Any]] = []
            var respList: [[String: Any]] = []
            var stepsList: [[String: Any]] = []
            var sleepList: [[String: Any]] = []

            // 1. RHR
            group.enter()
            self.queryQuantity(.restingHeartRate, unit: HKUnit.count().unitDivided(by: .minute()), start: start, end: now) { rows in
                rhrList = rows.map { ["date": $0.0, "bpm": Int(round($0.1))] }
                group.leave()
            }

            // 2. HRV (Apple HealthKit stores SDNN in ms)
            group.enter()
            self.queryQuantity(.heartRateVariabilitySDNN, unit: HKUnit.secondUnit(with: .milli), start: start, end: now) { rows in
                hrvList = rows.map { ["date": $0.0, "hrvMillis": Int(round($0.1))] }
                group.leave()
            }

            // 3. SpO2 (0.0..1.0 -> %)
            group.enter()
            self.queryQuantity(.oxygenSaturation, unit: HKUnit.percent(), start: start, end: now) { rows in
                spo2List = rows.map { ["date": $0.0, "percentage": Int(round($0.1 * 100.0))] }
                group.leave()
            }

            // 4. Respiratory Rate
            group.enter()
            self.queryQuantity(.respiratoryRate, unit: HKUnit.count().unitDivided(by: .minute()), start: start, end: now) { rows in
                respList = rows.map { ["date": $0.0, "rate": round($0.1 * 10.0) / 10.0] }
                group.leave()
            }

            // 5. Daily Steps
            group.enter()
            self.queryDailySteps(start: start, end: now) { rows in
                stepsList = rows.map { ["date": $0.0, "count": Int(round($0.1))] }
                group.leave()
            }

            // 6. Sleep Stages
            group.enter()
            self.querySleepStages(start: start, end: now) { rows in
                sleepList = rows
                group.leave()
            }

            group.notify(queue: .main) {
                call.resolve([
                    "sleep": sleepList,
                    "rhr": rhrList,
                    "hrv": hrvList,
                    "spo2": spo2List,
                    "respiratoryRate": respList,
                    "steps": stepsList
                ])
            }
        }
    }

    private func queryQuantity(
        _ id: HKQuantityTypeIdentifier,
        unit: HKUnit,
        start: Date,
        end: Date,
        completion: @escaping ([(String, Double)]) -> Void
    ) {
        guard let qType = HKObjectType.quantityType(forIdentifier: id) else {
            completion([])
            return
        }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let query = HKSampleQuery(
            sampleType: qType,
            predicate: predicate,
            limit: HKObjectQueryNoLimit,
            sortDescriptors: nil
        ) { [weak self] _, samples, _ in
            guard let self = self, let list = samples as? [HKQuantitySample] else {
                completion([])
                return
            }
            let mapped = list.map { (self.dayFormatter.string(from: $0.endDate), $0.quantity.doubleValue(for: unit)) }
            completion(mapped)
        }
        healthStore.execute(query)
    }

    private func queryDailySteps(start: Date, end: Date, completion: @escaping ([(String, Double)]) -> Void) {
        guard let stepType = HKObjectType.quantityType(forIdentifier: .stepCount) else {
            completion([])
            return
        }
        let calendar = Calendar.current
        let anchor = calendar.startOfDay(for: end)
        var interval = DateComponents()
        interval.day = 1
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let query = HKStatisticsCollectionQuery(
            quantityType: stepType,
            quantitySamplePredicate: predicate,
            options: .cumulativeSum,
            anchorDate: anchor,
            intervalComponents: interval
        )
        query.initialResultsHandler = { [weak self] _, results, _ in
            guard let self = self, let stats = results else {
                completion([])
                return
            }
            var out: [(String, Double)] = []
            stats.enumerateStatistics(from: start, to: end) { stat, _ in
                if let sum = stat.sumQuantity()?.doubleValue(for: .count()), sum > 0 {
                    out.append((self.dayFormatter.string(from: stat.startDate), sum))
                }
            }
            completion(out)
        }
        healthStore.execute(query)
    }

    private func querySleepStages(start: Date, end: Date, completion: @escaping ([[String: Any]]) -> Void) {
        guard let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
            completion([])
            return
        }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let query = HKSampleQuery(
            sampleType: sleepType,
            predicate: predicate,
            limit: HKObjectQueryNoLimit,
            sortDescriptors: nil
        ) { [weak self] _, samples, _ in
            guard let self = self, let list = samples as? [HKCategorySample] else {
                completion([])
                return
            }

            struct Acc {
                var deep: Double = 0
                var rem: Double = 0
                var light: Double = 0
                var awake: Double = 0
            }
            var byDate: [String: Acc] = [:]

            for s in list {
                let mins = s.endDate.timeIntervalSince(s.startDate) / 60.0
                if mins <= 0 { continue }
                let dateKey = self.dayFormatter.string(from: s.endDate)
                var acc = byDate[dateKey] ?? Acc()

                if #available(iOS 16.0, *) {
                    switch s.value {
                    case HKCategoryValueSleepAnalysis.asleepDeep.rawValue:
                        acc.deep += mins
                    case HKCategoryValueSleepAnalysis.asleepREM.rawValue:
                        acc.rem += mins
                    case HKCategoryValueSleepAnalysis.asleepCore.rawValue,
                         HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue:
                        acc.light += mins
                    case HKCategoryValueSleepAnalysis.awake.rawValue:
                        acc.awake += mins
                    default:
                        break
                    }
                } else {
                    if s.value == HKCategoryValueSleepAnalysis.awake.rawValue {
                        acc.awake += mins
                    } else if s.value != HKCategoryValueSleepAnalysis.inBed.rawValue {
                        acc.light += mins
                    }
                }
                byDate[dateKey] = acc
            }

            let out: [[String: Any]] = byDate.keys.sorted().compactMap { key in
                guard let a = byDate[key] else { return nil }
                let total = Int(round(a.deep + a.rem + a.light + a.awake))
                if total < 30 { return nil }
                return [
                    "date": key,
                    "totalMinutes": total,
                    "deepSleepMinutes": Int(round(a.deep)),
                    "remSleepMinutes": Int(round(a.rem)),
                    "lightSleepMinutes": Int(round(a.light)),
                    "awakeMinutes": Int(round(a.awake))
                ]
            }
            completion(out)
        }
        healthStore.execute(query)
    }
}
