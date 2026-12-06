import Foundation
import UserNotifications

struct ReminderState {
    var enabled: Bool
    var hour: Int
    var minute: Int
    var permission: Bool

    var jsonObject: [String: Any] {
        [
            "enabled": enabled,
            "hour": hour,
            "minute": minute,
            "permission": permission
        ]
    }
}

final class ReminderManager {
    static let shared = ReminderManager()

    private let defaultsKey = "zikirmatik.reminder"
    private let notificationIdentifier = "zikirmatik.daily-reminder"
    private let center = UNUserNotificationCenter.current()

    private init() {}

    func snapshotForJS() -> [String: Any] {
        load().jsonObject
    }

    func set(hour: Int, minute: Int, enabled: Bool, completion: @escaping (ReminderState) -> Void) {
        var state = load()
        state.hour = min(max(hour, 0), 23)
        state.minute = min(max(minute, 0), 59)
        state.enabled = enabled
        save(state)

        guard enabled else {
            center.removePendingNotificationRequests(withIdentifiers: [notificationIdentifier])
            refreshPermission(completion: completion)
            return
        }

        NotificationPermission.request { [weak self] granted in
            guard let self else { return }
            var updated = self.load()
            updated.permission = granted
            self.save(updated)

            if granted {
                self.schedule(updated)
            } else {
                self.center.removePendingNotificationRequests(withIdentifiers: [self.notificationIdentifier])
            }

            DispatchQueue.main.async {
                completion(updated)
            }
        }
    }

    func refreshPermission(completion: ((ReminderState) -> Void)? = nil) {
        center.getNotificationSettings { [weak self] settings in
            guard let self else { return }
            var state = self.load()
            state.permission = NotificationPermission.isAuthorized(settings)
            self.save(state)

            if state.enabled && state.permission {
                self.schedule(state)
            } else {
                self.center.removePendingNotificationRequests(withIdentifiers: [self.notificationIdentifier])
            }

            DispatchQueue.main.async {
                completion?(state)
            }
        }
    }

    private func load() -> ReminderState {
        let dictionary = UserDefaults.standard.dictionary(forKey: defaultsKey) ?? [:]
        return ReminderState(
            enabled: boolValue(dictionary["enabled"], fallback: false),
            hour: intValue(dictionary["hour"], fallback: 20),
            minute: intValue(dictionary["minute"], fallback: 0),
            permission: boolValue(dictionary["permission"], fallback: true)
        )
    }

    private func save(_ state: ReminderState) {
        UserDefaults.standard.set(state.jsonObject, forKey: defaultsKey)
    }

    private func schedule(_ state: ReminderState) {
        center.removePendingNotificationRequests(withIdentifiers: [notificationIdentifier])

        let content = UNMutableNotificationContent()
        content.title = "Zikirmatik"
        content.body = "Zikir vaktin geldi. Sayaçlarını tamamlamayı unutma."
        content.sound = .default
        content.threadIdentifier = "zikirmatik.reminder"

        var components = DateComponents()
        components.hour = state.hour
        components.minute = state.minute

        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
        let request = UNNotificationRequest(
            identifier: notificationIdentifier,
            content: content,
            trigger: trigger
        )
        center.add(request)
    }

    private func boolValue(_ value: Any?, fallback: Bool) -> Bool {
        if let bool = value as? Bool { return bool }
        if let number = value as? NSNumber { return number.boolValue }
        return fallback
    }

    private func intValue(_ value: Any?, fallback: Int) -> Int {
        if let number = value as? NSNumber { return number.intValue }
        if let integer = value as? Int { return integer }
        if let text = value as? String, let integer = Int(text) { return integer }
        return fallback
    }
}
