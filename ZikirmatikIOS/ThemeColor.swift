import UIKit

enum ThemeColor {
    static let fallbackHex = "#070d14"
    static let defaultsKey = "zikirmatik.themeColor"

    static var current: UIColor {
        let hex = UserDefaults.standard.string(forKey: defaultsKey) ?? fallbackHex
        return UIColor(hex: hex) ?? UIColor(hex: fallbackHex)!
    }

    @discardableResult
    static func save(hex: String) -> UIColor {
        let trimmed = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        let normalized = trimmed.hasPrefix("#") ? trimmed : "#" + trimmed
        let color = UIColor(hex: normalized) ?? UIColor(hex: fallbackHex)!
        UserDefaults.standard.set(normalized, forKey: defaultsKey)
        return color
    }
}

extension UIColor {
    convenience init?(hex: String) {
        var value = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if value.hasPrefix("#") {
            value.removeFirst()
        }
        guard value.count == 6 || value.count == 8,
              let number = UInt64(value, radix: 16) else {
            return nil
        }

        let red: CGFloat
        let green: CGFloat
        let blue: CGFloat
        let alpha: CGFloat

        if value.count == 8 {
            red = CGFloat((number >> 24) & 0xFF) / 255.0
            green = CGFloat((number >> 16) & 0xFF) / 255.0
            blue = CGFloat((number >> 8) & 0xFF) / 255.0
            alpha = CGFloat(number & 0xFF) / 255.0
        } else {
            red = CGFloat((number >> 16) & 0xFF) / 255.0
            green = CGFloat((number >> 8) & 0xFF) / 255.0
            blue = CGFloat(number & 0xFF) / 255.0
            alpha = 1.0
        }

        self.init(red: red, green: green, blue: blue, alpha: alpha)
    }
}
