import UIKit
import UserNotifications

enum NotificationPermission {
    static func isAuthorized(_ settings: UNNotificationSettings) -> Bool {
        switch settings.authorizationStatus {
        case .authorized, .provisional, .ephemeral:
            return true
        default:
            return false
        }
    }

    /// Daha önce izin verilmişse true döner; hiç sorulmamışsa sistem izin penceresini açar.
    static func request(completion: @escaping (Bool) -> Void) {
        let center = UNUserNotificationCenter.current()
        center.getNotificationSettings { settings in
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                completion(true)
            case .denied:
                completion(false)
            case .notDetermined:
                center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                    completion(granted)
                }
            @unknown default:
                completion(false)
            }
        }
    }

    static func status(completion: @escaping (String) -> Void) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let value: String
            switch settings.authorizationStatus {
            case .authorized:
                value = "authorized"
            case .denied:
                value = "denied"
            case .provisional:
                value = "provisional"
            case .ephemeral:
                value = "ephemeral"
            case .notDetermined:
                value = "notDetermined"
            @unknown default:
                value = "unknown"
            }
            DispatchQueue.main.async { completion(value) }
        }
    }

    static func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url)
        }
    }
}
