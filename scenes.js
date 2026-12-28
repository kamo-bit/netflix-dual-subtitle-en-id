// Pengetahuan tentang adegan, untuk kata yang artinya bergantung pada tempatnya:
// "plate" di adegan polisi adalah pelat mobil, di restoran adalah piring.
//
// TOPICS : kata yang menandai jenis adegan. Sebelum tanda "|" penanda kuat,
//          sesudahnya penanda lemah (perlu dua atau lebih).
// SENSES : [yang dicari, gantinya dalam Inggris yang lugas]. "any" berlaku di
//          semua adegan, yang lain hanya bila jenis adegannya cocok.
//          Ganti null berarti: di adegan ini biarkan apa adanya.
// LINES  : ucapan pendek yang terjemahannya berbeda menurut adegan.
// AFTER  : [adegan, kata Inggrisnya, terjemahan yang salah, yang benar].
//          Dipakai bila tidak ada padanan Inggris yang diterjemahkan benar.
// PLURALS: benda dan orang dalam bentuk jamak, untuk memahami "they".
// NAMES  : nama orang yang diterjemahkan mesin sebagai kata biasa.
//
// Yang ditulis di sini hanya yang terbukti salah diterjemahkan mesin.

(function () {
  const TOPICS = {
    police:
      "police cop detective suspect warrant forensics homicide fingerprint autopsy coroner precinct handcuffs murder murderer killer victim alibi arrest arrested sheriff deputy patrol interrogation dna jogger perp witness lieutenant inspector" +
      " | officer evidence body blood gun shot clue case crime scene badge trunk plates prints missing robbery stolen knife dead killed captain chief neighbor cameras",
    court:
      "court courtroom judge jury honor attorney prosecutor prosecution defendant plaintiff testify testimony verdict objection sustained overruled counsel bail oath juror cross-examine" +
      " | lawyer witness guilty innocent evidence case client trial appeal sentence charge police remember",
    medical:
      "nurse surgeon surgery patient ambulance paramedic er icu scalpel pulse iv defibrillator diagnosis chemo tumor stretcher morphine sedate intubate" +
      " | conscious unconscious doctor dr hospital oxygen blood pressure pain breathe breathing stable heart fever pills bleeding wound ward operation chest hurt monitor beeping scan sick bed",
    war:
      "sergeant corporal platoon soldier troops battalion enemy artillery grenade mortar ammo ammunition trench sniper infantry regiment squad medic bunker rifle" +
      " | radio captain lieutenant private colonel general fire position orders mission retreat wounded explosion gunfire river wall wire command tank",
    ship:
      "ship sail sailor harbor anchor mast boat freighter knots starboard lighthouse voyage ashore rudder cargo bow" +
      " | deck captain sea wind wave waves port crew storm island engine water rope waters aye container overboard tide coast",
    space:
      "spaceship spacecraft starship orbit planet galaxy asteroid astronaut thruster thrusters airlock alien shields nebula cryo reactor" +
      " | commander ship crew signal fuel moon mars earth computer hull oxygen mission pod docking station gravity",
    food:
      "chef kitchen restaurant waiter waitress menu oven sauce soup dessert customer recipe cook grill risotto pasta bakery" +
      " | table order dinner plate dish fish steak knife hungry wine reservation salt fried garlic lamb duck critic pan stove lunch bread",
    sport:
      "coach basketball football soccer baseball hockey halftime quarterback touchdown referee dugout playoffs championship inning goalie scoreboard buzzer boxing boxer racket" +
      " | team game ball score season win field court play defense shot practice knee locker gym round match whistle crowd points",
    music:
      "band guitar drum drums drummer singer album studio concert bassist vocals guitarist chorus melody piano choir amp soundcheck" +
      " | song music record stage microphone mic tour play sing bass tempo label tune gig verse",
    stage:
      "theater theatre actor actress audience curtain rehearsal script understudy audition backstage premiere playwright orchestra dressing costume matinee" +
      " | stage play role line lines scene director camera act show part dress sword perform wig cue",
    cards:
      "poker bluff bluffing dealer chips ace aces blackjack fold casino jackpot" +
      " | cards card bet table deck kings queens hand luck deal raise call pot money hundred",
    school:
      "teacher student homework exam classroom principal semester professor chemistry algebra essay campus cafeteria prom locker" +
      " | test class school study lunch college paper bell grade grades math history mr library",
    prison:
      "prison jail inmate warden parole cellmate prisoner cellblock bunk" +
      " | cell guard yard visitor sentence years lawyer locked bars visit",
    bank:
      "bank teller loan mortgage withdraw withdrawal overdraft" +
      " | account money cash manager savings credit deposit transfer sign",
    business:
      "investor startup shareholder ceo quarterly merger marketing client founder payroll boardroom" +
      " | meeting company report contract boss sales deal account email office app users budget presentation hired fired slide spreadsheet",
    tech:
      "app server software website code database laptop startup hacker firewall" + " | users computer password update screen online crash crashed launch demo",
    news:
      "newspaper reporter journalist editor headline newsroom broadcast tribune gazette newscast" +
      " | story source sources interview page camera mayor print article press deadline publish quote paper",
    property:
      "realtor landlord tenant lease apartment rent mortgage listing" +
      " | house kitchen building neighbors view deposit bathroom bedroom closet square bath roof",
    travel:
      "flight airport passport boarding airline luggage terminal airplane" + " | gate ticket seat bags bag board delayed canceled security plane pilot customs storm",
    farm:
      "farm farmer harvest crops crop cattle barn tractor cows corn drought hay hogs acres" +
      " | field land well seed rain horse fence soil milk lowing calf company water",
    royal:
      "majesty queen throne crown castle palace highness knight kingdom royal duke duchess grace sire coronation" +
      " | king prince princess lord lady court council sword guards marry army war heir",
    western: "saloon cowboy ranch outlaw stagecoach marshal sheriff posse mister" + " | horse whiskey town gun bounty gold trail rifle stranger mare rides boots dust",
    spy:
      "cia mi6 kgb spy intelligence embassy undercover operative" +
      " | agent contact passport mission cover briefcase tail followed safe agency berlin vienna moscow train bench trust",
    heist: "heist vault loot getaway burglar thief thieves" + " | guards guard alarm cameras plan rob robbery cash van safe job crew steal door laser code",
    wedding:
      "bride groom wedding bridesmaid vows altar bouquet honeymoon florist" + " | ceremony reception ring dress church marry married cake guests veil",
    funeral:
      "funeral coffin burial cemetery buried widow eulogy casket condolences" + " | died church grave flowers loss will father dad speech chapel organ passed ashes black",
    car:
      "windshield highway gas driver steering tire tires freeway route" + " | car exit road miles drive driving engine sign map brake brakes truck lane trunk",
  };

  // ---------- Kata dengan arti lain menurut adegan ----------

  const NUMBER =
    "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|\\d+)(?!-)";
  const n = (pattern, flags = "gi") => new RegExp(pattern.replace(/#/g, NUMBER), flags);

  // Pemakaian apa adanya. Bagian yang cocok tidak pernah diganti, apa pun adegannya:
  // "She washed the plates." di adegan polisi tetap piring.
  const LITERAL = [
    /\b(?:wash|washed|washing|dirty|dinner|paper|clean|empty|broke|break|set|stack|on a|on the|on my|on your|home|metal) (?:the |those |these |your |my |some )?plates?\b/gi,
    /\b(?:human|whole|my|your|own) body\b|\bbody (?:needs|temperature|language|heat|lotion|parts?)\b/gi,
    /\b(?:he|she|it|who|machine|printer) prints\b/gi,
    /\b(?:write|wrote|read|complete|finish|finished|say|spell|hear|understand|every|one more) (?:me )?(?:the|a|that|my|your|his|her|this|one) sentences?\b|\bsentences? (?:about|structure)\b|\bin (?:a|one|the same) sentence\b/gi,
    /\bsettled? (?:in|down|into|on|for)\b/gi,
    /\b(?:in|read|fashion|gossip|old|news|sports|car) (?:a |the |this |that |some )?magazines?\b(?! (?:each|left|empty))/gi,
    /\bcompan(?:y|ies) (?:sells?|makes?|pays?|policy|hired|fired|car|phone|email)\b/gi,
    /\b(?:into|on) account\b/gi,
    /\b(?:lost|lose|losing|keep|kept|catch|find) (?:my|your|his|her|their|our) balance\b/gi,
    /\bround of (?:applause|drinks|golf|beers?|shots)\b|\ball year round\b/gi,
    /\b(?:cross|crossed|crossing|over|under|across|off|burn|burned|jump off) (?:the|that|this) bridge\b/gi,
    /\b(?:break|broke|broken|breaking|beat|beats|hold|holds|set|sets|world) (?:the|a|my|his|her|your|every|that|all)? ?(?:\w+ )?records?\b/gi,
    /\b(?:the|this|that) lines? (?:is|was|are) (?:too |very |so |really )?(?:long|moving|dead|busy|short)\b|\b(?:in|stand in|wait in|cut in|next in) line\b/gi,
    /\b(?:raise|raised|wash|washed|hold|held|shake|shook|hurt|broke|burned|cut|kiss|left|right|shaking|bare) (?:my |your |his |her |the |their )?hands?\b/gi,
    /\b(?:read|reading|in|on|wrapping|toilet|sheet of|piece of|pieces of) (?:the |some )?paper\b|\bpaper (?:bag|towels?|cups?|clip)\b/gi,
    /\bbest man for (?:the|this|that)\b/gi,
    /\b(?:room|customer|phone|cell|secret|military|public|self|bad|good|terrible) service\b|\bservice (?:here|is terrible|charge|station|elevator)\b/gi,
    /\bwhat(?:'s| is| was) the score\b/gi,
    /\bmad about (?!it\b|that\b|this\b|what\b|the\b|last\b|you\b|him\b|her\b|us\b|me\b|something\b)/gi,
    /\bbusiness partners?\b/gi,
  ];

  const SENSES = {
    any: [
      [/\bif (?:it|this|things?|that) (?:goes|go) south\b/gi, "if things go badly"],
      [/\b(go|goes|going|went|gone) south\b(?=[.,?!]|$| (?:in there|on us|tonight|fast|quickly))/gi, "$1 badly"],
      [/\b(you|he|she|i|they|we)(?:'re| are| is|'s| am|'m|'ve been| have been| were| was) (?:also )?doing (\w+|\w+-\w+) in an? (\w+|\w+-\w+)(?=[.,!?]|$)/gi, "$1 drove $2 where the limit is $3"],
      [/\b(?:we|she)(?:'re|'s| are| is) taking on water\b/gi, "our ship is leaking"],
      [/\b(run|running|ran) (you|him|her|them|me|the plates?|your plates?|his plates?|her plates?|that plate)(?= (?:first|through the system)\b|[.?!]|$)(?<=(?:gonna|to|you|we|i|just|already|'ll) (?:run|running|ran) (?:the|your|his|her|that) plates?)/gi, (all, verb, what) => ({ run: "check", running: "checking", ran: "checked" })[verb.toLowerCase()] + " " + what.replace(/\bplate/i, "license plate")],
      [/\b(he|she|dad|mom|grandma|grandpa|my (?:dad|mom|father|mother|wife|husband|brother|sister|son|daughter)) passed(?= (?:in (?:january|february|march|april|may|june|july|august|september|october|november|december|\d{4}|his sleep|her sleep)|last (?:week|month|year|spring|summer|fall|winter|night)|(?:a|two|three|four|five|six|ten|\d+) (?:days|weeks|months|years|week|month|year)|this (?:morning|week|month|year)|peacefully|before (?:i|we))\b)/gi, "$1 died"],
      // "Twelve thousand, give or take."
      [/,? give or take(?=[.?!,]|$)/gi, ", approximately"],
      [/\b(is|are|was|were|'s|'re|got|all) sorted(?=[.?!,]|$)(?! (?:by|into|in))/gi, (all, verb) => `${verb.toLowerCase() === "got" ? "is" : verb} already taken care of`],
      [/\bwon't budge\b/gi, "won't move"],
      [/\bput (him|her) on(?= (?:the phone|the line)\b| or\b|[.!]? (?:now|right now)\b)(?: the phone| the line)?/gi, "let me talk to $1 on the phone"],
      [/\b(he|she|they|you|we|i)('s|'ve| has| have) been at it (?:for )?(?=(?:an?|\w+) (?:hours?|days?|weeks?|months?|minutes?)|all (?:day|night|morning|week))/gi, "$1$2 been doing this for "],
      // Telepon: "Call him again." bukan memanggil
      [/\b(call|calls|called|calling) (him|her|them)(?=[.?!,]|$| again| back| now| right| and| tomorrow| tonight| later| yesterday| last| twice| together| yet| when| if)/gi, (all, verb, who) => `${{ call: "phone", calls: "phones", called: "phoned", calling: "phoning" }[verb.toLowerCase()]} ${who}`],
      [/\b(he|she|they) called(?=[.?!]|$)/gi, "$1 phoned"],
      [/\b(my (?:sister|wife|daughter|cousin|girlfriend)|she)(?:'s| is) having (a|the|my|her|his) baby\b/gi, "$1 is about to give birth"],
      [/\b(we|you|they)(?:'re| are) having a (baby|kid|child)\b/gi, "$1 are going to have a $2"],
      [/\b(eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen) hundred\b/gi, (all, word) => `${11 + ["eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"].indexOf(word.toLowerCase())}`.replace(/^1(\d)$/, "1,$100")],
      [/^((?:so|and|well),? )?that leaves (you and me|us|me|you|him|her|one|two|three)(?=[.?!,]|$)/gi, "$1only $2 left"],

      [/\b(is|was) ((?:Mr|Mrs|Ms|Dr)\.? (?-i:\p{Lu})\p{L}+) in(?=\?)/giu, "$1 $2 there"],
      // Polisi, hukum, dan kejahatan
      [/\b(drop|dropping|dropped) (?:the|all|all the|those) charges\b/gi, (all, verb) => ({ drop: "withdraw", dropping: "withdrawing", dropped: "withdrew" })[verb.toLowerCase()] + " the accusations"],
      [/\b(run|ran|running) (the|those|that|these|his|her) (license )?plates?\b/gi, "check the license plate number"],
      [/\b(dust|dusted|dusting) (?:it |the \w+ )?for (finger)?prints\b/gi, "look for fingerprints"],
      [/\b(wear|wears|wearing|wore) a wire\b/gi, "$1 a hidden microphone"],
      [/\bhit[- ]and[- ]run\b/gi, "car crash where the driver ran away"],
      [/\b(took|takes|take|taking) the stand\b(?=[.?!,]|$| and| as| for| in| tomorrow| today| again)/gi, (all, verb) => ({ took: "testified", takes: "testifies", taking: "testifying" })[verb.toLowerCase()] || "testify"],
      [/\bon the stand\b/gi, "while testifying"],
      [/\b(the|your|a|his|her) trial (starts?|begins?|started|began|is|was|ended|ends)\b/gi, "$1 court trial $2"],
      [/\bgoing to trial\b/gi, "going to court"],
      [/\bcalled (it|this|that) in\b/gi, "reported $1"],
      [/\bcall (it|this|that) in\b/gi, "report $1"],
      [/\b(anonymous) tip\b/gi, "$1 information"],
      [n("\\b(got|gets|get|gave (?:him|her|me|them)|doing|did|does|facing|faces) (# (?:to # )?years)(?=[.?!,]| for| in prison|$)"), (all, verb, years) => `${/^gave (.*)/i.test(verb) ? "sentenced " + verb.slice(5) + " to" : { doing: "serving a sentence of", did: "served a sentence of", does: "serves a sentence of", facing: "facing a sentence of", faces: "faces a sentence of" }[verb.toLowerCase()] || "was sentenced to"} ${years}`],
      [/\b(doing|got|get|gets) life\b(?=[.?!,]|$| for| in)/gi, "sentenced to life in prison"],
      [/\bpress charges\b/gi, "report this to the police"],
      [/\b(there's|there is) a mole\b/gi, "there's a traitor"],
      [/\b(bugged|is bugged)\b(?=[.?!,]|$)/gi, "$1 with hidden microphones"],
      [/\bstepped on a mine\b/gi, "stepped on a land mine"],
      [/\b(take|takes|taking|took|get|got) (?:a |your |his |her )?statements?\b(?= from)/gi, "$1 a testimony"],
      [/\bon the run\b/gi, "running from the police"],
      [/\b(my|your|his|her|our|their) cut\b(?=[.?!,]|$| is| of| was| goes)/gi, "$1 share of the money"],
      [/\bcrack (the|a|this|that) safe\b/gi, "open $1 safe"],
      [/\bchang(e|es|ing) shifts?\b/gi, (all, end) => ({ e: "take", es: "takes", ing: "taking" })[end.toLowerCase()] + " turns"],

      [/\b(lost|lose|losing) the (?!bank|joint|email)((?-i:\p{Lu})\p{L}+) account\b/giu, "$1 the client $2"],
      [/\b(one|two|another|the) on the record\b/gi, "$1 willing to be named"],
      [n("\\b(one|another|two|three) more takes?\\b"), "$1 more recording"],

      // Perasaan dan hubungan
      [/\b(is|are|was|were) (he|she|they|you|dad|mom|your \w+|my \w+|(?-i:\p{Lu})\p{L}+) mad\b/giu, "$1 $2 angry"],
      [/, i'd say(?=[.?!]|$)/gi, ", I think"],
      [/\b(is|are|was|were|he's|she's|they're|you're|i'm|be|so|too|really|very|not|get|gets|got|getting|still|that|this) mad\b(?! (?:about|scientist|man|cow|dog|house))/gi, "$1 angry"],
      [/\bmad (at|with)\b/gi, "angry $1"],
      [/\bseeing (anyone|anybody|someone|somebody|other people|each other|someone else)\b/gi, "dating $1"],
      [/\b(i'm|i am|she's|he's|are you|you're) with (someone|somebody)(?= else|[.?!,]|$)/gi, "$1 in a relationship with $2"],
      [/\b(?:she's|she is) expecting\b(?=[.?!,]|$)/gi, "she is pregnant"],
      [/\b(we're|we were|they were|they're) on a break\b/gi, "$1 temporarily separated"],
      [/\b(how) (are|is) (you|she|he|they|(?-i:\p{Lu})\p{L}+) holding up\b/giu, "$1 $2 $3 doing"],
      [/\b(is|are|'s|'re|'m) holding up\b(?=[.?!,]|$| (?:well|okay|fine))/gi, "$1 staying strong"],
      [/\bmake a toast\b/gi, "give a short speech"],
      [/\bproposed (to me|to her|to him)\b/gi, "asked $1 to get married"],
      [/\basked to me to\b/gi, "asked me to"],

      // Tubuh dan kesehatan
      [n("\\b(?:((?:one[- ])?(?:one|two|ninety|eighty|seventy|sixty|fifty|forty|thirty|twenty|ten|hundred)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty))?) over ((?:ninety|eighty|seventy|sixty|fifty|forty|thirty)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?))"), (all, high, low) => `${toNumber(high)}/${toNumber(low)}`],
      [/\bcheck (your|his|her|the) (drip|iv)\b/gi, "check $1 infusion tube"],
      [/\b(going to|gonna|about to) be sick\b/gi, "$1 vomit"],
      [/\bhow long (was|were|have) (i|you|he|she|we|they)(?: been)? out\b/gi, "how long $1 $2 unconscious"],
      [/\bout cold\b/gi, "unconscious"],
      [/\bwhen (?:are you|is she|are they) due\b/gi, "when will the baby be born"],
      [/\b(is|are|'re|'s|was) in the (or)\b/g, "$1 in the operating room"],
      [/\bin the OR\b/g, "in the operating room"],
      [/\bto the OR\b/g, "to the operating room"],
      [/\b(he|she|they) (didn't|did not|won't|will not|might not|may not) make it\b(?=[.?!,]|$| through)/gi, (all, who, verb) => `${who} ${verb} survive`],
      [/\b(my|your|his|her) chart\b/gi, "$1 medical record"],

      // Rumah dan benda sehari-hari
      [/^(please |just |then |now |go )?get me (?=(?:a|an|the|some|my|that|those|this|his|her|another) (?!job|hire|reason|chance|word|way\b))/gi, "$1bring me "],
      [/(?<=^|[.?!] )by the (window|door|fire|river|road|pool|stairs|bar|wall|sea|lake|gate|entrance|bed|bridge)\b/gi, "near the $1"],
      [/\bthere (are|were) (pictures|pics)\b/gi, "there $1 photos"],
      [/\b(take|took|taking|taken|have|got|show me|saw|send|sent|see) (a|the|some|your|his|her|those|these|any) (picture|pic)(s?)\b/gi, "$1 $2 photo$4"],
      [/\b(it's|it is|it was|it gets|it got)( so| too| very| really| pretty)? loud\b/gi, "$1$2 noisy"],
      [/\b(open|close|opened|closed|closing|opening) (my|an|your|the|his|her) account\b/gi, "$1 $2 bank account"],
      [/\bthe well('s| is) (down|dry)\b/gi, (all, verb, state) => (state === "dry" ? "the water well is dry" : "the water in the well has dropped")],
      [/\bthe glass (is|was|has been) (falling|dropping|rising)\b/gi, "the barometer $1 $2"],
      [/\b(the|our|your|my) heat(?:'s| is| was| has been)? (off|out|broken|not working|on)\b/gi, "$1 heater is $2"],
      [/\b(does|is|did) the heat (work|working|on|off|broken)\b/gi, "$1 the heater $2"],
      [/\bthe power(?:'s| is| went| was) out\b/gi, "the electricity is off"],
      [/\bthe (machine|elevator|lift|printer|computer|copier|system|engine|network|internet|website|site|server|coffee machine)(?:'s| is| was)? (?:down|out)\b/gi, "the $1 is broken"],
      [/\bfresh paint\b/gi, "new paint"],
      [/\byour fly(?:'s| is) (open|down)\b/gi, "your zipper is open"],
      [/\bgrab (?:a|some) (coffee|drink|beer|bite)\b/gi, (all, what) => (what.toLowerCase() === "bite" ? "eat something" : `drink ${what}`).replace("drink drink", "have a drink")],
      [/\bget a (coffee|beer|drink)\b/gi, (all, what) => `drink ${what}`.replace("drink drink", "have a drink")],
      [/\b(coffee|drink|beer|something|lunch|dinner) or something\b/gi, "$1 or something like that"],
      [/\bon (me|us|him|the house)\b(?=[.?!,]|$)(?<=\b(?:drinks|dinner|lunch|coffee|breakfast|next one|this one|this round|first round|drink|it|tonight)(?:'s| is| are|s are)? on (?:me|us|him|the house))/gi, "paid by $1"],
      [/\b(kill) the (lights?|music)\b/gi, "turn off the $2"],
      [/\bhit the lights?\b/gi, "turn off the lights"],
      [/\bhit the (brakes?)\b/gi, "press the $1"],
      [/\b(?:every )?now and then\b/gi, "sometimes"],
      [/\bby the book\b/gi, "according to the rules"],

      // Mengambil, memanggil, menjemput: mesin selalu menulis "dapatkan"
      [/^(?:go |please |just |now |then |and |so )*get (a doctor|a nurse|the doctor|the nurse|the manager|security|the police|help|my lawyer|my manager)\b/gi, (all, who) => all.slice(0, -who.length - 4) + "call " + who],
      [/\b(i'll|i will|i'm going to|i'm gonna|let me|go|we'll|to|can you|could you|will you|would you|please|and|i'll go|going to|gonna) get (my|the|your|his|her|our|their) (manager|boss|supervisor|doctor|nurse|lawyer|captain|sergeant|husband|wife|chef)\b/gi, "$1 call $2 $3"],
      [/^(then |and |please |just |now |so |okay, |quick, |go )?get (my|the|your|his|her|our|their|some|that|those|these|this|a) (?=(?:car keys?|keys?|car|fingerprints?|prints|coat|jacket|bag|bags|water|towel|towels|rope|gun|guns|money|phone|camera|truck|van|boat|horse|horses|knife|blanket|blankets|ladder|flashlight|light|lights|shoes|things|stuff|book|books|map|medicine|kit|first aid|crash cart|tools|box|boxes|papers?|file|files|wine|glasses|glass|plates?|ice|hat|suitcase|passport|passports|chair|bucket|net|sword|crown|letter|ring|tape|files|radio|helmet|scissors|pen|pencil|shovel|torch|drink|drinks|food|bread|milk|wood|laptop|computer|mail|check)\b)/gi, (all, lead = "", owner) => `${lead}take ${owner} `],
      [/\b(i'll|i will|let me|i'll go|we'll|he went to|she went to|i went to|went to|go|can you|could you|to) get (my|the|your|his|her|our|their|some) (?=(?:car keys?|keys?|car|coat|jacket|bag|bags|water|towel|towels|rope|gun|guns|money|phone|camera|truck|van|boat|horse|horses|knife|blanket|blankets|ladder|flashlight|shoes|things|stuff|book|books|map|medicine|kit|tools|box|boxes|papers?|file|files|wine|glasses|ice|hat|suitcase|passport|passports|chair|letter|ring|tape|radio|food|bread|milk|wood|laptop|computer|mail|check|drinks?)\b)/gi, "$1 take $2 "],
      [/\bget the door\b/gi, "open the door"],

      // Waktu dan jumlah
      [/\b(?<!\b(?:down|up|ahead|behind|win|won|lose|lost|losing|beat|side|two|one|day) )by ((?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})(?:[- ](?:thirty|fifteen|forty-five|o'clock))?)(?=[.?!,]|$| tomorrow| tonight| at the latest)/gi, "before $1 o'clock"],
      [n("\\b(we're|they're|we were|they were) down by (#)(?=[.?!,]|$| at| in| with)"), "$1 behind by $2 points"],
      [n("\\b(we're|they're|we were|they were) up by (#)(?=[.?!,]|$| at| in| with)"), "$1 ahead by $2 points"],
      [/\bbefore (\S+(?:[- ](?:thirty|fifteen))) o'clock\b/gi, "before $1"],
      [/\bo'clock o'clock\b/gi, "o'clock"],
      [/(?<!^)\bby (monday|tuesday|wednesday|thursday|friday|saturday|sunday|christmas|midnight|noon|dawn|sunrise|sundown|sunset|nightfall)\b/gi, "before $1"],
      [/\bo'clock sharp\b/gi, "o'clock exactly"],
      [n("^((?:#|a)[- ]?(?:hundred|thousand|million)?) more(?=[.?!]|$)"), "another $1"],
      [/\btake (five|ten)\b(?=[.?!,]|$| everyone| guys| everybody)/gi, "take a $1 minute break"],
      [n("\\bon (three|two|my count|my mark)(?=[.?!,]|$)"), "on the count of $1"],
      [/\bon the count of my (count|mark)\b/gi, "on my signal"],

      // Tata bahasa yang menjebak mesin
      [/\bwere (you|they|we) followed\b/gi, "did someone follow $1"],
      [/\bwas (he|she|i) followed\b/gi, "did someone follow $1"],
      [/\bfollow (he|she|i)\b/gi, (all, who) => "follow " + { he: "him", she: "her", i: "me" }[who.toLowerCase()]],
      [/\b(he|she|they|you|we)(?:'d| would) (like|love) (?:that|it)\b/gi, "$1 will be very happy"],
      [/\b(he|she|they|you|we)(?:'d| would) hate (?:that|it)\b/gi, "$1 will be very angry"],
      [/\b(the|a|my|your|his|her|our|(?-i:\p{Lu})\p{L}+)( \p{L}+)? just (blew|made|found|saw|bought|gave|took|lost|broke|woke|turned|hung|passed|ate|killed|won|hit|finished|realized|moved|sat|walked|came|arrived|called|left|went|died|showed|got|opened|closed|told|said|landed|quit|ran|crashed|fell|happened|started|ended)\b/giu, "$1$2 has just $3"],
      [/\bhas just (sat|walked|came|went|got|showed|ran|fell|blew|saw|gave|took|broke|woke|ate)\b/gi, (all, verb) => "has just " + { blew: "blown", saw: "seen", gave: "given", took: "taken", broke: "broken", woke: "woken", ate: "eaten", sat: "sat", walked: "walked", came: "come", went: "gone", got: "gotten", showed: "shown", ran: "run", fell: "fallen" }[verb.toLowerCase()]],
      [/\bcould use (a|some|your)\b/gi, "need $1"],
      [/\bis (he|she) on something\b/gi, "is $1 on drugs"],
      [/\bwhat(?:'s| is) (he|she) on\b/gi, "what drug is $1 taking"],
      [/\b(he|she|they|you|we)('s|'re| is| are) on to (us|me|him|her|them|you)\b/gi, "$1$2 suspicious of $3"],
      [/\bput (him|her|them) on (?:the phone|the line)\b/gi, "let me talk to $1"],
      [/^put (him|her|them) on(?=[.?!]|$)/gi, "let me talk to $1"],
      [/^(is|are) (he|she|they) in(?=\?|$)/gi, "$1 $2 there"],
      [/\b(he|she)('s| is) not in\b(?=[.?!,]|$)/gi, "$1 is not here"],
      [/\b(raised|raise|raises|raising) (the|his|her|their|our|my) (offer|price|bid|rent|stakes)\b/gi, (all, verb, owner, what) => `${{ raised: "increased", raise: "increase", raises: "increases", raising: "increasing" }[verb.toLowerCase()]} ${owner} ${what}`],
      [/\b(ran|run|running|crunched) (?:the|those|these|my|your) numbers\b/gi, (all, verb) => `${{ ran: "did", running: "doing", run: "do", crunched: "did" }[verb.toLowerCase()]} the calculation`],
      [/\brun (?:them|it|the numbers) again\b/gi, "calculate again"],
      [/\blast year's numbers\b/gi, "last year's figures"],
      [/\bget (?:a|the) fix on\b/gi, "find the location of"],
      [/\bpick(ed|ing)? up a signal\b/gi, (all, end = "") => `detect${end} a signal`],
      [/\bdistress (call|signal)\b/gi, "emergency $1"],
      [/\ba bad (?=rifle|gun|car|horse|boat|radio|watch|engine)/gi, "a broken "],
      [/\bmake (a|the next|another) (left|right)\b/gi, "turn $2"],
      [/\b(got|gave me|gave him|gave her|get|wrote me) a (?:speeding |parking )?ticket\b(?= for| on| yesterday| last|[.?!]|$)/gi, "$1 a traffic fine"],
      [/\b(a|the|that|this|your|another) parking ticket\b/gi, "$1 parking fine"],
      [/\b(a|the|that|this|your|another) speeding ticket\b/gi, "$1 speeding fine"],
      [/\btrace the call\b/gi, "track the phone call"],
      [/\bthe line(?:'s| is| went) dead\b/gi, "the phone went dead"],
      [/\bjust stopped (hearing|seeing)\b/gi, "suddenly stopped $1"],
      [/\blook at each other\b/gi, "see each other's faces"],

      // Umur: "She's four." bukan jumlah dan bukan jam
      [n("^((?:and |but |well, )?(?:he|she|i|(?!(?:It|That|This|There|Here|What|Who|We|They|You|Where|How|Lunch|Dinner|One|Mine|His|Hers|Yours|Checkout|Curfew)\\b)(?-i:\\p{Lu})\\p{L}+)(?:'s|'m| is| am| was| turned)(?: only| just| almost| barely)?) (#(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?)(?=[.?!,]|$| and)", "giu"), "$1 $2 years old"],
      [n("^((?:and |but |well, )?(?:is|was|are) (?:he|she|you)(?: only| just| almost| barely)?) (#(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?)(?=\\?|$)"), "$1 $2 years old"],

      // Makan dan minum: "I had some eggs." bukan memiliki
      [/\b(had|having) (some|an?|two|three|the|one|my|your|his|her) ((?:(?!of\b)\p{L}+ )?(?:eggs?|soup|sandwich(?:es)?|toast|pizza|burgers?|salad|steak|pasta|noodles|cereal|pancakes?|waffles?|bacon|cake|pie|cookies?|donuts?|snack|bite|fries|sushi|tacos?|oatmeal|yogurt|apple|banana|chicken|fish|leftovers))\b/giu, (all, verb, some, what) => `${verb.toLowerCase() === "had" ? "ate" : "eating"} ${some} ${what}`],

      // Kendaraan dan kesempatan yang terlewat
      [/\bmiss(ed|es|ing)? the (first|last|early|late|earlier) one\b/gi, (all, end = "", which) => `arrive${{ ed: "d", es: "s" }[end.toLowerCase()] || ""} too late for the ${which} one`.replace("arrive too", end === "ing" ? "arriving too" : "arrive too")],
      [/\b(take|takes|taking|took|teach|teaches|teaching|taught) (piano|guitar|violin|cello|ballet|karate|judo|boxing|swimming|singing|dance|cooking|driving|spanish|french|acting)(?=[.?!,]|$| again| anymore| for| since| when| as| at| on)/gi, "$1 $2 lessons"],

      // Kata yang keliru dibaca mesin
      [/\b((?:the|my|your|our|his|her|their|all the|most|those|these) (?:\p{L}+ )?(?:kids|children|parents|clients|customers|guys|girls|boys|friends|dogs|cats|cops|students|teachers|women|men|neighbors|fans|voters|patients|critics|animals|horses|workers|players|investors|users|viewers)|people|critics) like (you|me|him|her|us|them|it|that)(?=[.?!,]|$)/giu, "$1 are fond of $2"],
      [/\bsmell(s|ed)? of\b/gi, "smell$1 like"],
      [/\b(?:how) would you put (it|that)\b/gi, "how would you say $1"],
      [/\bhow (do|should|can|shall) i put (this|it|that)\b/gi, "how $1 I say $2"],
      [/\b(find|finds|finding|found) (?:his|her|my|your|their|our) feet\b/gi, (all, verb) => ({ find: "get used to it", finds: "gets used to it", finding: "getting used to it", found: "got used to it" })[verb.toLowerCase()]],
      [/^(well, |no, |yes, |oh, |but )?i'm afraid (?!of\b|to\b|for\b|so\b|not\b|he'll|she'll|they'll|it'll|something|someone|sometimes)/gi, "$1unfortunately "],
      [/, i'm afraid(?=[.!]|$)/gi, ", unfortunately"],
      [/\ball the way through\b/gi, "completely"],
      [/\b(?:it's|it is|that's|that is) (?:very |so |really |awfully )?(?:nice|kind|sweet|good|thoughtful|decent) of you(?=[.!,]|$)/gi, "you are very kind"],
      [/\b(?:it's|it is|that's|that is) (?:very |so |really |awfully )?(nice|kind|sweet|good|thoughtful|decent) of you to\b/gi, "it was kind of you to"],
      [/\b(was|were) married to\b/gi, "used to be married to"],
      [/\b(you|he|she|they) can have (it|them|this|that|the (?:keys?|room|bed|couch|sofa|house|car|rest|last|money)|my|mine)\b/gi, "$1 can take $2"],
      [/\b(in|into|to|from|packing|cleaning|clean|pack|searched|search) (the|my|his|her|your) study(?=[.,!?]|$| (?:and|with|when|right|now|last|door|all)\b)/gi, "$1 $2 study room"],
      [/\b(like|enjoy|enjoyed|love|liked|loved) the company\b(?=[.?!,]|$)/gi, "$1 being with people"],
      [/\b(like|enjoy|enjoyed|love|liked|loved|miss|missed) (your|his|her|their) company\b(?=[.?!,]|$)/gi, (all, verb, who) => `${verb} being with ${{ your: "you", his: "him", her: "her", their: "them" }[who.toLowerCase()]}`],
      [/\bfor (?:the|your) company\b(?=[.?!,]|$)/gi, "for accompanying me"],
      [/\b(watch|clock|it)((?: still| always)?(?: doesn't| does not| didn't| won't| never)?) keeps? (?:good |perfect |proper )?time\b/gi, "$1$2 show the right time"],
      [/\b(we|they) went to (?:high |elementary |middle |medical |law )?(?:school|college|university) together\b/gi, "$1 were schoolmates"],
      [/\b(?:we've had|we have had|we got|we've got|there's been|there's) (a lot of|plenty of|some) interest\b/gi, (all, much) => (much.toLowerCase() === "some" ? "some" : "many") + " people are interested"],
      // Bertemu, bukan melihat: "Are you seeing him tonight?"
      [/\b(see|seeing|saw|seen) (you|him|her|them) (?=(?:tonight|tomorrow|again|later|soon|next (?:week|month|year|time)|on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|last (?:night|week|month|year)|yesterday|every (?:day|week|night)|for (?:lunch|dinner|coffee|drinks))\b)/gi, (all, verb, who) => `${{ see: "meet", seeing: "meeting", saw: "met", seen: "met" }[verb.toLowerCase()]} ${who} `],
      [/\b(thank you for|thanks for) seeing (me|us)\b/gi, "$1 meeting with $2"],
      [/\bsee other people\b/gi, "date other people"],
      [/\b(text|texts|texted|texting) (me|you|him|her|us|them)\b(?= (?:the|a|an|your|his|her|my|some|that|this|every|pictures?|photos?)\b)/gi, (all, verb, who) => `${{ text: "send", texts: "sends", texted: "sent", texting: "sending" }[verb.toLowerCase()]} ${who}`],
      [/\bwhat ((?:did|does|do|has|have|is|are) \p{L}+) (text|texted|texting) (me|you|him|her|us|them)\b/giu, (all, start, verb, who) => `what ${start} ${{ text: "send", texted: "sent", texting: "sending" }[verb.toLowerCase()]} ${who}`],
      [/\b(text|texts|texted|texting) (me|you|him|her|us|them)\b(?! back)(?=[.?!,]|$| (?:when|if|as|once|from|about|before|after|later|tonight|tomorrow|yesterday|last|this|every|all|and|to|at|again|first|twice)\b)/gi, (all, verb, who) => `${{ text: "send", texts: "sends", texted: "sent", texting: "sending" }[verb.toLowerCase()]} ${who} a message`],
      [/\blearn(s|ed)? (the truth|the hard way|about (?:it|this|that|us|them|him|her))\b/gi, (all, end = "", what) => (/hard way/i.test(what) ? all : `${{ "": "know", s: "knows", ed: "found out" }[end]} ${what}`)],
      [/^nobody (?=(?:move|panic|touch|say|leave|speak|tell|go|make|burn|open|eat|drink|fire|shoot|use|break|sit|follow|answer|call|laugh|worry|blame|look|run|get|take|do)\b)/gi, "everyone, don't "],
      [/\b(a|an) (?:terrible|awful|lousy) (liar|cook|driver|dancer|singer|actor|father|mother|person|teacher|friend|husband|wife|doctor|lawyer)\b/gi, "a very bad $2"],
      [/\bspot (me|you|him|her|us) (?=\p{L}+ (?:bucks|dollars|grand)|a (?:few|couple|twenty|ten|hundred))/giu, "lend $1 "],
      [/\b(?:break|change) (?:a|this) (five|ten|twenty|fifty|hundred)\b/gi, "exchange $1 dollars for smaller bills"],
      [/^(please )?pass (?:me )?the (?=salt|pepper|sugar|butter|bread|sauce|ketchup|milk|water|wine|potatoes|rice|gravy|syrup|cheese|salad|soup)/gi, "please give me the "],
      [/\b(might|may|will|is going to|gonna|'ll) sting\b/gi, "$1 hurt"],
      [/\b(do|did|does|doing|done) the (dishes|laundry)\b/gi, (all, verb, what) => `${{ do: "wash", did: "washed", does: "washes", doing: "washing", done: "washed" }[verb.toLowerCase()]} the ${what === "laundry" ? "clothes" : "dishes"}`],
      [/\b(have|had|has|got|have got|'ve got) an early (start|morning|flight|meeting)(?: (tomorrow|today))?\b/gi, (all, verb, what, day = "tomorrow") => (/start|morning/i.test(what) ? `have to wake up early ${day}`.trim() : all)],
      [/\bon sale\b/gi, "discounted"],
      [/\b((?:you can |you could |just |please |can you |could you )?drop (?:me|us)) off\b(?=[.?!,]|$| (?:here|at|there|on|by|in))/gi, "$1"],
      [/\b(come|comes|came) from money\b/gi, "$1 from a rich family"],
      [/\bfrom around here\b/gi, "from this area"],
      [/\b(?:right |just )?around the corner\b(?=[.?!,]|$)(?<=(?:it's|is|are|'s|was|lives|live) (?:right |just )?around the corner)/gi, "very close"],
      [/\bus(ed|ing) (me|him|her|us|them)(?=[.?!,]|$)/gi, (all, end, who) => `${end === "ed" ? "took" : "taking"} advantage of ${who}`],
      [/\b(she's|she is|i'm|i am|you're) due (in|on|next|this) /gi, (all, who, when) => `${{ s: "she", i: "I", y: "you" }[who[0].toLowerCase()]} will give birth ${when} `],
      [/\b(gave|give|gives|giving) (me|him|her|us|you|them) (?:your|my|his|her) word\b/gi, (all, verb, who) => `${{ gave: "promised", give: "promise", gives: "promises", giving: "promising" }[verb.toLowerCase()]} ${who}`],
      [/\b(tests?|results?|labs|bloodwork|scan) came back\b/gi, (all, what) => (/^(test|scan)$/i.test(what) ? `${what} result is` : "test results are")],
      [/\b(he|she|i|you|we|they)(?:'s|'ve| has| have) been sober\b/gi, (all, who) => `${who} ${/^(he|she)$/i.test(who) ? "has" : "have"} not drunk alcohol`],
      [/\bold enough to know better\b/gi, "old enough to understand"],
      [/\b(to|the) prom\b/gi, (all, word) => (word.toLowerCase() === "to" ? "to the school dance" : "the school dance")],
      [/\b(he|she|they|you|we)('s|'re| is| are) onto (us|me|him|her|them|you)\b/gi, "$1$2 suspicious of $3"],
      [/^i'd say (?=\p{L})/giu, "I think "],
      [/\btake (one|two|three|four) of these\b/gi, "swallow $1 of these"],
      [/\b(left|leave|leaving) (you|him|her|me|them) (a|an|one|two|three|four|five|ten|some|\d+) (messages?|notes?|voicemails?)\b/gi, "$1 $3 $4 for $2"],
      [/\b(get|have|bring me|bring us|bring|pay|split) the check\b/gi, "$1 the bill"],
      [/\bcan't take a joke\b/gi, "is easily offended by jokes"],
      [/\b(my|your|his|her|the|a|that|this|their) text(s?)\b(?=[.?!,]|$| (?:from|saying|last|this|and|yet|back)\b)/gi, "$1 message$2"],
      [/\b(run|runs|ran|running) (the|this|that|my|a) ((?:small |whole |family |entire )?(?:place|company|business|store|shop|department|hospital|school|town|city|club|bar|restaurant|hotel|kitchen|farm|ranch|factory|gym))\b/gi, (all, verb, which, what) => `${{ run: "manage", runs: "manages", ran: "managed", running: "managing" }[verb.toLowerCase()]} ${which} ${what}`],
      [/\b(my|your|his|her) (\p{L}+?)(s?)(?:'s|'re| is| are) killing (me|him|her|you)\b/giu, (all, owner, part, plural) => (/^(?:feet|teeth)$/i.test(part) || (plural && !/s$/.test(part)) ? `${owner} ${part}${plural} hurt so much` : `${owner} ${part}${plural} hurts so much`)],
      [/\b(have|has|had|got|have got|'ve got|'s got) (?:a|quite a|such a) temper\b/gi, (all, verb) => (/^had$/i.test(verb) ? "got angry easily" : /s/i.test(verb) ? "gets angry easily" : "get angry easily")],
      [/\b(have|has|had|got) a thing (?=at|tonight|tomorrow|on|this)/gi, "$1 an appointment "],
      [/\b(you're|he's|she's|you are) the last person i (expected|wanted) to see\b/gi, (all, who, verb) => `I never ${verb} to see ${{ y: "you", h: "him", s: "her" }[who[0].toLowerCase()]}`],
      [/\bwatch (the|my|your|his|her|our) (baby|kids|children|house|store|shop|dog|cat|bar|brother|sister|son|daughter|boy|girl)\b(?! (?:play|sleep|dance|run|eat|cry|grow|walk|go|burn))/gi, "take care of $1 $2"],
      [/\b(see|sees|saw) right through (me|you|him|her|us|them|it)\b/gi, (all, verb, who) => `${{ see: "know", sees: "knows", saw: "knew" }[verb.toLowerCase()]} what ${{ me: "I am", you: "you are", him: "he is", her: "she is", us: "we are", them: "they are", it: "it is" }[who.toLowerCase()]} hiding`],
      [/\bsee what (you|he|she|they) means?\b/gi, "understand what $1 mean"],
      [/\b(feel|feels|felt) like (a|an|some) (drink|beer|walk|coffee|pizza|change|smoke|snack|swim|wine|cake|ice cream|company)\b/gi, (all, verb, one, what) => `${{ feel: "want", feels: "wants", felt: "wanted" }[verb.toLowerCase()]} ${one} ${what}`],
      [/\b(don't|doesn't|didn't|do you|not) feel like (\p{L}{2,})ing\b/giu, (all, verb, stem) => `${verb} want to ${/^(mak|tak|hav|giv|danc|mov|driv|writ|smil|argu|leav|com|us|liv|celebrat|shar|clos|rid)$/i.test(stem) ? stem + "e" : stem.replace(/([bdgmnpt])\1$/i, "$1")}`],
      [/\bgood with (kids|children|people|animals|numbers|money|computers|machines|horses|dogs)\b/gi, "good at handling $1"],
      [/\bcould do without\b/gi, "don't need"],
      [/\b(you're|he's|she's|it's|i'm|am i|they're) in the way\b(?! of)/gi, "$1 blocking the way"],
      [/\bin the middle of something\b/gi, "busy"],
      [/\b(you're|we're|she's|he's) on fire (?=tonight|today)/gi, "$1 amazing "],
      [/\b(i'm|she's|he's|you're) over (him|her|you|me)(?=[.?!,]|$)/gi, (all, who, whom) => `${{ i: "I have", s: "she has", h: "he has", y: "you have" }[who[0].toLowerCase()]} forgotten about ${whom}`],
      [/\bgood company\b/gi, "fun to be with"],
      [/\bas far as (i'm|he's|she's) concerned\b/gi, (all, who) => "for " + { i: "me", h: "him", s: "her" }[who[0].toLowerCase()]],
      [/\btake the (couch|floor|sofa|top bunk|spare room|guest room)\b/gi, (all, where) => `sleep ${/room/i.test(where) ? "in" : "on"} the ${where}`],
      // "He threw up over there, though." -> "But he threw up over there."
      [/(^|[.!?] )(?!but\b|even\b)([^.!?,]{3,}), though(?=[.!?]|$)/gi, (all, start, body) => `${start}But ${body.replace(/^(?:he|she|it|they|we|you|that|this|these|those|there|the|an?|my|your|his|her|our|their|not|no|some|nobody|somebody)\b/i, (word) => word.toLowerCase())}`],
      [/^says (he|she|they) (?=\p{L})/giu, (all, who) => `${who} ${/they/i.test(who) ? "say" : "says"} ${who} `],
      [/\b(it's|it is|it was|been) pouring\b(?! (?:out|in|from|down my))/gi, "$1 raining hard"],
      [/\b(he|she|it|that|this|you|they)(?:'s|'ve| has| have) got to be (?=(?:about |around |at least |almost |over )?(?:\d|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|a hundred|a thousand|a million))/gi, "$1 must be around "],
      [/\b((?:street ?|traffic |porch )?lights?|lamps?|power|elevators?) (was|were|is|are) out\b/gi, "$1 $2 not working"],
      [/\b((?:street ?|traffic |porch )light (?:in|at|on|by|near|outside) [^.,!?]{3,30}?) (was|is) out\b/gi, "$1 $2 not working"],
      [/\bpoint(ing|ed|s)? (?:the |a )?fingers?\b(?! at)/gi, (all, end = "") => `blam${{ ing: "ing", ed: "ed", s: "es", "": "e" }[end.toLowerCase()]} anyone`],
      [/\btake (this|that|it) offline\b/gi, "discuss $1 later"],
      [/\b(i|we)(?:'ll| will)? find out (?=on|at|in|tomorrow|tonight|next|this|soon|later)/gi, "$1 will know "],
      [/\b(have to|gotta|got to|need to|should|must) take this(?: call)?(?=[.,!?]|$)/gi, "$1 answer this call"],
      [/\bhow long do (i|we) have\b(?! (?:to|been))/gi, "how much time do $1 have"],
      [/\b(you're|you are) on mute\b/gi, "your microphone is off"],
      [/\b(i|you|he|she|we|they) did (ask|try|tell|call|warn|say|look|check|offer|promise)\b/gi, (all, who, verb) => `${who} already ${{ try: "tried", tell: "told", say: "said", promise: "promised" }[verb.toLowerCase()] || verb.toLowerCase() + "ed"}`],
      [/\bwhat (on earth|in the world|the hell|the heck) (?=is|are|was|were|do|does|did|happened)/gi, "what "],
      [/\bwhat(?:'s| is) keeping (you|him|her|them)\b(?! (?:here|there|from|in|at|up|awake|alive|going|with|away))/gi, (all, who) => `why ${{ you: "are you", him: "is he", her: "is she", them: "are they" }[who.toLowerCase()]} so late`],
      [/\bturn (the|those|these) (lights?|lamps?) down\b/gi, "dim $1 $2"],
      [/\bturn down the (lights?|lamps?)\b/gi, "dim the $1"],
      [/\bsea bass\b/gi, "snapper"],
      [/\b(doors?|windows?|locks?|drawers?|gates?|box|safe|hatch|trunk|lid|jar) won't (open|close|shut|budge)\b/gi, (all, what, verb) => `${what} can't be ${{ open: "opened", close: "closed", shut: "closed", budge: "moved" }[verb.toLowerCase()]}`],
      [/\b(name|word|news|story|secret|truth)( \w+)? gets out\b/gi, "$1$2 is leaked"],
      [/\b(name|word|news|story|secret|truth)(?:'s| is) (not )?getting out\b/gi, "$1 will $2be leaked"],
      [/\b(work|works|worked|working) on (a|the|this|that) (ship|boat|cruise ship|yacht|submarine)\b(?! (?:engine|model))/gi, "$1 aboard $2 $3"],
      [/\bwho (are you|is he|is she|were you|was he|was she) calling\b(?! (?:a|an)\b)/gi, "who $1 phoning"],
      [/\bthe OR\b/g, "the operating room"],
      [/\bi'll have (some|the|a|an|two|three) (eggs?|coffees?|teas?|soup|salad|steak|burger|sandwich|pie|toast|pancakes|chicken|fish|beer|wine|water|usual|same|special|pasta|pizza|fries|omelette)\b/gi, "I'll order $1 $2"],
      [/^mind (the|your) (?=steps?|gap|gate|head|stairs?|door|dog|glass|cables?|wires?|mud|puddle|fence|floor|ice|edge)/gi, "watch out for $1 "],
      [/\bnot so little\b/gi, "not so small"],
      [/\b(he|she|they|you|everyone|everybody|people|mom|dad|anyone|someone|nobody)(?:'ll| will| would| might| could|'d|'re going to|'s going to) (?:never )?find out\b/gi, (all) => all.replace(/find out/i, "know")],
      [/\b(if|when|before|until|after|unless|once) (he|she|they|you|everyone|anyone|anybody|someone|mom|dad|people|(?-i:\p{Lu})\p{L}+) (finds?|found) out\b/giu, (all, when, who, verb) => `${when} ${who} ${{ find: "know", finds: "knows", found: "knew" }[verb.toLowerCase()]}`],
      [/\blet's worry about\b/gi, "let's think about"],
      [/^(?:somebody|someone) (?=(?:call|get|help|stop|open|turn|tell|do|shut|bring|find|give|grab|kill|check|answer|close|say|take|let|pick|hold|go|wake|untie|pull|push)\b)/gi, "someone, please "],
      [/\b(saved?|rescued?|saving|pulled) (.+?) from (?:a|the) fire\b/gi, "$1 $2 from a burning building"],
      [n("\\b(we're|we are|you're|i'm) (?:back )?on in (#) (seconds|minutes)"), "$1 on air in $2 $3"],
      [/\b(the|your|a|my|his|that) register(?=[.,!?]|$| (?:was|is|in|and|open|at|last)\b)/gi, "$1 cash register"],
      [/\b(that|this) can't be good\b/gi, "$1 is surely bad"],
      [/\byou might want to\b/gi, "you had better"],
      [/\b(you|we|i) might as well\b/gi, "it would be better if $1 just"],
      [/\b(is it just me), or (.+)\?/gi, "am I the only one who thinks $2?"],
    ],

    police: [
      [/\bwhere (are you|is he|is she|were you|was he|was she) hit\b/gi, "where $1 wounded"],
      [/\bthe chief\b/gi, "the police chief"],
      [/\b(drop|dropping|dropped) (?:the|all|all the|those) charges\b/gi, (all, verb) => ({ drop: "withdraw", dropping: "withdrawing", dropped: "withdrew" })[verb.toLowerCase()] + " the accusations"],
      [/\b(was|got|been|were|is|being) picked up\b(?! by (?!the (?:police|cops)))/gi, "$1 arrested"],
      [/\b(?<!license )plate(s?)\b/gi, "license plate$1"],
      [/\b(?<!finger)print(s?)\b(?! it| the| this| that)/gi, "fingerprint$1"],
      [/\brule (him|her|them|me|you) out\b/gi, "remove $1 from the suspect list"],
      [/\b(what's|what is) the charge\b/gi, "$1 the accusation"],
      [/\b(what are|all|those|these) (the )?charges\b/gi, "$1 $2accusations"],
      [/\b(the|a|another|no|two|three|second|this|that) bod(y|ies)\b/gi, "$1 dead bod$2"],
      [/\b(a|any|the|new|other|only|good|solid|our|no) lead(s?)\b(?! (?:the|him|her|us|me|singer|role))/gi, "$1 clue$2"],
      [/\b(a|the|got a|this|that) tip\b/gi, "$1 information"],
      [/\bbackup\b/gi, "more police officers"],
      [/\b(secure|sealed?|leave|left|at|to|from|process|contaminated?) the scene\b/gi, "$1 the crime scene"],
      [/\b(has|have|had|got) (a|no) record\b/gi, "$1 $2 criminal record"],
      [/\b(my|your|his|her|our) partner\b/gi, "$1 coworker"],
      [/\b(he|she)('s| is) clean\b/gi, "$1$2 innocent"],
      [/\b(kitchen|room|building|area|house|floor|street|basement|bedroom|upstairs|roof)('s| is) clear\b/gi, "$1 is safe"],
      [/\bthe shooter\b/gi, "the gunman"],
      [/\bperp\b/gi, "criminal"],
      [/\bvic\b/g, "victim"],
      [/\b(we|i|you) (?:got|have) a match\b/gi, "$1 found the matching person"],
      [/\bpop the trunk\b/gi, "open the car trunk"],
      [/\b(a|two|three|every|another|all) units?\b/gi, "$1 police cars"],
      [/\bpicked (him|her|them) up\b(?= (?:last|this|yesterday|at|in|on|for))/gi, "arrested $1"],
      [/\bwalk me through\b/gi, "explain to me about"],
      [/\b(?<!prison )sentence(s?)\b/gi, "prison sentence$1"],
    ],

    court: [
      [/\b(drop|dropping|dropped) (?:the|all|all the|those) charges\b/gi, (all, verb) => ({ drop: "withdraw", dropping: "withdrawing", dropped: "withdrew" })[verb.toLowerCase()] + " the accusations"],
      [/\b(lying|lied|lie) on the stand\b/gi, (all, verb) => ({ lying: "telling lies in court", lied: "told lies in court", lie: "tell lies in court" })[verb.toLowerCase()]],
      [/\b(?<!of |on )(the|a|these|those|all|any|his|her|your|my) (charge|charges)\b/gi, (all, owner, what) => `${owner} accusation${what.length > 6 ? "s" : ""}`],
      [/\bthe defense (rests|is ready|calls|has|would|wants)\b/gi, "the defense lawyer $1"],
      [/\bdefense lawyer rests\b/gi, "defense lawyer is finished"],
      [/\bthe prosecution (rests)\b/gi, "the prosecutor is finished"],
      [/\bthe prosecution\b/gi, "the prosecutor"],
      [/\b(?<!prison )sentence(s?)\b/gi, "prison sentence$1"],
      [/\b(?<!court )trial\b/gi, "court trial"],
      [/\b(my|the|his|her|this|that|your|a) suit\b/gi, "$1 lawsuit"],
      [/\b(motion) (denied|granted)\b/gi, "request $2"],
      [/\b(want|wants|agreed|agree|offered|decided|refused) to settle\b/gi, "$1 to make peace"],
      [/\b(they|we|he|she) settled\b(?=[.?!,]|$| out| yesterday| last| before)/gi, "$1 made peace"],
      [/\blet the record (?:show|reflect)(?: that)?\b/gi, "please note that"],
      [/\bfor the record\b/gi, "for the court notes"],
      [/\bapproach the bench\b/gi, "come to the judge's desk"],
      [/\bthe stand\b/gi, "the witness chair"],
      [/\b(a|take a|short|brief) recess\b/gi, "$1 break"],
      [/\bcounselor\b/gi, "lawyer"],
      [/\bcounsel\b/gi, "lawyer"],
    ],

    medical: [
      [/\bwhere (are you|is he|is she|were you|was he|was she) hit\b/gi, "where $1 wounded"],
      [/\b(?<!blood |under |the )(pressure)(?='s| is| was|\?| dropp| fall| ris| com| stead| stab)/gi, "blood pressure"],
      [/\b(his|her|your|my) pressure\b/gi, "$1 blood pressure"],
      [/\bbp\b/gi, "blood pressure"],
      [/\bblood pressure('s| is) coming up\b/gi, "blood pressure is rising"],
      [/\bpage (surgery)\b/gi, "call the surgeon"],
      [/\bpage (?=dr|doctor|the|him|her|them|(?-i:\p{Lu}))/giu, "call "],
      [/\b(a|another|the|his|her|your|one) shots?\b/gi, "$1 injection"],
      [/\b(he|she)(?:'s| is) crashing\b/gi, (all, who) => (who.toLowerCase() === "he" ? "his" : "her") + " condition is getting worse"],
      [/\b(he|she)('s| is) coding\b/gi, "$1 has no heartbeat"],
      [/\b(we're|we are) losing (him|her)\b/gi, (all, we, who) => (who.toLowerCase() === "him" ? "he is dying" : "she is dying")],
      [/\b(we|i) lost (him|her)\b/gi, "$1 could not save $2"],
      [/\b(he|she|(?-i:\p{Lu})\p{L}+) passed\b(?<!\b(?:time|years|months|weeks|days|hours|minutes|nobody|everyone|law|bill) passed)(?! (?:the|his|her|out|a|on|by))/giu, "$1 died"],
      [/\b(your|his|her|the|my|an|a) (drip|iv)\b/gi, "$1 infusion tube"],
      [/\bvitals\b/gi, "vital signs"],
      [/\bcrash cart\b/gi, "emergency equipment"],
      [/\bstat\b(?=[.?!,]|$)/gi, "right now"],
      [/\bput (you|him|her) under\b/gi, "make $1 unconscious"],
      [/^(?:and )?get me an? (x-ray|ct|ct scan|mri|scan|ultrasound|ekg|blood test)\b/gi, "we need a $1"],
      [/\bcall (upstairs|downstairs|ahead|surgery|radiology)\b/gi, "phone $1"],
      [/\b(being|was|were|be) admitted\b/gi, "$1 hospitalized"],
      [/\b(a|the|his|her|your|my) cast\b/gi, "$1 plaster cast"],
      [/\bpush (one|two|another|some) (?=of|mil|epi)/gi, "inject $1 "],
      [/\bthe lines (have been|are|were) (bad|down)\b/gi, "the phone connection $1 $2"],
      [/\bmy side\b/gi, "my waist"],
      [/\b(how) far along\b/gi, "how many months pregnant"],
      [/\bcome round\b/gi, "wake up"],
      [/\bis (he|she) any good\b/gi, "is $1 a good doctor"],
      [/\bmy shift ends\b/gi, "my work finishes"],
      [/\b(the|my|his|her|a|this) chart\b/gi, "$1 medical record"],
      [/\bget (him|her) to a scan\b/gi, "bring $1 for a scan"],
    ],

    war: [
      [/\bwhere (are you|is he|is she|were you|was he|was she) hit\b/gi, "where $1 wounded"],
      [/\b(hold|holding|held) the (farmhouse|bridge|hill|line|position|town|village|building|road|ridge|beach|wall)\b/gi, (all, verb, what) => `${{ hold: "defend", holding: "defending", held: "defended" }[verb.toLowerCase()]} the ${what}`],
      [/\b(the|my|your|our|his|these|those) men\b(?!'s)/gi, "$1 soldiers"],
      [/\b(?:call|calls|called|calling) (?:him|her|them)\b/gi, null],
      [/\bPrivate (?=[A-Z][a-z])/g, "Soldier "],
      [/\bget up here\b/gi, "come here"],
      [/\b(how many|more|enough|extra|no|out of|any) rounds\b/gi, "$1 bullets"],
      [/\b(for|by|with|about) mines\b/gi, "$1 land mines"],
      [/\b(two|three|four|one|no|my|your|last|another|a|spare|extra|empty|more) (magazine|mag)(s?)\b/gi, "$1 ammunition magazine$3"],
      [/, private\b/gi, ", soldier"],
      [/^private\b(?=,)/gi, "soldier"],
      [/^(general|major)(?=,)/gi, null],
      [/\b(see|saw) (him|her|them) go down\b/gi, "$1 $2 get shot"],
      [/\b(he|she|(?-i:\p{Lu})\p{L}+) went down\b/giu, "$1 was shot"],
      [/\b(i'm|he's|she's|is|was|got|been) hit\b/gi, "$1 shot"],
      [/\bhold (this|that|the) (house|position|hill|bridge|line|town|ridge|building|road)\b/gi, "defend $1 $2"],
      [/\bdefend the line\b/gi, "defend the front line"],
      [/\b(my|our|your|the|those are my|have|got|had|have our|new|under) orders\b/gi, "$1 instructions"],
      [/\breturn fire\b/gi, "shoot back"],
      [/\bunder fire\b/gi, "being attacked"],
      [/\b(two|three|four|five|six|ten|twenty|last|more|few) rounds?\b/gi, "$1 bullets"],
      [/\b(the|a|those|their|another) shell(s?)\b/gi, "$1 bomb$2"],
      [/\bshelling\b/gi, "bombing"],
      [/\b(the|a|those|any|more|of) mine(s?)\b/gi, "$1 land mine$2"],
      [/\b(our|the|a|his|my|whole|entire) company\b(?! (?:is|will|knows) (?:closed|here))/gi, "$1 army unit"],
      [/\b(at|to|from) the front\b/gi, "$1 the battlefield"],
      [/\bmove out\b/gi, "leave now"],
      [/\bfall(ing)? back\b/gi, "retreat$1"],
      [/\bdig in\b/gi, "make a defense"],
      [/\b(second|third|first|last|another|one|my|his) tour\b/gi, "$1 military duty"],
      [/\bthe wire\b/gi, "the barbed wire"],
      [/\b(we've|we have|we) got company\b/gi, "enemies are coming"],
      [/\bcover (me|us|him|her)\b/gi, "protect $1"],
      [/\btree line\b/gi, "edge of the forest"],
      [/\bkeep your heads? down\b/gi, "duck and stay low"],
    ],

    ship: [
      [/\b(throw|toss|catch|grab|hand) (me |him |her |us |them )?(the|a|that) line\b/gi, "$1 $2$3 rope"],
      [/\b(?:call|calls|called|calling) (?:him|her|them)\b/gi, null],
      [/\bman the (pumps?|guns?|wheel|lines|sails|boats)\b/gi, "operate the $1"],
      [/\b(?:get|go) below(?: decks?)?\b/gi, "go below deck"],
      [/\b(our|the|your|my|new) heading\b/gi, "$1 direction"],
      [/\b(?:she's|she is|we're|we are|the ship is) listing\b/gi, "the ship is tilting"],
      [/\b(hard to|to|off|on the) port\b(?= side|[.?!,]|$)/gi, (all, lead) => (/hard/i.test(lead) ? "turn hard left" : `${lead} the left side`)],
      [/^port(?= side|[.?!,]|$)/gi, "left side"],
      [/\bleft side side\b/gi, "left side"],
      [/\bhard to starboard\b/gi, "turn hard right"],
      [/\bstarboard( side)?\b/gi, "right side"],
      [/\b(the|her|near the|off the) bow\b/gi, "$1 front of the ship"],
      [/\b(the|her|near the) stern\b/gi, "$1 back of the ship"],
      [/\bthe glass's (?=fall|dropp|ris)/gi, "the barometer is "],
      [/\bturn her into the wind\b/gi, "turn the ship toward the wind"],
      [/\bturn her (around|about)\b/gi, "turn the ship around"],
      [/\b(the|on the|to the) bridge\b/gi, "$1 ship's control room"],
      [/\b(the|these|those|of the|two|our) containers\b/gi, "$1 cargo boxes"],
      [/\btaking on water\b/gi, "leaking"],
      [/\bfirst mate\b/gi, "deputy captain"],
      [/\bcast off\b/gi, "release the ropes"],
      [/\bmake port\b/gi, "arrive at the harbor"],
      [/\b(whoever's|is anyone|anyone|who's|he's|is he) sober\b/gi, "$1 not drunk"],
      [/\bcome loose\b/gi, "become detached"],
      [/\bwon't give us any more\b/gi, "can't go any faster"],
      [/\b(?:a |the )?hull breach\b/gi, "a leak in the ship's body"],
    ],

    space: [
      [/\b(the|on the|to the) bridge\b/gi, "$1 control room"],
      [/\b(set|setting|change|changing|new|our|the) course\b/gi, (all, lead) => `${lead} the direction`.replace(/(our|the|new) the direction/i, "$1 direction")],
      [/\bset the direction (for|to)\b/gi, "head toward"],
      [/\b(?:a |the )?hull breach\b/gi, "a leak in the ship's body"],
      [/\bthe hull\b/gi, "the ship's body"],
      [/\b(set|setting) (?:a|the|your|our) course (for|to)\b/gi, (all, verb) => (/ing/i.test(verb) ? "directing" : "direct") + " the ship to"],
      [/\blife support\b/gi, "the life support system"],
      [/\bthe the life\b/gi, "the life"],
      [/\bshields are (down|up)\b/gi, (all, way) => `shields are ${way.toLowerCase() === "up" ? "active" : "not working"}`],
      [/^prepare for\b/gi, "get ready for"],
      [/^report to\b/gi, "come to"],
      [/\bto impact\b/gi, "before the collision"],
      [/\b(your|my|his|her|the|a) suit\b/gi, "$1 space suit"],
      [/\bhail(ing)? (them|the|us|that)\b/gi, "call$1 $2"],
      [/\bhow long were we out\b/gi, "how long did we sleep"],
      [/\bhow long (was|were|did) (\w+) unconscious\b/gi, "how long $1 $2 asleep"],
      [/\bstill get home\b/gi, "still be able to get home"],
    ],

    food: [
      [/\boverdone\b/gi, "overcooked"],
      [/\bunderdone\b/gi, "undercooked"],
      [/^plate it( up)?\b/gi, "put it on a plate"],
      [/\bplate(s?)\b/gi, null],
      [/\b(we're|we are|they're) out\b(?=[.?!,]|$)/gi, "$1 out of stock"],
      [/\b(we're|we are|i'm|they're) (?:all )?out of (?:the )?(?!here|time|control|business|town|the way|order|sight|line|breath|trouble|it\b)/gi, "we have run out of "],
      [/\b(?:it|the sauce) broke\b/gi, "the sauce was ruined"],
      [/\bfire (?:the )?(table \w+)\b/gi, "cook the food for $1"],
      [/\bfire (two|three|four|the|another|one)\b/gi, "cook $1"],
      [/\bi'll have (the|a|an|some|two|another)\b/gi, "I want to order $1"],
      [/\b(the|our|my|your) (check)\b/gi, "$1 bill"],
      [/\bwhat can i get (you|for you)\b/gi, "what do you want to order"],
      [/\bwhat'll (it be|you have)\b/gi, "what do you want to order"],
      [/\b(the|tonight's|today's|our|a|two|three) specials?\b/gi, "$1 special dish"],
      [/\bmedium rare\b/gi, "half cooked"],
      [/\bplate (it|this|that|them) up\b/gi, "put $1 on a plate"],
      [/\bparty of (\w+)\b/gi, "a group of $1 people"],
      [/\btable for (\w+)\b/gi, "a table for $1 people"],
      [/\bto go\b(?=[.?!,]|$)(?<=(?:coffee|food|order|that|it|sandwich|box|pizza) to go)/gi, "to take home"],
      [/\bthe walk-in\b/gi, "the refrigerator"],
      [/\b(first|next|main|second|last) course\b/gi, "$1 dish"],
      [/\bdinner service\b/gi, "dinner time"],
      [/\bsend it back\b/gi, "return the food"],
      [/\bon the side\b/gi, "separately"],
    ],

    sport: [
      [/\b(is|are|was|were|'s|'re) killing us\b/gi, "$1 destroying us"],
      [/\b(mark|marking) (him|her|them|number \w+)\b/gi, (all, verb, who) => `${/ing$/i.test(verb) ? "guarding" : "guard"} ${who}`],
      [/\bgo to the body\b/gi, "hit his body"],
      [/\b(run|ran|running) (that|the|this) (hill|stairs)\b/gi, "$1 up $2 $3"],
      [n("\\b(?:down|losing) by (#)\\b"), "behind by $1 points"],
      [n("\\bdown (#)\\b(?! (?:minutes|flights|blocks|men|players))"), "behind by $1 points"],
      [n("\\bup by (#)\\b"), "ahead by $1 points"],
      [n("\\b(we're|they're|you're) up (#)\\b"), "$1 ahead by $2 points"],
      [/\bpoints points?\b/gi, "points"],
      [/\b(we're|we are|it's|the game is|they're) tied\b/gi, "the score is equal"],
      [n("\\b(?:taken|took|take|taking) (#|a|one|that) shots?\\b"), (all, count) => `shot the ball ${{ two: "twice", one: "once", a: "once", that: "" }[count.toLowerCase()] || count + " times"}`.trim()],
      [/\btake the shot\b/gi, "shoot the ball"],
      [/(?<!\b(?:door|window|shop|store|gym|place|bar|it|gate|box|bag) )\b(i'm|he's|she's|you're|they're|is|was|has been|been|left (?:him|me|her)) (?:wide )?open\b(?=[.?!,]|$| the whole| all)/gi, "$1 unguarded"],
      [/\bpass (?:me )?the ball\b/gi, (all) => (/me/i.test(all) ? "give me the ball" : "give the ball to your teammate")],
      [/\b(they're|they are|he's) all over (me|us|him)\b/gi, "$1 guarding $2 closely"],
      [/\b(the|this|that|on|off the|on the|their side of the) court\b/gi, "$1 basketball court"],
      [/\b(got|was|been|get|is|being) benched\b/gi, "$1 not allowed to play"],
      [/\bgot not allowed\b/gi, "was not allowed"],
      [/\bbench (him|her|me|them)\b/gi, "do not let $1 play"],
      [/\bon the bench\b/gi, "in the reserve seat"],
      [/\b(you're|i'm|he's|she's) starting\b(?= tonight|[.?!,]|$| tomorrow| on| this)/gi, "$1 playing from the beginning"],
      [/\b(a|the|two|some|any) scout(s?)\b/gi, "$1 talent scout$2"],
      [/\b(his|her|my|your|(?-i:\p{Lu})\p{L}+'s) (knee|ankle|shoulder|arm|leg)('s| is) gone\b/giu, "$1 $2 is badly injured"],
      [/\b(first|second|third|fourth|last|final) quarter\b/gi, "$1 period"],
      [/\b(run|ran|running) (the|that|this|a) play\b/gi, "do $2 strategy"],
      [/\b(one more|three more|two more|last|final) round\b/gi, "$1 round of the match"],
      [/\bthrow in the towel\b/gi, "give up"],
      [/\b(throw|threw|throwing|thrown) the (fight|game|match)\b/gi, (all, verb, what) => `${{ throw: "lose", threw: "lost", throwing: "losing", thrown: "lost" }[verb.toLowerCase()]} the ${what} on purpose`],
      [/\b(trade|traded|trading) (me|you|him|us)\b/gi, (all, verb, who) => `${{ trade: "move", traded: "moved", trading: "moving" }[verb.toLowerCase()]} ${who} to another team`],
    ],

    music: [
      [/\btake it from\b/gi, "start again from"],
      [/\bthe green room\b/gi, "the waiting room"],
      [/\b(off|from|on) (a|the|that|an old) record\b/gi, "$1 $2 vinyl record"],
      [/\b(?:the|our|my|your) label dropped (us|me|him|her|them)\b/gi, "the record company ended the contract with $1"],
      [/\b(band|group)('s| is) breaking up\b/gi, "$1$2 disbanding"],
      [/\bwho('s| is) on (drums|bass|guitar|keys|piano)\b/gi, "who plays $2"],
      [/\b(one|another) more take\b/gi, "$1 more recording"],
      [/\b(first|second|third|last|that|this|good|best) take\b/gi, "$1 recording"],
      [/\btake (two|three|four|\d+)\b/gi, "recording number $1"],
      [/\b(a|the|this isn't a|new|another|first|next) single\b(?=[.?!,]|$| by| on| from| that| came| comes| is| was| drops| before)/gi, "$1 hit song"],
      [/\b(the|our|my|your|a|another) label\b(?! (?:on|says|maker))/gi, "$1 record company"],
      [/\b(the|cut the|that|a|your) bridge\b/gi, "$1 middle part of the song"],
      [/\b(who's|you're|i'm|he's|she's|always|stop|we're|not) rushing\b/gi, "$1 playing too fast"],
      [/\b(you're|i'm|he's|she's|we're|was|were) dragging\b/gi, "$1 playing too slowly"],
      [/\b(you're|i'm|he's|she's|we're|was|were|it's|a little|a bit) (flat|sharp)\b/gi, "$1 singing the wrong note"],
      [/\b(in|a|the) (lower|higher|different|wrong|same|right) key\b/gi, "$1 $2 tone"],
      [/\b(your|his|her|the|my) timing('s| is) off\b/gi, "$1 rhythm is wrong"],
      [/\b(a|the|that|every|last|first|our|this|next) gig\b/gi, "$1 performance"],
      [/\b(our|the|first|second|my|whole|your|their) set\b(?! (?:the|up|a))/gi, "$1 performance"],
      [/\b(a|the|our|first|second|new|my|this|your|make|cut a|last) record\b(?! compan)/gi, "$1 album"],
      [/\b(a|the|two|new|my) string(s?)\b/gi, "$1 guitar string$2"],
      [/\bpick it up from\b/gi, "start again from"],
      [/\bfrom the top\b/gi, "from the beginning"],
      [/\bsit in\b/gi, "play along"],
    ],

    stage: [
      [/\btake it from\b/gi, "start again from"],
      [/\b(not|forgot|forget|say|said|remember) (the|my|your|that) line(s?)\b/gi, "$1 $2 dialogue line$3"],
      [/\bthe green room\b/gi, "the waiting room"],
      [/\b(have|had|got|we've got) a full house\b/gi, "$1 a full audience"],
      [/\b(you're|i'm|she's|he's|we're) on in (?=\w)/gi, "$1 performing in "],
      [/\bcurtain up in (\w+)(?=[.?!,]|$)/gi, "the show starts in $1 minutes"],
      [/\b(the )?curtain (goes|went|is|comes|'s) (up|down|in)\b/gi, (all, the, verb, way) => (/up|in/i.test(way) ? "the show starts" : "the show ends")],
      [/\bcurtain up\b/gi, "the show starts"],
      [/\bcurtain call\b/gi, "final bow"],
      [/\b(know|knows|got|get|gets|want|wants|wanted|learn|learned|play|playing|plays|have|for|read|lost|gave (?:me|him|her)) (the|that|this|a|my|your|her|his) part\b/gi, "$1 $2 role"],
      [/\b(know|knows|forgot|forget|learn|learned|remember|my|your|his|her|those|these|all|say|missed) (the |my |your |his |her |all )?lines\b/gi, "$1 $2script"],
      [/\b(my|your|her|his|next|first|last|the|that) line\b(?! is dead| of| for)/gi, "$1 dialogue"],
      [/\b(who's|you're|she's|he's|i'm|not|are you|is she|is he) going on\b(?! about| a)/gi, "$1 performing"],
      [/\bgo(es)? on (tonight|stage|instead|for)\b/gi, "perform$1 $2"],
      [/^full house\b/gi, "all the seats are full"],
      [/\bin the wings\b/gi, "beside the stage"],
      [/\b(missed|miss|your|my|the|his|her|on) cue\b/gi, "$1 signal"],
      [/\b(the|a|your|this|new|last|whole|school) play\b/gi, "$1 drama"],
      [/\bopening night\b/gi, "the night of the first show"],
      [/\b(the|our|whole|entire) cast\b/gi, "$1 actors"],
      [/\b(the|on|on the|this|her|his) set\b(?! (?:the|up|a|it))/gi, "$1 filming location"],
      [/\b(the|a) lead\b(?! (?:the|to))/gi, "$1 main role"],
      [/\btake (two|three|four|\d+)\b/gi, "second try"],
      [/\bfrom the top\b/gi, "from the beginning"],
      [/\brunning lines\b/gi, "practicing dialogue"],
      [/\bthe house (is|was|'s|lights)\b/gi, "the theater $1"],
      [/\bit's your entrance\b/gi, "it's your turn to come on stage"],
    ],

    cards: [
      [/\b(?:give|gimme|hold|take|shake) (?:me )?(my|your|his|her) hand\b/gi, null],
      [/\bi'll see (?:your|you) /gi, "I match your "],
      [/\b(better|good|bad|great|terrible|best|winning|strong|weak|my|your|his|her) hand\b(?!'s shak| hurt| shak)/gi, "$1 cards"],
      [/\b(this|that|next|last|first|one more|every) hand\b/gi, "$1 round"],
      [/\bdeal (?:the )?next (?:one|hand|round)\b/gi, "give out the cards for the next round"],
      [/\bdeal (the cards|them|me in|again|already)\b/gi, "give out the cards"],
      [/^(?:just )?deal(?=[.!]|$)/gi, "give out the cards"],
      [/\b(the|this|that|a|big|whole) pot\b/gi, "$1 bet money"],
      [/\bthe house\b(?= (?:always|wins|takes|gets|cut|edge|limit|rules))/gi, "the casino"],
      [/\b(is|it's|that's) (?:on|to) you\b/gi, "$1 your turn"],
      [/\bi('ll| will)? call\b(?=[.?!,]|$)/gi, "I follow the bet"],
      [/\bi('ll| will)? raise\b(?=[.?!,]|$)/gi, "I increase the bet"],
      [/\bi('ll| will)? fold\b(?=[.?!,]|$)/gi, "I stop playing"],
      [/\b(he|she|(?-i:\p{Lu})\p{L}+) (folded|folds)\b/giu, "$1 stopped playing"],
      [/\bi'm out\b(?=[.?!,]|$)/gi, "I stop playing"],
      [/\bi'm all in\b/gi, "I bet all my money"],
      [/\b(two|three) pair\b/gi, "$1 pairs"],
      [/\bup the ante\b/gi, "increase the bet"],
      [/\bcash (me )?out\b/gi, "exchange the chips for money"],
    ],

    school: [
      [/\b(a|the|your|my|his|her|this|that|term) paper\b/gi, "$1 essay"],
      [/\bwhat grade did (you|he|she|i) (get|give)\b/gi, "what score did $1 $2"],
      [/\b(my|your|his|her|the|our|bad|good) grades?\b/gi, "$1 score"],
      [n("\\bgot an? ([a-df])\\b(?=[.?!,]| on| in|$)"), "got the score $1"],
      [/\b(got|have|has|in|get|gets|gave (?:me|him|her)|another) detention\b/gi, "$1 punishment after school"],
      [/\bisn't studying\b/gi, "isn't the same as studying"],
      [/\b(he|she|(?-i:\p{Lu})\p{L}+) cut class\b/giu, "$1 skipped class"],
      [/\bcutting class\b/gi, "skipping class"],
      [/\bcut class\b/gi, "skip class"],
      [/\b(is|are) due\b/gi, "must be submitted"],
      [/\b(got|was|been|get|is|being) suspended\b/gi, "$1 temporarily banned from school"],
      [/\b(first|second|third|fourth|fifth|sixth|free|last|next) period\b/gi, "$1 class"],
      [/\bthe dean\b/gi, "the head of the faculty"],
      [/\bpop quiz\b/gi, "sudden test"],
    ],

    prison: [
      [/\b(i'm|you're|he's|she's|we're) out in\b/gi, "$1 free in"],
      [n("\\b(?:be|get) out in (#)(?=[.?!,]|$| if| with)"), "be free in $1 years"],
      [/\b(?:be|get) out in\b/gi, "be free in"],
      [/\byard time\b/gi, "outdoor time"],
      [/\b(you'll|he'll|i'll|she'll) be free\b/gi, "$1 be free"],
      [/\bhow long did they give (you|him|her)\b/gi, "how many years is $1 sentence"],
      [/\bis (you|him|her) sentence\b/gi, (all, who) => "is " + { you: "your", him: "his", her: "her" }[who.toLowerCase()] + " prison sentence"],
      [/\bhow long (?:are )?you in for\b/gi, "how many years is your prison sentence"],
      [/\bwhat (?:are |did )?(you|they) (in|get you) for\b/gi, "why are you in prison"],
      [/\b(the|in the) hole\b/gi, "$1 isolation cell"],
      [/\b(top|bottom|lower|upper) bunk\b/gi, (all, where) => (/top|upper/i.test(where) ? "upper bed" : "lower bed")],
      [/\b(the|in the|out in the|on the) yard\b/gi, "$1 prison yard"],
      [/\blights out (in|at)\b/gi, "the lights will be turned off $1"],
      [/\b(a|no|another|not a) stamp\b/gi, "$1 postage stamp"],
      [/\b(?<!prison )sentence(s?)\b/gi, "prison sentence$1"],
      [/\b(getting|get|gets|got) out\b(?=[.?!,]|$| tomorrow| next| early| on| in| soon| today)/gi, (all, verb) => ({ getting: "being released", get: "be released", gets: "is released", got: "was released" })[verb.toLowerCase()]],
      [/\bdo you be released\b/gi, "will you be released"],
      [/\bsnitch(es)?\b/gi, "informer"],
      [/\bdid (his|my|your|her) time\b/gi, "finished $1 prison sentence"],
      [/\bhe lived\b/gi, "he survived"],
    ],

    bank: [
      [/\b(?<!bank )(account)(s?)\b/gi, "bank account$2"],
      [/\b(this|that|right|next|wrong|another) window\b/gi, "$1 counter"],
      [/\b(the|my|your|his|her) balance\b/gi, "$1 account balance"],
      [/\bwire (it|the money|money|funds)\b/gi, "transfer $1"],
      [/\bright (counter|bank)\b/gi, "correct $1"],
      [/\b(a|the|this|my|your) check\b/gi, "$1 bank check"],
    ],

    business: [
      [/\bmove (the|this|that|our|my) (meeting|deadline|launch|call|presentation) up\b/gi, "move $1 $2 to an earlier time"],
      [/\bmove (the|this|that|our|my) meeting\b/gi, "reschedule $1 meeting"],
      [/\b(lost|lose|losing|won|win|keep|save|got|get|land|landed) the (?:((?-i:\p{Lu})\p{L}+) )?account\b/giu, (all, verb, name) => `${verb} the ${name ? "client " + name : "client"}`],
      [/\b(the|our|my|your|those|these) numbers\b/gi, "$1 figures"],
      [/\bthe board\b/gi, "the board of directors"],
      [/\b(the|a|our|your|my|this) pitch\b/gi, "$1 proposal"],
      [/\b(next|bigger|a|another|first|this|funding) round\b/gi, "$1 funding round"],
      [/\bfunding funding\b/gi, "funding"],
      [/\bout of runway\b/gi, "running out of money"],
      [/\b(the|our|my) deck\b/gi, "$1 presentation slides"],
      [/(?<=[a-z'] )(?<!\b(?:please|won't|don't|just|not|and|then|never) )(let|letting) (you|him|her|me|them|people|someone) go\b/gi, (all, verb, who) => `${verb.toLowerCase() === "let" ? "fire" : "firing"} ${who}`],
      [/\bupstairs\b(?=[.?!,]|$)(?<=(?:from|people|guys|folks) upstairs)/gi, "management"],
      [/\bclose (the|this|a) (deal|sale)\b/gi, "finish $1 $2"],
    ],

    tech: [
      [/\bwe ship\b/gi, "we release the product"],
      [/\bpush the (update|code|fix)\b/gi, "send the $1"],
      [/\b(server|site|website|app|system|network)(?:'s| is| went) down\b/gi, "$1 is broken"],
      [/\bgo(es|ing)? live\b/gi, "launch$1"],
    ],

    news: [
      [/\bthe green room\b/gi, "the waiting room"],
      [/\bmove (the (?:weather|interview|sports|story|segment|break)) up\b/gi, "move $1 to an earlier time"],
      [n("\\b(we|you|they) go live in (#)(?=[.?!,]|$)"), "$1 go on air in $2 minutes"],
      [/\bgo(es|ing)? live\b/gi, "go$1 on air"],
      [/\bhold the (front page|story|presses)\b/gi, "delay the $1"],
      [/\b(the|a|this|that|my|your|our|big|no|whole|good|lead) story\b/gi, "$1 news story"],
      [/\b(they'll|we'll|we|they|you|i|i'll|can't|to|not|don't|won't|let's|you'll) run (it|this|that|with it|the news story|a news story)\b/gi, "$1 publish $2"],
      [/\bpublish with it\b/gi, "publish it"],
      [/\brun the story\b/gi, "publish the story"],
      [/\b(we|they|you|to|can't|not|let us|won't) print (it|this|that)\b/gi, "$1 publish $2"],
      [/\bon the record\b/gi, "willing to be quoted"],
      [/\boff the record\b/gi, "not to be published"],
      [/\b(didn't |don't )?(you )?lead with (that|this|it)\b/gi, "$1$2say $3 first"],
      [/\blegal (won't|says|said|wants|will|needs|has|is)\b/gi, "the legal department $1"],
      [n("\\b(?:we're|we are|you're) (?:on|live) in (#)\\b"), "we are on air in $1 seconds"],
      [/\b(we're|you're|are we) live\b/gi, "$1 on air"],
      [/\bthe press\b/gi, "the journalists"],
      [/\b(kill|killed|killing) (it|the news story|the piece|this)\b/gi, "cancel $2"],
      [/\b(the|a|my|your|this|that) piece\b/gi, "$1 article"],
    ],

    property: [
      [/\b(we|they|you|i|he|she) clos(ed?|es?|ing) on\b(?! (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))/gi, "$1 completed the purchase of"],
      [/\bon the market\b/gi, "for sale"],
      [/\b(the|a|another|two|this) showing(s?)\b/gi, "$1 house viewing$2"],
      [/\bgood bones\b/gi, "a strong structure"],
      [/\blease is up\b/gi, "lease ends"],
      [/\butilities\b/gi, "electricity and water"],
      [/\b(this|the|a|each|every|corner|one) unit\b/gi, "$1 apartment"],
      [/\bmove-in ready\b/gi, "ready to live in"],
    ],

    travel: [
      [/\b(it|flight \w+|your flight|the flight|the plane) boards\b/gi, "$1 starts boarding"],
      [/\b(we|you|they|passengers) board\b/gi, "$1 start boarding"],
      [/\bcan i carry (this|that|it) on\b/gi, "can I take $1 into the cabin"],
      [/\bany bags to check\b/gi, "any bags to put in the baggage compartment"],
      [/\bcheck (a|your|the|my|this|that|any|these) bags?\b/gi, "put $1 bag in the baggage compartment"],
      [/\b(to|you can|can't|can i|i'll) carry (it )?on\b/gi, "$1 take $2into the cabin"],
      [/\bput (you|me|us|him|her) on the (one|next one|first one)( at (\w+))?/gi, (all, who, which, at = "") => `put ${who} on the ${which.replace("one", "flight")}${at}`],
      [/\b(on|take|catch|for|miss|missed|at) the next one\b/gi, "$1 the next flight"],
      [/\b(my|your|our|the|his|her) connection\b/gi, "$1 connecting flight"],
      [/\blayover\b/gi, "transit"],
      [/\bgot bumped\b/gi, "was moved to another flight"],
      [/\banything to declare\b/gi, "any goods to report"],
      [/\bcarry-on\b/gi, "cabin bag"],
      [/\bsend it after you\b/gi, "send it to you later"],
    ],

    farm: [
      [/\b(how long has (?:she|he|it)) been down\b/gi, "$1 been lying down"],
      [/\b(?:a|the|my|your) hired hand\b/gi, "a paid worker"],
      [/\b(mare|cow|sow|ewe|heifer|she)('s| is) due\b/gi, "$1 will give birth"],
      [/\b(the|that|this|our|a|new|old) well\b(?=[.?!,]|$| for| and| in| behind| every| is| was| has)/gi, "$1 water well"],
      [/\bdug (that|the|this|a) well by hand\b/gi, "dug $1 water well alone without a machine"],
      [/\b(the|those|these|our|your|her) books\b/gi, "$1 financial records"],
      [/\bkeeping (the|those|these|our) financial records\b/gi, "managing $1 financial records"],
      [/\b(the|a|that|lower|upper|north|south|east|west|back|our|every) field(s?)\b/gi, "$1 farmland"],
      [/\bfeed (prices|costs|bill)\b/gi, "animal food $1"],
      [/\bhands\b(?=[.?!,]|$)(?<=(?:farm|hired|two|more|extra|ranch) hands)/gi, "workers"],
    ],

    royal: [
      [/\b(the|my|your|our|his|these|those) men\b(?!'s)/gi, "$1 soldiers"],
      [/\b(?:call|calls|called|calling) (?:him|her|them)\b/gi, null],
      [/\b(from|at|to|of) court\b/gi, "$1 the palace"],
      [/\b(the|whole|entire|this|your|my|his|her|our) court\b/gi, "$1 palace"],
      [/\byour grace\b/gi, "Your Highness"],
      [/\bsire\b/gi, "Your Majesty"],
      [/\b(your|my|his|her|our|loyal) subjects\b/gi, "$1 people"],
      [/\b(for|asked for|ask for) (her|my|your|his) hand\b/gi, "$1 $2 hand in marriage"],
      [/\bdraw (your|his|my) sword\b/gi, "pull out $1 sword"],
      [/\bthe realm\b/gi, "the kingdom"],
      [/\bwith respect\b(?=,)/gi, "forgive me"],
      [/\b(she|the queen|the princess) took the throne\b/gi, "$1 became queen"],
      [/\btook the throne\b/gi, "became king"],
    ],

    western: [
      [/\b(?:call|calls|called|calling) (?:him|her|them)\b/gi, null],
      [/\b(you|just|we're|i'm|he's|was) passing through\b/gi, "$1 only stopping by"],
      [/\b(are you|is he|you're|he's|i'm|i am) the law\b/gi, "$1 a police officer"],
      [/\bfolks\b/gi, "people"],
      [/\bmare\b/gi, "female horse"],
      [/\bbounty\b/gi, "reward"],
      [/\bposse\b/gi, "search group"],
      [/\breckon\b/gi, "think"],
      [/\bmuch obliged\b/gi, "thank you very much"],
      [/, partner\b(?=[.?!,]|$)/gi, ", friend"],
      [/\bwhat'll it be\b/gi, "what do you want to drink"],
      [/\bleave me out of (it|this)\b/gi, "do not involve me"],
    ],

    spy: [
      [/\b(have|got|there's|is) a leak\b/gi, "$1 an information leak"],
      [/^lose (?:the|your|that|our) tail\b/gi, "get away from that follower"],
      [/\b(my|your|his|her|our|the|their) (?:cover)\b(?! (?:me|us|him|her|it))/gi, "$1 disguise"],
      [/\bdisguise('s| is| was) blown\b/gi, "disguise has been exposed"],
      [/\b(a|the|my|no|your) tail\b(?=[.?!,]|$| on| since)/gi, "$1 person following"],
      [/\b(we've|you've|i've|he's|she's|we|you|i|he|she) been made\b/gi, "$1 been discovered"],
      [/\b(an|our|the|my|your|his|a) asset(s?)\b/gi, "$1 secret informant$2"],
      [/\b(the|a|our) mole\b/gi, "$1 traitor"],
      [/\b(the|a|my|your|his|her) handler\b/gi, "$1 supervisor"],
      [/\bget (?:me|us|him|her) an extraction\b/gi, "send a rescue team"],
      [/\b(the|a|an|our) extraction\b/gi, "$1 rescue"],
      [/\bthe drop\b/gi, "the secret delivery"],
      [/\bintel\b/gi, "information"],
      [/\bburned\b(?=[.?!,]|$)(?<=(?:been|got|are|is|was|were|'re) burned)/gi, "exposed"],
      [/\b(the|a|this|that) plant\b(?=[.?!,]|$)/gi, "$1 spy"],
      [/\b(get|got|getting) to (her|him|them) first\b/gi, "reach $2 first"],
      [/\bclearance\b/gi, "access permission"],
    ],

    heist: [
      [/\bthe case (is|has|was)\b/gi, "the glass box $1"],
      [/\bput (them|it|the cameras?) on a loop\b/gi, "make $1 play the same recording over and over"],
      [/\b(guards?) rotates?\b/gi, "$1 take turns"],
      [/\bput in\b(?= last| yesterday| this| in|[.?!,]|$)/gi, "installed"],
      [/\bon a loop\b/gi, "repeatedly"],
      [n("\\bopen in (#)(?=[.?!,]|$)"), "open in $1 minutes"],
      [/\b(our|big|last|one more|one last|next) score\b/gi, "$1 robbery"],
      [/\binside man\b/gi, "insider"],
      [/\bthe take\b/gi, "the stolen money"],
    ],

    wedding: [
      [/\bdo you(?:, [^,]+,)? take this (man|woman)\b/gi, (all, who) => `do you accept this ${who} as your ${who.toLowerCase() === "man" ? "husband" : "wife"}`],
      [/\b(my|the|your|his|a|as) best man\b/gi, "$1 groom's companion"],
      [/\b(my|the|your|her|a|as) maid of honor\b/gi, "$1 bride's companion"],
      [/\b(my|your|the|his|her|our) vows\b/gi, "$1 wedding vows"],
      [/\bflorist\b/gi, "flower seller"],
      [/\bfighting with\b/gi, "arguing with"],
      [/\b(give|gave|giving|do|doing) (a|the|your|my) toast\b/gi, "$1 $2 speech"],
      [/\bwalk(ed|ing)? (me |her |you )?down the aisle\b/gi, "walk$1 $2to the altar"],
    ],

    funeral: [
      [/\b(he|she|dad|mom|(?-i:\p{Lu})\p{L}+) passed\b(?<!\b(?:time|years|months|weeks|days|hours|minutes|nobody|everyone|law|bill) passed)(?! (?:the|his|her|out|a|on|by))/giu, "$1 died"],
      [/\b(the|a|beautiful|lovely|nice) service\b(?=[.?!,]|$| was| starts| is at| is on| tomorrow| yesterday| today| for)/gi, "$1 funeral ceremony"],
      [/\b(the|his|her|in his|in her|a) will\b(?=[.?!,]|$| says| said| is| was| to| and| last)/gi, "$1 testament"],
      [/\b(the|a|his|her|family) plot\b(?! (?:of|twist|against|to))/gi, "$1 grave"],
      [/\bviewing\b/gi, "last visit"],
    ],

    car: [
      [/\b(pop|open|check under|under) the hood\b/gi, "$1 the engine cover"],
      [/\bpop the (engine cover|trunk)\b/gi, "open the $1"],
      [/\b(?:we|i)(?:'ve got| have| got) a flat\b(?! (?:in|on))/gi, "our tire is flat"],
      [/\b(got|have|had|has) a flat\b(?=[.?!,]|$)/gi, "$1 a flat tire"],
      [/\bfill(ed)? (?:it |her )?up\b/gi, "fill$1 the gas tank"],
      [/\b(the|holding the|a) pump\b/gi, "$1 gas pump"],
      [/\bthe light('s| is| was| turned) (green|red|yellow)\b/gi, "the traffic light$1 $2"],
      [/\b(my|your|this|next|that|our|an|(?:missed|take|took|past) the|the(?= exit(?:[.?!,]|$))) exit\b/gi, "$1 highway exit"],
      [/\b(called|call|got|take) shotgun\b/gi, "$1 the front seat"],
      [/\btank's empty\b/gi, "gas tank is empty"],
      [/\bthe phone says\b/gi, "the phone map says"],
    ],
  };

  // ---------- Ucapan pendek menurut adegan ----------

  const LINES = {
    police: {
      "call it in": "laporkan", "i did it": "aku pelakunya", "you did it": "kamu pelakunya", "he did it": "dia pelakunya", "she did it": "dia pelakunya", "i didn't do it": "bukan aku pelakunya", "clear": "aman", "all clear": "aman", "we're clear": "sudah aman", "freeze": "jangan bergerak", "no prints": "tidak ada sidik jari", "it's a match": "cocok",
      "we got a match": "ada yang cocok", "time of death?": "jam berapa meninggalnya", "cause of death?": "penyebab kematiannya apa", "book him": "tahan dia",
      "cuff him": "borgol dia", "any witnesses?": "ada saksi", "he's clean": "dia bersih", "all units, respond": "semua unit, jawab",
    },
    court: {
      "i did it": "aku pelakunya", "you did it": "kamu pelakunya", "he did it": "dia pelakunya", "she did it": "dia pelakunya", "i didn't do it": "bukan aku pelakunya", "order": "harap tenang", "order, please": "harap tenang", "order, order": "tenang, tenang", "nothing further": "tidak ada lagi", "no further questions": "tidak ada pertanyaan lagi",
      "approach": "silakan maju", "proceed": "silakan lanjutkan", "you may proceed": "silakan lanjutkan", "your witness": "silakan periksa saksinya",
      "court is adjourned": "sidang ditutup", "adjourned": "sidang ditutup", "you may step down": "kamu boleh turun", "you may be seated": "silakan duduk", "be seated": "silakan duduk",
      "relevance": "apa hubungannya", "speculation": "itu hanya dugaan", "hearsay": "itu hanya kata orang", "leading": "itu mengarahkan saksi", "leading the witness": "itu mengarahkan saksi", "strike that": "hapus itu dari catatan",
    },
    medical: {
      "clear": "menjauh", "stat": "sekarang juga", "charging": "mengisi daya", "charge to 200": "isi daya ke 200", "again": "sekali lagi", "push": "dorong", "i've got a pulse": "denyutnya ada",
      "no pulse": "tidak ada denyut", "we've got a pulse": "denyutnya ada", "pressure?": "tekanan darahnya", "vitals?": "tanda vitalnya", "the baby's coming": "bayinya mau lahir", "the baby is coming": "bayinya mau lahir", "he didn't make it": "dia tidak selamat", "she didn't make it": "dia tidak selamat",
    },
    war: {
      "call it in": "laporkan", "clear": "aman", "fire": "tembak", "charge": "serbu", "fall back": "mundur", "move out": "ayo berangkat", "cover me": "lindungi aku", "i'm hit": "aku tertembak", "he's hit": "dia tertembak",
      "at ease": "istirahat", "dismissed": "bubar", "attention": "siap", "medic": "medis", "reload": "isi peluru", "contact": "ada musuh", "grenade": "granat", "stand down": "tahan",
      "shoot": "tembak", "get down": "tiarap", "stay down": "tetap tiarap", "hold": "tahan", "yes, sir": "siap, Pak", "no, sir": "tidak, Pak", "dig in": "bertahan di sini", "hold the line": "pertahankan garis depan",
    },
    ship: { "port": "sisi kiri", "starboard": "sisi kanan", "steady": "pertahankan arah", "aye": "siap", "aye, sir": "siap, Pak", "aye aye": "siap", "which side?": "sisi mana" },
    space: { "engage": "jalankan", "brace": "berpegangan", "brace yourselves": "berpegangan semuanya", "on screen": "tampilkan di layar", "shields up": "aktifkan perisai", "copy": "dimengerti" },
    food: {
      "order up": "pesanan siap", "behind": "permisi, di belakang", "corner": "permisi, lewat", "hands": "tolong antarkan", "check, please": "tolong tagihannya", "yes, chef": "siap, Chef",
      "service": "pesanan siap", "heard": "siap", "refire": "masak ulang", "enjoy": "selamat menikmati", "anything else?": "ada lagi", "fire": "masak sekarang", "which table?": "meja yang mana", "hot": "awas, panas", "more salt": "tambah garam", "a little more salt": "tambah sedikit garam", "can i take your order?": "mau pesan apa",
    },
    sport: {
      "you're up": "giliranmu", "hands in": "satukan tangan", "time out": "time out", "defense": "bertahan", "pass": "oper", "pass it": "oper bolanya", "shoot": "tembak", "foul": "pelanggaran", "again": "sekali lagi",
      "on me": "ikuti aku", "nice shot": "tembakan bagus", "good game": "permainan bagus", "huddle up": "berkumpul", "bring it in": "ayo berkumpul", "break": "bubar", "water break": "istirahat minum", "one more round": "satu ronde lagi",
    },
    music: { "you're up": "giliranmu", "from the top": "dari awal", "again": "sekali lagi", "you're flat": "nadamu fals", "you're sharp": "nadamu ketinggian", "off-key": "fals", "one more": "sekali lagi" },
    stage: {
      "you're up": "giliranmu", "from the top": "dari awal", "places": "semua bersiap", "places, everyone": "semua bersiap", "action": "action", "cut": "cut", "and cut": "dan cut", "break a leg": "semoga sukses", "line": "apa dialogku",
      "curtain": "buka tirainya", "that's a wrap": "syuting selesai", "you're on": "giliranmu tampil", "i'm on": "giliranku tampil", "rolling": "kamera jalan", "thank you, five": "terima kasih, lima menit",
    },
    cards: {
      "you're up": "giliranmu", "i call": "aku ikut", "call": "ikut", "raise": "kunaikkan", "i raise": "kunaikkan", "i fold": "aku mundur", "fold": "mundur", "i'm out": "aku mundur", "i'm in": "aku ikut", "check": "cek", "all in": "all in",
      "i'm all in": "aku all in", "hit me": "tambah satu kartu", "stay": "cukup", "deal": "bagikan kartunya", "it's on you": "giliranmu", "your bet": "giliranmu bertaruh", "show me": "tunjukkan kartumu",
      "full house": "full house", "flush": "flush", "straight": "straight", "royal flush": "royal flush", "ante up": "pasang taruhan", "deal me in": "aku ikut main",
    },
    school: { "pencils down": "letakkan pensil", "dismissed": "kalian boleh pulang", "class dismissed": "pelajaran selesai", "settle down": "tenang semuanya", "pass it forward": "oper ke depan" },
    prison: { "lights out": "waktunya tidur", "what for?": "karena apa", "chow time": "waktunya makan", "visitor": "ada tamu", "you got a visitor": "ada yang menjengukmu", "you have a visitor": "ada yang menjengukmu" },
    news: { "run it": "tayangkan", "front page": "halaman depan", "run it": "terbitkan", "print it": "terbitkan", "kill it": "batalkan", "we're live": "kita mengudara", "we're on": "kita mengudara" },
    travel: { "next": "berikutnya", "next, please": "berikutnya, silakan", "window or aisle?": "dekat jendela atau lorong" },
    royal: { "rise": "berdirilah", "leave us": "tinggalkan kami", "kneel": "berlututlah", "approach": "mendekatlah", "speak": "bicaralah", "so i've been told": "begitu kata orang", "long live the king": "hidup Raja", "long live the queen": "hidup Ratu" },
    western: { "what'll it be, mister?": "mau minum apa, Tuan", "what'll it be?": "mau minum apa", "draw": "cabut senjatamu", "saddle up": "siapkan kudamu", "much obliged": "terima kasih banyak", "howdy": "halo" },
    spy: { "you're early": "kamu datang lebih awal", "were you followed?": "ada yang mengikutimu", "is it safe?": "apakah aman", "clear": "aman" },
    heist: { "clear": "aman", "we're clear": "sudah aman", "we're in": "kita berhasil masuk", "i'm in": "aku berhasil masuk", "go": "jalan", "freeze": "jangan bergerak" },
    wedding: { "i do": "aku bersedia", "you look beautiful": "kamu cantik sekali", "cheers": "bersulang", "to the bride and groom": "untuk kedua mempelai" },
    property: { "sold": "terjual", "we'll take it": "kami ambil", "i'll take it": "aku ambil" },
    tech: { "we're in": "kita berhasil masuk", "i'm in": "aku berhasil masuk" },
  };

  // ---------- Perbaikan sesudah diterjemahkan ----------

  const AFTER = [
    // Dugaan, bukan kewajiban: "You must like it."
    [null, /\b(?:you|he|she|they|it) must (?:really |just |already |still )?(?:like|love|hate|know|feel|want|miss|think i|think we|remember|mean|hurt)\b/i, /\bharus\b/i, "pasti"],
    [null, /\bwhat (?:i|he|she|they|you|we)(?:'m| am| was| were)? ask(?:ed|ing)\b(?! (?:for|you|him|her|them|me|us)\b)/i, /\bminta\b/i, "tanyakan"],
    [null, /\b(?:loose|broken|rotten|missing) steps?\b/i, /\blangkah\b/i, "anak tangga"],
    [null, /\bdrop (?:me|us)\b(?= (?:here|at|there|on|by|in)\b|[.?!,]|$)/i, /\b(men)?jatuhkan\b/i, (all, prefix) => (prefix ? "menurunkan" : "turunkan")],
    [null, /\bcall(?:ed|ing|s)? in sick\b/i, /\bmenelepon (?:karena )?sakit\b/i, "izin sakit"],
    [null, /\bswear on\b/i, /\bbersumpah (?:pada|atas|di)(?: (?:kehidupan|hidup))? /i, "bersumpah demi "],
    [null, /^be \w+/i, /^menjadi /i, "Jadilah "],
    [null, /\blove(?:s|d)? (?:my|your|his|her|our|their|you,) ?(?:mom|mum|mother|dad|father|parents|kids|children|son|daughter|brother|sister|family|grandma|grandpa|grandmother|grandfather)\b/i, /\bmencintai\b/i, "menyayangi"],
    [null, /\b(?:stood|stand|standing) (?:me|him|her|you|us) up\b/i, /\bmelanggar janji (?:untuk|pada|kepada|dengan)/i, "mengingkari janji dengan"],
    [null, /\b(?:(?:night|day|morning|time|cause|start|scene) of the fire|(?:before|after|during|since|in|started|set|survived) the fire|fire (?:department|alarm|truck|exit))\b/i, /\bapi\b/i, "kebakaran"],
    [null, /\bsen[dt](?:s|ing)? (?:me|him|her|you|us|them) away\b/i, /\bmengirim(ku|mu|nya)? (?:(kami|kita|mereka|dia) )?(?:pergi|jauh)\b/i, (all, end = "", who = "") => `mengusir${end}${who ? " " + who : ""}`],
    [null, /(?:^|[.!?] )get (?:your|my|the|his|her|our) (?!help|rest|sleep|information|answer|truth|job|money|eyes?|hands?|head|feet|act|facts|story|mind|own|attention|revenge|life|priorities|message|point)/i, /\bdapatkan\b/gi, (word) => (/^D/.test(word) ? "Ambil" : "ambil")],
    [null, /(?:^|[.!?] )get (?:some|a) (?:water|chair|towel|pen|knife|rope|blanket|bucket)\b/i, /\bdapatkan\b/gi, (word) => (/^D/.test(word) ? "Ambil" : "ambil")],
    [null, /\blandlord\b/i, /\btuan tanah\b/i, "pemilik rumah"],
    [null, /\bhire[ds]? (?!(?:an? |the |some )?(?:private |good |better )?(?:car|van|boat|bus|band|killer|hitman|driver|lawyers?|attorney|detective|investigator)\b)/i, /\bmenyewa\b/i, "mempekerjakan"],
    [null, /\b(?:it|note|sign|label|card|message|letter) (?:just )?(?:says|said)\b/i, /^(?:Dikatakan|(?:Itu|Ini|Ia) (?:mengatakan|berkata))(?: bahwa)?/, "Tertulis"],
    [null, /, people[.!?]/i, /, orang-orang(?=[.!?])/i, ", semuanya"],
    [null, /\bsaddle (?:my|your|the|up|his|her)\b/i, /^pelana\b/i, "Pasang pelana"],
    [null, /\bthan ours\b/i, /\bdari(?:pada)? (?:kita|kami)\b/i, "dari punya kami"],
    [null, /\bthan mine\b/i, /\bdari(?:pada)? (?:saya|aku|ku)\b/i, "dari punyaku"],
    [null, /\bthan yours\b/i, /\bdari(?:pada)? (?:Anda|kamu|mu)\b/i, "dari punyamu"],
    [null, /\bwrong (?:person|guy|man|woman|girl|one|number|house|address|room|door|place|train|bus)\b/i, /\b(?:memiliki|mendapatkan|punya|menemukan|memilih) (orang|pria|wanita|gadis|nomor|rumah|alamat|kamar|pintu|tempat|kereta|bus) yang salah\b/i, (all, what) => "salah " + (/pria|wanita|gadis/i.test(what) ? "orang" : what)],
    [null, /\bstill shouldn't\b/i, /\bmasih seharusnya tidak\b/i, "tetap saja seharusnya tidak"],
    [null, /\bthe next (?:week|month|year)\b/i, /\b(minggu|bulan|tahun) depan\b/i, "$1 berikutnya"],
    [null, /\bsome (?:cheese|water|bread|rice|milk|tea|coffee|sugar|salt|money|cash|time|air|juice|wine|soup|butter|meat|oil|ice|sand|dirt|paper|rest|sleep)\b/i, /\bbeberapa (?=keju|air|roti|nasi|beras|susu|teh|kopi|gula|garam|uang|waktu|udara|jus|anggur|sup|mentega|daging|minyak|es|pasir|tanah|kertas)/i, "sedikit "],
    [null, /\bof you to\b/i, /\bbaik(?: hati| sekali)? untuk\b/i, "baik sekali sudah"],
    ["property", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["court", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["business", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["police", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["school", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["news", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["spy", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["heist", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    ["royal", /\broom\b/i, /\bkamar\b(?! (?:tidur|mandi|hotel|mayat|kecil))/i, "ruangan"],
    [null, /\btables?\b(?!.*\b(?:data|chart|excel))/i, /\btabel\b/gi, "meja"],
    [null, /\bprivate\b/i, /, pribadi\b/gi, ", Prajurit"],
    ["war", /, soldier\b|^soldier,/i, /\b(tentara|serdadu|prajurit)\b/gi, "Prajurit"],
    ["ship", /\bknots?\b/i, /\bsimpul\b/gi, "knot"],
    ["bank", /\bcounter\b/i, /\b(?:penghitung|konter|meja)\b/gi, "loket"],
    ["cards", /\bchips?\b/i, /\bkeripik\b/gi, "chip"],
    ["royal", /\bpalace\b/i, /\bpengadilan\b/gi, "istana"],
    ["cards", /\bcards\b/i, /\bkartu-kartu\b/gi, "kartu"],
    ["war", /\bgeneral\b/i, /\bumum\b/gi, "Jenderal"],
    [null, /\b(?:shop|store|bar|kitchen|restaurant|cafe|office|library|museum|market|pharmacy|clinic|we|bank)(?:'s|'re| is| are| was) closed\b/i, /\btertutup\b/gi, "tutup"],
    // "Shouldn't" berarti sebaiknya jangan, sedangkan "tidak harus" berarti boleh tidak.
    [null, /\bshould(?:n't| not)\b/i, /\btidak harus\b/gi, "sebaiknya tidak"],
    [null, /\b(?:mustn't|must not|can't|cannot|may not)\b/i, /\btidak harus\b/gi, "tidak boleh"],
    // Pengandaian: "You could've asked me."
    [null, /^(?!.*\bif\b).*\bcould(?:'ve| have)\b/i, /(?<!tidak |sebenarnya |mungkin )\bbisa\b/i, "sebenarnya bisa"],
    [null, /^(?!.*\bif\b).*\bwould(?:'ve| have)\b/i, /(?<!tidak |pasti )\bakan\b/i, "pasti akan"],
    // "What's your name again?" berarti menanyakan ulang.
    [null, /^(?:(?:and|so|wait|sorry),? )?(?:what|who|where|when|how much)(?:'s| is| was| are| were) (?!.*\b(?:see|meet|do|try|go|come|back)\b).*\bagain\?$/i, / lagi\?$/i, " tadi?"],
    [null, /\bsergeant\b/i, /\bsergeant\b/gi, "Sersan"],
    ["stage", /\bdirector\b/i, /\bdirektur\b/gi, "sutradara"],
    ["school", /\bscores?\b/i, /\bskor(nya|ku|mu)?(?: ([a-f])\b)?/gi, (all, owner = "", grade) => "nilai" + owner + (grade ? " " + grade.toUpperCase() : "")],
    [null, /\bguys\b/i, /\bguys\b/gi, "teman-teman"],
    [null, /\bcoach\b/i, /, pelatih\b/g, ", Pelatih"],
    [null, /\bchef\b/i, /\bkoki\b(?=,)/gi, "Chef"],
    [null, /\bchef\b/i, /, koki\b/gi, ", Chef"],
  ];

  // ---------- Benda jamak ----------

  // "They're on the table." sesudah "Where are the keys?" berarti "itu".
  const PLURALS = {
    things: `
      keys shoes boots socks pants jeans trousers glasses sunglasses gloves mittens clothes shirts dresses coats jackets hats rings earrings jewels diamonds pearls coins bills
      flowers roses tulips plants trees leaves seeds beans potatoes tomatoes carrots onions vegetables apples oranges bananas berries grapes lemons fruits eggs pancakes waffles
      cookies cupcakes muffins donuts buns rolls bagels loaves cakes pies noodles dumplings sandwiches burgers fries chips snacks leftovers mushrooms peppers nuts candies chocolates
      papers documents files folders letters notes pages books magazines newspapers photos pictures photographs paintings drawings tickets passports tapes videos records cards
      cups mugs plates bowls dishes knives forks spoons bottles cans jars boxes bags suitcases packages candles matches cigarettes pills tablets vitamins drugs bandages
      bullets guns weapons knives swords arrows bombs grenades handcuffs chains ropes wires cables pipes nails screws tools batteries lights lamps headphones earphones speakers
      chairs tables curtains blankets pillows towels sheets doors windows walls stairs steps wheels tires brakes cars trucks boats planes phones computers laptops cameras screens
      toys dolls balloons balls skates skis tents buttons switches passwords codes numbers results plans rules reports messages emails texts files orders bombs bones prints footprints
      stairs curtains stones rocks bricks tiles statues masks costumes wigs scissors needles crutches
    `,
    people: `
      people men women kids children boys girls guys parents friends brothers sisters sons daughters cops police officers soldiers guards neighbors students teachers doctors nurses
      lawyers clients customers guests fans players workers colleagues coworkers bosses strangers thieves robbers killers prisoners inmates reporters journalists judges jurors
      family couple crowd team twins husbands wives grandparents cousins aunts uncles babies teenagers adults ladies gentlemen villagers rebels pirates knights enemies germans
      russians americans french british japanese dogs cats horses cows sheep pigs chickens birds wolves animals everyone everybody someone somebody nobody anyone who they we us
      patients passengers tourists agents spies criminals suspects witnesses victims actors dancers singers musicians voters locals natives aliens zombies ghosts monsters
    `,
  };

  // ---------- Nama orang ----------

  const NAMES = {
    // Hampir selalu nama, di mana pun letaknya.
    sure: `
      James Robert John Michael David William Richard Joseph Thomas Charles Christopher Daniel Matthew Anthony Donald Steven Paul Andrew Joshua Kenneth
      Kevin Brian George Timothy Ronald Edward Jason Jeffrey Ryan Jacob Gary Nicholas Eric Jonathan Stephen Larry Justin Scott Brandon Benjamin Samuel
      Gregory Alexander Patrick Raymond Dennis Jerry Tyler Aaron Jose Adam Nathan Henry Douglas Zachary Peter Kyle Ethan Walter Noah Jeremy Keith Roger
      Terry Gerald Harold Sean Carl Arthur Lawrence Dylan Jesse Bryan Billy Joe Bruce Gabriel Logan Albert Willie Alan Juan Wayne Elijah Roy Vincent Ralph
      Eugene Russell Bobby Philip Louis Mary Patricia Jennifer Linda Elizabeth Barbara Susan Jessica Sarah Karen Lisa Nancy Betty Margaret Sandra Ashley
      Kimberly Emily Donna Michelle Amanda Dorothy Melissa Deborah Stephanie Rebecca Sharon Laura Cynthia Kathleen Amy Angela Shirley Anna Brenda Pamela
      Emma Nicole Helen Samantha Katherine Christine Debra Rachel Carolyn Janet Catherine Maria Heather Diane Ruth Julie Olivia Joyce Kelly Lauren Christina
      Joan Evelyn Judith Megan Andrea Cheryl Hannah Jacqueline Martha Gloria Teresa Ann Sara Frances Kathryn Janice Abigail Alice Julia Judy Sophia Denise
      Doris Marilyn Danielle Beverly Isabella Theresa Diana Natalie Brittany Marie Kayla Alexis Lori Tom Dave Chris Dan Danny Matt Tony Donny Steve Andy
      Kenny Ronnie Eddie Ted Teddy Jeff Jake Greg Alex Jim Jimmy Johnny Sam Sammy Ben Benny Charlie Gus Lou Louie Leo Marty Nate Ned Ollie Oscar Otis Phil
      Ricky Stan Theo Toby Vic Vince Walt Wes Zach Abe Archie Artie Barney Bart Bernie Bert Cole Colin Curtis Damon Darren Derek Dominic Duncan Dwight Eli
      Elliot Ellis Elmer Ernie Evan Ezra Felix Finn Floyd Frankie Fred Freddy Garrett Glenn Gordon Graham Harry Harvey Howard Hugh Hugo Isaac Ivan Jackson
      Jared Jasper Jed Jonah Julian Kirk Kurt Lee Lenny Leon Leonard Lewis Liam Lloyd Lucas Luke Luther Malcolm Marcus Mario Martin Marvin Maurice Milo
      Mitch Morris Moses Murray Myron Neil Nelson Noel Norman Owen Percy Perry Preston Quentin Quinn Randall Reggie Rhett Riley Rodney Roland Roman Ross
      Rudy Rufus Sebastian Seth Shane Sheldon Shaun Silas Simon Spencer Stanley Stuart Sylvester Todd Travis Trent Trevor Vernon Virgil Warren Wendell
      Wesley Wilbur Winston Wyatt Xavier Zane Ada Agnes Aisha Alma Amelia Annie Ariel Ava Bella Bernice Beth Bethany Blanche Bonnie Bridget Brooke Camille
      Candace Carla Carly Carmen Caroline Carrie Cassandra Cassie Cecilia Celeste Celia Chelsea Chloe Claire Clara Colleen Connie Cora Courtney Daphne
      Debbie Delilah Dolores Dora Edith Edna Eileen Elaine Eleanor Elena Eliza Ella Ellen Elsa Elsie Erica Erin Esther Ethel Eva Fiona Flora Geraldine
      Gertrude Gina Ginny Gladys Glenda Greta Gwen Harriet Heidi Ida Ingrid Irene Isabel Jackie Jane Janine Jasmine Jen Jenna Jenny Jess Jessie Jill Jo
      Joanna Jodie Josephine Josie Juanita Juliet Kara Kate Katie Kathy Kendra Kim Kitty Krista Kristen Lacey Lana Leah Lena Leslie Lola Loretta Lorraine
      Louise Lucia Lucille Lucy Lydia Lynn Mabel Maggie Mandy Marcia Margot Marge Marian Marjorie Marlene Marsha Maureen Maxine Maya Meg Mia Mildred Millie
      Minnie Miranda Miriam Molly Mona Monica Myra Nadia Naomi Nell Nellie Nina Nora Norma Pam Patsy Patty Paula Pauline Peggy Penelope Petra Phoebe Phyllis
      Priscilla Queenie Ramona Renee Rhonda Rita Roberta Rosa Rosalie Rosie Roxanne Sabrina Sadie Sally Scarlett Selena Serena Shannon Sheila Shelby Shelley
      Skye Sonia Stella Susie Suzanne Sylvia Tabitha Tamara Tanya Tara Tess Tessa Tiffany Tina Tracy Trina Trish Trudy Ursula Valerie Vanessa Vera Vicky
      Viola Vivian Wanda Wendy Whitney Willa Wilma Winnie Yolanda Yvette Yvonne Zelda Zoe Zoey Jack Ray Max Nick Pete Mike Josh Ken Tim Ron Ian Kay Mae Jan
      Ed Hank Troy Sid Cal Jude Lance Victor Eve Charlotte Victoria Carol Randy Ramos Delgado Reyes Medina Dunn Thatcher
    `,
    // Nama depan yang juga kata biasa: hanya bila letaknya seperti nama.
    first: `
      Grace Will Candy Rose Buddy Cliff Norm Dean Grant Jay Hope Joy June Pearl May Summer Autumn Dawn Crystal Destiny Faith Fern Ginger Harmony Mercy
      Patience Melody Charity Chance Chase Hunter Rich Gene Guy Clay Bud Skip Buck Angel Star Sunny Scout Bear Trip Ash Shadow Lucky Rebel Rocket Gunner
      Dusty Stormy Honor Justice River Whiskers Socks Peanut Biscuit Muffin Midnight Art Frank Mark Bill Sue Christian Jordan Rob Bob Pat Rick Dick Drew
      Chuck Rusty Rocky Miles Mason Reed Rex Wade Ward Earl Duke Heath Marshall Parker Morgan Dale Sandy Amber Ruby Olive Ivy Iris Daisy Hazel Violet Lily
      Holly Robin Penny Misty Eden Aurora Luna Piper Paige Sage Jade Opal Laurel Rosemary Felicity Constance Regina Sherry Jean April Georgia Savannah
      Madison Austin Gail Herman Homer Tanner Tucker Wren Sierra Sienna Don Al
    `,
    // Nama belakang yang juga kata biasa: hanya sesudah "Mr.", pangkat, atau nama depan.
    last: `
      White King Green Hall Cook Gray Wells Black Stone Bishop Wolf Snow Temple Cash Noble Sweet Shepherd Bright Crow Pope Worth Bear Young Hill Adams Wood
      Price Long Bell Woods Hunt Weaver Fuller Fields Little Banks Day Rivers Cross Silver Bond Strong Flowers Moss Winter Blunt Swan Wise Rain Brown Baker
      Foster West Burns Fox Rice Knight Carpenter Park Winters Church Gold Page Sharp Swift Forest Best Lamb Major Chase Hunter Marsh Pike Miller Cooper
    `,
  };

  // Kata bilangan di tekanan darah: "one-twenty" -> 120, "eighty" -> 80.
  const DIGITS = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  };
  function toNumber(text) {
    const parts = text.toLowerCase().split(/[- ]/).map((word) => DIGITS[word]);
    if (parts.length > 1 && parts[0] < 10 && parts[1] >= 10 && parts[1] < 100) return parts[0] * 100 + parts.slice(1).reduce((sum, part) => sum + part, 0);
    return parts.reduce((sum, part) => (part === 100 ? Math.max(sum, 1) * 100 : sum + part), 0);
  }

  const api = { PLURALS, TOPICS, LITERAL, SENSES, LINES, AFTER, NAMES };
  globalThis.NDS_SCENES = api;
  if (typeof module !== "undefined") module.exports = api;
})();
