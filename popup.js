// Popup pengaturan. Setiap perubahan langsung disimpan, dan halaman Netflix
// yang terbuka ikut berubah lewat chrome.storage.onChanged.

(function () {
  const { load, save, FONT_SIZE, EMAIL_KEY } = globalThis.NDS_SETTINGS;
  const vocabulary = globalThis.NDS_VOCABULARY;
  const $ = (id) => document.getElementById(id);

  // ---------- Pengaturan ----------

  const SWITCHES = ["enabled", "studyMode", "showExpressions", "onlineFallback"];

  function showSettings(settings) {
    for (const id of SWITCHES) $(id).checked = settings[id];
    $("position").value = settings.position;
    $("fontSize").value = settings.fontSize;
    $("fontSizeValue").textContent = `${settings.fontSize} px`;
    $("emailRow").hidden = !settings.onlineFallback;
  }

  async function startSettings() {
    $("fontSize").min = FONT_SIZE.min;
    $("fontSize").max = FONT_SIZE.max;
    showSettings(await load());

    for (const id of SWITCHES) {
      $(id).addEventListener("change", (event) => {
        save({ [id]: event.target.checked });
        if (id === "onlineFallback") $("emailRow").hidden = !event.target.checked;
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
        ? "Bila diisi, email ikut dikirim ke MyMemory."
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
      ? "Terjemahan online juga dimatikan."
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

  async function showStatus() {
    const state = $("enabled").checked ? await askTab({ type: "nds-status" }) : null;
    $("subtitleStatus").textContent = $("enabled").checked ? describeSubtitle(state) : "Ekstensi sedang dimatikan.";
    $("engineStatus").textContent = state && state.playing ? describeEngine(state) : "";
    $("showActivation").hidden = !(state && state.reading && state.status === "needs-click");
  }

  $("showActivation").addEventListener("click", async () => {
    await askTab({ type: "nds-show-activation" });
    window.close(); // tombolnya sekarang terlihat di atas video
  });

  // ---------- Kata tersimpan ----------

  async function showCount() {
    const count = (await vocabulary.load()).length;
    $("savedCount").textContent = count;
    $("export").disabled = $("clear").disabled = count === 0;
  }

  $("export").addEventListener("click", async () => {
    const csv = vocabulary.toCsv(await vocabulary.load());
    // \ufeff di awal membuat Excel membaca huruf khusus dengan benar.
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "kata-netflix.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Menghapus perlu dua klik supaya tidak terhapus karena salah pencet.
  let confirmTimer;
  function resetClear() {
    clearTimeout(confirmTimer);
    delete $("clear").dataset.sure;
    $("clear").textContent = "Hapus semua";
  }
  $("clear").addEventListener("click", async () => {
    if ($("clear").dataset.sure) {
      resetClear();
      await vocabulary.clear();
      return;
    }
    $("clear").dataset.sure = "1";
    $("clear").textContent = `Yakin hapus ${$("savedCount").textContent} kata?`;
    confirmTimer = setTimeout(resetClear, 4000);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && vocabulary.KEY in changes) showCount();
    if (area === "sync") setTimeout(showStatus, 200);
  });

  startSettings().then(showStatus);
  showCount();
  setInterval(showStatus, 1000);
})();
