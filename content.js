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
  // Tombol pintas. Yang sudah dipakai Netflix: Enter, Spasi, Esc, panah, F, M, dan S.
  const ENABLE_KEY = "t"; // mematikan dan menyalakan ekstensi
  const STUDY_KEY = "k"; // mode belajar
  const BLUR_KEY = "b"; // membuka terjemahan yang tersamar, dengan Shift: mode buram
  const PAUSE_KEY = "j"; // jeda otomatis
  const HISTORY_KEY = "h"; // membuka dan menutup riwayat dialog
  const TOAST_TIME = 3000; // ms
  const JUMP_TIME = 1000; // ms, baris yang berganti sesudah film digeser bukan baris yang selesai
  const HISTORY_LIMIT = 20; // baris
  const CONTEXT_LINES = 20; // baris sebelumnya yang dibaca untuk menebak adegan
  const CONTEXT_SPAN = 180; // detik
  const REPLY_SPAN = 12; // detik
  const TOGGLE_TEXT = {
    enabled: { on: "Ekstensi menyala.", off: "Ekstensi dimatikan. Tekan T untuk menyalakannya lagi." },
    studyMode: { on: "Mode belajar menyala. Klik kata di subtitle untuk melihat artinya.", off: "Mode belajar dimatikan." },
    blurTranslation: { on: "Mode buram menyala. Tekan B untuk melihat terjemahan.", off: "Mode buram dimatikan." },
    autoPause: {
      on: "Jeda otomatis menyala. Tekan Spasi untuk lanjut ke baris berikutnya.",
      off: "Jeda otomatis dimatikan.",
    },
  };
  const TYPE_NAME = { pv: "phrasal verb", idiom: "idiom" };

  const { findExpressions } = globalThis.NDS_EXPRESSIONS;
  const { findMeaning } = globalThis.NDS_MEANINGS;
  const vocabulary = globalThis.NDS_VOCABULARY;
  const speech = globalThis.NDS_SPEECH;
  const html = document.documentElement;

  let settings = globalThis.NDS_SETTINGS.clean({});
  let player = null;
  let line = createLine(""); // baris yang sedang tampil
  let history = []; // baris yang sudah lewat, yang terbaru di belakang
  let historyPage = ""; // film yang riwayatnya sedang dicatat
  let historyPanel = null;
  let lastLineAt = 0;
  let noticeClosed = null; // pesan yang sudah ditutup pengguna
  let panel = null;
  let pausedByUs = false; // berhenti karena panel atau riwayat dibuka
  let held = false; // berhenti karena jeda otomatis, baris yang selesai masih tampil
  let jumpedAt = 0; // kapan film terakhir digeser maju atau mundur
  let revealed = false; // mode buram: baris ini sudah dibuka
  let saved = new Map(); // kata yang pernah disimpan -> simpanannya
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
  const indonesian = element("div", "nds-indonesian nds-secret");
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

  // ---------- Tombol keyboard dan mode buram ----------

  // Yang disamarkan (kelas nds-secret): terjemahan dan arti di petunjuk.
  // Kursor di atasnya membuka lewat content.css. Tombol dan klik lewat sini.
  function reveal(open) {
    revealed = open;
    root.classList.toggle("nds-revealed", open);
  }

  function onKeyDown(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return; // sedang mengetik
    if (event.key === " ") return onSpace(event);
    if (event.repeat) return;
    const key = event.key?.toLowerCase();
    // Satu-satunya tombol yang berlaku saat ekstensi dimatikan.
    if (key === ENABLE_KEY && findPlayer()) toggleSetting("enabled");
    if (!root.isConnected) return;
    if (key === STUDY_KEY) toggleSetting("studyMode");
    if (key === PAUSE_KEY) toggleSetting("autoPause");
    if (key === BLUR_KEY && event.shiftKey) toggleSetting("blurTranslation");
    else if (key === BLUR_KEY && settings.blurTranslation && line.display) reveal(!revealed);
    if (key === HISTORY_KEY && lastLineAt) {
      if (historyPanel) closeHistory();
      else openHistory();
    }
  }

  // Popup tidak bisa dibuka saat layar penuh, jadi pengaturan ini juga punya tombol.
  // Perubahannya diterapkan oleh applySettings, sama seperti dari popup.
  async function toggleSetting(name) {
    const on = !settings[name];
    try {
      await globalThis.NDS_SETTINGS.save({ [name]: on });
      showToast(TOGGLE_TEXT[name][on ? "on" : "off"]);
    } catch {
      showToast("Pengaturannya gagal disimpan. Coba lagi.");
    }
  }

  // Pesan singkat di atas video. Terpisah dari root, supaya tetap terlihat
  // saat ekstensinya baru saja dimatikan.
  const toast = element("div", "nds-toast");
  toast.setAttribute("role", "status");
  let toastTimer = null;
  function showToast(text) {
    const found = findPlayer();
    if (!found) return;
    toast.style.setProperty("--nds-scale", screenScale(window.innerHeight).toFixed(2));
    overlayParent(found).append(toast);
    toast.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), TOAST_TIME);
  }

  indonesian.addEventListener("click", () => reveal(true));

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

  function createLine(display) {
    return {
      display,
      text: display.replace(/\n/g, " "), // panjangnya sama, jadi posisi kata tetap cocok
      translation: "",
      expressions: display ? findExpressions(display) : [],
    };
  }

  let timer = null;
  function scheduleUpdate() {
    if (timer === null) timer = setTimeout(update, UPDATE_DELAY);
  }

  function update() {
    timer = null;
    if (!root.isConnected) return;
    if (held && findVideo()?.paused) return layout(); // tunggu sampai video jalan lagi
    release();
    const display = readSubtitle();
    if (display === line.display) return layout(); // mungkin kontrol Netflix muncul atau hilang
    if (settings.autoPause && lineFinished(display)) return hold();

    line = createLine(display);
    if (display) lastLineAt = Date.now();
    reveal(false); // baris baru tersamar lagi
    renderLine();
    remember(line);
    translateLine();
  }

  // Satu baris untuk tiap pembicara. Potongan baris biasa disambung lagi.
  const spokenText = (display) =>
    display
      .split(/\n(?=[-–])/)
      .map((turn) => turn.replace(/[♪♫#*]+/g, " ").replace(/\s+/g, " ").trim())
      .filter((turn) => /[a-z]/i.test(turn))
      .join("\n");

  // Baris-baris sebelum baris ini di film yang sama, supaya terjemahannya sesuai adegan.
  function linesBefore(source) {
    const index = history.indexOf(source);
    const earlier = index < 0 ? history : history.slice(0, index);
    const time = index < 0 ? Infinity : source.time;
    const recent = earlier.slice(-CONTEXT_LINES).filter((old) => index < 0 || time - old.time <= CONTEXT_SPAN);
    const texts = recent.map((old) => spokenText(old.display));
    // Sesudah hening lama, baris ini bukan lagi jawaban untuk baris sebelumnya.
    if (recent.length && time !== Infinity && time - recent.at(-1).time > REPLY_SPAN) texts.push("");
    return texts;
  }

  // Hasil yang telat tetap dicatat di barisnya sendiri, supaya riwayatnya lengkap.
  async function translateLine(source = line) {
    const text = spokenText(source.display);
    if (!text) return;
    const translation = await engine.translateLine(text, linesBefore(source));
    if (!translation) return;
    source.translation = translation;
    if (source === line) {
      indonesian.textContent = shownTranslation(line);
      layout();
    }
    if (historyPanel) showInHistory(source);
    markSaved(); // arti yang dipilih, dan kata dasarnya, bisa berubah
    if (panel && panel.source === source) panel.showTranslation(translation);
  }

  const rewriter = globalThis.NDS_REWRITER.createRewriter({ onChange: () => renderNotice() });

  const engine = globalThis.NDS_TRANSLATOR.createEngine({
    askOnline: (text) => chrome.runtime.sendMessage({ type: "nds-translate-online", text }),
    polish: globalThis.NDS_WORDING.translate,
    clarify: rewriter.rewrite,
    onChange() {
      renderNotice();
      if (engine.getState().status === "ready" && line.text && !line.translation) translateLine();
    },
  });

  // ---------- Jeda otomatis ----------

  // Netflix tidak memberi tahu kapan sebuah baris akan selesai. Jadi video dihentikan
  // begitu teksnya hilang atau berganti, dan baris yang selesai tetap ditampilkan.
  function lineFinished(next) {
    const video = findVideo();
    return (
      !line.wasHeld &&
      hasSpeech(line) &&
      !next.includes(line.display) && // barisnya hanya bertambah, belum selesai
      Boolean(video) && !video.paused && !video.seeking &&
      Date.now() - jumpedAt > JUMP_TIME
    );
  }

  function hold() {
    held = true;
    line.wasHeld = true;
    root.classList.add("nds-held");
    findVideo().pause();
    layout();
  }

  function release() {
    held = false;
    root.classList.remove("nds-held");
  }

  // Lewat Spasi, tombol Lanjut, atau klik pada video: semuanya sampai di sini.
  function onPlay(event) {
    if (!held || event.target !== findVideo()) return;
    release();
    scheduleUpdate();
  }

  function onJump(event) {
    if (event.target !== findVideo()) return;
    jumpedAt = Date.now();
    line.wasHeld = false; // dimundurkan? Baris yang sama akan selesai sekali lagi
    if (!held) return;
    release(); // film digeser saat sedang berhenti, jadi tampilkan baris di posisi baru
    scheduleUpdate();
  }

  // Saat jeda otomatis, Spasi kita tangani sendiri dan tidak diteruskan ke Netflix.
  // Kalau keduanya bertindak, video bisa langsung berhenti lagi.
  let spaceTaken = false;
  function onSpace(event) {
    if (root.contains(event.target)) return; // Spasi di tombol kita berarti mengkliknya
    if (!event.repeat) {
      spaceTaken = held;
      if (held) playVideo();
    }
    if (spaceTaken) keepFromNetflix(event);
  }

  function onKeyUp(event) {
    if (event.key !== " " || !spaceTaken) return;
    spaceTaken = false;
    keepFromNetflix(event);
  }

  function keepFromNetflix(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // Musik dan keterangan seperti "[door opens]" bukan ucapan.
  const hasSpeech = (source) => /[a-z0-9]/i.test(speech.cleanText(source.display));

  // Selama jeda otomatis menyala, kalimat Inggrisnya selalu kita yang menampilkan
  // seperti di mode belajar. Kalau tidak, kalimatnya hilang atau bergeser saat berhenti.
  const showsEnglish = () => settings.studyMode || settings.autoPause;

  // ---------- Menampilkan baris ----------

  // Memecah kalimat menjadi kata yang bisa diklik. Kata milik ungkapan diberi warna.
  function renderEnglish(container, source) {
    const marks = source.expressions
      .flatMap((item) => item.ranges.map((range) => ({ ...range, item })))
      .sort((a, b) => a.start - b.start);
    const pieces = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

    const addWords = (from, to) => {
      const text = source.display.slice(from, to);
      let position = 0;
      for (const match of text.matchAll(pieces)) {
        const start = from + match.index;
        container.append(text.slice(position, match.index));
        const node = button("nds-word", match[0], () => openWord(match[0], start, source));
        node.dataset.start = start;
        container.append(node);
        position = match.index + match[0].length;
      }
      container.append(text.slice(position));
    };

    let position = 0;
    for (const { start, end, item } of marks) {
      addWords(position, start);
      container.append(expressionButton("nds-word", source.display.slice(start, end), item, source));
      position = end;
    }
    addWords(position, source.display.length);
  }

  // ---------- Kata yang pernah disimpan ----------

  // word: kata dasar, form: bentuk yang tertulis. Keduanya bisa jadi yang disimpan.
  function savedBefore(word, form) {
    const keys = new Set([word.toLowerCase(), form.toLowerCase()]);
    return [...keys].flatMap((key) => saved.get(key) || []);
  }

  // Memberi tanda hijau pada kata dan petunjuk yang pernah disimpan.
  function markSaved() {
    markWords(box, line);
    if (historyPanel) historyPanel.rows.forEach((row, source) => markWords(row.node, source));
  }

  function markWords(container, source) {
    const mark = (node, isSaved) => {
      node.classList.toggle("nds-saved", isSaved);
      node.title = isSaved ? "Pernah kamu simpan" : "";
    };
    for (const node of container.querySelectorAll("[data-start]")) {
      const form = node.textContent;
      const found = saved.size && findMeaning(source.display, Number(node.dataset.start), form, source.translation);
      mark(node, savedBefore(found ? found.base : form, form).length > 0);
    }
    for (const node of container.querySelectorAll("[data-base]")) mark(node, saved.has(node.dataset.base));
  }

  async function loadSaved() {
    saved = vocabulary.groupByWord(await vocabulary.load());
    markSaved();
  }

  // Tombol untuk satu ungkapan, baik di kalimat maupun di petunjuk.
  function expressionButton(kind, text, item, source) {
    const node = button(`${kind} nds-${item.type}`, text, () => openExpression(item, source));
    node.dataset.base = item.base.toLowerCase();
    return node;
  }

  function chip(item) {
    const node = expressionButton("nds-chip", `${item.base} = `, item, line);
    node.append(element("span", "nds-secret", item.meaning));
    return node;
  }

  // "Oke." yang diterjemahkan menjadi "Oke." tidak perlu ditampilkan dua kali.
  function shownTranslation({ text, translation }) {
    const letters = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    return letters(translation) === letters(text) ? "" : translation;
  }

  function renderLine() {
    box.classList.toggle("nds-empty", !line.display);
    indonesian.textContent = shownTranslation(line);
    chips.replaceChildren();
    english.replaceChildren();
    if (line.display) {
      if (showsEnglish()) renderEnglish(english, line);
      if (settings.showExpressions) {
        chips.append(...line.expressions.slice(0, MAX_CHIPS).map(chip));
      }
      // Selalu dipasang, dan baru terlihat saat berhenti, supaya kalimatnya tidak bergeser.
      if (settings.autoPause) chips.append(button("nds-chip nds-continue", "Lanjut (Spasi)", playVideo));
      markSaved();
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

  // Subtitle Netflix membesar mengikuti layar, jadi huruf kita juga.
  const screenScale = (height) => Math.max(1, height / BASE_HEIGHT);

  let lift = 0; // seberapa jauh subtitle asli digeser ke atas (px)

  function layout() {
    if (!root.isConnected || !line.display) return;
    const height = root.clientHeight;
    const scale = screenScale(height);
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
    const original = showsEnglish() ? null : subtitleRect();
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
    if (status === "unavailable" && !onlineAllowed && !settings.onlineAsked) {
      return {
        key: "online-consent",
        text:
          "Chrome ini belum bisa menerjemahkan sendiri. Pakai layanan online MyMemory? " +
          "Teks subtitle dan kata yang kamu klik akan dikirim ke sana untuk diterjemahkan, dan bisa disimpan oleh MyMemory.",
        actions: [
          { text: "Setuju", primary: true, run: () => answerOnline(true) },
          { text: "Jangan kirim", run: () => answerOnline(false) },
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
    return modelNotice(close);
  }

  // Tidak ada teks yang dikirim ke MyMemory sebelum pengguna menekan "Setuju".
  // Sesudah menolak, pengguna tidak ditanya lagi; pilihannya tetap ada di popup.
  function answerOnline(agreed) {
    if (!agreed) noticeClosed = "unavailable";
    globalThis.NDS_SETTINGS.save({ onlineFallback: agreed, onlineAsked: true }).catch(() => {
      showToast("Pengaturannya gagal disimpan. Coba lagi.");
    });
  }

  function modelNotice(close) {
    const { model, modelProgress, modelFailed } = rewriter.getState();
    if (model === "downloading") {
      const percent = Math.floor(modelProgress * 100);
      return {
        key: "model-downloading",
        text: percent >= 100 ? "Menyiapkan pembaca adegan…" : `Mengunduh pembaca adegan… ${percent}%. Kamu bisa sambil menonton.`,
        actions: [close("model-downloading")],
      };
    }
    if (model === "needs-click") {
      return {
        key: "model-needs-click",
        text: modelFailed
          ? "Pembaca adegan gagal diunduh. Periksa internet dan sisa ruang penyimpanan, lalu coba lagi."
          : "Pembaca adegan memerlukan Gemini Nano. Chrome mengunduhnya satu kali saja, sekitar 4 GB.",
        actions: [
          { text: modelFailed ? "Coba lagi" : "Unduh", primary: true, run: () => rewriter.activate() },
          close("model-needs-click", "Nanti"),
        ],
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

  function playVideo() {
    const video = findVideo();
    // Browser boleh menolak memutar ulang; pengguna tinggal menekan play.
    if (video) Promise.resolve(video.play()).catch(() => {});
  }

  function resumeVideo() {
    if (!pausedByUs || panel || historyPanel) return;
    pausedByUs = false;
    playVideo();
  }

  function closePanel() {
    if (!panel) return;
    speech.stop();
    panel.node.remove();
    panel = null;
    resumeVideo();
  }

  function speakerIcon() {
    const make = (tag, attributes) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
      return node;
    };
    const icon = make("svg", { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": "true" });
    icon.append(
      make("path", { d: "M3 9v6h4l5 5V4L7 9z", fill: "currentColor" }),
      make("path", {
        d: "M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 2,
        "stroke-linecap": "round",
      })
    );
    return icon;
  }

  // Klik pertama membacakan dengan kecepatan biasa, klik berikutnya pelan, dan
  // seterusnya bergantian. Tulisan "Pelan" muncul saat giliran yang pelan.
  function listenButton(name, text, showProblem) {
    let clicks = 0;
    const label = element("span");
    const showNext = (slow) => {
      label.textContent = slow ? "Pelan" : "";
      node.title = `Dengarkan ${name}${slow ? " lebih pelan" : ""}`;
      node.setAttribute("aria-label", node.title);
    };
    const node = button("nds-listen", "", async () => {
      const slow = clicks % 2 === 1;
      const mine = ++clicks;
      showNext(slow);
      showProblem("");
      node.classList.add("nds-speaking");
      let problem = "";
      try {
        await speech.speak(text, { slow });
      } catch (error) {
        problem = error.message === "no-voice"
          ? "Komputer ini belum punya suara bahasa Inggris."
          : "Suaranya tidak bisa diputar. Coba lagi.";
      }
      if (mine !== clicks) return; // sudah diklik lagi
      node.classList.remove("nds-speaking");
      if (problem) clicks = 0;
      showProblem(problem);
      showNext(!problem && !slow);
    });
    node.append(speakerIcon(), label);
    showNext(false);
    return node;
  }

  /**
   * source  : baris subtitle tempat katanya diklik
   * word    : kata atau ungkapan yang menjadi judul (bentuk dasar)
   * form    : bentuk yang tertulis di subtitle
   * type    : "pv", "idiom", atau kosong untuk kata biasa
   * meaning : arti yang dipilih, kosong bila masih dicari
   * others  : arti lain di kamus
   * note    : catatan tentang seberapa bisa artinya dipercaya
   */
  function openPanel({ source, word, form = word, type, meaning, others = [], note }) {
    pauseVideo();
    speech.stop();
    if (panel) panel.node.remove();

    const node = element("section", "nds-panel");
    node.setAttribute("aria-label", "Arti kata");
    const title = element("div", "nds-panel-word", word);
    title.lang = "en";
    const meaningNode = element("div", "nds-panel-meaning", meaning || "Mencari arti…");
    const sentence = element("div", "nds-panel-sentence", source.text);
    sentence.lang = "en";
    const oneLine = (text) => text.replace(/\n/g, " ");
    const translation = element("div", "nds-panel-translation", oneLine(source.translation));
    const othersNode = element("div", "nds-panel-note");
    const showOthers = (list) => (othersNode.textContent = list.length ? `Arti lain: ${list.join("; ")}` : "");
    showOthers(others);
    const soundNote = element("div", "nds-panel-note");
    soundNote.setAttribute("role", "status");
    const withSound = (textNode, name, text) => {
      const row = element("div", "nds-panel-row");
      row.append(textNode, listenButton(name, text, (problem) => (soundNote.textContent = problem)));
      return row;
    };

    const label = [TYPE_NAME[type], form.toLowerCase() !== word.toLowerCase() && `tertulis "${form}"`];
    node.append(withSound(title, "kata", word));
    if (label.some(Boolean)) {
      node.append(element("div", `nds-panel-type nds-${type || "plain"}`, label.filter(Boolean).join(" · ")));
    }
    // Pernah disimpan dari kalimat lain? Tunjukkan yang terakhir sebagai pengingat.
    const before = savedBefore(word, form);
    const alreadySaved = before.some((old) => old.word === word && old.sentence === source.text);
    const last = before.filter((old) => old.sentence !== source.text).pop();
    const reminder = element("div", "nds-panel-saved", last && `Pernah kamu simpan: ${last.meaning}. "${last.sentence}"`);

    node.append(
      meaningNode,
      othersNode,
      withSound(sentence, "kalimat", source.display),
      translation,
      soundNote,
      reminder,
      element("div", "nds-panel-note", note)
    );

    // Ungkapan disimpan dengan semua artinya, kata biasa hanya dengan arti di kalimat ini.
    const item = {
      word,
      meaning: (type ? [meaning, ...others] : [meaning]).filter(Boolean).join("; "),
      sentence: source.text,
      translation: oneLine(source.translation),
    };
    const saveButton = button("nds-button nds-primary", alreadySaved ? "Sudah tersimpan" : "Simpan", async () => {
      saveButton.disabled = true;
      try {
        const added = await vocabulary.add(item);
        saveButton.textContent = added ? "Tersimpan" : "Sudah tersimpan";
      } catch {
        saveButton.disabled = false;
        saveButton.textContent = "Gagal, coba lagi";
      }
    });
    saveButton.disabled = alreadySaved || !meaning;
    const actions = element("div", "nds-panel-actions");
    actions.append(saveButton, button("nds-button", "Tutup", closePanel));
    node.append(actions);
    root.append(node);

    panel = {
      node,
      source,
      showTranslation(text) {
        item.translation = oneLine(text);
        translation.textContent = item.translation;
      },
      showMeaning(text, otherMeanings = []) {
        meaningNode.textContent = text || "Artinya belum bisa diambil. Aktifkan terjemahan dulu.";
        showOthers(otherMeanings);
        item.meaning = text || "";
        saveButton.disabled = alreadySaved || !text;
      },
    };
    return panel;
  }

  const openExpression = (item, source) =>
    openPanel({
      source,
      word: item.base,
      type: item.type,
      meaning: item.meaning,
      others: item.meanings.filter((meaning) => meaning !== item.meaning),
      form: item.text.replace(/\n/g, " "),
      note: "Dikenali otomatis, jadi bisa meleset. Cocokkan dengan kalimatnya.",
    });

  // Kata di kamus: artinya dipilih menurut kalimat. Kata lain: terjemahan mesin.
  async function openWord(word, start, source) {
    const found = findMeaning(source.display, start, word, source.translation);
    if (found) {
      const mine = openPanel({
        source,
        word: found.base,
        form: word,
        meaning: found.meaning,
        others: found.others,
        note: "Dipilih otomatis menurut kalimatnya, jadi bisa meleset.",
      });
      // Terjemahan kalimatnya belum datang? Pilih ulang begitu ada.
      if (!source.translation) mine.showTranslation = () => openWord(word, start, source);
      return;
    }
    const mine = openPanel({ source, word, note: "Arti kata lepas bisa berbeda dari artinya di kalimat ini." });
    const meaning = await engine.translate(word);
    if (panel === mine) mine.showMeaning(meaning);
  }

  // ---------- Riwayat dialog ----------

  // Hanya diingat selama film terbuka, tidak pernah disimpan ke komputer.
  function remember(source) {
    if (!hasSpeech(source)) return;
    if (location.pathname !== historyPage) history = [];
    historyPage = location.pathname;
    // Setelah film dimundurkan, baris sesudah titik ini akan tampil lagi.
    const video = findVideo();
    source.time = video ? video.currentTime : 0;
    history = history.filter((old) => old.time <= source.time);
    // Netflix kadang memasang ulang baris yang sama.
    if (history.length && history.at(-1).display === source.display) history.pop();
    history = [...history, source].slice(-HISTORY_LIMIT);
    if (historyPanel) renderHistory();
  }

  function openHistory() {
    pauseVideo();
    const node = element("section", "nds-history");
    node.setAttribute("aria-label", "Riwayat dialog");
    const head = element("div", "nds-history-head");
    head.append(element("div", "nds-history-title", "Riwayat dialog"), button("nds-button", "Tutup", closeHistory));
    const list = element("div", "nds-history-list");
    node.append(head, list);
    root.append(node);
    historyPanel = { node, list, rows: new Map() };
    renderHistory();
    translateHistory();
  }

  function renderHistory() {
    const { list, rows } = historyPanel;
    rows.clear();
    for (const source of history) {
      const row = { node: element("div", "nds-history-row"), translation: element("div", "nds-history-translation") };
      const sentence = element("div", "nds-history-sentence");
      sentence.lang = "en";
      renderEnglish(sentence, source);
      row.translation.lang = "id";
      row.translation.textContent = shownTranslation(source);
      row.node.append(sentence, row.translation);
      rows.set(source, row);
    }
    list.replaceChildren(...Array.from(rows.values(), (row) => row.node));
    if (!history.length) list.append(element("div", "nds-panel-note", "Belum ada dialog di film ini."));
    markSaved();
    list.scrollTop = list.scrollHeight; // yang terbaru di bawah
  }

  // Terjemahan yang menyusul menambah tinggi daftar. Tetap di baris terbaru,
  // kecuali pengguna sedang menggulir ke atas.
  function showInHistory(source) {
    const { list, rows } = historyPanel;
    const row = rows.get(source);
    if (!row) return;
    const atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
    row.translation.textContent = shownTranslation(source);
    if (atEnd) list.scrollTop = list.scrollHeight;
  }

  // Dialog yang cepat bisa lewat sebelum sempat diterjemahkan. Lengkapi sekarang.
  async function translateHistory() {
    const mine = historyPanel;
    for (const source of history.filter((old) => !old.translation).reverse()) {
      if (historyPanel !== mine) return;
      await translateLine(source);
    }
  }

  function closeHistory() {
    if (!historyPanel) return;
    historyPanel.node.remove();
    historyPanel = null;
    closePanel(); // panel kata yang dibuka dari riwayat ikut ditutup
    resumeVideo();
  }

  // ---------- Memasang dan melepas overlay ----------

  const observer = new MutationObserver((changes) => {
    if (changes.some((change) => !root.contains(change.target))) scheduleUpdate();
  });

  // Saat layar penuh, hanya isi elemen layar penuh yang terlihat.
  function overlayParent(found) {
    const full = document.fullscreenElement;
    return full && full.nodeName !== "VIDEO" && !full.contains(found) ? full : found;
  }

  function mount() {
    const found = settings.enabled ? findPlayer() : null;
    if (!found) {
      unmount();
      return runRewriter();
    }

    if (!engineStarted) {
      engineStarted = true;
      engine.start();
    }
    if (found !== player) {
      observer.disconnect();
      observer.observe(found, { subtree: true, childList: true, characterData: true });
      player = found;
    }
    const parent = overlayParent(found);
    if (root.parentElement !== parent) {
      // Tepat setelah bagian video: di atas kontrol, tetapi di bawah menu Netflix.
      const view = parent.querySelector(`:scope > ${SELECTORS.playerView}`);
      if (view) view.after(root);
      else parent.append(root);
    }
    applyLook();
    runRewriter();
  }

  function unmount() {
    observer.disconnect();
    player = null;
    closeHistory();
    closePanel();
    history = [];
    release();
    if (!root.isConnected && !line.display) return;
    root.remove();
    line = createLine("");
    lift = 0;
    html.classList.remove("nds-on", "nds-study");
    html.style.removeProperty("--nds-lift");
  }

  function applyLook() {
    html.classList.add("nds-on");
    html.classList.toggle("nds-study", showsEnglish());
    root.classList.toggle("nds-above", settings.position === "above");
    root.classList.toggle("nds-blur", settings.blurTranslation);
  }

  function check() {
    if (!chrome.runtime || !chrome.runtime.id) return shutDown(); // ekstensi baru saja dimuat ulang
    mount();
    update();
  }

  // Modelnya besar, jadi hanya dimuat selama pemutar terbuka.
  function runRewriter() {
    if (settings.enabled && settings.sceneModel) rewriter.use(Boolean(player));
    else rewriter.stop();
  }

  async function applySettings() {
    settings = await globalThis.NDS_SETTINGS.load();
    engine.allowOnline(settings.onlineFallback);
    if (held && !(settings.enabled && settings.autoPause)) playVideo();
    if (!showsEnglish() && panel && !settings.showExpressions) closePanel();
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
        ...rewriter.getState(),
      });
    } else if (message.type === "nds-show-activation") {
      noticeClosed = null;
      renderNotice();
      sendResponse({ shown: Boolean(shownNotice) });
    } else if (message.type === "nds-show-history") {
      if (player && !historyPanel) openHistory();
      sendResponse({ shown: Boolean(historyPanel) });
    }
  }

  function onStorageChanged(changes, area) {
    if (area === "sync" || (area === "local" && globalThis.NDS_SETTINGS.EMAIL_KEY in changes)) {
      applySettings().catch(() => {});
    }
    if (area === "local" && vocabulary.KEY in changes) loadSaved().catch(() => {});
  }

  // ---------- Mulai ----------

  const interval = setInterval(check, CHECK_EVERY);
  document.addEventListener("fullscreenchange", check);
  window.addEventListener("resize", scheduleLayout);
  document.addEventListener("mousemove", scheduleLayout, { passive: true });
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keyup", onKeyUp, true);
  document.addEventListener("play", onPlay, true);
  document.addEventListener("seeking", onJump, true);
  document.addEventListener("seeked", onJump, true);
  chrome.runtime.onMessage.addListener(onMessage);
  chrome.storage.onChanged.addListener(onStorageChanged);

  function shutDown() {
    clearInterval(interval);
    document.removeEventListener("fullscreenchange", check);
    window.removeEventListener("resize", scheduleLayout);
    document.removeEventListener("mousemove", scheduleLayout);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("keyup", onKeyUp, true);
    document.removeEventListener("play", onPlay, true);
    document.removeEventListener("seeking", onJump, true);
    document.removeEventListener("seeked", onJump, true);
    toast.remove();
    unmount();
    rewriter.stop();
  }

  applySettings().catch(() => {});
  loadSaved().catch(() => {});
})();
