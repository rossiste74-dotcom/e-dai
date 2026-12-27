import Foundation
import AVFoundation
import Capacitor

private struct WorkoutBlockItem {
    let id: String
    let label: String
    let durationSeconds: Int
    let zone: String?
    let targetBpmMin: Int?
    let targetBpmMax: Int?
    let notes: String?
}

@objc(WorkoutServicePlugin)
public class WorkoutServicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WorkoutServicePlugin"
    public let jsName = "WorkoutService"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "startWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pauseWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "resumeWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "skipBlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopWorkout", returnType: CAPPluginReturnPromise)
    ]

    private let synthesizer = AVSpeechSynthesizer()
    private var timer: Timer?
    private var blocks: [WorkoutBlockItem] = []
    private var blockIndex: Int = 0
    private var remainingSeconds: Int = 0
    private var elapsedSeconds: Int = 0
    private var isPaused: Bool = false

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers, .duckOthers])
            try session.setActive(true)
        } catch {
            // Audio session best-effort
        }
    }

    private func speak(_ text: String) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.synthesizer.isSpeaking {
                self.synthesizer.stopSpeaking(at: .immediate)
            }
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = AVSpeechSynthesisVoice(language: "it-IT")
            utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 1.02
            self.synthesizer.speak(utterance)
        }
    }

    private func announceCurrentBlock() {
        guard blockIndex < blocks.count else { return }
        let b = blocks[blockIndex]
        var msg = b.label
        if let zone = b.zone, !zone.isEmpty {
            msg += ", zona \(zone)"
        }
        if let minBpm = b.targetBpmMin, let maxBpm = b.targetBpmMax {
            msg += ", frequenza tra \(minBpm) e \(maxBpm) battiti"
        }
        speak(msg)
    }

    private func emitTick() {
        notifyListeners("workoutTick", data: [
            "blockIndex": blockIndex,
            "remainingSeconds": remainingSeconds,
            "elapsedSeconds": elapsedSeconds,
            "isPaused": isPaused
        ])
    }

    private func startTimerLoop() {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            guard let self = self, !self.isPaused else { return }
            self.elapsedSeconds += 1
            self.remainingSeconds -= 1

            if self.remainingSeconds == 3 || self.remainingSeconds == 2 || self.remainingSeconds == 1 {
                self.speak("\(self.remainingSeconds)")
            }

            if self.remainingSeconds <= 0 {
                self.blockIndex += 1
                if self.blockIndex >= self.blocks.count {
                    self.stopInternal(completed: true)
                    return
                }
                self.remainingSeconds = max(1, self.blocks[self.blockIndex].durationSeconds)
                self.announceCurrentBlock()
            }
            self.emitTick()
        }
        if let timer = timer {
            RunLoop.main.add(timer, forMode: .common)
        }
    }

    private func stopInternal(completed: Bool) {
        timer?.invalidate()
        timer = nil
        isPaused = false
        if completed {
            speak("Allenamento completato. Ottimo lavoro!")
            notifyListeners("workoutFinished", data: [:])
        }
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    @objc func startWorkout(_ call: CAPPluginCall) {
        let rawBlocks = call.getArray("blocks") as? [[String: Any]] ?? []
        let parsed: [WorkoutBlockItem] = rawBlocks.compactMap { obj in
            guard let id = obj["id"] as? String,
                  let label = obj["label"] as? String,
                  let dur = obj["durationSeconds"] as? Int else {
                return nil
            }
            return WorkoutBlockItem(
                id: id,
                label: label,
                durationSeconds: max(1, dur),
                zone: obj["zone"] as? String,
                targetBpmMin: obj["targetBpmMin"] as? Int,
                targetBpmMax: obj["targetBpmMax"] as? Int,
                notes: obj["notes"] as? String
            )
        }

        guard !parsed.isEmpty else {
            call.reject("Nessun blocco allenamento fornito.")
            return
        }

        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.configureAudioSession()
            self.blocks = parsed
            self.blockIndex = 0
            self.remainingSeconds = parsed[0].durationSeconds
            self.elapsedSeconds = 0
            self.isPaused = false
            self.emitTick()
            self.announceCurrentBlock()
            self.startTimerLoop()
            call.resolve()
        }
    }

    @objc func pauseWorkout(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.isPaused = true
            self.emitTick()
            call.resolve()
        }
    }

    @objc func resumeWorkout(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.isPaused = false
            self.emitTick()
            call.resolve()
        }
    }

    @objc func skipBlock(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.blockIndex += 1
            if self.blockIndex >= self.blocks.count {
                self.stopInternal(completed: true)
            } else {
                self.remainingSeconds = max(1, self.blocks[self.blockIndex].durationSeconds)
                self.announceCurrentBlock()
                self.emitTick()
            }
            call.resolve()
        }
    }

    @objc func stopWorkout(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            self?.stopInternal(completed: false)
            call.resolve()
        }
    }
}
