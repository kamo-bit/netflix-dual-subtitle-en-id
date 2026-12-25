// Bagian yang berjalan di halaman Netflix:
// membaca subtitle Inggris, lalu menampilkan terjemahan, petunjuk ungkapan,
// dan panel kosakata di atas video.
//
// Semua teks dimasukkan sebagai teks biasa (textContent), tidak pernah innerHTML.

(function () {
  // Kalau Netflix mengganti nama elemennya, cukup ubah bagian ini.
  const SELECTORS = {
    players: [".watch-video", '[data-uia="player"]'],
    subtitleArea: ".player-timedtext",
    subtitleText: ".player-timedtext-text-container",
    // Bagian pemutar berisi video dan kontrol. Menu Netflix ada di luarnya.
    playerView: ".watch-video--player-view",
    timeline: '[data-uia="timeline"]',
    buttons: 'button, [role="slider"]',
  };
  const UPDATE_DELAY = 60; // ms, menunggu Netflix selesai mengganti teks
  const CHECK_EVERY = 1000; // ms, pengaman bila Netflix mengganti pemutarnya
  const MAX_CHIPS = 3;
  const BASE_HEIGHT = 720; // px, di atas tinggi ini huruf ikut membesar
  const TYPE_NAME = { pv: "phrasal verb", idiom: "idiom" };

  const { findExpressions, chipText } = globalThis.NDS_EXPRESSIONS;
  const html = document.documentElement;

  let settings = globalThis.NDS_SETTINGS.clean({});
  let player = null;
  let line = { display: "", text: "", translation: "", expressions: [] };
  let sequence = 0; // naik setiap baris baru, supaya hasil yang telat bisa dibuang
  let lastLineAt = 0;
  let noticeClosed = null; // pesan yang sudah ditutup pengguna
  let panel = null;
  let pausedByUs = false;
  let engineStarted = false; // mesin baru disiapkan saat pemutar pertama kali terbuka

  // ---------- Membuat elemen ----------

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  const root = element("div", "nds-root");
  const box = element("div", "nds-box");
  const english = element("div", "nds-english");
  const indonesian = element("div", "nds-indonesian");
  const chips = element("div", "nds-chips");
  const notice = element("div", "nds-notice");
  notice.setAttribute("role", "status");
  english.lang = "en";
  indonesian.lang = "id";
  box.append(english, indonesian, chips);
  root.append(box, notice);

  // Klik dan tombol keyboard di dalam overlay tidak diteruskan ke Netflix.
  // Tanpa ini, mengklik kata juga memutar atau menghentikan video.
  for (const type of [
    "click", "dblclick", "mousedown", "mouseup", "pointerdown", "pointerup",
    "touchstart", "touchend", "keydown", "keyup", "keypress",
  ]) {
    root.addEventListener(type, (event) => {
      if (type === "mousedown") event.preventDefault(); // fokus tetap di pemutar
      if (type === "keydown" && event.key === "Escape") closePanel();
      event.stopPropagation();
    });
  }

  // ---------- Mencari pemutar dan membaca subtitle ----------

  function findPlayer() {
    for (const selector of SELECTORS.players) {
      const found = document.querySelector(selector);
      if (found && found.querySelector("video")) return found;
    }
    // Nama elemen berubah? Pakai induk area subtitle selama masih di halaman tonton.
    if (!/\/watch\//.test(location.pathname)) return null;
    const area = document.querySelector(SELECTORS.subtitleArea);
    return area ? area.parentElement : null;
  }

  const findVideo = () => (player && player.querySelector("video")) || document.querySelector("video");

  // textContent biasa menyambung "word<br>word" menjadi "wordword".
  function readNode(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.data;
    if (node.nodeName === "BR") return "\n";
    return Array.from(node.childNodes, readNode).join("");
  }

  function subtitleElements() {
    const texts = Array.from(document.querySelectorAll(SELECTORS.subtitleText));
    if (texts.length) return texts;
    return Array.from(document.querySelectorAll(SELECTORS.subtitleArea));
  }

  function cleanText(text) {
    return text
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, "")
      .replace(/[^\S\n]+/g, " ")
      .split("\n")
      .map((part) => part.trim())
      .filter(Boolean)
      .join("\n");
  }

  function readSubtitle() {
    const parts = subtitleElements()
      .map((node) => ({ text: cleanText(readNode(node)), top: node.getBoundingClientRect().top }))
      .filter((part) => part.text)
      .sort((a, b) => a.top - b.top)
      .map((part) => part.text);
    return [...new Set(parts)].join("\n");
  }

  // ---------- Mengikuti perubahan ----------

  let timer = null;
  function scheduleUpdate() {
    if (timer === null) timer = setTimeout(update, UPDATE_DELAY);
  }

  function update() {
    timer = null;
    if (!root.isConnected) return;
    const display = readSubtitle();
    if (display === line.display) return layout(); // mungkin kontrol Netflix muncul atau hilang

    sequence++;
    line = {
      display,
      text: display.replace(/\n/g, " "), // panjangnya sama, jadi posisi kata tetap cocok
      translation: "",
      expressions: display ? findExpressions(display) : [],
    };
    if (display) lastLineAt = Date.now();
    renderLine();
    translateLine();
  }

  async function translateLine() {
    const mine = sequence;
    const text = line.text.replace(/[♪♫#*]+/g, " ").replace(/\s+/g, " ").trim();
    if (!/[a-z]/i.test(text)) return;
    const translation = await engine.translateLine(text);
    if (mine !== sequence || !translation) return; // barisnya sudah lewat
    line.translation = translation;
    showTranslation();
    if (panel && panel.sequence === mine) panel.showTranslation(translation);
    layout();
  }

  const engine = globalThis.NDS_TRANSLATOR.createEngine({
    askOnline: (text) => chrome.runtime.sendMessage({ type: "nds-translate-online", text }),
    onChange() {
      renderNotice();
      if (engine.getState().status === "ready" && line.text && !line.translation) translateLine();
    },
  });

  // ---------- Menampilkan baris ----------

  // Memecah kalimat menjadi kata yang bisa diklik. Kata milik ungkapan diberi warna.
  function renderEnglish() {
    english.replaceChildren();
    const marks = line.expressions
      .flatMap((item) => item.ranges.map((range) => ({ ...range, item })))
      .sort((a, b) => a.start - b.start);
    const pieces = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

    const addWords = (from, to) => {
      const text = line.display.slice(from, to);
      let position = 0;
      for (const match of text.matchAll(pieces)) {
        english.append(text.slice(position, match.index));
        english.append(button("nds-word", match[0], () => openWord(match[0])));
        position = match.index + match[0].length;
      }
      english.append(text.slice(position));
    };

    let position = 0;
    for (const { start, end, item } of marks) {
      addWords(position, start);
      english.append(
        button(`nds-word nds-${item.type}`, line.display.slice(start, end), () => openExpression(item))
      );
      position = end;
    }
    addWords(position, line.display.length);
  }

  // "Oke." yang diterjemahkan menjadi "Oke." tidak perlu ditampilkan dua kali.
  function showTranslation() {
    const letters = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const same = letters(line.translation) === letters(line.text);
    indonesian.textContent = same ? "" : line.translation;
  }

  function renderLine() {
    box.classList.toggle("nds-empty", !line.display);
    showTranslation();
    chips.replaceChildren();
    english.replaceChildren();
    if (line.display) {
      if (settings.studyMode) renderEnglish();
      if (settings.showExpressions) {
        chips.append(
          ...line.expressions
            .slice(0, MAX_CHIPS)
            .map((item) => button(`nds-chip nds-${item.type}`, chipText(item), () => openExpression(item)))
        );
      }
    }
    renderNotice();
    layout();
  }

  // ---------- Letak di layar ----------

  function subtitleRect() {
    const rects = subtitleElements()
      .map((node) => node.getBoundingClientRect())
      .filter((rect) => rect.width && rect.height);
    if (!rects.length) return null;
    return { top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) };
  }

  // Ruang yang dipakai garis waktu Netflix di bawah layar. Diingat walau kontrolnya
  // sedang tersembunyi. Kalau tidak, petunjuk bergeser tepat saat hendak diklik,
  // dan kliknya mengenai garis waktu.
  let timelineSpace = 0;

  // Batas paling bawah untuk kotak kita.
  function lowestPoint(height) {
    let lowest = height * 0.96;
    if (!player) return lowest;
    const own = box.getBoundingClientRect();
    const visibleRect = (node) => {
      const rect = node.getBoundingClientRect();
      if (root.contains(node) || !rect.width || !rect.height || rect.top < height * 0.7) return null;
      return node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? rect : null;
    };

    const timeline = player.querySelector(SELECTORS.timeline);
    const timelineRect = timeline && visibleRect(timeline);
    if (timelineRect) timelineSpace = height - timelineRect.top;
    if (timelineSpace) lowest = Math.min(lowest, height - timelineSpace - 12);

    // Tombol lain yang kebetulan berada tepat di bawah kotak, misalnya "Skip Intro".
    for (const node of player.querySelectorAll(SELECTORS.buttons)) {
      const rect = visibleRect(node);
      if (rect && rect.right > own.left && rect.left < own.right) lowest = Math.min(lowest, rect.top - 12);
    }
    return lowest;
  }

  let lift = 0; // seberapa jauh subtitle asli digeser ke atas (px)

  function layout() {
    if (!root.isConnected || !line.display) return;
    const height = root.clientHeight;
    // Subtitle Netflix membesar mengikuti layar, jadi huruf kita juga.
    const scale = Math.max(1, height / BASE_HEIGHT);
    const fontSize = Math.round(settings.fontSize * scale);
    root.style.setProperty("--nds-scale", scale.toFixed(2));
    root.style.setProperty("--nds-size", `${fontSize}px`);
    const floor = lowestPoint(height);

    // Tinggi dihitung minimal satu baris terjemahan dan satu baris petunjuk,
    // supaya subtitle tidak naik turun saat terjemahannya datang.
    const reserve = fontSize * (settings.showExpressions ? 2.7 : 1.4);
    const boxHeight = box.offsetHeight;

    let top;
    let nextLift = 0;
    const original = settings.studyMode ? null : subtitleRect();
    if (!original) {
      top = Math.min(height * 0.92, floor) - boxHeight;
    } else {
      const originalTop = original.top + lift;
      const originalBottom = original.bottom + lift;
      top = originalTop - boxHeight - 8;
      if (settings.position === "below" || top < 0) {
        top = Math.min(originalBottom + 6, floor - Math.max(boxHeight, reserve));
        // Subtitle asli boleh naik selama masih di dalam layar.
        nextLift = Math.max(0, Math.min(originalTop, originalBottom + 6 - top));
      }
    }
    box.style.top = `${Math.max(0, Math.round(top))}px`;
    nextLift = Math.round(nextLift);
    if (nextLift !== lift) {
      lift = nextLift;
      html.style.setProperty("--nds-lift", `${-lift}px`);
    }
  }

  let layoutTimer = null;
  function scheduleLayout() {
    if (layoutTimer === null) {
      layoutTimer = setTimeout(() => {
        layoutTimer = null;
        layout();
      }, 120);
    }
  }

  // ---------- Pesan di bagian atas layar ----------

  function currentNotice() {
    const { status, progress, activationFailed, onlineAllowed, onlineProblem } = engine.getState();
    const close = (key, text = "Tutup") => ({ text, run: () => { noticeClosed = key; renderNotice(); } });

    if (status === "downloading") {
      const percent = Math.floor(progress * 100);
      return {
        key: "downloading",
        text: percent >= 100 ? "Menyiapkan terjemahan…" : `Mengunduh paket bahasa… ${percent}%`,
        actions: [],
      };
    }
    if (status === "needs-click") {
      const online = onlineAllowed && !onlineProblem ? " Sementara ini teks subtitle dikirim ke layanan online MyMemory." : "";
      return {
        key: "needs-click",
        text: activationFailed
          ? "Paket bahasa gagal diunduh. Periksa internet dan sisa ruang penyimpanan, lalu coba lagi."
          : `Aktifkan terjemahan di komputer ini. Chrome mengunduh paket bahasa satu kali saja.${online}`,
        actions: [
          { text: activationFailed ? "Coba lagi" : "Aktifkan terjemahan", primary: true, run: () => engine.activate() },
          close("needs-click", "Nanti"),
        ],
      };
    }
    if (status === "unavailable" && !onlineAllowed) {
      return {
        key: "unavailable",
        text: "Chrome ini belum bisa menerjemahkan sendiri. Perbarui Chrome, atau nyalakan terjemahan online lewat ikon ekstensi.",
        actions: [close("unavailable")],
      };
    }
    if (status === "unavailable" && onlineProblem === "quota") {
      return {
        key: "quota",
        text: "Jatah terjemahan online hari ini sudah habis. Isi email lewat ikon ekstensi untuk jatah yang lebih besar.",
        actions: [close("quota")],
      };
    }
    if (status === "unavailable" && onlineProblem === "network") {
      return {
        key: "network",
        text: "Layanan terjemahan online tidak bisa dihubungi. Periksa internet kamu.",
        actions: [close("network")],
      };
    }
    return null;
  }

  let shownNotice = "";
  function renderNotice() {
    // Pesan baru muncul setelah ada subtitle, jadi tidak mengganggu film tanpa subtitle.
    const current = lastLineAt ? currentNotice() : null;
    const visible = current && current.key !== noticeClosed ? current : null;
    const signature = visible ? visible.text : "";
    if (signature === shownNotice) return;
    shownNotice = signature;
    notice.replaceChildren();
    if (!visible) return;
    notice.append(element("span", "", visible.text));
    for (const { text, primary, run } of visible.actions) {
      notice.append(button(`nds-button${primary ? " nds-primary" : ""}`, text, run));
    }
  }

  // ---------- Panel kosakata ----------

  function pauseVideo() {
    const video = findVideo();
    if (video && !video.paused) {
      video.pause();
      pausedByUs = true;
    }
  }

  function closePanel() {
    if (!panel) return;
    panel.node.remove();
    panel = null;
    if (pausedByUs) {
      pausedByUs = false;
      const video = findVideo();
      // Browser boleh menolak memutar ulang; pengguna tinggal menekan play.
      if (video) Promise.resolve(video.play()).catch(() => {});
    }
  }

  function openPanel({ word, type, meaning, others = [], form }) {
    pauseVideo();
    if (panel) panel.node.remove();

    const node = element("section", "nds-panel");
    node.setAttribute("aria-label", "Arti kata");
    const title = element("div", "nds-panel-word", word);
    title.lang = "en";
    const meaningNode = element("div", "nds-panel-meaning", meaning || "Mencari arti…");
    const sentence = element("div", "nds-panel-sentence", line.text);
    sentence.lang = "en";
    const translation = element("div", "nds-panel-translation", line.translation);

    node.append(title);
    if (type) {
      const label = form && form.toLowerCase() !== word.toLowerCase() ? ` · tertulis "${form}"` : "";
      node.append(element("div", `nds-panel-type nds-${type}`, TYPE_NAME[type] + label));
    }
    node.append(meaningNode);
    if (others.length) node.append(element("div", "nds-panel-note", `Arti lain: ${others.join("; ")}`));
    node.append(sentence, translation);
    node.append(
      element(
        "div",
        "nds-panel-note",
        type
          ? "Dikenali otomatis, jadi bisa meleset. Cocokkan dengan kalimatnya."
          : "Arti kata lepas bisa berbeda dari artinya di kalimat ini."
      )
    );

    const item = { word, meaning: [meaning, ...others].filter(Boolean).join("; "), sentence: line.text, translation: line.translation };
    const saveButton = button("nds-button nds-primary", "Simpan", async () => {
      saveButton.disabled = true;
      try {
        const added = await globalThis.NDS_VOCABULARY.add(item);
        saveButton.textContent = added ? "Tersimpan" : "Sudah tersimpan";
      } catch {
        saveButton.disabled = false;
        saveButton.textContent = "Gagal, coba lagi";
      }
    });
    saveButton.disabled = !meaning;
    const actions = element("div", "nds-panel-actions");
    actions.append(saveButton, button("nds-button", "Tutup", closePanel));
    node.append(actions);
    root.append(node);

    panel = {
      node,
      sequence,
      showTranslation(text) {
        item.translation = text;
        translation.textContent = text;
      },
      showMeaning(text) {
        meaningNode.textContent = text || "Artinya belum bisa diambil. Aktifkan terjemahan dulu.";
        item.meaning = text || "";
        saveButton.disabled = !text;
      },
    };
    return panel;
  }

  const openExpression = (item) =>
    openPanel({
      word: item.base,
      type: item.type,
      meaning: item.meaning,
      others: item.meanings.filter((meaning) => meaning !== item.meaning),
      form: item.text.replace(/\n/g, " "),
    });

  async function openWord(word) {
    const mine = openPanel({ word });
    const meaning = await engine.translate(word);
    if (panel === mine) mine.showMeaning(meaning);
  }

  // ---------- Memasang dan melepas overlay ----------

  const observer = new MutationObserver((changes) => {
    if (changes.some((change) => !root.contains(change.target))) scheduleUpdate();
  });

  function mount() {
    const found = settings.enabled ? findPlayer() : null;
    if (!found) return unmount();

    if (!engineStarted) {
      engineStarted = true;
      engine.start();
    }
    if (found !== player) {
      observer.disconnect();
      observer.observe(found, { subtree: true, childList: true, characterData: true });
      player = found;
    }
    // Saat layar penuh, hanya isi elemen layar penuh yang terlihat.
    const full = document.fullscreenElement;
    const parent = full && full.nodeName !== "VIDEO" && !full.contains(found) ? full : found;
    if (root.parentElement !== parent) {
      // Tepat setelah bagian video: di atas kontrol, tetapi di bawah menu Netflix.
      const view = parent.querySelector(`:scope > ${SELECTORS.playerView}`);
      if (view) view.after(root);
      else parent.append(root);
    }
    applyLook();
  }

  function unmount() {
    observer.disconnect();
    player = null;
    closePanel();
    if (!root.isConnected && !line.display) return;
    root.remove();
    sequence++;
    line = { display: "", text: "", translation: "", expressions: [] };
    lift = 0;
    html.classList.remove("nds-on", "nds-study");
    html.style.removeProperty("--nds-lift");
  }

  function applyLook() {
    html.classList.add("nds-on");
    html.classList.toggle("nds-study", settings.studyMode);
    root.classList.toggle("nds-above", settings.position === "above");
  }

  function check() {
    if (!chrome.runtime || !chrome.runtime.id) return shutDown(); // ekstensi baru saja dimuat ulang
    mount();
    update();
  }

  async function applySettings() {
    settings = await globalThis.NDS_SETTINGS.load();
    engine.allowOnline(settings.onlineFallback);
    if (!settings.studyMode && panel && !settings.showExpressions) closePanel();
    mount();
    if (root.isConnected) {
      update();
      renderLine();
      if (line.text && !line.translation) translateLine();
    }
  }

  // ---------- Hubungan dengan popup ----------

  function onMessage(message, sender, sendResponse) {
    if (!message) return;
    if (message.type === "nds-status") {
      sendResponse({
        playing: Boolean(player),
        reading: Boolean(player) && lastLineAt > 0,
        ...engine.getState(),
      });
    } else if (message.type === "nds-show-activation") {
      noticeClosed = null;
      renderNotice();
      sendResponse({ shown: Boolean(shownNotice) });
    }
  }

  function onStorageChanged(changes, area) {
    if (area === "sync" || (area === "local" && globalThis.NDS_SETTINGS.EMAIL_KEY in changes)) {
      applySettings().catch(() => {});
    }
  }

  // ---------- Mulai ----------

  const interval = setInterval(check, CHECK_EVERY);
  document.addEventListener("fullscreenchange", check);
  window.addEventListener("resize", scheduleLayout);
  document.addEventListener("mousemove", scheduleLayout, { passive: true });
  chrome.runtime.onMessage.addListener(onMessage);
  chrome.storage.onChanged.addListener(onStorageChanged);

  function shutDown() {
    clearInterval(interval);
    document.removeEventListener("fullscreenchange", check);
    window.removeEventListener("resize", scheduleLayout);
    document.removeEventListener("mousemove", scheduleLayout);
    unmount();
  }

  applySettings().catch(() => {});
})();
