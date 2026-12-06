# Zikirmatik iOS

Android surumunun (C:\zikirmatik) **ayni web arayuzu**, ayni tasari, ayni zikir listesi, ayni 99 Esma-i Husna verisi ve ayni ses dosyalari kullanilarak hazirlanmis **iOS surumudur**. Uygulama native bir **Xcode / SwiftUI / WKWebView** projesidir; harici bagimlilik yoktur.

> **Onemli:** iOS Simulator ve Xcode **yalnizca macOS** uzerinde calisir. Bu proje Windows'ta olusturuldu; calistirmak icin klasoru macOS'a kopyalayin ve **Xcode 15 veya sonrasi** kullanin. (Bu ortam Windows oldugu icin burada simulator baslatilamadi; web katmani Chromium'da test edildi, native kopru davranislari mock native cagrilarla dogrulandi.)

## Proje yapisi

```
C:\zikirmatikios\
├─ ZikirmatikIOS.xcodeproj\          # Xcode projesi (tek hedef: Zikirmatik)
└─ ZikirmatikIOS\
   ├─ ZikirmatikApp.swift            # SwiftUI @main girisi
   ├─ AppDelegate.swift              # Bildirim delegate + arka plan yenileme (BGTaskScheduler)
   ├─ WebContainerView.swift         # SwiftUI <-> UIKit kopru
   ├─ WebViewController.swift        # WKWebView kurulumu, dosya yukleme, safe area, sol kenar geri
   ├─ NativeBridge.swift             # JS <-> native kopru (AndroidBridge/PrayerBridge uyumlu)
   ├─ ReminderManager.swift          # Gunluk zikir hatirlatmasi (UNCalendarNotificationTrigger)
   ├─ PrayerManager.swift            # Namaz vakitleri: ayarlar, cache, bildirim planlama
   ├─ PrayerTimesService.swift       # Ezanvakti/Diyanet API (ezanvakti.emushaf.net) istemcisi
   ├─ NotificationPermission.swift   # Bildirim izni yonetimi
   ├─ NotificationSounds.swift       # Paket tonlar -> UNNotificationSound
   ├─ ThemeColor.swift               # Web tema rengini native zemine uygular
   ├─ Info.plist                     # iOS meta, arka plan gorevi, koyu tema, portrait
   ├─ PrivacyInfo.xcprivacy          # iOS gizlilik manifestosu
   ├─ Assets.xcassets\               # App ikonu (1024 + boyutlar), AccentColor, LaunchBackground
   ├─ Resources\Sounds\*.wav         # Bildirim tonlari: tesbih/ezan/hatira/mizan/sakin
   └─ Web\                           # Baslangic uygulama kaynaklari (orijinal + kucuk iOS eklentileri)
      ├─ index.html                  # Orijinal Zikirmatik arayuzu (kopyalandi)
      ├─ app.js                      # Orijinal uygulama mantigi (kopyalandi)
      ├─ esma_names.js               # 99 Esma-i Husna (kopyalandi)
      ├─ bridge.js                   # iOS koprusu: window.webkit.messageHandlers -> AndroidBridge/PrayerBridge
      ├─ ios-tweaks.js               # iOS: ongoing gizle, hazir ton, bildirim izni bloğu
      └─ audio\                      # dhikr + names mp3 (kopyalandi)
```

## macOS + Xcode'da calistirma (iOS simulator)

1. Bu klasoru macOS'a kopyalayin (orn. ~/zikirmatikios).
2. Terminal'de:
   ```
   cd ~/zikirmatikios
   open ZikirmatikIOS.xcodeproj
   ```
3. Xcode'da sol ustten **iPhone simulatoru** secin (orn. iPhone 15, iPhone 16).
4. **Signing & Capabilities** sekmesinde **Team** secin (Apple ID; ucretsiz ekip simulator icin yeterlidir). Bundle Identifier `com.zikirmatik.ios`; gerekirse kendi ters alan adiniza degistirin.
5. **Cmd+R** ile derleyin ve simulatorde calistirin.

### Komut satiriyla (macOS)

```
xcodebuild \
  -project ZikirmatikIOS.xcodeproj \
  -scheme Zikirmatik \
  -configuration Debug \
  -destination 'platform=iOS Simulator,name=iPhone 15' \
  build

# kurulu simulatora yukle ve ac:
xcrun simctl boot "iPhone 15" || true
xcrun simctl install booted \
  ~/Library/Developer/Xcode/DerivedData/*/Build/Products/Debug-iphonesimulator/Zikirmatik.app
xcrun simctl launch booted com.zikirmatik.ios
```

> Scheme adi **Zikirmatik**. Xcode projeyi ilk acista otomatik `Zikirmatik` scheme'ini uretir; yoksa Product > Scheme > Manage Schemes ile olusturun.

## Gercek iPhone'da deneme

1. iPhone'u kablo/kablosuz eslestirin.
2. iPhone'ta Ayarlar > Gizlilik ve Guvenlik > **Gelistirici Modu** acin.
3. Xcode'da aygiti secip **Team** ile imzalayin (Cmd+R).
4. Ilk seferde Ayarlar > Genel > VPN & Cihaz Yonetimi'nden guveni onaylayin.

## Ozellikler (orijinalle ayni + iOS dokunuslari)

- **Zikir sayaci**: doner ilerleme halkasi, dokunma, Hedef (33/99/100/serbest), geri al, sifirla, tamamlanan hedef, genel toplam.
- **Yerlesik zikirler**: Subehanallah, Elhamdulillah, Allahu Ekber, La ilahe illallah, Estagfirullah, Salavat. (Arayuzde dogru Turkce/Arapca gosterilir.)
- **Ozel zikirler**: ekleme/duzenleme/silme, hedef 0 = serbest.
- **Esma-i Husna**: 99 isim, arama, secim, Esma aramasinda hedef 99, her ismin Arapca okunusu (MP3).
- **Arapca okunus**: yerlesik zikirler ve Esma'lar icin audio/*.mp3.
- **Ses + haptik**: bitis sesi (WebAudio), iOS **UIImpactFeedbackGenerator**; `bridge.js` `navigator.vibrate`'i native haptige yonlendirir.
- **Temalar**: Zumrut, Safir, Ametist, Gul, OLED; tema rengi native zemine uygulanir.
- **Yazi olcegi**: %80-%200.
- **Gunluk hatirlatma**: UNCalendarNotificationTrigger; her gun secilen saatte bildirim. iOS bildirim izni istenir.
- **Namaz vakitleri**: Istanbul + 80 il, Diyanet usulu vakitler (ezanvakti.emushaf.net); siradaki vakit + geri sayim; bugunun listesi.
  - Vakit girdiginde bildirim; vakitten once hatirlatma (5/10/15/20/30/45/60 dk).
  - Bildirim sesi: varsayilan + paket tonlari; Android sistem sesi secici yerine iOS hazir ton ekrani.
  - Bildirimler **bugun + yarin** icin planlanir; uygulama acikken/arka planda ve BGAppRefreshTask ile yenilenir. iOS 64 bekleyen bildirim siniri korunur.
  - iOS **kalici (ongoing) bildirim** desteklemez; bu anahtar iOS'ta gizlenir.
  - **Bildirim izni** butonu; reddedilirse Ayarlar acilir.
- **Esma marqesi** ve otomatik degisim (namaz sayfasi).
- **Kalicilik**: sayaclar, hedefler, ozel zikirler, tema, yazi boyutu, hatirlatma, vakit ayarlari `localStorage` + native `UserDefaults` yedegiyle saklanir. (WKWebView file:// localStorage calismazsa `bridge.js` native UserDefaults'a senkronlar.)
- **Sol kenardan kaydirarak geri** (web kapat / namaz sayfasini kapat / diyaloglar; `window.zikirmatikHandleBack`).
- **Koyu tema**, durum cubugu acik, safe-area (notch/home indicator), portrait.
- **Klavye**: Space/Enter (web); iOS'ta dokunma.

## iOS <-> web kopru (native bridge)

Android `@JavascriptInterface` yerine WKWebView asenkron `window.webkit.messageHandlers` kullanilir. `Web/bridge.js` (documentStart), `app.js`'in bekledigi arayuzu kurar; **app.js degismeden** calisir.

`window.AndroidBridge`:
- `getReminder()` -> JSON {"enabled":bool,"hour":n,"minute":n,"permission":bool}
- `setReminder(hour, minute, enabled)` -> `reminder`
- `setThemeColor(hex)` -> `theme`

`window.PrayerBridge`:
- `saveSettings(city, preMinutes, onEnter, preEnabled, ongoing)` -> `prayerSettings`
- `saveSound(sound, title)` -> `prayerSound`
- `fetchTimes(city)` -> `fetchPrayerTimes` -> native `window.zikirmatikPrayer.onTimes(...)` / `.onError()`
- `updatePrayerTimes(json)` -> `updatePrayerTimes`
- `pickRingtone()` -> `pickRingtone` -> native ses ekrani -> `window.zikirmatikPrayerSettings.onSoundPicked(id, title)`
- `showTestNotification(pre)` -> `testPrayerNotification`
- `refreshOngoing()` -> no-op

Ek native mesajlar: `requestNotificationPermission`, `openNotificationSettings`, `haptic`, `storage`, `log`.

Native -> web:
- `window.__zikirmatikSetReminderState(obj)`
- `window.__zikirmatikNotificationPermission(status)` -> `window.__zikirmatikRenderPermission(status)`
- `window.zikirmatikPrayer.onTimes(jsonOrObject)` / `.onError()`
- `window.zikirmatikPrayerSettings.onSoundPicked(uri, title)`
- `window.zikirmatikHandleBack()`

## Namaz vakitleri veri kaynagi

Orijinal Android surumuyle ayni: https://ezanvakti.emushaf.net
- GET /sehirler/2 -> il ID
- GET /ilceler/{sehirId} -> ilk ilce ID
- GET /vakitler/{ilceId} -> gunluk Imsak/Gunes/Ogle/Ikindi/Aksam/Yatsi, MiladiTarihKisa
Turkce il adlari eslestirme icin i/I/s/S/g/G/u/U/o/O/c/C normalize edilir; varsayilan Istanbul. Ag yoksa son cache kullanilir.

## iOS gereksinimleri ve sinirlar

- iOS 15.0+ (Xcode 15+ onerilir). Swift 5.
- Bildirim izni .alert + .sound + .badge. Test bildirimi 2 sn sonra.
- Bildirim sesi dosyalari <=30 sn, bundle kokunde ezan.wav vb. (UNNotificationSound(named:)).
- Kalici bildirim ve sistem zil sesi secici iOS'ta yok; uygun sekilde uyarlanmistir.
- Arka plan yenileme (BGAppRefreshTask, UIBackgroundModes=fetch) sistemin belirledigi zamanda; bildirim planlamasi uygulama acilisinda da yenilenir. Uygulama tamamen kapaliyken kesin bildirim garantisi Android gibi degildir; bugun+yarin onceden planlanir.
- App Store icin UILaunchScreen, UISupportedInterfaceOrientations=Portrait, ITSAppUsesNonExemptEncryption=false, UIUserInterfaceStyle=Dark, PrivacyInfo.xcprivacy hazirdir.
- Harici paket/CocoaPods/SPM gerekmez. WKWebView, UserNotifications, BackgroundTasks, AVFoundation, SwiftUI, UIKit sistem frameworkleri kullanilir.

## Web katmani test (macOS gerekmez, istege bagli)

Web arayuzu ZikirmatikIOS/Web/index.html. Native koprusuz bir tarayicida acilir (namaz vakitleri native gelmedigi icin `window.zikirmatikPrayer.onTimes(...)` ile test edilebilir). iOS'ta her zaman `bridge.js` + `ios-tweaks.js` documentStart/End ile enjekte edilir.
