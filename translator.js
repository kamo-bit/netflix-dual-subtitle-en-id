// Mesin terjemahan Inggris ke Indonesia.
//
// Jalur utama: Translator API bawaan Chrome (di komputer ini, tanpa kuota).
// Cadangan   : MyMemory lewat background.js, bila diizinkan di pengaturan.
//
// Status jalur utama:
//   checking     sedang diperiksa
//   needs-click  paket bahasa belum ada; Chrome mewajibkan klik pengguna dulu
//   downloading  paket bahasa sedang diunduh
//   ready        siap dipakai
//   unavailable  Chrome ini tidak mendukung

(function () {
  const PAIR = { sourceLanguage: "en", targetLanguage: "id" };
  const CACHE_LIMIT = 300;
  const RECHECK_AFTER = 30 * 1000;
  const START_LIMIT = 5 * 1000; // paling lama menunggu jalur utama siap
  // Jeda sebelum mencoba jalur online lagi setelah gagal.
  const ONLINE_PAUSE = { quota: 60 * 60 * 1000, network: 30 * 1000 };

  // askOnline(text) -> { ok: true, text } atau { ok: false, reason: "quota" | "network" }
  // polish(kalimat, translate, sebelumnya, local): merapikan terjemahan satu kalimat (lihat wording.js).
  // local adalah mesin di komputer ini saja, atau null bila belum siap.
  // clarify(kalimat, sebelumnya): kalimat Inggris yang lebih jelas menurut adegannya, atau null
  // (lihat rewriter.js). Hanya dipakai bersama mesin di komputer ini.
  function createEngine({
    api = globalThis.Translator,
    askOnline,
    onChange = () => {},
    now = Date.now,
    polish = (sentence, ask) => ask(sentence),
    clarify = async () => null,
  }) {
    const cache = new Map(); // jawaban mesin
    const lines = new Map(); // baris subtitle yang sudah jadi
    let translator = null;
    let status = "checking";
    let progress = 0;
    let activationFailed = false;
    let onlineAllowed = false;
    let onlineProblem = null;
    let onlineRetryAt = 0;
    let lastCheck = -Infinity;
    let starting = null;

    function setStatus(next, nextProgress = 0) {
      if (status === next && progress === nextProgress) return;
      status = next;
      progress = nextProgress;
      onChange();
    }

    // ---------- Menyiapkan jalur utama ----------

    async function open() {
      translator = await api.create({
        ...PAIR,
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            if (status === "downloading") setStatus("downloading", event.loaded);
          });
        },
      });
      activationFailed = false;
      setStatus("ready");
    }

    function start() {
      starting = check();
      return starting;
    }

    async function check() {
      lastCheck = now();
      if (!api) return setStatus("unavailable");
      try {
        const availability = await api.availability(PAIR);
        if (availability === "available") await open();
        else setStatus(availability === "unavailable" ? "unavailable" : "needs-click");
      } catch (error) {
        setStatus(error && error.name === "NotAllowedError" ? "needs-click" : "unavailable");
      }
    }

    // Harus dipanggil langsung dari klik. Chrome menolak unduhan tanpa klik.
    async function activate() {
      if (!api || status === "downloading" || status === "ready") return;
      activationFailed = false;
      setStatus("downloading", 0);
      try {
        await open();
      } catch {
        activationFailed = true;
        setStatus("needs-click");
      }
    }

    // ---------- Menerjemahkan ----------

    function remember(store, text, translation) {
      store.delete(text);
      store.set(text, translation);
      if (store.size > CACHE_LIMIT) store.delete(store.keys().next().value);
      return translation;
    }

    async function translateOnline(text) {
      if (!onlineAllowed || now() < onlineRetryAt) return null;
      const answer = await askOnline(text).catch(() => null);
      if (answer && answer.ok) {
        if (onlineProblem) {
          onlineProblem = null;
          onChange();
        }
        return remember(cache, text, answer.text);
      }
      const reason = answer && answer.reason === "quota" ? "quota" : "network";
      onlineRetryAt = now() + ONLINE_PAUSE[reason];
      onlineProblem = reason;
      onChange();
      return null;
    }

    // Tunggu pemeriksaan awal, supaya baris pertama tidak dikirim ke layanan
    // online padahal komputer ini sebenarnya bisa menerjemahkan sendiri.
    const isChecking = () => status === "checking" && starting;
    async function checked() {
      await Promise.race([starting, new Promise((resolve) => setTimeout(resolve, START_LIMIT))]);
    }

    // Percobaan tambahan untuk membaca kalimat sebelumnya. Baris film sebelumnya
    // ikut di dalamnya, jadi tidak pernah dikirim ke layanan online.
    async function translateLocal(text) {
      if (cache.has(text)) return cache.get(text);
      if (!translator) return null;
      return translator.translate(text).catch(() => null);
    }

    // Terjemahan mesin apa adanya, atau null bila belum bisa.
    async function translate(text) {
      if (cache.has(text)) return remember(cache, text, cache.get(text));
      if (isChecking()) await checked();
      if (translator) {
        try {
          return remember(cache, text, await translator.translate(text));
        } catch {
          // Misalnya paket bahasa baru saja dihapus Chrome. Periksa ulang.
          translator = null;
          setStatus("checking");
          if (now() - lastCheck > RECHECK_AFTER) start();
          else setStatus("unavailable");
        }
      }
      return translateOnline(text);
    }

    // Untuk baris subtitle: hanya baris terbaru yang menunggu giliran. Baris
    // yang sudah lewat dibatalkan (null) supaya dialog cepat tidak mengantre.
    let running = false;
    let waiting = null;

    // Dialog dua orang ("- Hai.\n- Halo.") diterjemahkan satu per satu, supaya
    // hasilnya tetap satu baris untuk tiap orang.
    async function translateTurns(text, recent) {
      if (isChecking()) await checked();
      const local = translator ? translateLocal : null;
      const all = text.split("\n");
      const turns = await Promise.all(
        all.map(async (turn, index) => {
          const [, dash, sentence] = turn.match(/^([-–]\s*)?(.*)$/);
          const before = [...recent, ...all.slice(0, index)];
          const clearer = local && (await clarify(sentence, before));
          const translation = await polish(clearer || sentence, translate, before, local);
          return translation && (dash ? "- " : "") + translation;
        })
      );
      return turns.every(Boolean) ? remember(lines, lineKey(text, recent), turns.join("\n")) : null;
    }

    // Baris yang sama bisa berbeda terjemahannya bila baris sebelumnya berbeda.
    const lineKey = (text, recent) => [...recent, text].join("\n\n");

    async function runQueue() {
      if (running || !waiting) return;
      running = true;
      const { text, recent, resolve } = waiting;
      waiting = null;
      resolve(await translateTurns(text, recent));
      running = false;
      runQueue();
    }

    // recent: baris-baris sebelumnya, yang terbaru di belakang.
    function translateLine(text, recent = []) {
      const key = lineKey(text, recent);
      if (lines.has(key)) return Promise.resolve(remember(lines, key, lines.get(key)));
      return new Promise((resolve) => {
        if (waiting) waiting.resolve(null);
        waiting = { text, recent, resolve };
        runQueue();
      });
    }

    function allowOnline(allowed) {
      onlineAllowed = allowed;
      onlineProblem = null;
      onlineRetryAt = 0;
      onChange();
    }

    const getState = () => ({ status, progress, activationFailed, onlineAllowed, onlineProblem });

    return { start, activate, translate, translateLine, allowOnline, getState };
  }

  const api = { createEngine };
  globalThis.NDS_TRANSLATOR = api;
  if (typeof module !== "undefined") module.exports = api;
})();
