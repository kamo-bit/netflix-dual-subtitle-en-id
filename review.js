// Jadwal latihan kata tersimpan, dan mencari letak katanya di kalimat.
//
// Setiap kali ingat, jarak ke latihan berikutnya makin panjang. Kalau lupa,
// katanya muncul lagi besok dan jaraknya mulai dari awal.
//
// File ini tidak menyentuh halaman web, jadi bisa diuji dengan Node.

(function () {
  const isNode = typeof module !== "undefined";
  // Kamus hanya dipakai hideWord. Popup dan daftar kata cukup memuat file ini saja.
  if (isNode) for (const file of ["./expressions.js", "./meanings.js"]) require(file);

  const WAITS = [1, 3, 7, 14, 30, 60]; // hari, menurut step

  // "2026-12-26" menurut jam di komputer ini, jadi hari berganti tepat tengah malam.
  function dayOf(date) {
    const two = (number) => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  }

  // Kata yang belum pernah dilatih selalu siap.
  const isReady = (item, now = new Date()) => !item.due || item.due <= dayOf(now);

  // Yang jadwalnya paling lama lewat didahulukan, lalu yang belum pernah dilatih.
  const ready = (items, now) =>
    items.filter((item) => isReady(item, now)).sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));

  // Hasil latihan yang perlu dicatat: { step, due }, dan jaraknya dalam hari.
  function next(item, remembered, now = new Date()) {
    const step = remembered ? Math.min((item.step || 0) + 1, WAITS.length - 1) : 0;
    const days = WAITS[step];
    return { days, record: { step, due: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)) } };
  }

  // Latihan terdekat sesudah hari ini: { due, count }, atau null.
  function upcoming(items, now) {
    const waiting = items.filter((item) => !isReady(item, now)).map((item) => item.due).sort();
    return waiting.length ? { due: waiting[0], count: waiting.filter((due) => due === waiting[0]).length } : null;
  }

  // Letak kata di kalimatnya, juga bila bentuknya berubah: "leave" di "She left him."
  // Semua kemunculannya ikut, supaya jawabannya tidak terbaca di tempat lain.
  function findWord({ word, sentence, translation }) {
    const { findExpressions } = globalThis.NDS_EXPRESSIONS;
    const { findMeaning } = globalThis.NDS_MEANINGS;
    const wanted = word.toLowerCase();
    const isBase = (found) => Boolean(found) && found.base.toLowerCase() === wanted;
    const ranges = findExpressions(sentence).filter(isBase).flatMap((found) => found.ranges);
    for (const match of sentence.matchAll(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)) {
      const [form] = match;
      const start = match.index;
      if (ranges.some((range) => start >= range.start && start < range.end)) continue;
      if (form.toLowerCase() === wanted || isBase(findMeaning(sentence, start, form, translation))) {
        ranges.push({ start, end: start + form.length });
      }
    }
    return ranges.sort((a, b) => a.start - b.start);
  }

  // Kalimat dipotong menjadi [{ text, hidden }]. Setiap kata yang ditebak menjadi
  // satu potongan. Null bila katanya tidak ditemukan di kalimat itu.
  function hideWord(item) {
    const ranges = findWord(item);
    if (!ranges.length) return null;
    const pieces = [];
    const add = (text, hidden) => text && pieces.push({ text, hidden });
    let position = 0;
    for (const { start, end } of ranges) {
      add(item.sentence.slice(position, start), false);
      for (const text of item.sentence.slice(start, end).split(/(\s+)/)) add(text, /\S/.test(text));
      position = end;
    }
    add(item.sentence.slice(position), false);
    return pieces;
  }

  const api = { WAITS, dayOf, isReady, ready, next, upcoming, hideWord };
  globalThis.NDS_REVIEW = api;
  if (isNode) module.exports = api;
})();
