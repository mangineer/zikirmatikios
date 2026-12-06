/*
 * iOS'a özel küçük arayüz ayarları (app.js'e dokunmadan).
 * - iOS'ta kalıcı (ongoing) bildirim yok: o anahtarı gizler.
 * - Android'deki "telefon müziklerinden seç" yerine hazır tonları sunar.
 * - Bildirim izni için açık bir düğme ekler.
 */
(function () {
  "use strict";

  var currentPermission = "notDetermined";

  function el(id) {
    return document.getElementById(id);
  }

  function renderPermission(status) {
    currentPermission = status || "notDetermined";

    var note = el("iosPermissionNote");
    var button = el("iosPermissionBtn");
    if (!note || !button) return;

    var granted =
      currentPermission === "authorized" ||
      currentPermission === "provisional" ||
      currentPermission === "ephemeral";

    if (granted) {
      note.textContent = "Bildirim izni verildi. Vakit bildirimleri bugün ve yarın için planlanır; uygulamayı açtıkça yenilenir.";
      button.style.display = "none";
    } else if (currentPermission === "denied") {
      note.textContent = "Bildirim izni kapalı. Ayarlar > Bildirimler bölümünden Zikirmatik için izin verebilirsiniz.";
      button.textContent = "Ayarları aç";
      button.style.display = "";
    } else {
      note.textContent = "Vakit ve hatırlatma bildirimleri için izin verin.";
      button.textContent = "Bildirim iznini iste";
      button.style.display = "";
    }
  }

  function makePermissionBlock() {
    var section = document.createElement("section");
    section.className = "setting-block";
    section.id = "iosPermissionBlock";

    var title = document.createElement("p");
    title.className = "form-title";
    title.textContent = "Bildirim izni";

    var note = document.createElement("p");
    note.className = "reminder-note";
    note.id = "iosPermissionNote";
    note.textContent = "Vakit ve hatırlatma bildirimleri için izin verin.";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn ghost";
    button.id = "iosPermissionBtn";
    button.textContent = "Bildirim iznini iste";
    button.addEventListener("click", function () {
      if (currentPermission === "denied") {
        if (window.__zikirmatikOpenNotificationSettings) {
          window.__zikirmatikOpenNotificationSettings();
        }
      } else if (window.__zikirmatikRequestNotificationPermission) {
        window.__zikirmatikRequestNotificationPermission();
      }
    });

    section.appendChild(title);
    section.appendChild(note);
    section.appendChild(button);
    return section;
  }

  function apply() {
    /* iOS'ta kalıcı bildirim yok. */
    var ongoingRow = document.querySelector('label[for="prayerOngoing"]');
    if (ongoingRow) {
      ongoingRow.style.display = "none";
    }

    /* Android'deki sistem ses seçici yerine hazır tonlar. */
    var pick = el("pickRingtoneBtn");
    if (pick) {
      pick.textContent = "Hazır bildirim seslerinden seç…";
    }

    /* Bildirim izni bloğu. */
    var body = document.querySelector("#prayerSettingsDialog .settings-body");
    if (body && !el("iosPermissionBlock")) {
      var testBtn = el("prayerTestBtn");
      var block = makePermissionBlock();
      body.insertBefore(block, testBtn || null);
    }

    renderPermission(currentPermission);
  }

  window.__zikirmatikRenderPermission = renderPermission;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }

  /* app.js çalıştıktan sonra bir kez daha uygula. */
  setTimeout(apply, 400);
  setTimeout(apply, 1200);
})();
