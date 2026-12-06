(function () {
  "use strict";

  var BUILTINS = [
    { id: "subhanallah",   name: "Sübhanallah",       arabic: "سُبْحَانَ اللَّهِ",                target: 33,  audio: "audio/dhikr/subhanallah.mp3" },
    { id: "elhamdulillah", name: "Elhamdülillah",     arabic: "الْحَمْدُ لِلَّهِ",                 target: 33,  audio: "audio/dhikr/elhamdulillah.mp3" },
    { id: "allahuekber",   name: "Allahu Ekber",      arabic: "اللَّهُ أَكْبَرُ",                  target: 33,  audio: "audio/dhikr/allahuekber.mp3" },
    { id: "tevhid",        name: "Lâ ilâhe illallah", arabic: "لَا إِلَهَ إِلَّا اللَّهُ",         target: 100, audio: "audio/dhikr/tevhid.mp3" },
    { id: "estagfirullah", name: "Estağfirullah",     arabic: "أَسْتَغْفِرُ اللَّهَ",              target: 100, audio: "audio/dhikr/estagfirullah.mp3" },
    { id: "salavat",       name: "Salavât",           arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", target: 100, audio: "audio/dhikr/salavat.mp3" }
  ];

  var ESMA = Array.isArray(window.ESMA_NAMES) ? window.ESMA_NAMES : [];
  var ESMA_PREFIX = "esma:";
  var ESMA_TARGET = 99;

  var THEMES = {
    zumrut:  { label: "Zümrüt", desc: "Özgün tema", color: "#070d14", swatch: "linear-gradient(135deg,#2fd6a3,#0a141b)" },
    safir:   { label: "Safir",  desc: "Mavi",        color: "#060b16", swatch: "linear-gradient(135deg,#5aa9ff,#080f1c)" },
    ametist: { label: "Ametist", desc: "Mor",        color: "#0b0713", swatch: "linear-gradient(135deg,#c68cff,#120b1c)" },
    gul:     { label: "Gül",    desc: "Pembe",       color: "#15070d", swatch: "linear-gradient(135deg,#ff7fa4,#1a0a12)" },
    oled:    { label: "OLED",   desc: "Tam siyah",   color: "#000000", swatch: "#000000" }
  };
  var THEME_ORDER = ["zumrut", "safir", "ametist", "gul", "oled"];

  var FONT_MIN = 0.8;
  var FONT_MAX = 2.0;
  var FONT_STEP = 0.05;
  var TARGET_OPTIONS = [33, 99, 100, 0];
  var DEFAULT_HINT = "Dokun veya boşluk tuşuna bas";
  var STORAGE_KEY = "zikirmatik.v3";

  var els = {
    name: document.getElementById("dhikrName"),
    arabic: document.getElementById("dhikrArabic"),
    count: document.getElementById("count"),
    targetLabel: document.getElementById("targetLabel"),
    ring: document.getElementById("ringProgress"),
    grandTotal: document.getElementById("grandTotal"),
    chips: document.getElementById("chips"),
    targetChips: document.getElementById("targetChips"),
    pad: document.getElementById("pad"),
    hint: document.getElementById("hint"),
    rounds: document.getElementById("roundsCount"),
    reset: document.getElementById("resetBtn"),
    undo: document.getElementById("undoBtn"),
    sound: document.getElementById("soundBtn"),
    manageBtn: document.getElementById("manageBtn"),
    reminderBtn: document.getElementById("reminderBtn"),
    settingsBtn: document.getElementById("settingsBtn"),
    dialog: document.getElementById("manageDialog"),
    closeManage: document.getElementById("closeManage"),
    manageList: document.getElementById("manageList"),
    addForm: document.getElementById("addForm"),
    newName: document.getElementById("newName"),
    newArabic: document.getElementById("newArabic"),
    newTarget: document.getElementById("newTarget"),
    formError: document.getElementById("formError"),
    resetAllBtn: document.getElementById("resetAllBtn"),
    reminderDialog: document.getElementById("reminderDialog"),
    closeReminder: document.getElementById("closeReminder"),
    reminderEnabled: document.getElementById("reminderEnabled"),
    reminderTime: document.getElementById("reminderTime"),
    reminderNote: document.getElementById("reminderNote"),
    saveReminder: document.getElementById("saveReminder"),
    settingsDialog: document.getElementById("settingsDialog"),
    closeSettings: document.getElementById("closeSettings"),
    fontDown: document.getElementById("fontDown"),
    fontUp: document.getElementById("fontUp"),
    fontValue: document.getElementById("fontValue"),
    themeGrid: document.getElementById("themeGrid"),
    namesDialog: document.getElementById("namesDialog"),
    closeNames: document.getElementById("closeNames"),
    namesSearch: document.getElementById("namesSearch"),
    namesList: document.getElementById("namesList"),
    namesCount: document.getElementById("namesCount"),
    nameEmpty: document.getElementById("nameEmpty"),
    updateDialog: document.getElementById("updateDialog"),
    closeUpdate: document.getElementById("closeUpdate"),
    updateLine: document.getElementById("updateLine"),
    updateNotes: document.getElementById("updateNotes"),
    updateAction: document.getElementById("updateAction"),
    updateLater: document.getElementById("updateLater"),
    appRoot: document.getElementById("appRoot"),
    mosqueBtn: document.getElementById("mosqueBtn"),
    prayerPage: document.getElementById("prayerPage"),
    prayerBack: document.getElementById("prayerBack"),
    prayerCityName: document.getElementById("prayerCityName"),
    prayerDate: document.getElementById("prayerDate"),
    prayerSettingsBtn: document.getElementById("prayerSettingsBtn"),
    nextPrayerName: document.getElementById("nextPrayerName"),
    nextPrayerTime: document.getElementById("nextPrayerTime"),
    nextPrayerRemain: document.getElementById("nextPrayerRemain"),
    prayerList: document.getElementById("prayerList"),
    prayerNote: document.getElementById("prayerNote"),
    esmaCard: document.getElementById("esmaCard"),
    esmaArabic: document.getElementById("esmaArabic"),
    esmaLatin: document.getElementById("esmaLatin"),
    esmaMeaning: document.getElementById("esmaMeaning"),
    prayerSettingsDialog: document.getElementById("prayerSettingsDialog"),
    closePrayerSettings: document.getElementById("closePrayerSettings"),
    prayerCitySelect: document.getElementById("prayerCitySelect"),
    prayerOnEnter: document.getElementById("prayerOnEnter"),
    prayerPreEnabled: document.getElementById("prayerPreEnabled"),
    prayerPreMinutes: document.getElementById("prayerPreMinutes"),
    prayerOngoing: document.getElementById("prayerOngoing"),
    soundList: document.getElementById("soundList"),
    pickRingtoneBtn: document.getElementById("pickRingtoneBtn"),
    prayerSave: document.getElementById("prayerSave"),
    prayerFooterSettings: document.getElementById("prayerFooterSettings"),
    prayerTestBtn: document.getElementById("prayerTestBtn")
  };

  /* ---------- State ---------- */

  function sanitizeCustom(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (item) {
      if (!item || typeof item.id !== "string" || typeof item.name !== "string") return;
      if (item.id.indexOf(ESMA_PREFIX) === 0) return;
      if (BUILTINS.some(function (b) { return b.id === item.id; })) return;
      var name = item.name.trim().slice(0, 40);
      if (!name) return;
      var target = Number(item.target);
      if (!isFinite(target)) target = 33;
      target = Math.max(0, Math.min(99999, Math.round(target)));
      out.push({
        id: item.id,
        name: name,
        arabic: typeof item.arabic === "string" ? item.arabic.slice(0, 120) : "",
        target: target,
        custom: true
      });
    });
    return out;
  }

  function defaultState() {
    var counts = {};
    var targets = {};
    BUILTINS.forEach(function (d) {
      counts[d.id] = 0;
      targets[d.id] = d.target;
    });
    return {
      activeId: BUILTINS[0].id,
      counts: counts,
      targets: targets,
      custom: [],
      lastEsma: "",
      settings: { theme: "zumrut", fontScale: 1 }
    };
  }

  function clampFont(value) {
    var n = Number(value);
    if (!isFinite(n)) return 1;
    n = Math.max(FONT_MIN, Math.min(FONT_MAX, n));
    return Math.round(n * 100) / 100;
  }

  function isEsmaId(id) {
    return typeof id === "string" && id.indexOf(ESMA_PREFIX) === 0;
  }

  function findEsma(id) {
    var number = Number(String(id).slice(ESMA_PREFIX.length));
    if (!isFinite(number)) return null;
    for (var i = 0; i < ESMA.length; i++) {
      if (Number(ESMA[i].number) === number) return ESMA[i];
    }
    return null;
  }

  function esmaKey(item) {
    return ESMA_PREFIX + item.number;
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var legacy = false;
      if (!raw) {
        raw = localStorage.getItem("zikirmatik.v2");
        legacy = true;
      }
      if (!raw) {
        raw = localStorage.getItem("zikirmatik.v1");
        legacy = true;
      }
      if (!raw) return base;

      var saved = JSON.parse(raw) || {};
      var savedSettings = saved.settings || {};
      var state = {
        activeId: saved.activeId || base.activeId,
        counts: Object.assign({}, base.counts, saved.counts || {}),
        targets: Object.assign({}, base.targets, saved.targets || {}),
        custom: sanitizeCustom(saved.custom),
        lastEsma: typeof saved.lastEsma === "string" ? saved.lastEsma : "",
        settings: {
          theme: THEMES[savedSettings.theme] ? savedSettings.theme : "zumrut",
          fontScale: clampFont(savedSettings.fontScale === undefined ? 1 : savedSettings.fontScale)
        }
      };

      state.custom.forEach(function (d) {
        if (typeof state.counts[d.id] !== "number") state.counts[d.id] = 0;
        if (typeof state.targets[d.id] !== "number") state.targets[d.id] = d.target;
      });

      if (legacy && saved.rounds && typeof saved.rounds === "object") {
        BUILTINS.concat(state.custom).forEach(function (d) {
          var target = state.targets[d.id];
          var rounds = saved.rounds[d.id];
          if (typeof target === "number" && target > 0 &&
              typeof rounds === "number" && rounds > 0) {
            state.counts[d.id] = (state.counts[d.id] || 0) + rounds * target;
          }
        });
      }

      if (isEsmaId(state.activeId)) {
        if (!findEsma(state.activeId)) state.activeId = base.activeId;
      } else {
        var list = BUILTINS.concat(state.custom);
        if (!list.some(function (d) { return d.id === state.activeId; })) {
          state.activeId = base.activeId;
        }
      }
      if (state.lastEsma && !findEsma(state.lastEsma)) state.lastEsma = "";
      return state;
    } catch (err) {
      return base;
    }
  }

  var state = loadState();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* depolama kapalıysa uygulama yine çalışsın */
    }
  }

  function allDhikrs() {
    return BUILTINS.concat(state.custom);
  }

  function activeEsma() {
    return isEsmaId(state.activeId) ? findEsma(state.activeId) : null;
  }

  function current() {
    var esma = activeEsma();
    if (esma) {
      return {
        id: esmaKey(esma),
        name: esma.latin,
        arabic: esma.arabic,
        target: ESMA_TARGET,
        audio: esma.audio,
        esma: true
      };
    }
    var list = allDhikrs();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === state.activeId) return list[i];
    }
    return list[0];
  }

  function currentTarget() {
    var d = current();
    var t = state.targets[d.id];
    return typeof t === "number" ? t : d.target;
  }

  function totalCount() {
    var total = 0;
    Object.keys(state.counts).forEach(function (key) {
      var value = state.counts[key];
      if (typeof value === "number" && isFinite(value)) total += value;
    });
    return total;
  }

  /* ---------- Feedback ---------- */

  function buzz(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (err) { /* desteklenmiyorsa yok say */ }
  }

  var audioCtx = null;

  function playChime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended" && audioCtx.resume) audioCtx.resume();

      var now = audioCtx.currentTime;
      var notes = [880, 1318.51];
      for (var i = 0; i < notes.length; i++) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        var start = now + i * 0.1;
        osc.type = "sine";
        osc.frequency.value = notes[i];
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.55);
      }
    } catch (err) {
      /* ses desteklenmiyorsa yok say */
    }
  }

  var hintTimer = null;

  function setHint(text, ms) {
    clearTimeout(hintTimer);
    els.hint.textContent = text || DEFAULT_HINT;
    els.hint.classList.toggle("active", !!text && text !== DEFAULT_HINT);
    if (text && ms) {
      hintTimer = setTimeout(function () {
        els.hint.textContent = DEFAULT_HINT;
        els.hint.classList.remove("active");
      }, ms);
    }
  }

  function popCount() {
    els.count.classList.remove("pop");
    void els.count.offsetWidth;
    els.count.classList.add("pop");
  }

  /* ---------- Arabic recitation audio ---------- */

  var audio = new Audio();
  audio.preload = "none";
  var audioForId = "";
  var audioPlaying = false;

  function resetAudioButton() {
    audioForId = "";
    audioPlaying = false;
    els.sound.disabled = false;
    els.sound.classList.remove("playing");
    els.sound.removeAttribute("aria-busy");
  }

  function stopAudio() {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (err) { /* yok say */ }
    resetAudioButton();
  }

  function onAudioStop() {
    if (!audioPlaying) return;
    resetAudioButton();
  }

  audio.addEventListener("ended", onAudioStop);
  audio.addEventListener("error", function () {
    if (!audioPlaying) return;
    resetAudioButton();
    setHint("Ses dosyası oynatılamadı", 2000);
  });

  function syncSoundButton() {
    var d = current();

    if (audioPlaying && audioForId !== d.id) stopAudio();

    if (!d.audio) {
      if (audioForId) stopAudio();
      els.sound.hidden = true;
      return;
    }

    els.sound.hidden = false;
    els.sound.setAttribute("aria-label", d.name + " Arapça okunuşunu dinle");
    els.sound.title = "Arapça okunuşu dinle";
    var playingThis = audioPlaying && audioForId === d.id;
    els.sound.disabled = playingThis;
    els.sound.classList.toggle("playing", playingThis);
    if (playingThis) els.sound.setAttribute("aria-busy", "true");
    else els.sound.removeAttribute("aria-busy");
  }

  function playCurrentAudio() {
    var d = current();
    if (!d.audio || audioPlaying) return;

    audioForId = d.id;
    audioPlaying = true;
    els.sound.disabled = true;
    els.sound.classList.add("playing");
    els.sound.setAttribute("aria-busy", "true");

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.src = d.audio;
      var promise = audio.play();
      if (promise && typeof promise.then === "function") {
        promise.catch(function () {
          resetAudioButton();
          setHint("Ses oynatılamadı", 2000);
        });
      }
    } catch (err) {
      resetAudioButton();
      setHint("Ses oynatılamadı", 2000);
    }
    buzz(8);
  }

  /* ---------- Render ---------- */

  function render() {
    var d = current();
    var count = state.counts[d.id] || 0;
    var target = currentTarget();
    var rounds = target ? Math.floor(count / target) : 0;
    var within = target ? count % target : 0;
    var ratio = target ? (count > 0 && within === 0 ? 1 : within / target) : 0;

    els.name.textContent = d.name;
    els.arabic.textContent = d.arabic;
    els.count.textContent = String(count);
    els.count.dataset.digits = String(count).length > 5 ? "5" : String(count).length;
    els.targetLabel.textContent = target
      ? "Hedef " + target + (rounds > 0 ? " · " + rounds + ". tur" : "")
      : "Serbest";
    els.grandTotal.textContent = String(totalCount());
    els.rounds.textContent = String(rounds);
    els.ring.style.strokeDashoffset = String(100 - ratio * 100);

    Array.prototype.forEach.call(els.chips.children, function (chip) {
      chip.setAttribute("aria-current", chip.dataset.id === d.id ? "true" : "false");
    });

    Array.prototype.forEach.call(els.targetChips.children, function (chip) {
      chip.setAttribute("aria-pressed", Number(chip.dataset.target) === target ? "true" : "false");
    });

    els.undo.disabled = count === 0;
    els.reset.disabled = count === 0;

    syncSoundButton();
    document.title = d.name + " · " + count + (target ? "/" + target : "") + " — Zikirmatik";
  }

  /* ---------- Actions ---------- */

  function tap() {
    var d = current();
    var target = currentTarget();

    state.counts[d.id] = (state.counts[d.id] || 0) + 1;
    var count = state.counts[d.id];

    if (target && count % target === 0) {
      els.pad.classList.add("complete");
      setTimeout(function () { els.pad.classList.remove("complete"); }, 1400);
      buzz([28, 44, 28, 44, 70]);
      playChime();
      setHint("Hedef tamamlandı · " + Math.floor(count / target) + ". tur", 2400);
    } else {
      buzz(12);
    }

    save();
    render();
    popCount();
  }

  function undo() {
    var d = current();
    var count = state.counts[d.id] || 0;
    if (count === 0) return;

    state.counts[d.id] = count - 1;
    save();
    render();
    buzz(8);
    setHint(null);
  }

  var resetArmed = false;
  var resetTimer = null;

  function disarmReset() {
    clearTimeout(resetTimer);
    resetArmed = false;
    els.reset.textContent = "Sıfırla";
    els.reset.classList.remove("armed");
  }

  function onReset() {
    if (!resetArmed) {
      resetArmed = true;
      els.reset.textContent = "Emin misin?";
      els.reset.classList.add("armed");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(disarmReset, 3000);
      return;
    }

    disarmReset();
    var d = current();
    state.counts[d.id] = 0;
    save();
    render();
    buzz([16, 36, 16]);
    setHint("Sayaç sıfırlandı", 1800);
  }

  var resetAllArmed = false;
  var resetAllTimer = null;

  function disarmResetAll() {
    clearTimeout(resetAllTimer);
    resetAllArmed = false;
    els.resetAllBtn.textContent = "Tüm sayaçları sıfırla";
    els.resetAllBtn.classList.remove("armed");
  }

  function onResetAll() {
    if (!resetAllArmed) {
      resetAllArmed = true;
      els.resetAllBtn.textContent = "Emin misin? Tüm sayaçlar silinecek";
      els.resetAllBtn.classList.add("armed");
      clearTimeout(resetAllTimer);
      resetAllTimer = setTimeout(disarmResetAll, 3500);
      return;
    }

    disarmResetAll();
    Object.keys(state.counts).forEach(function (key) { state.counts[key] = 0; });
    save();
    render();
    renderManageList();
    buzz([16, 36, 16, 36, 16]);
    setHint("Tüm sayaçlar sıfırlandı", 1800);
  }

  function selectDhikr(id) {
    if (state.activeId === id) return;
    if (audioForId && audioForId !== id) stopAudio();
    disarmReset();
    state.activeId = id;
    save();
    renderChips();
    render();
    scrollActiveChip();
    setHint(null);
    buzz(8);
  }

  function selectTarget(value) {
    var d = current();
    state.targets[d.id] = value;
    save();
    render();
    buzz(8);
  }

  /* ---------- Build ---------- */

  function buildTargetChips() {
    TARGET_OPTIONS.forEach(function (value) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "target-chip";
      chip.dataset.target = String(value);
      chip.textContent = value === 0 ? "∞" : String(value);
      chip.setAttribute("aria-pressed", "false");
      chip.setAttribute("aria-label", value === 0 ? "Serbest sayım" : "Hedef " + value);
      chip.addEventListener("click", function () { selectTarget(value); });
      els.targetChips.appendChild(chip);
    });
  }

  function makeChip(id, label, extraClass) {
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (extraClass ? " " + extraClass : "");
    chip.dataset.id = id;
    chip.textContent = label;
    chip.setAttribute("aria-current", "false");
    return chip;
  }

  function renderChips() {
    els.chips.textContent = "";

    var esmaTab = makeChip("__esma_tab", "✦ Esma-i Hüsna", "esma-tab");
    esmaTab.removeAttribute("aria-current");
    esmaTab.setAttribute("aria-haspopup", "dialog");
    esmaTab.setAttribute("aria-label", "Esma-i Hüsna: Allah'ın 99 ismi");
    esmaTab.addEventListener("click", openNames);
    els.chips.appendChild(esmaTab);

    var esma = activeEsma();
    if (esma) {
      var esmaChip = makeChip(esmaKey(esma), "✦ " + esma.latin, "esma-current");
      esmaChip.addEventListener("click", function () { /* zaten aktif */ });
      els.chips.appendChild(esmaChip);
    }

    allDhikrs().forEach(function (d) {
      var chip = makeChip(d.id, d.name);
      chip.addEventListener("click", function () { selectDhikr(d.id); });
      els.chips.appendChild(chip);
    });
  }

  function scrollActiveChip() {
    var active = els.chips.querySelector('[aria-current="true"]');
    if (active) {
      try { active.scrollIntoView({ inline: "center", block: "nearest" }); } catch (err) { /* yok say */ }
    }
  }

  /* ---------- Zikir yönetimi ---------- */

  function renderManageList() {
    els.manageList.textContent = "";

    allDhikrs().forEach(function (d) {
      var target = state.targets[d.id];
      if (typeof target !== "number") target = d.target;

      var li = document.createElement("li");
      li.className = "row";

      var meta = document.createElement("div");
      meta.className = "meta";

      var name = document.createElement("p");
      name.className = "row-name";
      name.textContent = d.name;

      var sub = document.createElement("p");
      sub.className = "row-sub";
      var count = state.counts[d.id] || 0;
      var rounds = target ? Math.floor(count / target) : 0;
      sub.textContent = (d.arabic ? d.arabic + " · " : "") +
        (target ? "Hedef " + target : "Serbest") + " · " + count + " sayım" +
        (rounds > 0 ? " · " + rounds + " tur" : "");

      meta.appendChild(name);
      meta.appendChild(sub);
      li.appendChild(meta);

      if (d.custom) {
        var del = document.createElement("button");
        del.type = "button";
        del.className = "del";
        del.textContent = "Sil";
        del.setAttribute("aria-label", d.name + " zikrini listeden kaldır");

        var armed = false;
        var armTimer = null;
        del.addEventListener("click", function () {
          if (!armed) {
            armed = true;
            del.textContent = "Emin misin?";
            del.classList.add("armed");
            armTimer = setTimeout(function () {
              armed = false;
              del.textContent = "Sil";
              del.classList.remove("armed");
            }, 2600);
            return;
          }
          clearTimeout(armTimer);
          deleteDhikr(d.id);
        });
        li.appendChild(del);
      } else {
        var badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = "Varsayılan";
        li.appendChild(badge);
      }

      els.manageList.appendChild(li);
    });
  }

  function addDhikr(name, arabic, target) {
    var id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    state.custom.push({ id: id, name: name, arabic: arabic, target: target, custom: true });
    state.counts[id] = 0;
    state.targets[id] = target;
    state.activeId = id;

    save();
    renderChips();
    render();
    renderManageList();
    scrollActiveChip();
    buzz(12);
  }

  function deleteDhikr(id) {
    var index = -1;
    for (var i = 0; i < state.custom.length; i++) {
      if (state.custom[i].id === id) index = i;
    }
    if (index === -1) return;

    state.custom.splice(index, 1);
    delete state.counts[id];
    delete state.targets[id];
    if (state.activeId === id) state.activeId = allDhikrs()[0].id;

    save();
    renderChips();
    render();
    renderManageList();
    setHint(null);
    buzz(16);
  }

  function showFormError(text) {
    els.formError.textContent = text || "";
    els.formError.classList.toggle("on", !!text);
  }

  function openManage() {
    renderManageList();
    showFormError("");
    if (typeof els.dialog.showModal === "function") els.dialog.showModal();
    else els.dialog.setAttribute("open", "");
  }

  function closeManage() {
    if (typeof els.dialog.close === "function") els.dialog.close();
    else els.dialog.removeAttribute("open");
  }

  /* ---------- Ayarlar ---------- */

  var bridge = (typeof window !== "undefined" && window.AndroidBridge) ? window.AndroidBridge : null;

  function applyTheme(id) {
    var key = THEMES[id] ? id : "zumrut";
    document.documentElement.setAttribute("data-theme", key);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEMES[key].color);
    if (bridge && bridge.setThemeColor) {
      try { bridge.setThemeColor(THEMES[key].color); } catch (err) { /* yok say */ }
    }
    updateThemeSelection();
  }

  function applyFont(scale) {
    var value = clampFont(scale);
    document.documentElement.style.setProperty("--fs", String(value));
    document.documentElement.classList.toggle("fs-large", value >= 1.6);
    els.fontValue.textContent = "%" + Math.round(value * 100);
    els.fontDown.disabled = value <= FONT_MIN;
    els.fontUp.disabled = value >= FONT_MAX;
  }

  function changeFont(delta) {
    state.settings.fontScale = clampFont(state.settings.fontScale + delta);
    applyFont(state.settings.fontScale);
    save();
    buzz(8);
  }

  function updateThemeSelection() {
    Array.prototype.forEach.call(els.themeGrid.children, function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.theme === state.settings.theme ? "true" : "false");
    });
  }

  function buildThemeGrid() {
    els.themeGrid.textContent = "";
    THEME_ORDER.forEach(function (id) {
      var theme = THEMES[id];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-option";
      btn.dataset.theme = id;
      btn.setAttribute("aria-pressed", "false");

      var swatch = document.createElement("span");
      swatch.className = "theme-swatch";
      swatch.style.background = theme.swatch;

      var text = document.createElement("span");
      text.className = "theme-text";
      var name = document.createElement("span");
      name.className = "theme-name";
      name.textContent = theme.label;
      var desc = document.createElement("span");
      desc.className = "theme-desc";
      desc.textContent = theme.desc;
      text.appendChild(name);
      text.appendChild(desc);

      var check = document.createElement("span");
      check.className = "theme-check";
      check.textContent = "✓";

      btn.appendChild(swatch);
      btn.appendChild(text);
      btn.appendChild(check);
      btn.addEventListener("click", function () {
        state.settings.theme = id;
        save();
        applyTheme(id);
        buzz(8);
      });
      els.themeGrid.appendChild(btn);
    });
    updateThemeSelection();
  }

  function openSettings() {
    applyTheme(state.settings.theme);
    applyFont(state.settings.fontScale);
    if (typeof els.settingsDialog.showModal === "function") els.settingsDialog.showModal();
    else els.settingsDialog.setAttribute("open", "");
  }

  function closeSettings() {
    if (typeof els.settingsDialog.close === "function") els.settingsDialog.close();
    else els.settingsDialog.removeAttribute("open");
  }

  /* ---------- Esma-i Hüsna ---------- */

  function normalizeText(value) {
    return String(value || "")
      .toLocaleLowerCase("tr-TR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ـ/g, "")
      .trim();
  }

  function renderNames(filter) {
    var needle = normalizeText(filter);
    els.namesList.textContent = "";
    var shown = 0;

    ESMA.forEach(function (item) {
      var hay = normalizeText(item.latin + " " + item.arabic + " " + item.number);
      if (needle && hay.indexOf(needle) === -1) return;
      shown++;

      var key = esmaKey(item);
      var selected = state.activeId === key;

      var row = document.createElement("button");
      row.type = "button";
      row.className = "name-row" + (selected ? " selected" : "");
      row.setAttribute("aria-pressed", selected ? "true" : "false");
      row.setAttribute("aria-label", item.latin + " — " + item.number + ". isim");

      var no = document.createElement("span");
      no.className = "name-no";
      no.textContent = (item.number < 10 ? "0" : "") + item.number;

      var latin = document.createElement("span");
      latin.className = "name-latin";
      latin.textContent = item.latin;

      var arabic = document.createElement("span");
      arabic.className = "name-arabic";
      arabic.lang = "ar";
      arabic.textContent = item.arabic;

      var check = document.createElement("span");
      check.className = "name-check";
      check.textContent = "✓";

      row.appendChild(no);
      row.appendChild(latin);
      row.appendChild(arabic);
      row.appendChild(check);
      row.addEventListener("click", function () { chooseEsma(item); });
      els.namesList.appendChild(row);
    });

    els.namesCount.textContent = needle
      ? shown + " / " + ESMA.length + " isim"
      : ESMA.length + " isim";
    els.nameEmpty.hidden = shown !== 0;
  }

  function chooseEsma(item) {
    var key = esmaKey(item);
    if (audioForId && audioForId !== key) stopAudio();
    disarmReset();
    state.activeId = key;
    state.lastEsma = key;
    if (typeof state.counts[key] !== "number") state.counts[key] = 0;
    if (typeof state.targets[key] !== "number") state.targets[key] = ESMA_TARGET;
    save();
    renderChips();
    render();
    renderNames(els.namesSearch.value || "");
    closeNames();
    scrollActiveChip();
    setHint(item.latin + " seçildi", 2200);
    buzz(12);
  }

  function openNames() {
    renderNames(els.namesSearch.value || "");
    if (typeof els.namesDialog.showModal === "function") els.namesDialog.showModal();
    else els.namesDialog.setAttribute("open", "");
    setTimeout(function () {
      try {
        var selected = els.namesList.querySelector(".name-row.selected");
        if (selected) selected.scrollIntoView({ block: "center" });
      } catch (err) { /* yok say */ }
    }, 60);
  }

  function closeNames() {
    if (typeof els.namesDialog.close === "function") els.namesDialog.close();
    else els.namesDialog.removeAttribute("open");
  }

  /* ---------- Hatırlatma ---------- */

  var REMINDER_KEY = "zikirmatik.reminder";
  var reminder = { enabled: false, hour: 20, minute: 0, permission: true };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function reminderTimeText() {
    return pad2(reminder.hour) + ":" + pad2(reminder.minute);
  }

  function readReminder() {
    var saved = null;
    if (bridge && bridge.getReminder) {
      try { saved = JSON.parse(bridge.getReminder()); } catch (err) { saved = null; }
    }
    if (!saved) {
      try { saved = JSON.parse(localStorage.getItem(REMINDER_KEY) || "null"); } catch (err) { saved = null; }
    }
    if (saved && typeof saved === "object") {
      reminder.enabled = !!saved.enabled;
      reminder.hour = typeof saved.hour === "number" ? saved.hour : 20;
      reminder.minute = typeof saved.minute === "number" ? saved.minute : 0;
      reminder.permission = saved.permission !== false;
    }
  }

  function renderReminder() {
    els.reminderEnabled.checked = reminder.enabled;
    els.reminderTime.value = reminderTimeText();
    els.reminderBtn.classList.toggle("on", reminder.enabled);

    if (!reminder.enabled) {
      els.reminderNote.textContent = "Kapalıyken hatırlatma gönderilmez.";
      els.reminderNote.classList.remove("warn");
    } else if (!reminder.permission) {
      els.reminderNote.textContent = "Bildirim izni verilmedi. Hatırlatmaların görünmesi için izin vermen gerekir.";
      els.reminderNote.classList.add("warn");
    } else {
      els.reminderNote.textContent = "Her gün " + reminderTimeText() + " saatinde hatırlatma gönderilir.";
      els.reminderNote.classList.remove("warn");
    }
  }

  function openReminder() {
    readReminder();
    renderReminder();
    if (typeof els.reminderDialog.showModal === "function") els.reminderDialog.showModal();
    else els.reminderDialog.setAttribute("open", "");
  }

  function closeReminderDialog() {
    if (typeof els.reminderDialog.close === "function") els.reminderDialog.close();
    else els.reminderDialog.removeAttribute("open");
  }

  function saveReminder() {
    var value = els.reminderTime.value || "20:00";
    var parts = value.split(":");
    var hour = parseInt(parts[0], 10);
    var minute = parseInt(parts[1], 10);
    if (!isFinite(hour) || hour < 0 || hour > 23) hour = 20;
    if (!isFinite(minute) || minute < 0 || minute > 59) minute = 0;

    reminder.hour = hour;
    reminder.minute = minute;
    reminder.enabled = !!els.reminderEnabled.checked;

    try { localStorage.setItem(REMINDER_KEY, JSON.stringify(reminder)); } catch (err) { /* yok say */ }

    if (bridge && bridge.setReminder) {
      try { bridge.setReminder(hour, minute, reminder.enabled); } catch (err) { /* yok say */ }
    }

    renderReminder();
    closeReminderDialog();
    buzz(12);

    if (reminder.enabled) {
      setHint("Hatırlatma " + reminderTimeText() + " için ayarlandı", 2200);
      setTimeout(function () {
        readReminder();
        renderReminder();
      }, 900);
    } else {
      setHint("Hatırlatma kapatıldı", 1800);
    }
  }

  /* ---------- Guncelleme ---------- */

  var updateBridge = (typeof window !== "undefined" && window.UpdateBridge) ? window.UpdateBridge : null;
  var updateInfo = null;
  var updateState = "idle"; // idle | downloading | ready
  var updateDismissed = false;

  window.zikirmatikUpdate = {
    onCheck: function (payload) {
      try {
        payload = typeof payload === "string" ? JSON.parse(payload) : payload;
      } catch (err) {
        return;
      }
      if (!payload || !payload.available) return;
      if (updateDismissed && !payload.force) return;
      updateInfo = payload;
      updateState = "idle";
      openUpdateDialog();
    },
    onError: function () {
      updateState = "idle";
      renderUpdateDialog();
    }
  };

  function openUpdateDialog() {
    renderUpdateDialog();
    if (typeof els.updateDialog.showModal === "function") els.updateDialog.showModal();
    else els.updateDialog.setAttribute("open", "");
  }

  function closeUpdateDialog() {
    if (typeof els.updateDialog.close === "function") els.updateDialog.close();
    else els.updateDialog.removeAttribute("open");
    updateDismissed = true;
  }

  function renderUpdateDialog() {
    if (!updateInfo) return;
    var force = !!updateInfo.force;
    var installed = "";
    try {
      installed = updateBridge && updateBridge.getInstalledVersionName
        ? updateBridge.getInstalledVersionName() : "";
    } catch (err) { installed = ""; }

    els.updateLine.textContent = installed
      ? "Kurulu: v" + installed + " • Yeni: v" + updateInfo.versionName
      : "Yeni sürüm: v" + updateInfo.versionName;

    var notes = String(updateInfo.notes || "");
    els.updateNotes.textContent = notes;
    els.updateNotes.hidden = !notes;

    var forceLocked = force && updateState !== "ready";
    els.closeUpdate.hidden = forceLocked;
    els.updateLater.hidden = forceLocked;

    if (updateState === "downloading") {
      els.updateAction.textContent = "İndiriliyor…";
      els.updateAction.disabled = true;
    } else if (updateState === "ready") {
      els.updateAction.textContent = "Yükle";
      els.updateAction.disabled = false;
    } else {
      els.updateAction.textContent = "Güncelle";
      els.updateAction.disabled = false;
    }
  }

  function startUpdate() {
    if (!updateInfo || !updateInfo.apkUrl || !updateBridge) return;
    if (updateBridge.canRequestInstall && !updateBridge.canRequestInstall()) {
      try { updateBridge.openInstallPermissionSettings(); } catch (err) { /* yok say */ }
      return;
    }
    updateState = "downloading";
    renderUpdateDialog();
    try {
      updateBridge.downloadUpdate(updateInfo.apkUrl, updateInfo.versionName);
    } catch (err) {
      updateState = "idle";
      renderUpdateDialog();
    }
  }

  function onUpdateAction() {
    if (updateState === "ready") {
      try { updateBridge.installDownloaded(); } catch (err) { /* yok say */ }
      return;
    }
    if (updateState === "idle") startUpdate();
  }

  function pollDownloadState() {
    if (updateState !== "downloading" || !updateBridge || !updateBridge.isDownloaded) return;
    try {
      if (updateBridge.isDownloaded()) {
        updateState = "ready";
        renderUpdateDialog();
      }
    } catch (err) { /* yok say */ }
  }

  function checkUpdateOnStartup() {
    if (!updateBridge || !updateBridge.checkForUpdate) return;
    var url = "";
    try { url = updateBridge.getConfigUrl() || ""; } catch (err) { url = ""; }
    if (!url) return;
    try { updateBridge.checkForUpdate(); } catch (err) { /* yok say */ }
  }

  /* ---------- Namaz vakitleri ---------- */

  var CITIES = [
"Adana","Adıyaman","Afyonkarahisar","Ağrı","Amasya","Ankara","Antalya","Artvin","Aydın",
"Balıkesir","Bilecik","Bingöl","Bitlis","Bolu","Burdur","Bursa","Çanakkale","Çankırı",
"Çorum","Denizli","Diyarbakır","Edirne","Elazığ","Erzincan","Erzurum","Eskişehir",
"Gaziantep","Giresun","Gümüşhane","Hakkari","Hatay","Isparta","Mersin","İstanbul",
"İzmir","Kars","Kastamonu","Kayseri","Kırklareli","Kırşehir","Kocaeli","Konya","Kütahya",
"Malatya","Manisa","Kahramanmaraş","Mardin","Muğla","Muş","Nevşehir","Niğde","Ordu",
"Rize","Sakarya","Samsun","Siirt","Sinop","Sivas","Tekirdağ","Tokat","Trabzon","Tunceli",
"Şanlıurfa","Uşak","Van","Yozgat","Zonguldak","Aksaray","Bayburt","Karaman","Kırıkkale",
"Batman","Şırnak","Bartın","Ardahan","Iğdır","Yalova","Karabük","Kilis","Osmaniye","Düzce"
  ];

  var PRAYER_NAMES = ["İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"];
  var PRAYER_STORAGE = "zikirmatik.prayers";
  var PRAYER_SETTINGS_KEY = "zikirmatik.prayer.settings";
  var PRAYER_TONES = [
    { id: "asset:tesbih.wav", label: "Tesbih (yumuşak)" },
    { id: "asset:ezan.wav", label: "Ezan nağmesi" },
    { id: "asset:hatira.wav", label: "Hatıra (ding-dong)" },
    { id: "asset:mizan.wav", label: "Mizan (müzikli)" },
    { id: "asset:sakin.wav", label: "Sakin (derin)" }
  ];

  var prayerBridge = (typeof window !== "undefined" && window.PrayerBridge) ? window.PrayerBridge : null;
  var prayerState = {
    city: "İstanbul",
    preMinutes: 15,
    onEnter: true,
    preEnabled: false,
    ongoing: false,
    sound: "",
    soundTitle: "Varsayılan"
  };
  var prayerTimes = null; // {date, times: {"İmsak":"05:12",...}}
  var prayerPageOpen = false;
  var prayerRemainTimer = null;

  /* ---------- Esma marquee ---------- */

  var esmaAutoTimer = null;

  function todayKey() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mm + "-" + dd;
  }

  function loadPrayerState() {
    try {
      var saved = JSON.parse(localStorage.getItem(PRAYER_SETTINGS_KEY) || "null");
      if (saved && typeof saved === "object") {
        prayerState.city = saved.city || prayerState.city;
        prayerState.preMinutes = saved.preMinutes || 15;
        prayerState.onEnter = saved.onEnter !== false;
        prayerState.preEnabled = !!saved.preEnabled;
        prayerState.ongoing = !!saved.ongoing;
        prayerState.sound = saved.sound || "";
        prayerState.soundTitle = saved.soundTitle || "Varsayılan";
      }
    } catch (err) { /* yok say */ }
    try {
      var cached = JSON.parse(localStorage.getItem(PRAYER_STORAGE) || "null");
      if (cached && cached.times) prayerTimes = cached;
    } catch (err) { /* yok say */ }
    if (prayerBridge && prayerBridge.saveSettings) {
      try {
        prayerBridge.saveSettings(prayerState.city, prayerState.preMinutes, prayerState.onEnter,
            prayerState.preEnabled, prayerState.ongoing);
        prayerBridge.saveSound(prayerState.sound, prayerState.soundTitle);
      } catch (err) { /* yok say */ }
    }
  }

  function savePrayerState() {
    try { localStorage.setItem(PRAYER_SETTINGS_KEY, JSON.stringify(prayerState)); } catch (err) { /* yok say */ }
  }

  function buildPrayerCitySelect() {
    els.prayerCitySelect.textContent = "";
    CITIES.forEach(function (city) {
      var opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      els.prayerCitySelect.appendChild(opt);
    });
    els.prayerCitySelect.value = prayerState.city;
  }

  window.zikirmatikPrayer = {
    onTimes: function (payload) {
      try {
        payload = typeof payload === "string" ? JSON.parse(payload) : payload;
      } catch (err) { payload = null; }
      if (!payload || !payload.ok || !payload.times) {
        window.zikirmatikPrayer.onError();
        return;
      }
      prayerTimes = { date: todayKey(), times: payload.times };
      try { localStorage.setItem(PRAYER_STORAGE, JSON.stringify(prayerTimes)); } catch (err) { /* yok say */ }
      els.prayerNote.textContent = "Vakitler Diyanet usulüyle gösterilir.";
      pushPrayerTimes();
      renderPrayerPage();
      setHint("Namaz vakitleri güncellendi", 1800);
    },
    onError: function () {
      renderPrayerPage();
      els.prayerNote.textContent = "Vakitler alınamadı — bağlantını kontrol et";
      setHint("Vakitler alınamadı", 2600);
    }
  };

  function fetchPrayerTimes() {
    els.prayerNote.textContent = "Vakitler yükleniyor…";
    if (!prayerBridge || !prayerBridge.fetchTimes) {
      window.zikirmatikPrayer.onError();
      return;
    }
    try {
      prayerBridge.fetchTimes(prayerState.city);
    } catch (err) {
      window.zikirmatikPrayer.onError();
    }
  }

  function cleanTime(value) {
    var str = String(value || "");
    var match = str.match(/^(\d{1,2})[:.](\d{2})/);
    if (!match) return "--:--";
    return (match[1].length < 2 ? "0" + match[1] : match[1]) + ":" + match[2];
  }

  function pushPrayerTimes() {
    if (!prayerBridge || !prayerBridge.updatePrayerTimes || !prayerTimes) return;
    try {
      var payload = { date: prayerTimes.date };
      PRAYER_NAMES.forEach(function (name) { payload[name] = prayerTimes.times[name]; });
      prayerBridge.updatePrayerTimes(JSON.stringify(payload));
    } catch (err) { /* yok say */ }
  }

  function prayerMinutes() {
    return PRAYER_NAMES.map(function (name) {
      var t = prayerTimes && prayerTimes.times ? prayerTimes.times[name] : "--:--";
      var parts = String(t).split(":");
      var h = parseInt(parts[0], 10);
      var m = parseInt(parts[1], 10);
      return (isFinite(h) ? h : 0) * 60 + (isFinite(m) ? m : 0);
    });
  }

  function renderPrayerPage() {
    if (!prayerPageOpen) return;
    els.prayerCityName.textContent = prayerState.city;
    var now = new Date();
    els.prayerDate.textContent = now.toLocaleDateString("tr-TR", {
      day: "numeric", month: "long", year: "numeric"
    }) + " • " + now.toLocaleDateString("tr-TR", { weekday: "long" });

    var mins = prayerMinutes();
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    var activeIdx = currentPrayerIndex(mins, nowMinutes);
    var nextIdx = nextPrayerIndex(mins, nowMinutes);

    els.prayerList.textContent = "";
    PRAYER_NAMES.forEach(function (name, i) {
      var nameSpan = document.createElement("span");
      nameSpan.className = "p-name";
      nameSpan.textContent = name;
      var timeSpan = document.createElement("span");
      timeSpan.className = "p-time";
      timeSpan.textContent = prayerTimes ? prayerTimes.times[name] : "--:--";
      var li = document.createElement("li");
      li.appendChild(nameSpan);
      li.appendChild(timeSpan);
      if (mins[i] <= nowMinutes) li.classList.add("past");
      if (i === activeIdx) li.classList.add("active");
      if (i === nextIdx) li.classList.add("next");
      els.prayerList.appendChild(li);
    });

    els.nextPrayerName.textContent = PRAYER_NAMES[nextIdx];
    els.nextPrayerTime.textContent = prayerTimes ? prayerTimes.times[PRAYER_NAMES[nextIdx]] : "--:--";

    if (prayerRemainTimer) clearInterval(prayerRemainTimer);
    prayerRemainTimer = setInterval(function () {
      if (!prayerPageOpen) { clearInterval(prayerRemainTimer); return; }
      var d = new Date();
      var nowM = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
      var m = prayerMinutes();
      var idx = nextPrayerIndex(m, nowM);
      var remain = m[idx] - nowM;
      if (remain < 0) remain += 24 * 60;
      var rh = Math.floor(remain / 60);
      var rm = Math.floor(remain % 60);
      els.nextPrayerRemain.textContent = "Kalan süre: " +
        (rh > 0 ? rh + " saat " : "") + rm + " dk";
    }, 1000);
  }

  function currentPrayerIndex(mins, nowMinutes) {
    var cur = -1;
    for (var i = 0; i < mins.length; i++) if (mins[i] <= nowMinutes) cur = i;
    return cur;
  }

  function nextPrayerIndex(mins, nowMinutes) {
    for (var i = 0; i < mins.length; i++) if (mins[i] > nowMinutes) return i;
    return 0;
  }

  function openPrayerPage() {
    prayerPageOpen = true;
    els.appRoot.hidden = true;
    els.prayerPage.hidden = false;
    document.body.dataset.page = "prayer";
    renderPrayerPage();
    startEsmaAuto();
    showEsma("next");
    if (!prayerTimes || prayerTimes.date !== todayKey()) {
      els.prayerNote.textContent = "Vakitler yükleniyor…";
      fetchPrayerTimes();
    } else {
      pushPrayerTimes();
    }
  }

  function closePrayerPage() {
    prayerPageOpen = false;
    stopEsmaAuto();
    els.prayerPage.hidden = true;
    els.appRoot.hidden = false;
    delete document.body.dataset.page;
    if (prayerRemainTimer) { clearInterval(prayerRemainTimer); prayerRemainTimer = null; }
  }

  /* ---------- Esma marquee ---------- */

  var esmaIndex = 0;

  function showEsma(direction) {
    if (!ESMA.length) return;
    var isNext = direction === "next";
    var card = els.esmaCard;
    card.classList.remove("pre-right", "pre-left", "out-left", "out-right");
    void card.offsetWidth;
    card.classList.add(isNext ? "out-left" : "out-right");
    setTimeout(function () {
      esmaIndex = (esmaIndex + (isNext ? 1 : -1) + ESMA.length) % ESMA.length;
      var item = ESMA[esmaIndex];
      els.esmaArabic.textContent = item.arabic;
      els.esmaLatin.textContent = item.latin;
      els.esmaMeaning.textContent = item.meaning || item.latin;
      card.classList.remove("out-left", "out-right");
      void card.offsetWidth;
      card.classList.add(isNext ? "pre-right" : "pre-left");
      void card.offsetWidth;
      card.classList.remove("pre-right", "pre-left");
    }, 220);
  }

  function bindEsmaSwipe() {
    var stage = els.esmaCard;
    var startX = null;
    stage.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length === 1) startX = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (startX == null) return;
      var endX = e.changedTouches ? e.changedTouches[0].clientX : startX;
      var delta = endX - startX;
      if (Math.abs(delta) > 40) {
        if (delta < 0) { showEsma("next"); } else { showEsma("prev"); }
        startEsmaAuto();
      }
      startX = null;
    }, { passive: true });
    stage.addEventListener("mousedown", function (e) { startX = e.clientX; });
    stage.addEventListener("mouseup", function (e) {
      if (startX == null) return;
      var delta = e.clientX - startX;
      if (Math.abs(delta) > 40) {
        if (delta < 0) { showEsma("next"); } else { showEsma("prev"); }
        startEsmaAuto();
      }
      startX = null;
    });
  }

  function startEsmaAuto() {
    stopEsmaAuto();
    esmaAutoTimer = setInterval(function () { showEsma("next"); }, 15000);
  }

  function stopEsmaAuto() {
    if (esmaAutoTimer) { clearInterval(esmaAutoTimer); esmaAutoTimer = null; }
  }

  window.zikirmatikPrayerSettings = {
    onSoundPicked: function (uri, title) {
      prayerState.sound = uri || "";
      prayerState.soundTitle = title || "Varsayılan";
      savePrayerState();
      renderSoundList();
      setHint("Bildirim sesi: " + prayerState.soundTitle, 2200);
    }
  };

  function renderSoundList() {
    if (!els.soundList) return;
    els.soundList.textContent = "";
    var options = [{ id: "", label: "Varsayılan bildirim sesi" }].concat(PRAYER_TONES);
    if (prayerState.sound && prayerState.sound.indexOf("content:") === 0) {
      options.push({ id: prayerState.sound, label: "Telefon müziği: " + prayerState.soundTitle });
    }
    options.forEach(function (opt) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sound-option" + (prayerState.sound === opt.id ? " on" : "");
      btn.textContent = opt.label;
      btn.addEventListener("click", function () {
        prayerState.sound = opt.id;
        prayerState.soundTitle = opt.label;
        savePrayerState();
        renderSoundList();
        buzz(8);
      });
      li.appendChild(btn);
      els.soundList.appendChild(li);
    });
  }

  function openPrayerSettings() {
    try { console.log("OPEN-PRAYER-SETTINGS"); } catch (e) {}
    buildPrayerCitySelect();
    els.prayerCitySelect.value = prayerState.city;
    els.prayerOnEnter.checked = prayerState.onEnter;
    els.prayerPreEnabled.checked = prayerState.preEnabled;
    els.prayerPreMinutes.value = String(prayerState.preMinutes);
    els.prayerOngoing.checked = prayerState.ongoing;
    var preField = document.getElementById("prayerPreField");
    if (preField) preField.style.opacity = els.prayerPreEnabled.checked ? "1" : ".45";
    renderSoundList();
    if (typeof els.prayerSettingsDialog.showModal === "function") els.prayerSettingsDialog.showModal();
    else els.prayerSettingsDialog.setAttribute("open", "");
    try { console.log("OPEN-PRAYER-SETTINGS-DONE"); } catch (e) {}
  }

  function savePrayerSettings() {
    prayerState.city = els.prayerCitySelect.value || prayerState.city;
    prayerState.preMinutes = parseInt(els.prayerPreMinutes.value, 10) || 15;
    prayerState.onEnter = !!els.prayerOnEnter.checked;
    prayerState.preEnabled = !!els.prayerPreEnabled.checked;
    prayerState.ongoing = !!els.prayerOngoing.checked;
    savePrayerState();

    if (prayerBridge) {
      try {
        prayerBridge.saveSettings(prayerState.city, prayerState.preMinutes,
            prayerState.onEnter, prayerState.preEnabled, prayerState.ongoing);
        prayerBridge.saveSound(prayerState.sound, prayerState.soundTitle);
      } catch (err) { /* yok say */ }
    }
    els.prayerCityName.textContent = prayerState.city;
    fetchPrayerTimes();
    if (typeof els.prayerSettingsDialog.close === "function") els.prayerSettingsDialog.close();
    else els.prayerSettingsDialog.removeAttribute("open");
    setHint("Vakit ayarları kaydedildi", 1800);
  }

  /* ---------- Android geri tusu ---------- */

  window.zikirmatikHandleBack = function () {
    if (prayerPageOpen) { closePrayerPage(); return "1"; }
    var open = document.querySelector("dialog[open]");
    if (!open) return "0";
    if (open === els.namesDialog) closeNames();
    else if (open === els.settingsDialog) closeSettings();
    else if (open === els.reminderDialog) closeReminderDialog();
    else if (open === els.prayerSettingsDialog) {
      if (typeof els.prayerSettingsDialog.close === "function") els.prayerSettingsDialog.close();
      else els.prayerSettingsDialog.removeAttribute("open");
    }
    else if (open === els.updateDialog) {
      if (updateInfo && updateInfo.force && updateState !== "ready") return "1";
      closeUpdateDialog();
    }
    else if (open === els.dialog) closeManage();
    else open.close();
    return "1";
  };

  /* ---------- Bind ---------- */

  buildTargetChips();
  buildThemeGrid();
  renderChips();
  render();
  renderNames("");
  applyTheme(state.settings.theme);
  applyFont(state.settings.fontScale);

  els.pad.addEventListener("click", tap);
  els.sound.addEventListener("click", playCurrentAudio);
  els.undo.addEventListener("click", undo);
  els.reset.addEventListener("click", onReset);
  els.manageBtn.addEventListener("click", openManage);
  els.closeManage.addEventListener("click", closeManage);
  els.resetAllBtn.addEventListener("click", onResetAll);
  els.reminderBtn.addEventListener("click", openReminder);
  els.closeReminder.addEventListener("click", closeReminderDialog);
  els.saveReminder.addEventListener("click", saveReminder);
  els.settingsBtn.addEventListener("click", openSettings);
  els.closeSettings.addEventListener("click", closeSettings);
  els.fontDown.addEventListener("click", function () { changeFont(-FONT_STEP); });
  els.fontUp.addEventListener("click", function () { changeFont(FONT_STEP); });
  els.closeNames.addEventListener("click", closeNames);
  els.namesSearch.addEventListener("input", function () {
    renderNames(els.namesSearch.value || "");
  });
  els.mosqueBtn.addEventListener("click", openPrayerPage);
  els.prayerBack.addEventListener("click", closePrayerPage);
  els.prayerSettingsBtn.addEventListener("click", openPrayerSettings);
  els.prayerFooterSettings.addEventListener("click", openPrayerSettings);
  els.closePrayerSettings.addEventListener("click", function () {
    if (typeof els.prayerSettingsDialog.close === "function") els.prayerSettingsDialog.close();
    else els.prayerSettingsDialog.removeAttribute("open");
  });
  els.prayerSave.addEventListener("click", savePrayerSettings);
  els.pickRingtoneBtn.addEventListener("click", function () {
    if (prayerBridge && prayerBridge.pickRingtone) {
      try { prayerBridge.pickRingtone(); } catch (err) { /* yok say */ }
    }
  });
  els.prayerTestBtn.addEventListener("click", function () {
    if (prayerBridge && prayerBridge.showTestNotification) {
      try {
        prayerBridge.showTestNotification(false);
        setHint("Test bildirimi gönderildi", 2000);
      } catch (err) { /* yok say */ }
    }
  });
  bindEsmaSwipe();
  els.closeUpdate.addEventListener("click", closeUpdateDialog);
  els.updateAction.addEventListener("click", onUpdateAction);
  els.updateLater.addEventListener("click", closeUpdateDialog);
  els.updateDialog.addEventListener("click", function (e) {
    if (e.target === els.updateDialog) {
      if (!(updateInfo && updateInfo.force && updateState !== "ready")) closeUpdateDialog();
    }
  });
  els.updateDialog.addEventListener("cancel", function (e) {
    if (updateInfo && updateInfo.force && updateState !== "ready") e.preventDefault();
  });

  els.dialog.addEventListener("click", function (e) {
    if (e.target === els.dialog) closeManage();
  });
  els.reminderDialog.addEventListener("click", function (e) {
    if (e.target === els.reminderDialog) closeReminderDialog();
  });
  els.settingsDialog.addEventListener("click", function (e) {
    if (e.target === els.settingsDialog) closeSettings();
  });
  els.namesDialog.addEventListener("click", function (e) {
    if (e.target === els.namesDialog) closeNames();
  });

  els.addForm.addEventListener("submit", function (e) {
    e.preventDefault();

    var name = els.newName.value.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!name) {
      showFormError("Zikir adı boş olamaz.");
      els.newName.focus();
      return;
    }

    var raw = els.newTarget.value.trim();
    var target = raw === "" ? 33 : Number(raw);
    if (!isFinite(target) || target < 0 || target > 99999) {
      showFormError("Hedef 0 ile 99999 arasında olmalı (0 = serbest).");
      els.newTarget.focus();
      return;
    }

    var arabic = els.newArabic.value.trim().slice(0, 120);
    addDhikr(name, arabic, Math.round(target));

    els.addForm.reset();
    els.newTarget.value = "33";
    showFormError("");
    els.newName.focus();
  });

  document.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.code !== "Space" && e.key !== "Enter") return;
    var active = document.activeElement;
    if (active && (active.tagName === "BUTTON" || active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
    e.preventDefault();
    tap();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (audioPlaying) stopAudio();
    } else {
      readReminder();
      renderReminder();
      pollDownloadState();
    }
  });

  readReminder();
  renderReminder();
  loadPrayerState();
  checkUpdateOnStartup();
})();
