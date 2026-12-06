import Foundation

enum PrayerNames {
    static let all = ["İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"]

    static let apiKeys: [String: String] = [
        "Imsak": "İmsak",
        "Gunes": "Güneş",
        "Ogle": "Öğle",
        "Ikindi": "İkindi",
        "Aksam": "Akşam",
        "Yatsi": "Yatsı"
    ]
}

struct PrayerDay {
    let dateKey: String   // yyyy-MM-dd
    let shortDate: String // dd.MM.yyyy
    let times: [String: String]

    var date: Date {
        PrayerDay.date(fromKey: dateKey) ?? Date()
    }

    func timeDate(_ time: String) -> Date? {
        let parts = time.split(separator: ":")
        guard parts.count >= 2,
              let hour = Int(parts[0]),
              let minute = Int(parts[1]) else {
            return nil
        }

        var components = Calendar.current.dateComponents([.year, .month, .day], from: date)
        components.hour = hour
        components.minute = minute
        components.second = 0
        return Calendar.current.date(from: components)
    }

    static func date(fromKey key: String) -> Date? {
        let parts = key.split(separator: "-")
        guard parts.count == 3,
              let year = Int(parts[0]),
              let month = Int(parts[1]),
              let day = Int(parts[2]) else {
            return nil
        }
        var components = DateComponents()
        components.year = year
        components.month = month
        components.day = day
        return Calendar.current.date(from: components)
    }

    static func key(from date: Date) -> String {
        let components = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(
            format: "%04d-%02d-%02d",
            components.year ?? 0,
            components.month ?? 0,
            components.day ?? 0
        )
    }

    static func short(from key: String) -> String {
        let parts = key.split(separator: "-")
        guard parts.count == 3 else { return key }
        return "\(parts[2]).\(parts[1]).\(parts[0])"
    }
}

enum PrayerTimesError: LocalizedError {
    case invalidData
    case httpError

    var errorDescription: String? {
        switch self {
        case .invalidData:
            return "Vakit verisi okunamadı."
        case .httpError:
            return "Vakit sunucusuna ulaşılamadı."
        }
    }
}

final class PrayerTimesService {
    static let shared = PrayerTimesService()

    private let baseURL = "https://ezanvakti.emushaf.net"
    private let fallbackDistrict = "9540"
    private let lock = NSLock()
    private var cityMap: [String: String]?
    private var districtMap: [String: String] = [:]

    private init() {}

    func fetchDays(city: String, completion: @escaping (Result<[PrayerDay], Error>) -> Void) {
        districtID(for: city) { result in
            switch result {
            case .failure(let error):
                completion(.failure(error))
            case .success(let districtID):
                self.getJSON("vakitler/\(districtID)") { result in
                    switch result {
                    case .failure(let error):
                        completion(.failure(error))
                    case .success(let object):
                        guard let rows = object as? [[String: Any]] else {
                            completion(.failure(PrayerTimesError.invalidData))
                            return
                        }
                        let days = rows.compactMap(PrayerTimesService.parseDay).sorted {
                            $0.dateKey < $1.dateKey
                        }
                        if days.isEmpty {
                            completion(.failure(PrayerTimesError.invalidData))
                        } else {
                            completion(.success(days))
                        }
                    }
                }
            }
        }
    }

    // MARK: - Şehir / ilçe

    private func districtID(for city: String, completion: @escaping (Result<String, Error>) -> Void) {
        let requested = city.trimmingCharacters(in: .whitespacesAndNewlines)
        let key = PrayerTimesService.normalize(requested.isEmpty ? "İstanbul" : requested)

        ensureCities { result in
            switch result {
            case .failure(let error):
                completion(.failure(error))
            case .success:
                guard let cityID = self.cachedCityID(for: key) else {
                    completion(.success(self.fallbackDistrict))
                    return
                }
                if let cachedDistrict = self.cachedDistrict(for: cityID) {
                    completion(.success(cachedDistrict))
                    return
                }

                self.getJSON("ilceler/\(cityID)") { result in
                    switch result {
                    case .failure(let error):
                        completion(.failure(error))
                    case .success(let object):
                        guard let rows = object as? [[String: Any]],
                              let first = rows.first,
                              let districtID = PrayerTimesService.stringValue(first["IlceID"]),
                              !districtID.isEmpty else {
                            completion(.success(self.fallbackDistrict))
                            return
                        }
                        self.storeDistrict(districtID, for: cityID)
                        completion(.success(districtID))
                    }
                }
            }
        }
    }

    private func ensureCities(completion: @escaping (Result<Void, Error>) -> Void) {
        if cachedCities() != nil {
            completion(.success(()))
            return
        }

        getJSON("sehirler/2") { result in
            switch result {
            case .failure(let error):
                completion(.failure(error))
            case .success(let object):
                guard let rows = object as? [[String: Any]] else {
                    completion(.failure(PrayerTimesError.invalidData))
                    return
                }

                var map: [String: String] = [:]
                for row in rows {
                    guard let name = row["SehirAdi"] as? String,
                          let identifier = PrayerTimesService.stringValue(row["SehirID"]),
                          !identifier.isEmpty else {
                        continue
                    }
                    map[PrayerTimesService.normalize(name)] = identifier
                }

                guard !map.isEmpty else {
                    completion(.failure(PrayerTimesError.invalidData))
                    return
                }

                self.lock.lock()
                self.cityMap = map
                self.lock.unlock()
                completion(.success(()))
            }
        }
    }

    private func cachedCities() -> [String: String]? {
        lock.lock()
        defer { lock.unlock() }
        return cityMap
    }

    private func cachedCityID(for key: String) -> String? {
        lock.lock()
        defer { lock.unlock() }
        return cityMap?[key]
    }

    private func cachedDistrict(for cityID: String) -> String? {
        lock.lock()
        defer { lock.unlock() }
        return districtMap[cityID]
    }

    private func storeDistrict(_ districtID: String, for cityID: String) {
        lock.lock()
        districtMap[cityID] = districtID
        lock.unlock()
    }

    // MARK: - Ağ

    private func getJSON(_ path: String, completion: @escaping (Result<Any, Error>) -> Void) {
        guard let url = URL(string: "\(baseURL)/\(path)") else {
            completion(.failure(PrayerTimesError.invalidData))
            return
        }

        var request = URLRequest(url: url)
        request.timeoutInterval = 12
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.setValue("Zikirmatik", forHTTPHeaderField: "User-Agent")

        URLSession.shared.dataTask(with: request) { data, response, error in
            if let error {
                completion(.failure(error))
                return
            }
            guard let http = response as? HTTPURLResponse,
                  (200..<300).contains(http.statusCode),
                  let data else {
                completion(.failure(PrayerTimesError.httpError))
                return
            }
            do {
                let object = try JSONSerialization.jsonObject(with: data, options: [])
                completion(.success(object))
            } catch {
                completion(.failure(error))
            }
        }.resume()
    }

    // MARK: - Ayrıştırma

    private static func parseDay(_ row: [String: Any]) -> PrayerDay? {
        guard let shortDate = row["MiladiTarihKisa"] as? String,
              let date = date(fromShort: shortDate) else {
            return nil
        }

        var times: [String: String] = [:]
        for (apiKey, localKey) in PrayerNames.apiKeys {
            guard let raw = row[apiKey] as? String else { continue }
            times[localKey] = cleanTime(raw)
        }
        guard times.count == PrayerNames.all.count else { return nil }

        return PrayerDay(
            dateKey: PrayerDay.key(from: date),
            shortDate: shortDate,
            times: times
        )
    }

    private static func date(fromShort value: String) -> Date? {
        let parts = value.split(separator: ".")
        guard parts.count == 3,
              let day = Int(parts[0]),
              let month = Int(parts[1]),
              let year = Int(parts[2]) else {
            return nil
        }
        var components = DateComponents()
        components.year = year
        components.month = month
        components.day = day
        return Calendar.current.date(from: components)
    }

    private static func cleanTime(_ value: String) -> String {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return String(trimmed.split(separator: " ").first ?? "")
    }

    private static func stringValue(_ value: Any?) -> String? {
        if let text = value as? String { return text }
        if let number = value as? NSNumber { return number.stringValue }
        return nil
    }

    static func normalize(_ value: String) -> String {
        let replacements: [Character: Character] = [
            "ı": "i", "İ": "i",
            "ş": "s", "Ş": "s",
            "ğ": "g", "Ğ": "g",
            "ü": "u", "Ü": "u",
            "ö": "o", "Ö": "o",
            "ç": "c", "Ç": "c",
            "â": "a", "Â": "a",
            "î": "i", "Î": "i",
            "û": "u", "Û": "u"
        ]

        var replaced = ""
        for character in value.trimmingCharacters(in: .whitespacesAndNewlines) {
            replaced.append(replacements[character] ?? character)
        }

        return replaced
            .folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX"))
            .lowercased(with: Locale(identifier: "en_US_POSIX"))
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
