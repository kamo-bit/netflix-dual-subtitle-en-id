// Kata dan ungkapan yang disimpan pengguna, serta ekspornya ke CSV.

(function () {
  const KEY = "savedWords";

  async function load() {
    const stored = await chrome.storage.local.get(KEY);
    return Array.isArray(stored[KEY]) ? stored[KEY] : [];
  }

  // Mengembalikan false bila kata yang sama dari kalimat yang sama sudah ada.
  async function add(item) {
    const items = await load();
    if (items.some((old) => old.word === item.word && old.sentence === item.sentence)) return false;
    items.push({ ...item, savedAt: new Date().toISOString() });
    await chrome.storage.local.set({ [KEY]: items });
    return true;
  }

  const clear = () => chrome.storage.local.set({ [KEY]: [] });

  // Tanda di awal seperti "-" atau "=" dibaca sebagai rumus oleh Excel.
  function csvField(value) {
    const text = String(value ?? "").replace(/^[\s=+\-@–—]+/, "");
    return `"${text.replace(/"/g, '""')}"`;
  }

  function toCsv(items) {
    const rows = [
      ["kata", "arti", "kalimat", "terjemahan", "waktu simpan"],
      ...items.map((item) => [item.word, item.meaning, item.sentence, item.translation, item.savedAt]),
    ];
    return rows.map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
  }

  const api = { KEY, load, add, clear, toCsv };
  globalThis.NDS_VOCABULARY = api;
  if (typeof module !== "undefined") module.exports = api;
})();
