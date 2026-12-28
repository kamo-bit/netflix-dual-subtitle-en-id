// Pengaturan yang dipakai bersama oleh popup, halaman Netflix, dan background.

(function () {
  const DEFAULTS = {
    enabled: true, // seluruh ekstensi aktif
    studyMode: false, // kata bisa diklik
    showExpressions: true, // petunjuk phrasal verb dan idiom
    blurTranslation: false, // terjemahan tersamar sampai dibuka
    autoPause: false, // video berhenti setelah tiap baris
    position: "below", // "below" atau "above"
    fontSize: 28,
    sceneModel: false, // Gemini Nano memperjelas kalimat menurut adegannya
    // Mengirim teks ke MyMemory bila terjemahan di komputer belum siap. Harus mati
    // sampai pengguna menyetujuinya sendiri: aturan Chrome Web Store, lihat PRIVACY.md.
    onlineFallback: false,
    onlineAsked: false, // pengguna sudah menjawab setuju atau tidak
  };
  const FONT_SIZE = { min: 18, max: 44 };

  // Email disimpan terpisah di storage.local supaya tidak ikut tersinkron.
  const EMAIL_KEY = "mymemoryEmail";

  // Nilai yang rusak atau tidak dikenal diganti dengan nilai bawaan.
  function clean(raw) {
    const result = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) {
      if (raw && typeof raw[key] === typeof DEFAULTS[key]) result[key] = raw[key];
    }
    if (!["below", "above"].includes(result.position)) result.position = DEFAULTS.position;
    result.fontSize = Math.min(FONT_SIZE.max, Math.max(FONT_SIZE.min, Math.round(result.fontSize) || DEFAULTS.fontSize));
    return result;
  }

  const load = async () => clean(await chrome.storage.sync.get(DEFAULTS));
  const save = (changes) => chrome.storage.sync.set(changes);

  const api = { DEFAULTS, FONT_SIZE, EMAIL_KEY, clean, load, save };
  globalThis.NDS_SETTINGS = api;
  if (typeof module !== "undefined") module.exports = api;
})();
