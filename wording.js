// Membantu mesin terjemahan supaya hasilnya wajar. Tiga langkah:
//
//   known(kalimat)   ucapan pendek yang terjemahannya sudah kita tulis sendiri
//                    "My bad, Tom." -> "Salahku, Tom."
//   plain(teks)      ungkapan diganti Inggris yang lugas sebelum diterjemahkan
//                    "He ripped you off." -> "He cheated you."
//   casual(hasil)    sapaan disamakan menjadi aku/kamu
//                    "Saya melihat Anda." -> "Aku melihatmu."
//
// Bagian yang bergantung pada baris sebelumnya ada di context.js dan nearby.js.
// Datanya ada di phrasebook.js. Berkas ini tidak menyentuh halaman.

(function () {
  const inNode = typeof module !== "undefined";
  const phrasebook = inNode ? require("./phrasebook.js") : globalThis.NDS_PHRASEBOOK;
  const expressions = inNode ? require("./expressions.js") : globalThis.NDS_EXPRESSIONS;
  const context = inNode ? require("./context.js") : globalThis.NDS_CONTEXT;
  const captions = inNode ? require("./captions.js") : globalThis.NDS_CAPTIONS;
  const nearby = inNode ? require("./nearby.js") : globalThis.NDS_NEARBY;

  const words = (text) => new Set(text.split(/\s+/).filter(Boolean));
  const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
  const startsWithCapital = (text) => /^[^\p{L}]*\p{Lu}/u.test(text);

  // ---------- Ucapan pendek ----------

  const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);
  const TITLES = { "mr.": "Pak", mr: "Pak", "mrs.": "Bu", mrs: "Bu", "ms.": "Bu", ms: "Bu", miss: "Nona", "dr.": "Dokter", detective: "Detektif" };

  // "Tom", "Mr. Alvarez", "man". Mengembalikan null bila bukan panggilan.
  function vocative(text) {
    const known = own(phrasebook.VOCATIVES, text.toLowerCase());
    if (known) return known;
    const [, title, name] = text.match(/^(?:(\S+)\s+)?(\p{Lu}[\p{L}'-]+)$/u) || [];
    if (!name) return null;
    if (!title) return name;
    const translated = own(TITLES, title.toLowerCase());
    return translated ? `${translated} ${name}` : null;
  }

  // Di awal kalimat semua kata berhuruf besar, jadi "Tonight, ..." belum tentu nama.
  const calledFirst = (text) => (own(phrasebook.VOCATIVES, text.toLowerCase()) || /\s/.test(text) || context.knowsName(text) ? vocative(text) : null);

  // "Did he?", "It is?": bertanya balik, bukan pertanyaan sungguhan.
  const ECHO = /^(?:(?:is|was|are|were|do|does|did|have|has) (?:he|she|it|they|you|we|i|that)|(?:he|she|it|they|you|we|that) (?:is|was|are|were|do|does|did|have|has))$/;

  // lists: daftar ucapan, yang paling cocok dengan adegannya di depan.
  // inside: bukan awal kalimat, jadi huruf besarnya memang menandakan nama.
  function knownPhrase(text, isQuestion, lists, previous, inside = false) {
    const key = text.toLowerCase();
    if (isQuestion && ECHO.test(key)) return "benarkah";
    const replied = (!isQuestion || /^what (?:about |is it$)/.test(key)) && context.answer(text, previous);
    if (replied) return replied;
    for (const list of lists) {
      const found = (isQuestion && own(list, key + "?")) || own(list, key);
      if (found) return found;
    }

    const opener = text.match(/^(.+?),\s+(.+)$/) || text.match(/^(oh|hey|well|okay|ok|yeah)\s+(.+)$/i);
    if (opener) {
      // "Saturday, was it?" bukan memanggil orang bernama Saturday.
      const isEcho = ECHO.test(opener[2].toLowerCase());
      const first = own(phrasebook.OPENERS, opener[1].toLowerCase()) || (!isEcho && (inside ? vocative(opener[1]) : calledFirst(opener[1])));
      const rest = first && knownPhrase(opener[2], isQuestion, lists, previous, true);
      // "Yes, I did." cukup "Ya.", tetapi "No, no." tetap "Tidak, tidak."
      if (rest && rest === first && opener[1].toLowerCase() !== opener[2].toLowerCase()) return rest;
      if (rest) return `${first}, ${rest}`;
    }
    const called = text.match(/^(.+),\s+([^,]+)$/);
    if (called) {
      const name = vocative(called[2]);
      const rest = name && knownPhrase(called[1], isQuestion, lists, previous);
      if (rest) return `${rest}, ${name}`;
    }
    return null;
  }

  // Hanya bila berdiri sendiri: "Now!" tetapi bukan "Six, now."
  const ALONE = { now: "sekarang", yet: "belum" };

  // Terjemahan satu kalimat utuh, atau null bila tidak dikenal.
  // scene: ucapan khusus adegan ini. previous: kalimat sebelum ini.
  function known(sentence, { scene = [], previous = "" } = {}) {
    const [, before, body, after] = sentence.replace(/[’‘]/g, "'").match(/^(["“\s]*)(.*?)([\s.!?…,"”]*)$/s);
    if (!body) return null;
    const found = own(ALONE, body.toLowerCase()) || knownPhrase(body.replace(/\s+/g, " "), after.includes("?"), [...scene, phrasebook.LINES], previous);
    if (!found) return null;
    return before + (startsWithCapital(body) ? capitalize(found) : found) + after;
  }

  // Memecah menjadi kalimat. Keterangan "[sighs]" menjadi bagian sendiri.
  // Titik sesudah "Mr." atau "Dr." bukan akhir kalimat.
  function sentences(text) {
    const parts = text.split(/(?<=[\])])\s+|(?<=[.!?…]["”]?)(?<!\b(?:Mrs?|Ms|Dr|St|Lt|Sgt|Capt|Prof|Gen|Col|Rev)\.)\s+(?=["“'[(]?\p{Lu})/u);
    return parts.filter(Boolean);
  }

  // ---------- Ungkapan menjadi Inggris yang lugas ----------

  const plainByBase = new Map();
  [
    [phrasebook.VERBS, true],
    [phrasebook.FIXED, false],
  ].forEach(([list, isVerb]) =>
    list.forEach(([base, template, meaning = null]) => {
      if (!plainByBase.has(base)) plainByBase.set(base, []);
      plainByBase.get(base).push({ template, meaning, isVerb });
    })
  );

  // dasar: [lampau, bentuk ketiga]
  const IRREGULAR = {
    become: ["became", "become"], break: ["broke", "broken"], buy: ["bought", "bought"], catch: ["caught", "caught"],
    do: ["did", "done"], fall: ["fell", "fallen"], fight: ["fought", "fought"], feel: ["felt", "felt"], find: ["found", "found"], get: ["got", "gotten"],
    give: ["gave", "given"], go: ["went", "gone"], have: ["had", "had"], hear: ["heard", "heard"], hide: ["hid", "hidden"],
    hurt: ["hurt", "hurt"], keep: ["kept", "kept"], bring: ["brought", "brought"], cost: ["cost", "cost"], leave: ["left", "left"], let: ["let", "let"], make: ["made", "made"],
    mean: ["meant", "meant"], meet: ["met", "met"], pay: ["paid", "paid"], quit: ["quit", "quit"], say: ["said", "said"],
    show: ["showed", "shown"], spend: ["spent", "spent"], steal: ["stole", "stolen"], take: ["took", "taken"],
    tell: ["told", "told"], think: ["thought", "thought"], understand: ["understood", "understood"], wake: ["woke", "woken"],
  };
  const DOUBLED = words("stop drag skip get let quit admit expel rob");
  // Kata kerja yang bentuk lampaunya sama dengan bentuk dasarnya: "he hit on her".
  const UNCHANGED = words("beat bet burst cost cut hit hurt let put quit set shut split spread");
  const ADVERBS = words("accidentally completely secretly"); // boleh mendahului kata kerja di padanan
  const PARTICIPLES = words(
    "been beaten bitten blown broken chosen done drawn driven eaten fallen flown forgotten given gone gotten grown " +
      "hidden known ridden seen shaken shown spoken stolen sworn taken thrown torn woken worn written"
  );
  const PERFECT = words("have has had having be been being is are was were am get gets got getting");
  const DO_FORMS = words("do does did don't doesn't didn't");
  const HELPERS = words(
    "to will would can could should shall must may might let let's please gonna won't wouldn't can't cannot couldn't shouldn't " +
      "mustn't not don't never and or just better so then now please if when 'll"
  );
  const SKIPPED = words("just really always never all both totally completely still even also not finally ever already almost probably");

  function conjugate(verb, form) {
    if (form === "base") return verb;
    if (form === "s") {
      if (verb === "have") return "has";
      if (/[^aeiou]y$/.test(verb)) return verb.slice(0, -1) + "ies";
      return verb + (/(s|sh|ch|x|z|o)$/.test(verb) ? "es" : "s");
    }
    const doubled = DOUBLED.has(verb) ? verb + verb.slice(-1) : verb;
    if (form === "ing") {
      if (verb.endsWith("ie")) return verb.slice(0, -2) + "ying";
      return (/[^e]e$/.test(verb) ? verb.slice(0, -1) : doubled) + "ing";
    }
    if (IRREGULAR[verb]) return IRREGULAR[verb][form === "past" ? 0 : 1];
    if (verb.endsWith("e")) return verb + "d";
    if (/[^aeiou]y$/.test(verb)) return verb.slice(0, -1) + "ied";
    return doubled + "ed";
  }

  // Kata sebelum tokens[index], tanpa kata keterangan seperti "just".
  function wordBefore(tokens, index) {
    for (let i = index; i > 0 && !tokens[i].hardBreak; i--) {
      if (!SKIPPED.has(tokens[i - 1].lower)) return tokens[i - 1].lower;
    }
    return null;
  }

  // "to", "don't", "let's", "I'll": sesudahnya selalu bentuk dasar.
  const isHelper = (word) => HELPERS.has(word) || /'ll$/.test(word);

  // Bentuk kata kerja di kalimat asli: base, s, ing, past, atau done.
  function verbForm(tokens, index, baseVerb) {
    const verb = tokens[index].lower;
    const before = wordBefore(tokens, index);
    const perfect = before !== null && !isHelper(before) && (PERFECT.has(before) || /'(ve|d|s|re|m)$/.test(before));
    if (/ing$/.test(verb) && verb !== baseVerb) return "ing";
    if (verb === baseVerb) {
      if (!UNCHANGED.has(verb)) return "base";
      if (perfect) return "done";
      const helped = tokens.slice(Math.max(0, index - 4), index).some((token) => isHelper(token.lower) || DO_FORMS.has(token.lower));
      return before === null || before === "you" || helped ? "base" : "past";
    }
    if (/s$/.test(verb)) return "s";
    return perfect || PARTICIPLES.has(verb) ? "done" : "past";
  }

  // "be" berubah menurut pelakunya. null bila kalimatnya jadi janggal ("didn't be").
  function formOfBe(tokens, index, form) {
    if (form === "ing") return "being";
    if (form === "done") return "been";
    if (form === "s") return "is";
    const before = wordBefore(tokens, index);
    const helpers = tokens.slice(Math.max(0, index - 4), index).map((token) => token.lower);
    if (helpers.some((helper) => DO_FORMS.has(helper))) return null;
    const plural = ["you", "we", "they"].includes(before);
    if (form === "past") return plural ? "were" : "was";
    if (before === null || helpers.some(isHelper)) return "be";
    return before === "i" ? "am" : "are";
  }

  const OBJECT_FORM = { my: "me", your: "you", his: "him", her: "her", its: "it", our: "us", their: "them" };
  const asObject = (owner) => OBJECT_FORM[owner.toLowerCase()] || owner.replace(/['’]s?$/, "");

  // Menyusun pengganti untuk satu ungkapan, atau null bila tidak bisa.
  function replacement(text, tokens, found) {
    const options = plainByBase.get(found.base);
    if (!options) return null;
    const option =
      options.find((item) => item.meaning === found.meaning) ||
      (found.meaning === found.meanings[0] && options.find((item) => !item.meaning));
    if (!option) return null;

    const object = found.object ? text.slice(found.object.start, found.object.end) : "";
    const [withObject, withoutObject = withObject] = option.template.split("|");
    let plain = object ? withObject : withoutObject;
    if (!plain) return null; // "a new lead on him" bukan "lead him on"
    const needsObject = /[~&@]/.test(option.template);
    if (found.type === "pv" && !needsObject && !found.alone) return null; // "space out the chairs"
    let start = Math.min(found.start, found.object ? found.object.start : found.start);

    if (object && !/[~&@]/.test(plain) && !/\byour(self)?\b|someone's/.test(found.base)) return null;
    if (!object && /[~&@]./.test(plain)) return null; // objek wajib ada di tengah
    if (plain.startsWith("<")) {
      if (!found.first) return null;
      plain = plain.slice(1);
      start = tokens[found.first - 1].start;
    }

    const form = option.isVerb ? verbForm(tokens, found.first, found.base.split(" ")[0]) : "base";
    // "He got kicked out" dan "details to iron out" boleh tanpa objek,
    // "the lid might drop off" tidak.
    const isAfterTo = wordBefore(tokens, found.first) === "to";
    if (needsObject && found.alone && form !== "done" && !isAfterTo) return null;
    if (/&/.test(option.template) && !found.person && !found.alone) return null; // "lead the horse on"

    if (option.isVerb) {
      const parts = plain.split(" ");
      const at = ADVERBS.has(parts[0]) ? 1 : 0;
      const baseVerb = found.base.split(" ")[0];
      const isGot = baseVerb === "have" && tokens[found.first].lower === "got";
      if (isGot) {
        if (parts[at] !== "have") return null;
        parts[at] = "got";
      } else {
        const before = wordBefore(tokens, found.first);
        if (form === "base" && before && !isHelper(before) && /^(am|is|are|was|were|be)$|'(s|re|m)$/.test(before)) return null; // "the shelf is level with"
        parts[at] = parts[at] === "be" ? formOfBe(tokens, found.first, form) : conjugate(parts[at], form);
        if (!parts[at]) return null;
      }
      plain = parts.join(" ");
    }

    plain = plain.replace(/[~&]/, () => object).replace("@", () => asObject(object)).trim();
    if (/ well$/.test(plain) && /^\s+(fine|great|okay|perfectly|better|well)\b/i.test(text.slice(found.end))) return null; // "worked out fine"
    if (/^\p{Lu}/u.test(text.slice(start)) && !/^I\b/.test(text.slice(start))) plain = capitalize(plain);
    return { start, end: found.end, plain };
  }

  function plain(text) {
    const found = expressions.findExpressions(text);
    if (!found.length) return text;
    const tokens = expressions.tokenize(text);
    let result = text;
    let limit = text.length;
    found
      .map((item) => replacement(text, tokens, item))
      .filter(Boolean)
      .sort((a, b) => b.start - a.start)
      .forEach((item) => {
        if (item.end > limit) return;
        result = result.slice(0, item.start) + item.plain + result.slice(item.end);
        limit = item.start;
      });
    return result;
  }

  // ---------- Sapaan aku/kamu ----------

  // Kata yang bila diikuti "saya/Anda" berarti pelaku, bukan pemilik atau objek:
  // "jika saya", "yang Anda", "bisa saya".
  const BEFORE_SUBJECT = words(
    "jika kalau bila apakah bahwa yang ketika saat karena sebab sebelum sesudah setelah sejak sampai hingga dan atau tapi " +
      "tetapi namun jadi maka agar supaya mungkin apa siapa mengapa kenapa bagaimana kapan mana sekarang nanti tadi lalu " +
      "kemudian pikir kira lama bukan tidak belum jangan adalah juga hanya cuma bahkan seperti ya oh hei oke baik maaf tolong biarkan biar bisa " +
      "akan harus ingin mau sudah telah pernah sedang masih boleh dapat perlu itu ini sana sini situ dia mereka kami kita aku " +
      "kamu semua begitu sebagai daripada selain kecuali termasuk andai seandainya seolah meskipun walaupun sementara " +
      "selama lagi pun saja terserah tahu beri kasih beritahu halo hai tentu pasti benar memang sayangnya untungnya seharusnya " +
      "sebaiknya ternyata akhirnya hari kali waktu tempat cara antara berapa sama biasanya kadang selalu dulu"
  );
  // Sesudah kata ini, "saya/Anda" selalu objek atau pemilik.
  const BEFORE_OBJECT = words(
    "pada kepada dengan dari oleh bagi menurut terhadap tentang milik diri bersama untuk demi tanpa padaku di"
  );
  // Kata benda yang lazim dimiliki, jadi "ayah saya bilang" -> "ayahku bilang".
  const OWNED = words(
    "ayah ibu bapak mama papa kakak adik saudara saudari suami istri anak putra putri mantan pacar kekasih tunangan teman sahabat " +
      "bos paman bibi kakek nenek sepupu keponakan menantu mertua tua keluarga klien rekan mitra pengacara dokter guru pasien " +
      "nama hidup rumah kamar dapur apartemen tetangga kuburan alarm kantor mobil motor telepon ponsel nomor uang dompet tas kunci baju jaket sepatu gaun celana " +
      "kepala tangan kaki lutut punggung leher jari hidung bahu perut mata mulut hati jantung wajah rambut telinga tubuh badan darah otak pikiran perasaan suara " +
      "pekerjaan kerja masalah kesalahan salah esai pohon sepeda meja kursi ide rencana impian mimpi rahasia cerita keputusan pendapat urusan tugas tanggung " +
      "jawab kesempatan pernikahan pesta kopi makanan minuman kue buku surat pesan foto komputer laptop kucing anjing bayi gadis " +
      "istrinya giliran maksud tujuan alasan janji cinta kepercayaan bantuan dukungan perhatian kehidupan masa kondisi pertanyaan " +
      "mikrofon asli kuda sapi ternak pedang perahu toko restoran loker lemari buku topi helm handuk sofa selimut bantal koper paspor tiket dokumen laporan proyek gitar gigi " +
      "jawaban permintaan tim kelas sekolah kota negara tanah kapal senjata pistol pisau"
  );
  // Kata yang boleh menyusul objek: "melihat Anda di sana" -> "melihatmu di sana".
  const AFTER_OBJECT = words(
    "di ke dari dan atau tapi tetapi karena untuk dengan pada kepada sekarang lagi hari malam pagi siang sore besok kemarin " +
      "nanti tadi juga saja itu ini sebelum setelah sejak selama saat ketika jika kalau yang sampai seperti sebagai tentang " +
      "bahwa dalam oleh tanpa agar supaya begitu sendirian kembali keluar masuk pergi pulang selamanya dulu terlalu lebih secara " +
      "sepanjang setiap tiap satu dua tiga beberapa sesuatu apa bagaimana mengapa kenapa siapa kapan sekali"
  );

  const PLAIN = { saya: "aku", anda: "kamu" };
  const SUFFIX = { saya: "ku", anda: "mu" };

  // Bila kalimat Inggrisnya hanya berisi "my" tanpa "I" atau "me", setiap "saya"
  // di terjemahannya pasti pemilik: "Pasangan saya di luar" -> "Pasanganku di luar".
  function ownersIn(source) {
    return {
      saya: /\b(?:my|mine)\b/i.test(source) && !/\b(?:i|me|myself)\b/i.test(source),
      anda: /\byours?\b/i.test(source) && !/\b(?:you|yourself)\b/i.test(source),
    };
  }

  function casual(text, source = "") {
    const onlyOwner = ownersIn(source);
    return text
      .replace(/-Nya\b/g, "nya")
      .replace(/\b(Anda|kau|kamu) (semua|semuanya|berdua|bertiga)\b/gi, (match, who, count, offset) =>
        (/^\p{Lu}/u.test(who) && startsSentence(text, offset) ? "Kalian " : "kalian ") + count
      )
      .replace(/(?:(\p{L}+) )?\b(saya|anda)\b(?! (?:semua|berdua))(?=(?: (\p{L}+))?)/giu, (match, before, who, next, offset) => {
        const key = who.toLowerCase();
        if (!before) return startsSentence(text, offset) ? capitalize(PLAIN[key]) : PLAIN[key];
        const previous = before.toLowerCase();
        const following = next && next.toLowerCase();
        const starts = /^\p{Lu}/u.test(before);
        const closes = !following || AFTER_OBJECT.has(following);

        let joined;
        if (/\bseberapa $/i.test(text.slice(0, offset))) joined = false; // "seberapa yakin kamu"
        else if (["menurut", "milik", "diri"].includes(previous) || OWNED.has(previous)) joined = true;
        else if (onlyOwner[key] && !BEFORE_SUBJECT.has(previous) && /\p{L}{3}/u.test(before)) joined = true;
        else if (BEFORE_SUBJECT.has(previous) || /(kah|lah|nya|ku|mu)$/.test(previous)) joined = false;
        else if (previous === "di" || previous === "untuk") joined = previous === "untuk" && closes;
        else if (BEFORE_OBJECT.has(previous) || /^(pe|ke)\p{L}{3,}an$/u.test(previous)) joined = true;
        // "bertemu aku", "lupakan aku", tetapi "melihatku", "memberikanku".
        else if (/^(ber|ter(?!akhir))/.test(previous) || /^(?!me).*kan$/.test(previous)) joined = false;
        else joined = closes && !starts && before.length > 3;
        return joined ? before + SUFFIX[key] : `${before} ${PLAIN[key]}`;
      })
      .replace(/\bpercaya([km]u)\b/gi, (match, end) => match.slice(0, -2) + " pada" + end) // "Aku percaya padamu."
      .replace(/\b(?:eng)?kau(lah)?\b/gi, (match, suffix = "", offset, whole) => (startsSentence(whole, offset) ? "Kamu" : "kamu") + suffix);
  }

  const startsSentence = (text, offset) => /(^|[.!?…:]["”]?\s|\n)[\s"“'([\-–]*$/.test(text.slice(0, offset));

  // ---------- Gabungan ----------

  const RECENT_LINES = 8; // baris yang kalimatnya boleh dipakai sebagai sambungan

  // "Fair enough, I'll drive." -> "Baiklah, masuk akal," dan "I'll drive."
  // Pembuka biasa seperti "Oh," dan "Well," tidak perlu dipisah.
  function splitOpening(sentence, hints) {
    const [, first, rest] = sentence.match(/^([^,]+),\s+(\S+\s.+)$/s) || [];
    if (/^\S+n['’]t \S+\?$/.test(rest)) return null; // "You did, didn't you?"
    const ready = first && !own(phrasebook.OPENERS, first.toLowerCase()) && known(first, hints);
    if (!ready) return null;
    // "Give it up, man, she's not interested." Panggilannya ikut kalimat pertama.
    const [, called, tail] = rest.match(/^([^,]+),\s+(\S+\s.+)$/s) || [];
    const name = called && own(phrasebook.VOCATIVES, called.toLowerCase());
    return name ? { ready: `${ready}, ${name},`, rest: tail } : { ready: ready + ",", rest };
  }

  // Apakah kata pertamanya nama, jadi tetap huruf besar di tengah kalimat?
  const keepsCapital = (source) => /^\p{Lu}/u.test(source) && !/^I\b/.test(source);

  const ACRONYMS = new Set("TV AC AS HP SD SMP SMA KTP SIM ATM DNA FBI CIA PBB PHK UGD ICU TKP HR GPS USB CCTV VIP CEO WC PR NYPD IRS HIV AIDS".split(" "));

  const KEEPS_CAPITAL = words("Tuhan Allah Pak Bu Nak Ayah Ibu Yang Mulia Baginda Raja Ratu Nabi Alkitab Natal Tahun Baru Inggris Indonesia Amerika Prancis Spanyol Italia Rusia Cina Jepang");

  // Ejaan yang sering keliru dari mesin.
  const SPELLING = [
    [/\b(di|ke|dari)mana\b/gi, "$1 mana"],
    [/\bdi(sini|sana|situ|atas|bawah|dalam|luar|belakang|depan)\b/gi, "di $1"],
    [/\b(ini|itu) adalah (?=\p{L})/giu, "$1 "], // "Ini adalah Tom." -> "Ini Tom."
  ];

  // Kalimat perintah sering diterjemahkan dengan "me-": "Mengubah arah." Hanya kata
  // kerja di daftar ini yang dikembalikan ke bentuk perintah: "Ubah arah."
  const COMMANDS = new Map();
  words(
    "amankan ambil angkat antar atur awasi baca bagikan bakar biasakan balas batalkan bawa bayar beli beri berikan bersihkan buka buang buat bunuh cari coba cuci cium " +
      "dapatkan dengarkan dorong gali ganti gunakan hancurkan hentikan hitung hubungi ikat ikuti isi jaga jawab jatuhkan jauhi jelaskan jual kejar kembalikan " +
      "kirim kumpulkan kunci kurangi lacak lakukan lempar lepaskan letakkan lihat lindungi lupakan masukkan masak matikan mainkan minta mulai nyalakan panggil pakai pasang " +
      "pegang periksa pilih pindahkan potong pukul putar rekam rebut sembunyikan simpan singkirkan siapkan setel sewa selesaikan tahan tandatangani tangkap tanyakan " +
      "tarik tembak telepon temukan temui temani tekan terima tinggalkan tulis tunjukkan turunkan tutup ubah ucapkan ulangi urus usir " +
      "serahkan habiskan hapus bantu biarkan bayangkan buktikan catat dekati gosok hidupkan ingat ingatkan jalankan jemput katakan keluarkan kenakan keringkan keraskan " +
      "lanjutkan lewati maafkan naikkan nikmati pastikan pesan peluk pikirkan pinjamkan rapikan rasakan robek sampaikan sebutkan sentuh siram taruh tandai tawarkan tonton " +
      "tuangkan turuti undang usap cicipi laporkan redupkan bungkus dorong seret"
  ).forEach((verb) => {
    const melted = { k: "meng", p: "mem", t: "men", s: "meny" }[verb[0]];
    const prefix = /^[aiueogh]/.test(verb) ? "meng" : /^[bf]/.test(verb) ? "mem" : /^[djcz]/.test(verb) ? "men" : "me";
    COMMANDS.set(melted ? melted + verb.slice(1) : prefix + verb, verb);
  });
  words("perhatikan perlihatkan percepat perkenalkan pertimbangkan percayai").forEach((verb) => COMMANDS.set("mem" + verb, verb));
  COMMANDS.set("mempertahankan", "pertahankan").set("memperbaiki", "perbaiki").set("memperlambat", "perlambat");

  // "Then keep it." -> "Kalau begitu, simpan saja." Bukan "Then he left."
  const THEN = /^then (?!(?:he|she|it|they|the|a|an|this|that|these|those|one|everything|everyone|everybody|someone|somebody|my|his|her|their|our|your|why|how|what|who|where|when|came|again)\b|(?!I\b)(?-i:\p{Lu}))(?:(?:i|we|you)(?:'ll|'d| will| can| can't| should| must| have| need| had better|'ve got|'re| are|'m| am)\b|(?!(?:i|we|you)\b))/iu;
  const then = (translation, source) =>
    THEN.test(source) ? translation.replace(/^(?:kemudian|lalu|maka),? /i, "Kalau begitu, ") : translation;

  // "Says he didn't." bukan perintah; "Pass the ball." perintah.
  const NOT_COMMAND = /^[^\p{L}]*(?:to|i|you|he|she|we|they|it|\p{L}+ing|\p{L}+[^su\P{L}]s|(?!need|feed|speed)\p{L}{2,}ed)\b(?!')/iu;
  // "Don't be polite. Pick something." -> kalimat kedua juga diperiksa.
  function command(translation, source) {
    const [spoken, translated] = [sentences(source), translation.split(/(?<=[.!?…]["”]?)\s+/)];
    if (spoken.length === 1 || spoken.length !== translated.length) return commandOne(translation, spoken[0] || source);
    return translated.map((sentence, index) => commandOne(sentence, spoken[index])).join(" ");
  }

  function commandOne(translation, source) {
    if (NOT_COMMAND.test(source)) return translation;
    return translation.replace(/(?<=^(?:Kalau begitu, )?)\p{L}+/gu, (word, offset, whole) => {
      if (!offset && whole.startsWith("Kalau begitu, ")) return word;
      const bare = word.toLowerCase().replace(/nya$/, "");
      const verb = COMMANDS.get(word.toLowerCase()) || COMMANDS.get(bare);
      if (!verb) return word;
      const object = COMMANDS.has(word.toLowerCase()) ? "" : /\b(?:him|her)\b/i.test(source) ? " dia" : " itu"; // "Mengikutinya." -> "Ikuti dia."
      return (startsWithCapital(word) ? capitalize(verb) : verb) + object;
    });
  }

  // "Duduk, tolong." -> "Tolong duduk." dan "Tolong beri garam, tolong." -> cukup satu.
  function please(translation, source) {
    if (/^tolong\b/i.test(translation)) return translation.replace(/, tolong(?=[.,!?]|$)/i, "");
    if (/^[^\p{L}]*(?:yes|no|yeah|oh|i|i'\w+|you|he|she|we|they|it|what|who|where|why|how|can|could|will|would|may|if)\b/i.test(source)) return translation;
    const [, first, rest] = translation.match(/^([^,.?!]+), tolong((?:, \p{Lu}\p{L}*(?: \p{Lu}\p{L}*)?)?[.!]?)$/u) || [];
    if (!first) return translation;
    return "Tolong " + (source.includes(first.split(" ")[0]) ? first : first.replace(/\p{L}/u, (letter) => letter.toLowerCase())) + rest;
  }

  // Mesin kadang menulis "APA?" untuk "What?", atau lupa huruf besar di awal kalimat.
  function tidy(translation, source, active = []) {
    const isOld = active.includes("western") || active.includes("royal");
    let text = translation;
    if (!/\p{Lu}{2}/u.test(source)) text = text.replace(/\p{Lu}{2,}(?!\p{L})/gu, (word) => (ACRONYMS.has(word) ? word : word.toLowerCase()));
    text = SPELLING.reduce((result, [wrong, right]) => result.replace(wrong, right), text);
    if (/\bMr\b/.test(source)) text = text.replace(/\b(?:Tn\.?|Mr\.?|Tuan) (?=\p{Lu})/gu, isOld ? "Tuan " : "Pak ");
    if (/\bM(?:r)?s\b/.test(source)) text = text.replace(/\b(?:Ny\.?|Mrs\.?|Ms\.?|Nyonya|Nona) (?=\p{Lu})/gu, isOld ? "Nyonya " : "Bu ");
    // Huruf besar yang tidak ada alasannya: "Apakah kamu Marah?"
    if (!/(?<=[\p{Ll}\d,;:'] )(?!I\b)\p{Lu}/u.test(source) && !/\p{Lu}{2}/u.test(source)) {
      text = text.replace(/(?<=\p{L} )(\p{Lu})(\p{Ll}+)/gu, (word, first, rest) =>
        KEEPS_CAPITAL.has(word) || source.includes(word) ? word : first.toLowerCase() + rest
      );
    }
    // Nama yang kehilangan huruf besarnya: "Bagaimana dengan novak?"
    for (const [name] of source.matchAll(/(?<=[\p{Ll},] )\p{Lu}\p{Ll}{2,}/gu)) {
      if (!text.includes(name)) text = text.replace(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "giu"), name);
    }
    text = text.replace(/(?<!\.)([.!?]["”]? )(\p{Ll})/gu, (match, end, letter) => end + letter.toUpperCase());
    text = text.replace(/, (ayah|ibu|nenek|kakek|paman|bibi|dokter|detektif|kapten|sersan|letnan|profesor|hakim)(?=[.,?!]|$)/g, (all, who) => ", " + capitalize(who)); // sapaan
    if (/\bplease\b/i.test(source)) text = please(text, source);
    if (/^[^\p{L}]*\d/u.test(text)) return text;
    if (startsWithCapital(source)) return capitalize(text);
    // Sambungan dari baris sebelumnya: "because I was afraid." tetap huruf kecil.
    const [firstWord] = text.match(/\p{L}+/u) || [""];
    return source.includes(firstWord) ? text : text.replace(/\p{L}/u, (letter) => letter.toLowerCase());
  }

  const withoutDash = (turn) => turn.replace(/^[-–]\s*/, "");
  // Baris yang belum selesai, disambung baris berikutnya: "I never told him"
  const isUnfinished = (sentence) => /[\p{L}\d,;'’]$/u.test(sentence) && /\p{Ll}/u.test(sentence);

  // Menerjemahkan satu kalimat atau lebih. ask(teks) = mesin terjemahan.
  // recent: baris-baris sebelumnya, yang terbaru di belakang.
  // local(teks): mesin di komputer ini, untuk membaca kalimat sebelumnya (lihat
  // nearby.js). Tanpa ini, tiap kalimat diterjemahkan sendirian.
  // Mengembalikan null bila mesin belum bisa menerjemahkan.
  async function translate(text, ask, recent = [], local = null) {
    const active = context.topics([...recent, text]);
    const scene = context.linesFor(active);
    const familiar = context.familiarNames([...recent, text]);
    let previous = recent.length ? sentences(withoutDash(recent.at(-1).split("\n").at(-1))).at(-1) || "" : "";
    let unfinished = isUnfinished(previous) ? previous : "";
    const before = recent.slice(-RECENT_LINES).flatMap((line) => line.split("\n").flatMap((turn) => sentences(withoutDash(turn)))).filter((sentence) => !captions.isCaption(sentence));

    // Tanpa mesin lokal, kalimat yang berurutan dikirim bersama supaya tidak
    // banyak permintaan online. "I just... I mean it." juga tidak dipisah.
    const continues = (last) => last && last.ready === null && (!local || /(?:\.{3}|…)$/.test(last.source));
    const pieces = [];
    sentences(text).forEach((sentence) => {
      const hints = { scene, previous };
      // Nama yang dipanggil sendirian: "Danny!" Mesin sering salah mengira itu kata biasa.
      const ready = captions.caption(sentence, active) || (context.isName(sentence, familiar) ? sentence : known(sentence, hints));
      const opening = ready === null && splitOpening(sentence, hints);
      const last = pieces[pieces.length - 1];
      if (opening) pieces.push({ ready: opening.ready }, { source: opening.rest, ready: null, inside: true, before: [...before], unfinished: "" });
      else if (ready === null && continues(last)) last.source += " " + sentence;
      else pieces.push({ source: sentence, ready, before: [...before], unfinished });
      previous = sentence;
      unfinished = "";
      if (!captions.isCaption(sentence)) before.push(sentence);
    });

    const translated = await Promise.all(
      pieces.map(async ({ source, ready, inside, before: earlier, unfinished: start }) => {
        if (ready !== null) return ready;
        const clear = plain(context.clarify(source, active));
        // "[call bell ringing]" bukan ucapan, jadi tidak disambung dengan ucapan.
        const inScene = (sentence) => captions.isCaption(source) ? ask(sentence) : nearby.translate(sentence, { ask, local, before: earlier, unfinished: start, tidy: (result) => casual(result, sentence) });
        const answer = await context.keepNames(clear, inScene, familiar);
        if (!answer) return null;
        const right = context.inclusive(context.correct(command(then(answer, clear), clear), clear, active), local ? text : source, active);
        const result = tidy(casual(context.things(right, source, recent), source), source, active);
        return inside && !keepsCapital(source) ? result.replace(/\p{L}/u, (letter) => letter.toLowerCase()) : result;
      })
    );
    return translated.every(Boolean) ? translated.join(" ") : null;
  }

  const api = { known, plain, casual, translate };
  globalThis.NDS_WORDING = api;
  if (inNode) module.exports = api;
})();
