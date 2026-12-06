/*
 * Zikirmatik iOS köprüsü.
 * Android'deki @JavascriptInterface'lerin yerini alır; WKWebView'ın asenkron
 * window.webkit.messageHandlers API'si üzerinden native katmana mesaj gönderir.
 * Uygulamanın kendi app.js'i değişmeden çalışır.
 */
(function () {
  "use strict";

  var initial = window.__zikirmatikInitial || {};
  var handlers = (window.webkit && window.webkit.messageHandlers) || {};

  function post(name, payload) {
    try {
      if (handlers[name]) {
        handlers[name].postMessage(payload || {});
      }
    } catch (err) {
      /* yok say */
    }
  }

  /* ---------- localStorage yedeği ----------
   * file:// origininde localStorage kapalıysa native UserDefaults'a senkronlanır.
   * Normalde (localStorage çalışırken) hiç devreye girmez. */
  (function () {
    try {
      window.localStorage.setItem("__zikirmatik_probe__", "1");
      window.localStorage.removeItem("__zikirmatik_probe__");
      return;
    } catch (err) { /* fall through */ }

    var data = initial.storage || {};

    var shim = {
      getItem: function (key) {
        key = String(key);
        return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
      },
      setItem: function (key, value) {
        key = String(key);
        data[key] = String(value);
        post("storage", { key: key, value: String(value) });
      },
      removeItem: function (key) {
        key = String(key);
        delete data[key];
        post("storage", { key: key, remove: true });
      },
      clear: function () {
        data = {};
        post("storage", { clear: true });
      },
      key: function (index) {
        var keys = Object.keys(data);
        return index >= 0 && index < keys.length ? keys[index] : null;
      }
    };

    Object.defineProperty(shim, "length", {
      get: function () { return Object.keys(data).length; }
    });

    try {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get: function () { return shim; }
      });
    } catch (err) { /* yok say */ }
  })();

  /* ---------- Hatırlatma + tema (AndroidBridge) ---------- */

  var reminder = initial.reminder || {
    enabled: false,
    hour: 20,
    minute: 0,
    permission: true
  };

  window.AndroidBridge = {
    getReminder: function () {
      return JSON.stringify(reminder);
    },
    setReminder: function (hour, minute, enabled) {
      reminder.hour = Number(hour) || 0;
      reminder.minute = Number(minute) || 0;
      reminder.enabled = !!enabled;
      post("reminder", {
        hour: reminder.hour,
        minute: reminder.minute,
        enabled: reminder.enabled
      });
    },
    setThemeColor: function (color) {
      post("theme", { color: String(color || "") });
    }
  };

  window.__zikirmatikSetReminderState = function (state) {
    if (state && typeof state === "object") {
      reminder = state;
    }
  };

  /* ---------- Namaz vakitleri (PrayerBridge) ---------- */

  window.PrayerBridge = {
    saveSettings: function (city, preMinutes, onEnter, preEnabled, ongoing) {
      post("prayerSettings", {
        city: String(city || ""),
        preMinutes: Number(preMinutes) || 15,
        onEnter: !!onEnter,
        preEnabled: !!preEnabled,
        ongoing: !!ongoing
      });
    },
    saveSound: function (sound, title) {
      post("prayerSound", {
        sound: String(sound || ""),
        title: String(title || "")
      });
    },
    fetchTimes: function (city) {
      post("fetchPrayerTimes", { city: String(city || "") });
    },
    updatePrayerTimes: function (json) {
      post("updatePrayerTimes", { json: String(json || "") });
    },
    pickRingtone: function () {
      post("pickRingtone", {});
    },
    showTestNotification: function (pre) {
      post("testPrayerNotification", { pre: !!pre });
    },
    refreshOngoing: function () {
      /* iOS'ta kalıcı bildirim desteklenmez. */
    }
  };

  /* ---------- Bildirim izni (iOS eki) ---------- */

  var notificationPermission = initial.notificationPermission || "notDetermined";

  window.__zikirmatikNotificationPermission = function (status) {
    notificationPermission = status || "notDetermined";
    if (window.__zikirmatikRenderPermission) {
      window.__zikirmatikRenderPermission(notificationPermission);
    }
  };

  window.__zikirmatikRequestNotificationPermission = function () {
    post("requestNotificationPermission", {});
  };

  window.__zikirmatikOpenNotificationSettings = function () {
    post("openNotificationSettings", {});
  };

  /* ---------- Haptik (navigator.vibrate iOS'ta yok; native'e yönlendir) ---------- */

  try {
    navigator.vibrate = function (pattern) {
      var duration = Array.isArray(pattern) ? Number(pattern[0] || 10) : Number(pattern || 10);
      post("haptic", { duration: duration });
      return true;
    };
  } catch (err) { /* yok say */ }

  /* ---------- Konsol log ---------- */

  try {
    var originalError = console.error;
    console.error = function () {
      try {
        post("log", { message: Array.prototype.slice.call(arguments).map(String).join(" ") });
      } catch (e) { /* yok say */ }
      if (originalError) originalError.apply(console, arguments);
    };
  } catch (err) { /* yok say */ }

  window.addEventListener("error", function (event) {
    try {
      post("log", {
        message: "JS hata: " + (event.message || "") + " @ " + (event.filename || "") + ":" + (event.lineno || 0)
      });
    } catch (err) { /* yok say */ }
  });
})();
