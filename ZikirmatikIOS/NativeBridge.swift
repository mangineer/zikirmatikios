import UIKit
import WebKit

final class NativeBridge: NSObject, WKScriptMessageHandler {
    weak var webView: WKWebView?
    weak var viewController: UIViewController?
    var onThemeColor: ((UIColor) -> Void)?

    private let reminder = ReminderManager.shared
    private let prayers = PrayerManager.shared
    private var didBecomeActiveObserver: NSObjectProtocol?

    private static let storageKey = "zikirmatik.webstorage"

    override init() {
        super.init()

        prayers.onTodayTimes = { [weak self] payload in
            self?.sendPrayerTimes(payload)
        }

        didBecomeActiveObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            guard let self else { return }
            self.sendNotificationPermission()
            self.reminder.refreshPermission { state in
                self.sendReminderState(state)
            }
        }
    }

    deinit {
        if let observer = didBecomeActiveObserver {
            NotificationCenter.default.removeObserver(observer)
        }
        prayers.onTodayTimes = nil
    }

    func register(on configuration: WKWebViewConfiguration) {
        let names = [
            "reminder",
            "theme",
            "prayerSettings",
            "prayerSound",
            "fetchPrayerTimes",
            "updatePrayerTimes",
            "pickRingtone",
            "testPrayerNotification",
            "requestNotificationPermission",
            "openNotificationSettings",
            "haptic",
            "storage",
            "log"
        ]
        for name in names {
            configuration.userContentController.add(self, name: name)
        }
    }

    func sendInitialState() {
        sendNotificationPermission()
        reminder.refreshPermission { [weak self] state in
            self?.sendReminderState(state)
        }
    }

    // MARK: - WKScriptMessageHandler

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        let body = message.body as? [String: Any] ?? [:]

        switch message.name {
        case "reminder":
            let hour = intValue(body["hour"], fallback: 20)
            let minute = intValue(body["minute"], fallback: 0)
            let enabled = boolValue(body["enabled"], fallback: false)
            reminder.set(hour: hour, minute: minute, enabled: enabled) { [weak self] state in
                self?.sendReminderState(state)
            }

        case "theme":
            let hex = body["color"] as? String ?? ThemeColor.fallbackHex
            let color = ThemeColor.save(hex: hex)
            onThemeColor?(color)

        case "prayerSettings":
            prayers.updateSettings(
                city: body["city"] as? String ?? "İstanbul",
                preMinutes: intValue(body["preMinutes"], fallback: 15),
                onEnter: boolValue(body["onEnter"], fallback: true),
                preEnabled: boolValue(body["preEnabled"], fallback: false),
                ongoing: boolValue(body["ongoing"], fallback: false)
            )

        case "prayerSound":
            prayers.updateSound(
                body["sound"] as? String ?? "",
                title: body["title"] as? String ?? "Varsayılan"
            )

        case "fetchPrayerTimes":
            let city = body["city"] as? String ?? "İstanbul"
            prayers.fetch(city: city) { [weak self] payload in
                if let payload {
                    self?.sendPrayerTimes(payload)
                } else {
                    self?.sendPrayerError()
                }
            }

        case "updatePrayerTimes":
            guard let json = body["json"] as? String,
                  let data = json.data(using: .utf8),
                  let payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                return
            }
            prayers.updateTodayTimes(from: payload)

        case "pickRingtone":
            presentSoundPicker()

        case "testPrayerNotification":
            let pre = boolValue(body["pre"], fallback: false)
            prayers.sendTestNotification(pre: pre) { [weak self] scheduled in
                if !scheduled {
                    self?.presentNotificationDisabledAlert()
                }
            }

        case "requestNotificationPermission":
            NotificationPermission.request { [weak self] _ in
                DispatchQueue.main.async {
                    guard let self else { return }
                    self.sendNotificationPermission()
                    self.prayers.rescheduleNow()
                    self.reminder.refreshPermission { state in
                        self.sendReminderState(state)
                    }
                }
            }

        case "openNotificationSettings":
            NotificationPermission.openSettings()

        case "haptic":
            playHaptic(duration: intValue(body["duration"], fallback: 10))

        case "storage":
            NativeBridge.handleStorage(body)

        case "log":
            if let text = body["message"] as? String {
                print("[JS] \(text)")
            }

        default:
            break
        }
    }

    // MARK: - JS'e gönderim

    func sendReminderState(_ state: ReminderState) {
        guard let json = NativeBridge.jsonString(state.jsonObject) else { return }
        evaluate("if(window.__zikirmatikSetReminderState){window.__zikirmatikSetReminderState(\(json));}")
    }

    func sendNotificationPermission() {
        NotificationPermission.status { [weak self] status in
            let literal = NativeBridge.jsStringLiteral(status)
            self?.evaluate("if(window.__zikirmatikNotificationPermission){window.__zikirmatikNotificationPermission(\(literal));}")
        }
    }

    private func sendPrayerTimes(_ payload: [String: Any]) {
        guard let json = NativeBridge.jsonString(payload) else { return }
        let literal = NativeBridge.jsStringLiteral(json)
        evaluate("if(window.zikirmatikPrayer){window.zikirmatikPrayer.onTimes(JSON.parse(\(literal)));}")
    }

    private func sendPrayerError() {
        evaluate("if(window.zikirmatikPrayer){window.zikirmatikPrayer.onError();}")
    }

    private func evaluate(_ script: String) {
        DispatchQueue.main.async { [weak self] in
            guard let webView = self?.webView else { return }
            webView.evaluateJavaScript(script, completionHandler: nil)
        }
    }

    // MARK: - Yerel arayüz

    private func presentSoundPicker() {
        DispatchQueue.main.async { [weak self] in
            guard let self,
                  let viewController = self.viewController else {
                return
            }

            let presenter = viewController.presentedViewController ?? viewController
            let alert = UIAlertController(
                title: "Bildirim sesi",
                message: "Hazır tonlardan birini seçin.",
                preferredStyle: .actionSheet
            )

            alert.addAction(UIAlertAction(title: "Varsayılan", style: .default) { _ in
                self.pickSound(identifier: "", title: "Varsayılan")
            })

            for tone in NotificationSounds.tones {
                alert.addAction(UIAlertAction(title: tone.label, style: .default) { _ in
                    self.pickSound(identifier: tone.id, title: tone.label)
                })
            }

            alert.addAction(UIAlertAction(title: "Vazgeç", style: .cancel))

            if let popover = alert.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(
                    x: presenter.view.bounds.midX,
                    y: presenter.view.bounds.midY,
                    width: 1,
                    height: 1
                )
                popover.permittedArrowDirections = []
            }

            presenter.present(alert, animated: true)
        }
    }

    private func pickSound(identifier: String, title: String) {
        let idLiteral = NativeBridge.jsStringLiteral(identifier)
        let titleLiteral = NativeBridge.jsStringLiteral(title)
        evaluate("if(window.zikirmatikPrayerSettings){window.zikirmatikPrayerSettings.onSoundPicked(\(idLiteral), \(titleLiteral));}")
    }

    private func presentNotificationDisabledAlert() {
        DispatchQueue.main.async { [weak self] in
            guard let viewController = self?.viewController else { return }
            let presenter = viewController.presentedViewController ?? viewController

            let alert = UIAlertController(
                title: "Bildirim izni kapalı",
                message: "Ayarlar > Bildirimler bölümünden Zikirmatik için izin verebilirsiniz.",
                preferredStyle: .alert
            )
            alert.addAction(UIAlertAction(title: "Vazgeç", style: .cancel))
            alert.addAction(UIAlertAction(title: "Ayarları aç", style: .default) { _ in
                NotificationPermission.openSettings()
            })
            presenter.present(alert, animated: true)
        }
    }

    private func playHaptic(duration: Int) {
        DispatchQueue.main.async {
            let style: UIImpactFeedbackGenerator.FeedbackStyle
            if duration <= 10 {
                style = .light
            } else if duration <= 20 {
                style = .medium
            } else {
                style = .heavy
            }
            let generator = UIImpactFeedbackGenerator(style: style)
            generator.prepare()
            generator.impactOccurred()
        }
    }

    // MARK: - Depolama yedeği (localStorage çalışmazsa)

    private static func handleStorage(_ body: [String: Any]) {
        var data = storageSnapshot()

        if staticBoolValue(body["clear"], fallback: false) {
            data = [:]
        }

        if let key = body["key"] as? String {
            if staticBoolValue(body["remove"], fallback: false) {
                data.removeValue(forKey: key)
            } else if let value = body["value"] as? String {
                data[key] = value
            }
        }

        UserDefaults.standard.set(data, forKey: storageKey)
    }

    static func storageSnapshot() -> [String: String] {
        guard let stored = UserDefaults.standard.dictionary(forKey: storageKey) else {
            return [:]
        }
        var result: [String: String] = [:]
        for (key, value) in stored {
            if let text = value as? String {
                result[key] = text
            }
        }
        return result
    }

    // MARK: - Yardımcılar

    private func intValue(_ value: Any?, fallback: Int) -> Int {
        if let number = value as? NSNumber { return number.intValue }
        if let integer = value as? Int { return integer }
        if let text = value as? String, let integer = Int(text) { return integer }
        return fallback
    }

    private func boolValue(_ value: Any?, fallback: Bool) -> Bool {
        if let bool = value as? Bool { return bool }
        if let number = value as? NSNumber { return number.boolValue }
        return fallback
    }

    private static func staticBoolValue(_ value: Any?, fallback: Bool) -> Bool {
        if let bool = value as? Bool { return bool }
        if let number = value as? NSNumber { return number.boolValue }
        return fallback
    }

    private static func jsonString(_ object: [String: Any]) -> String? {
        guard let data = try? JSONSerialization.data(withJSONObject: object, options: []) else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    static func jsStringLiteral(_ value: String) -> String {
        var result = "\""
        for scalar in value.unicodeScalars {
            switch scalar {
            case "\"":
                result += "\\\""
            case "\\":
                result += "\\\\"
            case "\n":
                result += "\\n"
            case "\r":
                result += "\\r"
            case "\t":
                result += "\\t"
            case "\u{2028}":
                result += "\\u2028"
            case "\u{2029}":
                result += "\\u2029"
            default:
                if scalar.value < 0x20 {
                    result += String(format: "\\u%04x", scalar.value)
                } else {
                    result.unicodeScalars.append(scalar)
                }
            }
        }
        result += "\""
        return result
    }
}
