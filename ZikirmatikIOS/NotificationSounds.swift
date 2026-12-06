import Foundation
import UserNotifications

enum NotificationSounds {
    struct Tone {
        let id: String
        let label: String
        let file: String
    }

    static let tones: [Tone] = [
        Tone(id: "asset:tesbih.wav", label: "Tesbih (yumuşak)", file: "tesbih.wav"),
        Tone(id: "asset:ezan.wav", label: "Ezan nağmesi", file: "ezan.wav"),
        Tone(id: "asset:hatira.wav", label: "Hatıra (ding-dong)", file: "hatira.wav"),
        Tone(id: "asset:mizan.wav", label: "Mizan (müzikli)", file: "mizan.wav"),
        Tone(id: "asset:sakin.wav", label: "Sakin (derin)", file: "sakin.wav")
    ]

    /// "asset:ezan.wav" -> UNNotificationSound; varsayılan/geçersiz seslerde nil döner.
    static func sound(for identifier: String) -> UNNotificationSound? {
        guard identifier.hasPrefix("asset:") else { return nil }
        let file = String(identifier.dropFirst("asset:".count))
        let name = (file as NSString).deletingPathExtension
        let ext = (file as NSString).pathExtension

        guard !name.isEmpty,
              Bundle.main.url(forResource: name, withExtension: ext) != nil else {
            return nil
        }

        return UNNotificationSound(named: UNNotificationSoundName(file))
    }

    static func label(for identifier: String) -> String {
        tones.first(where: { $0.id == identifier })?.label ?? "Varsayılan"
    }
}
