import AVFoundation
import BackgroundTasks
import UIKit
import UserNotifications

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    static let backgroundRefreshIdentifier = "com.zikirmatik.ios.refresh"

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        registerBackgroundTask()
        scheduleBackgroundRefresh()
        configureAudioSession()

        ReminderManager.shared.refreshPermission { _ in }
        PrayerManager.shared.bootstrap()
        return true
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        ReminderManager.shared.refreshPermission { _ in }
        PrayerManager.shared.refreshIfNeeded()
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        scheduleBackgroundRefresh()
    }

    // MARK: - Ses

    private func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } catch {
            print("Ses oturumu kurulamadı: \(error)")
        }
    }

    // MARK: - Arka plan yenileme

    private func registerBackgroundTask() {
        BGTaskScheduler.shared.register(
            forTaskWithIdentifier: Self.backgroundRefreshIdentifier,
            using: nil
        ) { task in
            guard let refreshTask = task as? BGAppRefreshTask else {
                task.setTaskCompleted(success: false)
                return
            }
            self.handleBackgroundRefresh(refreshTask)
        }
    }

    private func handleBackgroundRefresh(_ task: BGAppRefreshTask) {
        scheduleBackgroundRefresh()

        let finished = NSLock()
        var isFinished = false

        func complete(_ success: Bool) {
            finished.lock()
            if isFinished {
                finished.unlock()
                return
            }
            isFinished = true
            finished.unlock()
            task.setTaskCompleted(success: success)
        }

        task.expirationHandler = {
            complete(false)
        }

        PrayerManager.shared.refreshIfNeeded(force: true) { success in
            complete(success)
        }
    }

    func scheduleBackgroundRefresh() {
        let request = BGAppRefreshTaskRequest(identifier: Self.backgroundRefreshIdentifier)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 4 * 60 * 60)
        do {
            try BGTaskScheduler.shared.submit(request)
        } catch {
            // Simülatörde ve arka plan yenileme kapalıyken beklenen durum.
        }
    }

    // MARK: - UNUserNotificationCenterDelegate

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list, .sound])
    }
}
