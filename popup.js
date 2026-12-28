// Popup pengaturan. Setiap perubahan langsung disimpan, dan halaman Netflix
// yang terbuka ikut berubah lewat chrome.storage.onChanged.

(function () {
  const { load, save, FONT_SIZE, EMAIL_KEY } = globalThis.NDS_SETTINGS;
  const vocabulary = globalThis.NDS_VOCABULARY;
  const $ = (id) => document.getElementById(id);

  // ---------- Pengaturan ----------

  const SWITCHES = ["enabled", "studyMode", "blurTranslation", "autoPause", "showExpressions", "sceneModel", "onlineFallback"];

  function showSettings(settings) {
    for (const id of SWITCHES) $(id).checked = settings[id];
    $("position").value = settings.position;
    $("fontSize").value = settings.fontSize;
    $("fontSizeValue").textContent = `${settings.fontSize} px`;
    showOnline(settings.onlineFallback);
  }

  function showOnline(on) {
    $("onlineState").textContent = on ? "menyala" : "mati";
    $("emailRow").hidden = !on;
  }

  async function startSettings() {
    $("fontSize").min = FONT_SIZE.min;
    $("fontSize").max = FONT_SIZE.max;
    showSettings(await load());

    for (const id of SWITCHES) {
      $(id).addEventListener("change", (event) => {
        const on = event.target.checked;
        if (id !== "onlineFallback") return save({ [id]: on });
        save({ onlineFallback: on, onlineAsked: true });
        showOnline(on);
      });
    }
    $("position").addEventListener("change", (event) => save({ position: event.target.value }));

    // Saat digeser angkanya ikut berubah; disimpan sebentar kemudian karena
    // Chrome membatasi jumlah penyimpanan per menit.
    let timer;
    $("fontSize").addEventListener("input", (event) => {
      const fontSize = Number(event.target.value);
      $("fontSizeValue").textContent = `${fontSize} px`;
      clearTimeout(timer);
      timer = setTimeout(() => save({ fontSize }), 150);
    });
    $("fontSize").addEventListener("change", (event) => {
      clearTimeout(timer);
      save({ fontSize: Number(event.target.value) });
    });

    const stored = await chrome.storage.local.get(EMAIL_KEY);
    $("email").value = stored[EMAIL_KEY] || "";
    $("email").addEventListener("change", (event) => {
      const valid = event.target.checkValidity();
      $("emailNote").textContent = valid
        ? "Boleh kosong. Bila diisi, email ikut dikirim ke MyMemory."
        : "Email belum lengkap, jadi belum disimpan.";
      if (valid) chrome.storage.local.set({ [EMAIL_KEY]: event.target.value.trim() });
    });
  }

  // ---------- Status di tab Netflix ----------

  async function askTab(message) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return null;
    return chrome.tabs.sendMessage(tab.id, message).catch(() => null);
  }

  function describeSubtitle(state) {
    if (!state) return "Buka Netflix dan putar film. Kalau sudah terbuka, muat ulang halamannya (F5).";
    if (!state.playing) return "Netflix terbuka. Putar film atau serial untuk mulai.";
    if (!state.reading) return "Subtitle belum terbaca. Pilih subtitle English di menu Netflix.";
    return "Subtitle terbaca.";
  }

  function describeEngine({ status, progress, onlineAllowed, onlineProblem }) {
    if (status === "ready") return "Terjemahan: di komputer ini.";
    if (status === "checking") return "Terjemahan: sedang diperiksa.";
    if (status === "downloading") return `Terjemahan: mengunduh paket bahasa, ${Math.floor(progress * 100)}%.`;
    const online = !onlineAllowed
      ? "Terjemahan online mati."
      : onlineProblem === "quota"
        ? "Jatah terjemahan online hari ini habis."
        : onlineProblem === "network"
          ? "Layanan online tidak bisa dihubungi."
          : "Sementara memakai terjemahan online.";
    const main = status === "needs-click"
      ? "Terjemahan di komputer belum diaktifkan."
      : "Chrome ini belum mendukung terjemahan di komputer.";
    return `${main} ${online}`;
  }

  function describeModel({ model, modelProgress, modelFailed }) {
    const percent = Math.floor((modelProgress || 0) * 100);
    const text = {
      checking: "sedang diperiksa",
      "needs-click": modelFailed ? "gagal diunduh" : "belum diunduh",
      downloading: percent >= 100 ? "sedang disiapkan" : `mengunduh, ${percent}%`,
      loading: "sedang dimuat",
      ready: "menyala",
      paused: "istirahat sebentar karena gagal atau terlalu lambat",
      unavailable: "tidak didukung di komputer ini",
    }[model];
    return text ? `Pembaca adegan: ${text}.` : "";
  }

  async function showStatus() {
    const state = $("enabled").checked ? await askTab({ type: "nds-status" }) : null;
    $("subtitleStatus").textContent = $("enabled").checked ? describeSubtitle(state) : "Ekstensi sedang dimatikan.";
    $("engineStatus").textContent = state && state.playing ? describeEngine(state) : "";
    $("modelStatus").textContent = state && state.playing ? describeModel(state) : "";
    const needsClick = state && (state.status === "needs-click" || state.model === "needs-click");
    $("showActivation").hidden = !(state && state.reading && needsClick);
    $("showActivation").textContent = state && state.status !== "needs-click" ? "Tampilkan tombol unduh" : "Tampilkan tombol aktivasi";
    $("showHistory").hidden = !(state && state.reading);
  }

  // Yang diminta muncul di atas video, jadi popup ditutup supaya terlihat.
  const showOnVideo = (type) => async () => {
    await askTab({ type });
    window.close();
  };
  $("showActivation").addEventListener("click", showOnVideo("nds-show-activation"));
  $("showHistory").addEventListener("click", showOnVideo("nds-show-history"));

  // ---------- Kata tersimpan ----------

  async function showCount() {
    const items = await vocabulary.load();
    const waiting = globalThis.NDS_REVIEW.ready(items).length;
    $("savedCount").textContent = items.length;
    $("practice").textContent = waiting ? `Latihan (${waiting})` : "Latihan";
    $("practice").disabled = !items.length;
  }

  const openPage = (name) => () => {
    chrome.tabs.create({ url: chrome.runtime.getURL(name) });
    window.close();
  };
  $("openList").addEventListener("click", openPage("saved.html"));
  $("practice").addEventListener("click", openPage("practice.html"));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && vocabulary.KEY in changes) showCount();
    if (area === "sync") setTimeout(showStatus, 200);
  });

  startSettings().then(showStatus);
  showCount();
  setInterval(showStatus, 1000);
})();
