// Kata dan ungkapan yang disimpan pengguna, serta ekspornya ke CSV.

(function () {
  const KEY = "savedWords";

  async function load() {
    const stored = await chrome.storage.local.get(KEY);
    return Array.isArray(stored[KEY]) ? stored[KEY] : [];
  }

  // Perubahan dikerjakan bergantian. Tanpa ini, dua klik Hapus yang cepat bisa
  // saling menimpa dan kata pertama muncul lagi.
  let queue = Promise.resolve();
  function change(edit) {
    const task = queue.then(async () => {
      const items = await load();
      const next = edit(items);
      if (next) await chrome.storage.local.set({ [KEY]: next });
      return Boolean(next);
    });
    queue = task.catch(() => {});
    return task;
  }

  const same = (a, b) => a.word === b.word && a.sentence === b.sentence;

  // Mengembalikan false bila kata yang sama dari kalimat yang sama sudah ada.
  const add = (item) =>
    change((items) =>
      items.some((old) => same(old, item)) ? null : [...items, { ...item, savedAt: new Date().toISOString() }]
    );

  const remove = (list) => change((items) => items.filter((item) => !list.some((gone) => same(gone, item))));

  // Mengembalikan kata yang baru dihapus ke urutannya semula.
  const restore = (list) =>
    change((items) =>
      [...items, ...list.filter((item) => !items.some((old) => same(old, item)))].sort((a, b) =>
        String(a.savedAt).localeCompare(String(b.savedAt))
      )
    );

  function search(items, query) {
    const wanted = query.toLowerCase();
    return items.filter((item) =>
      [item.word, item.meaning, item.sentence, item.translation].some((text) =>
        String(text ?? "").toLowerCase().includes(wanted)
      )
    );
  }

  // Kata (huruf kecil) -> semua simpanannya, untuk mengenali kata yang muncul lagi.
  function groupByWord(items) {
    const groups = new Map();
    for (const item of items) {
      const key = String(item.word).toLowerCase();
      groups.set(key, [...(groups.get(key) || []), item]);
    }
    return groups;
  }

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

  async function download() {
    const csv = toCsv(await load());
    // \ufeff di awal membuat Excel membaca huruf khusus dengan benar.
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "kata-netflix.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const api = { KEY, load, add, remove, restore, search, groupByWord, toCsv, download };
  globalThis.NDS_VOCABULARY = api;
  if (typeof module !== "undefined") module.exports = api;
})();
