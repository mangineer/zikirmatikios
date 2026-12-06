import Foundation
import UserNotifications

final class PrayerManager {
    static let shared = PrayerManager()

    struct Settings {
        var city = "İstanbul"
        var preMinutes = 15
        var onEnter = true
        var preEnabled = false
        var ongoing = false
        var sound = ""
        var soundTitle = "Varsayılan"

        init() {}

        init(dictionary: [String: Any]?) {
            guard let dictionary else { return }
            if let value = dictionary["city"] as? String, !value.isEmpty {
                city = value
            }
            preMinutes = PrayerManager.intValue(dictionary["preMinutes"], fallback: preMinutes)
            onEnter = PrayerManager.boolValue(dictionary["onEnter"], fallback: onEnter)
            preEnabled = PrayerManager.boolValue(dictionary["preEnabled"], fallback: preEnabled)
            ongoing = PrayerManager.boolValue(dictionary["ongoing"], fallback: ongoing)
            if let value = dictionary["sound"] as? String {
                sound = value
            }
            if let value = dictionary["soundTitle"] as? String, !value.isEmpty {
                soundTitle = value
            }
        }

        var jsonObject: [String: Any] {
            [
                "city": city,
                "preMinutes": preMinutes,
                "onEnter": onEnter,
                "preEnabled": preEnabled,
                "ongoing": ongoing,
                "sound": sound,
                "soundTitle": soundTitle
            ]
        }
    }

    private let defaults = UserDefaults.standard
    private let settingsKey = "zikirmatik.prayer.settings"
    private let daysKey = "zikirmatik.prayer.days"
    private let lastFetchKey = "zikirmatik.prayer.lastFetch"
    private let center = UNUserNotificationCenter.current()

    private var settings: Settings
    private var days: [PrayerDay]
    private var lastFetch: Date?
    private var isFetching = false

    /// WebView hazır olduğunda bugünün vakitlerini JS'e iletmek için kullanılır.
    var onTodayTimes: (([String: Any]) -> Void)?

    private init() {
        settings = Settings(dictionary: UserDefaults.standard.dictionary(forKey: settingsKey))
        days = PrayerManager.decodeDays(UserDefaults.standard.array(forKey: daysKey) as? [[String: Any]] ?? [])
        lastFetch = UserDefaults.standard.object(forKey: lastFetchKey) as? Date
    }

    // MARK: - Genel

    func bootstrap() {
        reschedule()
        refreshIfNeeded(force: false)
    }

    func updateSettings(city: String, preMinutes: Int, onEnter: Bool, preEnabled: Bool, ongoing: Bool) {
        let previousCity = settings.city
        let trimmedCity = city.trimmingCharacters(in: .whitespacesAndNewlines)

        if !trimmedCity.isEmpty {
            settings.city = trimmedCity
        }
        settings.preMinutes = min(max(preMinutes, 1), 120)
        settings.onEnter = onEnter
        settings.preEnabled = preEnabled
        settings.ongoing = ongoing
        persistSettings()
        reschedule()

        if previousCity != settings.city || days.isEmpty {
            refreshIfNeeded(force: true)
        }
    }

    func updateSound(_ sound: String, title: String) {
        settings.sound = sound
        settings.soundTitle = title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            ? "Varsayılan"
            : title
        persistSettings()
        reschedule()
    }

    /// JS, vakitleri önbellekten gönderdiğinde çağrılır.
    func updateTodayTimes(from payload: [String: Any]) {
        guard let dateKey = payload["date"] as? String,
              !dateKey.isEmpty else {
            return
        }

        var times: [String: String] = [:]
        if let nested = payload["times"] as? [String: String] {
            times = nested
        } else if let nested = payload["times"] as? [String: Any] {
            for (key, value) in nested {
                if let text = value as? String {
                    times[key] = text
                }
            }
        } else {
            for name in PrayerNames.all {
                if let value = payload[name] as? String {
                    times[name] = value
                }
            }
        }

        guard times.count == PrayerNames.all.count else { return }

        let day = PrayerDay(
            dateKey: dateKey,
            shortDate: PrayerDay.short(from: dateKey),
            times: times
        )

        if let index = days.firstIndex(where: { $0.dateKey == dateKey }) {
            days[index] = day
        } else {
            days.append(day)
            days.sort { $0.dateKey < $1.dateKey }
        }

        persistDays()
        reschedule()
    }

    func rescheduleNow() {
        reschedule()
    }

    /// Vakitleri ağdan çeker; JS'in "fetchTimes" çağrısı için bugünün verisini döner.
    func fetch(city: String, completion: @escaping ([String: Any]?) -> Void) {
        let trimmed = city.trimmingCharacters(in: .whitespacesAndNewlines)
        if !trimmed.isEmpty, trimmed != settings.city {
            settings.city = trimmed
            persistSettings()
        }

        if isFetching {
            completion(todayPayload())
            return
        }
        isFetching = true

        PrayerTimesService.shared.fetchDays(city: settings.city) { [weak self] result in
            DispatchQueue.main.async {
                guard let self else {
                    completion(nil)
                    return
                }
                self.isFetching = false

                switch result {
                case .success(let fetched):
                    self.store(fetched)
                    completion(self.todayPayload())
                case .failure(let error):
                    print("Vakitler alınamadı: \(error.localizedDescription)")
                    completion(nil)
                }
            }
        }
    }

    /// Uygulama açılışında ve arka plan yenilemesinde kullanılır.
    func refreshIfNeeded(force: Bool = false, completion: ((Bool) -> Void)? = nil) {
        if isFetching {
            completion?(false)
            return
        }

        let isFresh = lastFetch.map { Date().timeIntervalSince($0) < 3 * 60 * 60 } ?? false
        let todayKey = PrayerDay.key(from: Date())
        let hasToday = days.contains { $0.dateKey == todayKey }

        if !force, isFresh, hasToday {
            reschedule()
            deliverToday()
            completion?(true)
            return
        }

        isFetching = true

        PrayerTimesService.shared.fetchDays(city: settings.city) { [weak self] result in
            DispatchQueue.main.async {
                guard let self else {
                    completion?(false)
                    return
                }
                self.isFetching = false

                switch result {
                case .success(let fetched):
                    self.store(fetched)
                    completion?(true)
                case .failure(let error):
                    print("Arka plan vakit yenilemesi başarısız: \(error.localizedDescription)")
                    self.reschedule()
                    self.deliverToday()
                    completion?(false)
                }
            }
        }
    }

    func sendTestNotification(pre: Bool, completion: @escaping (Bool) -> Void) {
        NotificationPermission.request { [weak self] granted in
            DispatchQueue.main.async {
                guard let self else {
                    completion(false)
                    return
                }
                guard granted else {
                    completion(false)
                    return
                }

                let name = self.nextPrayerName() ?? PrayerNames.all.first ?? "Vakit"
                let content = UNMutableNotificationContent()

                if pre {
                    content.title = "\(name) vaktine \(self.settings.preMinutes) dakika"
                    content.body = "Vakit girmeden hazırlan • Zikirmatik"
                } else {
                    content.title = "\(name) vakti girdi"
                    content.body = "\(self.currentTimeText()) • Zikirmatik (test)"
                }

                content.sound = NotificationSounds.sound(for: self.settings.sound) ?? .default
                content.threadIdentifier = "zikirmatik.prayer"
                content.userInfo = ["type": "test", "prayer": name]

                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 2, repeats: false)
                let request = UNNotificationRequest(
                    identifier: "prayer.test.\(UUID().uuidString)",
                    content: content,
                    trigger: trigger
                )

                self.center.add(request) { error in
                    DispatchQueue.main.async {
                        completion(error == nil)
                    }
                }
            }
        }
    }

    func todayPayload() -> [String: Any]? {
        guard let day = todayDay() else { return nil }
        return [
            "ok": true,
            "city": settings.city,
            "date": day.dateKey,
            "times": day.times
        ]
    }

    // MARK: - Bildirim planlama

    private func reschedule() {
        let currentSettings = settings
        let currentDays = days

        center.removePendingNotificationRequests(withIdentifiers: allIdentifiers(for: currentDays))

        guard currentSettings.onEnter || currentSettings.preEnabled else { return }

        center.getNotificationSettings { [weak self] notificationSettings in
            guard NotificationPermission.isAuthorized(notificationSettings) else { return }
            self?.schedule(settings: currentSettings, days: currentDays)
        }
    }

    private func schedule(settings: Settings, days: [PrayerDay]) {
        let now = Date()
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: now)
        guard let tomorrow = calendar.date(byAdding: .day, value: 1, to: today) else { return }

        let relevantDays = days.filter { day in
            guard let date = PrayerDay.date(fromKey: day.dateKey) else { return false }
            let start = calendar.startOfDay(for: date)
            return start == today || start == tomorrow
        }

        for day in relevantDays {
            for name in PrayerNames.all {
                guard let time = day.times[name],
                      let prayerDate = day.timeDate(time) else {
                    continue
                }

                if settings.onEnter, prayerDate > now {
                    let content = UNMutableNotificationContent()
                    content.title = "\(name) vakti girdi"
                    content.body = "\(time) • Zikirmatik"
                    content.sound = NotificationSounds.sound(for: settings.sound) ?? .default
                    content.threadIdentifier = "zikirmatik.prayer"
                    content.userInfo = ["type": "prayer", "prayer": name]
                    add(
                        identifier: "prayer.enter.\(day.dateKey).\(name)",
                        content: content,
                        date: prayerDate
                    )
                }

                if settings.preEnabled {
                    let preDate = prayerDate.addingTimeInterval(-Double(settings.preMinutes) * 60)
                    if preDate > now {
                        let content = UNMutableNotificationContent()
                        content.title = "\(name) vaktine \(settings.preMinutes) dakika"
                        content.body = "Vakit girmeden hazırlan"
                        content.sound = NotificationSounds.sound(for: settings.sound) ?? .default
                        content.threadIdentifier = "zikirmatik.prayer"
                        content.userInfo = ["type": "pre", "prayer": name]
                        add(
                            identifier: "prayer.pre.\(day.dateKey).\(name)",
                            content: content,
                            date: preDate
                        )
                    }
                }
            }
        }
    }

    private func add(identifier: String, content: UNMutableNotificationContent, date: Date) {
        let interval = date.timeIntervalSinceNow
        let trigger: UNNotificationTrigger

        if interval <= 60 {
            trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, interval), repeats: false)
        } else {
            let components = Calendar.current.dateComponents(
                [.year, .month, .day, .hour, .minute],
                from: date
            )
            trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
        }

        center.add(UNNotificationRequest(identifier: identifier, content: content, trigger: trigger))
    }

    private func allIdentifiers(for days: [PrayerDay]) -> [String] {
        var keys = Set(days.map { $0.dateKey })
        keys.insert(PrayerDay.key(from: Date()))
        if let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: Date()) {
            keys.insert(PrayerDay.key(from: tomorrow))
        }

        var identifiers: [String] = []
        for key in keys {
            for name in PrayerNames.all {
                identifiers.append("prayer.enter.\(key).\(name)")
                identifiers.append("prayer.pre.\(key).\(name)")
            }
        }
        return identifiers
    }

    // MARK: - Yardımcılar

    private func store(_ fetched: [PrayerDay]) {
        days = fetched
        lastFetch = Date()
        persistDays()
        defaults.set(lastFetch, forKey: lastFetchKey)
        reschedule()
        deliverToday()
    }

    private func deliverToday() {
        guard let payload = todayPayload() else { return }
        onTodayTimes?(payload)
    }

    private func todayDay() -> PrayerDay? {
        let todayKey = PrayerDay.key(from: Date())
        if let exact = days.first(where: { $0.dateKey == todayKey }) {
            return exact
        }
        if let next = days.first(where: { $0.dateKey > todayKey }) {
            return next
        }
        return days.first
    }

    private func nextPrayerName() -> String? {
        guard let day = todayDay() else { return nil }
        let now = Date()
        for name in PrayerNames.all {
            if let time = day.times[name],
               let date = day.timeDate(time),
               date > now {
                return name
            }
        }
        return PrayerNames.all.first
    }

    private func currentTimeText() -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "tr_TR")
        formatter.timeZone = TimeZone.current
        formatter.dateFormat = "HH:mm"
        return formatter.string(from: Date())
    }

    private func persistSettings() {
        defaults.set(settings.jsonObject, forKey: settingsKey)
    }

    private func persistDays() {
        let rows: [[String: Any]] = days.map { day in
            [
                "dateKey": day.dateKey,
                "shortDate": day.shortDate,
                "times": day.times
            ]
        }
        defaults.set(rows, forKey: daysKey)
    }

    private static func decodeDays(_ rows: [[String: Any]]) -> [PrayerDay] {
        rows.compactMap { row in
            guard let dateKey = row["dateKey"] as? String,
                  let times = row["times"] as? [String: String],
                  times.count == PrayerNames.all.count else {
                return nil
            }
            let shortDate = row["shortDate"] as? String ?? PrayerDay.short(from: dateKey)
            return PrayerDay(dateKey: dateKey, shortDate: shortDate, times: times)
        }
        .sorted { $0.dateKey < $1.dateKey }
    }

    fileprivate static func boolValue(_ value: Any?, fallback: Bool) -> Bool {
        if let bool = value as? Bool { return bool }
        if let number = value as? NSNumber { return number.boolValue }
        return fallback
    }

    fileprivate static func intValue(_ value: Any?, fallback: Int) -> Int {
        if let number = value as? NSNumber { return number.intValue }
        if let integer = value as? Int { return integer }
        if let text = value as? String, let integer = Int(text) { return integer }
        return fallback
    }
}
