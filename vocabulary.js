// Kata dan ungkapan yang disimpan pengguna, serta ekspor dan impornya lewat CSV.
//
// Satu simpanan: { word, meaning, sentence, translation, savedAt, step, due }.
// step dan due baru ada setelah katanya pernah dilatih, lihat review.js.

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
  const byTime = (items) => items.sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt)));
  const restore = (list) =>
    change((items) => byTime([...items, ...list.filter((item) => !items.some((old) => same(old, item)))]));

  // Mencatat hasil latihan. Mengembalikan false bila katanya sudah dihapus.
  const update = (item, changes) =>
    change((items) =>
      items.some((old) => same(old, item)) ? items.map((old) => (same(old, item) ? { ...old, ...changes } : old)) : null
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

  // ---------- CSV ----------

  // Judul kolom di berkas -> nama di simpanan.
  const COLUMNS = {
    "kata": "word",
    "arti": "meaning",
    "kalimat": "sentence",
    "terjemahan": "translation",
    "waktu simpan": "savedAt",
    "tahap latihan": "step",
    "latihan berikutnya": "due",
  };

  // Tanda di awal seperti "-" atau "=" dibaca sebagai rumus oleh Excel.
  const csvText = (value) => String(value ?? "").replace(/^[\s=+\-@–—]+/, "").trim();

  function toCsv(items) {
    const rows = [Object.keys(COLUMNS), ...items.map((item) => Object.values(COLUMNS).map((name) => item[name]))];
    const field = (value) => `"${csvText(value).replace(/"/g, '""')}"`;
    return rows.map((row) => row.map(field).join(",")).join("\r\n") + "\r\n";
  }

  function readRows(text, separator) {
    const rows = [[]];
    let field = "";
    let quoted = false;
    const endField = () => {
      rows.at(-1).push(field.trim());
      field = "";
    };
    for (let i = 0; i < text.length; i++) {
      const letter = text[i];
      if (quoted) {
        if (letter !== '"') field += letter;
        else if (text[i + 1] === '"') field += text[i++]; // "" di dalam kutipan berarti satu "
        else quoted = false;
      } else if (letter === '"' && !field) quoted = true;
      else if (letter === separator) endField();
      else if (letter === "\n") {
        endField();
        rows.push([]);
      } else field += letter;
    }
    endField();
    return rows.filter((row) => row.some(Boolean));
  }

  // Membaca berkas hasil toCsv, juga setelah disimpan ulang oleh Excel, yang
  // bisa mengganti koma dengan titik koma. Gagal dengan pesan "not-a-list".
  function fromCsv(text) {
    const [[titles = [], ...rows]] = [",", ";", "\t"]
      .map((separator) => readRows(text.replace(/^\ufeff/, ""), separator))
      .sort((a, b) => (b[0]?.length || 0) - (a[0]?.length || 0));
    const names = titles.map((title) => COLUMNS[title.toLowerCase()]);
    if (!names.includes("word") || !names.includes("meaning")) throw new Error("not-a-list");

    return rows
      .map((row) => Object.fromEntries(names.map((name, i) => [name, row[i] || ""]).filter(([name]) => name)))
      .filter((item) => item.word)
      .map(({ word, meaning, sentence = "", translation = "", savedAt, step, due }) => ({
        word,
        meaning,
        sentence,
        translation,
        savedAt: Number.isNaN(Date.parse(savedAt)) ? new Date().toISOString() : new Date(savedAt).toISOString(),
        ...(/^\d+$/.test(step) && { step: Number(step) }),
        ...(/^\d{4}-\d\d-\d\d$/.test(due) && { due }),
      }));
  }

  // Menambahkan isi berkas tanpa menghapus yang sudah ada.
  async function merge(list) {
    const key = (item) => `${csvText(item.word)}\n${csvText(item.sentence)}`;
    let added = 0;
    await change((items) => {
      const result = [...items];
      const places = new Map(items.map((item, place) => [key(item), place]));
      for (const item of list) {
        const place = places.get(key(item));
        if (place === undefined) {
          places.set(key(item), result.push(item) - 1);
          added++;
        } else if (!result[place].due && item.due) {
          // Sudah ada, tetapi baru berkasnya yang mencatat hasil latihan.
          result[place] = { ...result[place], step: item.step, due: item.due };
        }
      }
      return byTime(result);
    });
    return { added, known: list.length - added };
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

  const api = { KEY, load, add, remove, restore, update, search, groupByWord, toCsv, fromCsv, merge, download };
  globalThis.NDS_VOCABULARY = api;
  if (typeof module !== "undefined") module.exports = api;
})();
