// Mesin phrasal verb dan idiom.
//
// Tugasnya: menerima satu baris subtitle Inggris, menemukan ungkapan di
// dalamnya, lalu memilih arti Indonesia yang paling cocok dengan kalimatnya.
//
// File ini tidak menyentuh halaman web maupun fitur Chrome, jadi bisa diuji
// dengan Node. Kamusnya ada di dictionary.js dan harus dimuat lebih dulu.
//
// Pemakaian:
//   NDS_EXPRESSIONS.findExpressions("She gave up smoking.")
//   -> [{ base: "give up", meaning: "berhenti dari", ... }]

(function () {
  const dictionary =
    typeof module !== "undefined" ? require("./dictionary.js") : globalThis.NDS_DICTIONARY;

  const words = (text) => new Set(text.split(/\s+/).filter(Boolean));

  // ---------- Daftar kata bantu ----------

  const OBJECT_PRONOUNS = words("me you him her it us them em");
  const PERSON_PRONOUNS = words(
    "me you him her us them em someone somebody anyone anybody everyone everybody nobody " +
      "myself yourself himself herself ourselves yourselves themselves"
  );
  const REFLEXIVES = words(
    "myself yourself himself herself itself ourselves yourselves themselves"
  );
  const SINGLE_OBJECTS = new Set([
    ...OBJECT_PRONOUNS,
    ...PERSON_PRONOUNS,
    ...words("this that these those one ones something anything nothing everything itself both all things stuff people"),
  ]);
  const POSSESSIVES = words("my your his her its our their");
  const NUMBERS = words("one two three four five six seven eight nine ten twenty thirty fifty hundred");
  const DETERMINERS = new Set([
    ...POSSESSIVES,
    ...NUMBERS,
    ...words("the a an this that these those some any no every each all both another"),
  ]);
  // Kata sebelum kata benda. "The break up" bukan kata kerja.
  const NOUN_MARKERS = words("the a an my your his our their its");
  const PERSON_NOUNS = words(
    "mom mum dad mother father brother sister son daughter wife husband kid kids boy girl guy guys " +
      "man woman men women friend friends boss cop cops people parents baby child children doctor " +
      "client clients suspect neighbor neighbors roommate girlfriend boyfriend uncle aunt cousin " +
      "grandma grandpa grandmother grandfather professor producer producers director department audience nephew niece ex bride groom partner family crew team staff teacher student students nurse nurses " +
      "waiter waitress officer officers detective lawyer lawyers judge reporter reporters witness guard guards soldier " +
      "soldiers captain coach king queen prince princess enemy customer customers tenant tenants employee employees " +
      "worker workers stranger strangers"
  );

  const PARTICLES = words(
    "up down in out on off over away back through around along by about across apart together " +
      "aside ahead behind into onto to for with at from of after against"
  );
  // Kata yang tidak mungkin berada di tengah frasa benda.
  const NOT_IN_OBJECT = new Set([
    ...PARTICLES,
    ...words(
      "i he she we they who what when where why how if because but or than so " +
        "is are was were be been am do does did have has had will would can could should " +
        "must might may not never then there here just really now"
    ),
  ]);
  NOT_IN_OBJECT.delete("of");

  // Partikel yang juga preposisi. Bila sesudahnya ada frasa benda, biasanya
  // ia preposisi biasa: "put the book on the table".
  const PREPOSITION_LIKE = words("on in off over through around by along across about behind");

  // Kata yang wajar muncul sesudah phrasal verb yang sudah lengkap.
  const CONTINUATION = words(
    "and but or so because when while if before after until till since as to for with without from at of " +
      "again now then already today tonight tomorrow yesterday soon later sometime anymore forever " +
      "here there right please too either anyway first instead together alone yet once twice " +
      "just really only every like than who that where how why early late fast quickly home by about between " +
      "on in up down over through behind around inside outside during"
  );
  const VOCATIVES = words(
    "man guys baby honey dude everybody everyone boys girls kids people folks sweetheart bro buddy you mom dad"
  );
  const TIME_NOUNS = words(
    "second seconds sec minute minutes moment moments bit while time times morning night day days week weekend " +
      "month year years hour hours evening afternoon summer winter"
  );
  // Kata yang boleh berada sebelum kata waktu: "a few minutes", "last night".
  const TIME_ADJECTIVES = words("last next few couple little whole other same first second third long more of");

  const DAYS = words("monday tuesday wednesday thursday friday saturday sunday");
  // Kata kerja yang objeknya boleh berupa waktu: "ask for a day off".
  const TIME_AS_OBJECT = words("ask beg hope wait plan count live save pray");
  // "back out of the deal" tetap ungkapan, "made out of wood" bukan.
  const OUT_OF_VERBS = words("back bail break check chicken drop get log move opt sneak storm walk");
  // Kata sesudah partikel yang menandakan keterangan biasa: "went by bus", "ran after lunch".
  const PLAIN_AFTER = {
    by: words("bus train car plane boat taxi cab foot bike ship accident mistake hand"),
    after: words("lunch dinner breakfast school work class midnight noon dark sunset"),
  };
  const MAX_OBJECT_WORDS = 6;

  // Benda yang membuat partikel berarti arah sungguhan: "turned down the street".
  const PLACE_AFTER = {
    up: words("stairs hill street road mountain ladder steps path hallway hall tree river block aisle wall pole coast chimney tower sky"),
    down: words("stairs hill street road mountain ladder steps path hallway hall alley river block aisle lane corridor coast"),
    over: words("fence wall edge railing shoulder hill bridge cliff counter border river"),
    across: words("street road room river bridge field lake country border hall ocean parking"),
    around: words("corner block room house lake table park building"),
    through: words("window door tunnel forest woods gate park wall"),
  };

  // Sisipan yang boleh berada di antara kata: "shut the hell up", "come right back".
  const FILLERS = words(
    "right just really all completely totally straight fucking fuckin freaking frickin goddamn damn bloody kinda"
  );
  const THE_FILLERS = words("hell heck fuck");
  const IDIOM_FILLERS = words(
    "close perfect huge big little quick good long real total complete absolutely any no some much more such " +
      "own fair very so too sure great entire whole always never"
  );

  // Bentuk santai yang dipecah menjadi kata biasa.
  const SPOKEN = {
    gonna: "going to", wanna: "want to", gotta: "got to", gimme: "give me", lemme: "let me",
    outta: "out of", kinda: "kind of", "c'mon": "come on", cmon: "come on", dunno: "do not know",
    ya: "you", cuz: "because", letcha: "let you", getcha: "get you", betcha: "bet you",
  };

  const IRREGULAR = {};
  (
    "be am is are was were been being|have has had having|do does did done doing|go goes went gone going|" +
    "get got gotten getting|give gave given|take took taken|make made|come came|run ran running|break broke broken|" +
    "bring brought|build built|buy bought|catch caught|cut cutting|deal dealt|dig dug digging|draw drew drawn|" +
    "drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feel felt|fight fought|find found|" +
    "fly flew flown flies|forget forgot forgotten|grow grew grown|hang hung hanged|hear heard|hide hid hidden|" +
    "hit hitting|hold held|keep kept|know knew known|lay laid|lead led|leave left|lend lent|let letting|" +
    "lie lay lain lying|light lit|lose lost|mean meant|meet met|pay paid|put putting|read|rise rose risen|ring rang rung|" +
    "say said|see saw seen|sell sold|send sent|set setting|shake shook shaken|shine shone|shoot shot|show shown|" +
    "shut shutting|sink sank sunk|sit sat sitting|sleep slept|slip slipped|speak spoke spoken|speed sped|spill spilt|" +
    "spit spat spitting|split splitting|spread|stand stood|steal stole stolen|stick stuck|sweep swept|swear swore sworn|" +
    "teach taught|tear tore torn|tell told|think thought|throw threw thrown|tie tying|wake woke woken|wear wore worn|" +
    "win won winning|wind wound|write wrote written|bite bit bitten|blow blew blown|creep crept|bend bent|burst|" +
    "cost|beat beaten|sneak snuck|shrink shrank shrunk|foot feet|tooth teeth|bark barking|can can't cannot could|will won't"
  )
    .split("|")
    .forEach((line) => {
      const [base, ...forms] = line.split(" ");
      forms.forEach((form) => (IRREGULAR[form] = [...(IRREGULAR[form] || []), base]));
    });

  // ---------- Langkah 1: memecah kalimat menjadi kata ----------

  function baseForms(word) {
    const forms = new Set([word, ...(IRREGULAR[word] || [])]);
    const add = (form) => form.length >= 2 && /[aeiouy]/.test(form) && forms.add(form);
    const addStem = (stem) => {
      add(stem);
      add(stem + "e");
      if (/([^aeiou])\1$/.test(stem)) add(stem.slice(0, -1));
    };

    if (word.length >= 5 && word.endsWith("ing")) {
      addStem(word.slice(0, -3));
      if (word.endsWith("ying")) add(word.slice(0, -4) + "ie");
    }
    if (word.length >= 4 && word.endsWith("ied")) add(word.slice(0, -3) + "y");
    if (word.length >= 4 && word.endsWith("ed")) addStem(word.slice(0, -2));
    if (word.length >= 4 && word.endsWith("ies")) add(word.slice(0, -3) + "y");
    if (word.length >= 4 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) {
      add(word.slice(0, -1));
      if (word.endsWith("es")) add(word.slice(0, -2));
    }
    return forms;
  }

  function tokenize(text) {
    const tokens = [];
    const pattern = /[A-Za-z]+(?:['’][A-Za-z]+)*['’]?|\d+/g;
    let previousEnd = 0;
    let match;

    while ((match = pattern.exec(text))) {
      const gap = text.slice(previousEnd, match.index);
      let raw = match[0].replace(/’/g, "'");
      let lower = raw.toLowerCase();

      // "hangin'" -> "hanging"
      if (/in'$/.test(lower) && lower.length > 4) lower = lower.slice(0, -1) + "g";
      const possessive = /('s|s')$/.test(lower);
      if (lower.endsWith("'")) lower = lower.slice(0, -1);

      // hardBreak: beda kalimat. softBreak: koma atau tanda kutip.
      const hardBreak = tokens.length === 0 || /[.!?;:…()[\]♪]|--|[—–]|\s-\s|^-\s|\n\s*-/.test(gap);
      const softBreak = hardBreak || /[,"“”]/.test(gap);
      const start = match.index;
      const end = start + match[0].length - (/'$/.test(raw) && !possessive && !/in'$/i.test(raw) ? 1 : 0);

      const parts = (SPOKEN[lower] || lower).split(" ");
      parts.forEach((part, index) => {
        const forms = baseForms(part);
        // "don't" -> "do", "he'll" -> "he". "let's" sengaja tidak menjadi "let".
        if (part.includes("'") && part !== "let's") {
          const head = part.split("'")[0].replace(/n$/, "");
          if (/n't$/.test(part)) baseForms(head).forEach((form) => forms.add(form));
          else forms.add(part.split("'")[0]);
        }
        tokens.push({
          lower: part,
          forms,
          start,
          end,
          possessive,
          capital: /^[A-Z]/.test(raw) && raw !== "I" && !/^I'/.test(raw),
          hardBreak: index === 0 && hardBreak,
          softBreak: index === 0 && softBreak,
        });
      });
      previousEnd = match.index + match[0].length;
    }
    return tokens;
  }

  // ---------- Langkah 2: menyiapkan kamus ----------

  // "that's it" dan "that is it" adalah ungkapan yang sama.
  const expandContractions = (text) =>
    text
      .replace(/\b(that|what|it|here|there|how|time)'s\b/g, "$1 is")
      .replace(/\bi'm\b/g, "i am")
      .replace(/\b(you|we|they)'re\b/g, "$1 are")
      .replace(/\b(i|you|we|they)'ve\b/g, "$1 have")
      .replace(/\b(i|you|we|they)'ll\b/g, "$1 will");

  function compileEntry([base, type, meaning, flags = ""]) {
    const parts = expandContractions(base.toLowerCase())
      .split(/[\s-]+/)
      .flatMap((word) => (SPOKEN[word] || word).split(" "));
    const pattern = parts.map((word, index) => {
      const last = index === parts.length - 1;
      if (word === "someone") return { slot: "person", last };
      if (["someone's", "your", "their"].includes(word)) return { slot: "possessive", last };
      if (word === "yourself") return { slot: "reflexive", last };
      // Di awal frasa ("something is up"), "something" memang kata itu sendiri.
      if (word === "something" && index > 0 && !last) return { slot: "thing", last };
      return { word };
    });
    return {
      base,
      type,
      meanings: meaning.split(";").map((item) => item.trim()),
      separable: flags.includes("s"),
      intransitive: flags.includes("i"),
      atEnd: flags.includes("e"),
      pattern,
      context: (dictionary.CONTEXT[base] || []).map(([choice, cues]) => ({ choice, cues: words(cues) })),
      literal: words(dictionary.LITERAL[base] || ""),
      literalNext: words(dictionary.LITERAL_NEXT[base] || ""),
      literalObject: words(dictionary.LITERAL_OBJECT[base] || ""),
    };
  }

  // Kamus dikelompokkan menurut kata pertama supaya pencarian cepat.
  // Frasa seperti "your cup of tea" diawali bagian yang bisa berganti,
  // jadi disimpan di kelompok SLOT_FIRST.
  const SLOT_FIRST = "*";
  const entriesByFirstWord = new Map();
  dictionary.ENTRIES.map(compileEntry).forEach((entry) => {
    const keys = [entry.pattern[0].word || SLOT_FIRST];
    if (keys[0] === "have" && entry.pattern.length >= 4) keys.push("got");
    keys.forEach((key) => {
      if (!entriesByFirstWord.has(key)) entriesByFirstWord.set(key, []);
      entriesByFirstWord.get(key).push(entry);
    });
  });

  // ---------- Langkah 3: mencocokkan pola ----------

  const has = (token, set) => set.has(token.lower) || [...token.forms].some((form) => set.has(form));
  const isNumber = (token) => /^\d+$/.test(token.lower) || NUMBERS.has(token.lower);
  const isName = (token) => token.capital && !token.hardBreak && !NOT_IN_OBJECT.has(token.lower);

  // Apakah tokens[from..to) wajar sebagai objek, misalnya "it" atau "the old lights"?
  // longPhrase mengizinkan keterangan pendek: "the guy from accounting".
  function isObject(tokens, from, to, longPhrase = false) {
    const length = to - from;
    if (length < 1 || length > MAX_OBJECT_WORDS) return false;
    for (let i = from; i < to; i++) {
      if (tokens[i].softBreak || THE_FILLERS.has(tokens[i].lower)) return false;
    }

    const first = tokens[from];
    if (length === 1) return SINGLE_OBJECTS.has(first.lower) || isName(first);

    let rest = tokens.slice(from + 1, to);
    if (longPhrase && length >= 3) {
      const link = rest.findIndex((token) => ["from", "in", "at", "with"].includes(token.lower));
      if (link >= 0 && link < rest.length - 1) {
        if (link === 0) return PERSON_PRONOUNS.has(first.lower) && isObject(tokens, from + 2, to);
        rest = rest.slice(0, link);
      }
    }
    if (rest.some((token) => NOT_IN_OBJECT.has(token.lower))) return false;
    const starts = DETERMINERS.has(first.lower) || first.possessive || /^\d+$/.test(first.lower);
    if (starts) return true;
    // "Tom and Anna", "John Smith"
    return isName(first) && rest.every((token) => isName(token) || token.lower === "and");
  }

  // Objek tanpa "the/my", misalnya "turn lights off". Hanya diterima bila
  // partikelnya menutup kalimat, karena bentuk ini mudah salah tangkap.
  function isBareObject(tokens, from, to) {
    if (to - from > 2) return false;
    const closes = !tokens[to + 1] || tokens[to + 1].softBreak;
    return (
      closes &&
      tokens.slice(from, to).every(
        (token) =>
          !token.softBreak &&
          !NOT_IN_OBJECT.has(token.lower) &&
          !CONTINUATION.has(token.lower) &&
          !FILLERS.has(token.lower) &&
          !/ly$/.test(token.lower)
      )
    );
  }

  // Mengembalikan semua kemungkinan akhir untuk bagian yang bisa berganti.
  function slotEnds(tokens, from, slot, last, start) {
    const token = tokens[from];
    if (!token || (token.softBreak && from !== start)) return [];
    if (slot === "reflexive") return REFLEXIVES.has(token.lower) ? [from + 1] : [];

    const ends = [];
    if (slot === "possessive") {
      if (POSSESSIVES.has(token.lower) || token.possessive) ends.push(from + 1);
      const second = tokens[from + 1];
      if (DETERMINERS.has(token.lower) && second && second.possessive && !second.softBreak) ends.push(from + 2);
      return ends;
    }
    if (last) return PERSON_PRONOUNS.has(token.lower) || isName(token) ? [from + 1] : [];
    for (let end = from + 1; end <= Math.min(from + 5, tokens.length); end++) {
      if (isObject(tokens, from, end, true)) ends.push(end);
    }
    return ends;
  }

  function fillerLength(tokens, index, entry) {
    const token = tokens[index];
    if (!token || token.softBreak) return 0;
    if (token.lower === "the" && tokens[index + 1] && THE_FILLERS.has(tokens[index + 1].lower)) return 2;
    if (token.lower === "right" && entry.pattern[0].word === "turn") return 0;
    if (FILLERS.has(token.lower)) return 1;
    // "jump through so many hoops", "pull a few strings"
    const pair = `${token.lower} ${tokens[index + 1] ? tokens[index + 1].lower : ""}`;
    if (entry.type === "idiom" && ["so many", "so much", "a few"].includes(pair)) return 2;
    return entry.type === "idiom" && IDIOM_FILLERS.has(token.lower) ? 1 : 0;
  }

  const BE_FORMS = words("am is are was were");
  // "that is it" juga cocok dengan "that's it".
  const CONTRACTIONS = { am: "'m", are: "'re", is: "'s", has: "'s", have: "'ve", will: "'ll" };
  const isContracted = (token, word) => Boolean(CONTRACTIONS[word]) && token.lower.endsWith(CONTRACTIONS[word]);

  function matchesWord(token, word, entry) {
    if (token.lower === word || token.forms.has(word)) return true;
    // "he's got us over a barrel" untuk "have someone over a barrel"
    if (word === "have" && entry.pattern.length >= 4 && token.lower === "got") return true;
    // "who do you think you are" juga cocok dengan "who does he think he is"
    if (BE_FORMS.has(word)) return token.forms.has("be");
    // "more than HE could chew" untuk "more than you can chew"
    return word === "you" && entry.pattern.length >= 4 && ["i", "he", "she", "we", "they"].includes(token.lower);
  }

  // Mencocokkan sisa pola mulai dari tokens[index].
  // core = kata milik ungkapan, object = kata objek di tengah.
  function matchFrom(tokens, entry, step, index, state) {
    if (step === entry.pattern.length) return { ...state, next: index };
    if (step > 0 && isContracted(tokens[index - 1], entry.pattern[step].word)) {
      const result = matchFrom(tokens, entry, step + 1, index, state);
      if (result) return result;
    }
    const token = tokens[index];
    if (!token) return null;

    const allowComma = entry.type === "idiom" && entry.pattern.length >= 4;
    if (step > 0 && (allowComma ? token.hardBreak : token.softBreak)) return null;

    const part = entry.pattern[step];
    if (part.slot) {
      for (const end of slotEnds(tokens, index, part.slot, part.last, step === 0 ? index : -1)) {
        const slotTokens = tokens.slice(index, end);
        const result = matchFrom(tokens, entry, step + 1, end, {
          ...state,
          object: [...state.object, ...slotTokens],
          last: end - 1,
        });
        if (result) return result;
      }
    } else if (matchesWord(token, part.word, entry)) {
      const result = matchFrom(tokens, entry, step + 1, index + 1, {
        ...state,
        core: [...state.core, index],
        last: index,
      });
      if (result) return result;
    }

    if (step > 0 && !state.filled) {
      const skip = fillerLength(tokens, index, entry);
      if (skip) {
        const result = matchFrom(tokens, entry, step, index + skip, { ...state, filled: true });
        if (result) return result;
      }
    }

    // Objek di tengah: "turn [the lights] off".
    if (step === 1 && entry.separable && !state.separated) {
      for (let end = index + 1; end <= Math.min(index + MAX_OBJECT_WORDS, tokens.length - 1); end++) {
        const closes = !tokens[end + 1] || tokens[end + 1].softBreak;
        if (!isObject(tokens, index, end, closes) && !isBareObject(tokens, index, end)) continue;
        const result = matchFrom(tokens, entry, step, end, {
          ...state,
          object: tokens.slice(index, end),
          separated: true,
        });
        if (result) return result;
      }
    }
    return null;
  }

  // ---------- Langkah 4: membuang yang bukan ungkapan ----------

  // "a second", "last night", "the third time", "this morning"
  function isTimePhrase(tokens, index) {
    let i = index;
    if (tokens[i] && (DETERMINERS.has(tokens[i].lower) || isNumber(tokens[i]))) i++;
    while (tokens[i + 1] && TIME_ADJECTIVES.has(tokens[i].lower) && TIME_NOUNS.has(tokens[i + 1].lower)) i++;
    const phrase = tokens.slice(index, i + 1);
    if (!tokens[i] || !TIME_NOUNS.has(tokens[i].lower) || phrase.some((token) => token.softBreak)) return false;
    return tokens[i].lower !== "while" || i > index; // "while I was out" bukan keterangan waktu ini
  }

  function startsNounPhrase(tokens, index) {
    const token = tokens[index];
    if (!token || token.softBreak) return false;
    if (["it", "this", "that"].includes(token.lower)) {
      const after = tokens[index + 1];
      if (after && !after.softBreak && after.forms.has("be")) return false; // "come on this is crazy"
    }
    if (isTimePhrase(tokens, index)) return false; // "hold on a second" tetap ungkapan
    return (
      DETERMINERS.has(token.lower) ||
      token.possessive ||
      /^\d+$/.test(token.lower) ||
      ["me", "him", "us", "them", "it"].includes(token.lower)
    );
  }

  function nextWords(tokens, index, count) {
    const result = [];
    for (let i = index; i < Math.min(index + count, tokens.length); i++) {
      if (tokens[i].softBreak) break;
      result.push(tokens[i]);
    }
    return result;
  }

  // Partikelnya milik keterangan sesudahnya, bukan milik kata kerja:
  // "looked for an hour", "called on Tuesday", "made out of wood", "up to ten".
  function isPlainAdverbial(tokens, entry, found, particle) {
    const [next, second] = nextWords(tokens, found.next, 2);
    if (!next) return false;
    const verb = entry.pattern[0].word;
    if (particle === "out" && next.lower === "of") return !OUT_OF_VERBS.has(verb);
    if (particle === "up" && next.lower === "to" && second) return isNumber(second);
    if (PLAIN_AFTER[particle] && PLAIN_AFTER[particle].has(next.lower)) return true;
    if (TIME_AS_OBJECT.has(verb)) return false;
    if (particle === "on" && has(next, DAYS)) return true;

    const takesObject = !entry.separable && !entry.intransitive && entry.pattern.length === 2;
    return (
      takesObject &&
      ["for", "on", "in", "at", "by", "after"].includes(particle) &&
      isTimePhrase(tokens, found.next)
    );
  }

  function isLiteral(tokens, entry, found) {
    const next = nextWords(tokens, found.next, 1)[0];
    const following = nextWords(tokens, found.next, 4);
    const particle = tokens[found.last].lower;

    if (entry.atEnd && next && !CONTINUATION.has(next.lower) && !VOCATIVES.has(next.lower)) return true;
    if (next && entry.literalNext.has(next.lower)) return true;
    if (following.some((token) => has(token, entry.literalObject))) return true;
    if (entry.literal.size && tokens.some((token, i) => !found.core.includes(i) && has(token, entry.literal))) return true;
    if (entry.type !== "pv") return false;

    // "the break up", "a look over": kata benda, bukan kata kerja.
    const first = tokens[found.core[0]];
    const before = tokens[found.core[0] - 1];
    if (before && !first.softBreak && NOUN_MARKERS.has(before.lower)) return true;

    // "turned down the street", "got over the wall"
    const places = PLACE_AFTER[particle];
    if (places && startsNounPhrase(tokens, found.next) && following.some((token) => has(token, places))) return true;

    if (isPlainAdverbial(tokens, entry, found, particle)) return true;

    if (entry.separable && !found.separated && next) {
      // Kata ganti wajib di tengah: "turn it on". "Turn on him" bukan phrasal verb ini.
      if (["it", "him", "them", "me", "us"].includes(next.lower)) return true;
    }
    if ((entry.intransitive || found.separated) && PREPOSITION_LIKE.has(particle)) {
      if (startsNounPhrase(tokens, found.next)) return true;
    }
    if (found.separated && PREPOSITION_LIKE.has(particle) && next && !isTimePhrase(tokens, found.next)) {
      if (isName(next) || next.lower === "you") return true;
      if (!CONTINUATION.has(next.lower) && !VOCATIVES.has(next.lower) && !/ly$/.test(next.lower)) return true;
    }
    // "come in peace", "stay in bed"
    if (entry.intransitive && particle === "in" && next) {
      if (!CONTINUATION.has(next.lower) && !VOCATIVES.has(next.lower) && !/ly$/.test(next.lower)) return true;
    }
    return false;
  }

  // ---------- Langkah 5: memilih arti ----------

  // Apakah pelakunya orang? "He broke down" berbeda dengan "The car broke down".
  function hasPersonSubject(tokens, verbIndex) {
    for (let i = verbIndex; i > 0 && i > verbIndex - 4 && !tokens[i].softBreak; i--) {
      const subject = tokens[i - 1];
      const plain = subject.lower.split("'")[0];
      if (["i", "he", "she", "they", "you", "who"].includes(plain) || isName(subject)) return true;
      if (has(subject, PERSON_NOUNS)) return true;
    }
    return false;
  }

  function chooseMeaning(tokens, entry, found) {
    const after = nextWords(tokens, found.next, 4);
    const object = found.object.length ? found.object : after;
    const firstObject = object[0];

    const isPerson =
      Boolean(firstObject) &&
      (found.object.length > 0 || !CONTINUATION.has(firstObject.lower)) &&
      (found.object.length > 0 || !VOCATIVES.has(firstObject.lower)) &&
      (PERSON_PRONOUNS.has(firstObject.lower) ||
        isName(firstObject) ||
        object.slice(0, 3).some((token) => has(token, PERSON_NOUNS)));
    const isThing =
      Boolean(firstObject) &&
      ["it", "this", "that"].includes(firstObject.lower) &&
      (object.length === 1 || CONTINUATION.has(object[1].lower));
    const isAlone =
      found.object.length === 0 &&
      !startsNounPhrase(tokens, found.next) &&
      (after.length === 0 ||
        CONTINUATION.has(after[0].lower) ||
        VOCATIVES.has(after[0].lower) ||
        isTimePhrase(tokens, found.next));
    // "Is he hitting on you?": sesudah kata depan, "you" itu objek, bukan panggilan.
    const isTarget = found.object.length === 0 && after.length > 0 && !entry.separable && !entry.intransitive && VOCATIVES.has(after[0].lower);
    const target = { person: isPerson || isTarget, alone: isAlone && !isTarget };
    const first = tokens[found.core[0]];
    const verb = entry.pattern[0].word;
    const personActs = hasPersonSubject(tokens, found.core[0]);
    const tags = {
      "<orang>": isPerson,
      "<benda>": isThing,
      "<objek>": !isAlone,
      "<sela>": found.object.length > 0,
      "<sela-orang>": found.object.length > 0 && isPerson,
      "<akhir>": isAlone,
      "<pelaku-orang>": isAlone && personActs,
      "<lampau>": first.lower !== verb && !/(s|ing)$/.test(first.lower),
      "<perintah>": first.softBreak && first.lower === verb,
    };

    for (const { choice, cues } of entry.context) {
      const tag = Object.keys(tags).find((name) => cues.has(name) && tags[name]);
      if (tag) return { meaning: choice, clue: tag, ...target };
      if (after[0] && cues.has(">" + after[0].lower)) return { meaning: choice, clue: after[0].lower, ...target };
      const cue = tokens.find((token, i) => !found.core.includes(i) && has(token, cues));
      if (cue) return { meaning: choice, clue: cue.lower, ...target };
    }
    return { meaning: entry.meanings[0], clue: null, ...target };
  }

  // ---------- Hasil akhir ----------

  // Rentang karakter yang perlu diberi warna, misalnya "turn" dan "off".
  function highlightRanges(tokens, core) {
    const ranges = [];
    core.forEach((index, i) => {
      const { start, end } = tokens[index];
      const previous = ranges[ranges.length - 1];
      if (previous && core[i - 1] === index - 1) previous.end = Math.max(previous.end, end);
      else ranges.push({ start, end });
    });
    return ranges;
  }

  /**
   * Menemukan semua ungkapan dalam satu baris subtitle.
   *
   * Setiap hasil berisi:
   *   start, end : posisi karakter
   *   text       : potongan kalimat yang cocok
   *   base, type : bentuk dasar dan jenisnya ("pv" atau "idiom")
   *   meaning    : arti yang paling cocok dengan kalimat ini
   *   meanings   : semua arti di kamus
   *   clue       : kata atau tanda yang menentukan arti, null bila memakai arti umum
   *   ranges     : bagian yang perlu diberi warna
   *   first      : urutan kata pertamanya di tokenize(text)
   *   object     : posisi { start, end } objek di tengah, atau null
   *   person     : objeknya orang
   *   alone      : tidak ada objek sama sekali
   */
  function findExpressions(text) {
    const tokens = tokenize(String(text || ""));
    const candidates = [];

    tokens.forEach((token, index) => {
      const seen = new Set();
      [token.lower, ...token.forms, SLOT_FIRST].forEach((form) => {
        (entriesByFirstWord.get(form) || []).forEach((entry) => {
          if (seen.has(entry)) return;
          seen.add(entry);
          const found = matchFrom(tokens, entry, 0, index, { core: [], object: [], last: index });
          if (found && !isLiteral(tokens, entry, found)) candidates.push({ entry, found });
        });
      });
    });

    // Yang terpanjang menang, lalu yang kata-katanya paling rapat, lalu yang
    // bentuknya sama persis ("worn out" sebelum "wear out").
    const span = ({ found }) => found.last - found.core[0];
    const exactWords = ({ entry, found }) =>
      found.core.filter((index) => entry.pattern.some((part) => part.word === tokens[index].lower)).length;
    candidates.sort(
      (a, b) =>
        b.entry.pattern.length - a.entry.pattern.length ||
        span(a) - span(b) ||
        exactWords(b) - exactWords(a) ||
        a.found.core[0] - b.found.core[0]
    );

    const used = new Set();
    const chosen = candidates.filter(({ found }) => {
      if (found.core.some((index) => used.has(index))) return false;
      found.core.forEach((index) => used.add(index));
      return true;
    });

    return chosen
      .map(({ entry, found }) => {
        const start = tokens[found.core[0]].start;
        const end = tokens[found.last].end;
        return {
          start,
          end,
          text: text.slice(start, end),
          base: entry.base,
          type: entry.type,
          ...chooseMeaning(tokens, entry, found),
          meanings: entry.meanings,
          ranges: highlightRanges(tokens, found.core),
          first: found.core[0],
          object: found.object.length
            ? { start: found.object[0].start, end: found.object[found.object.length - 1].end }
            : null,
        };
      })
      .sort((a, b) => a.start - b.start);
  }

  const api = { findExpressions, tokenize, baseForms };
  globalThis.NDS_EXPRESSIONS = api;
  if (typeof module !== "undefined") module.exports = api;
})();
