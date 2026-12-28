// Menerjemahkan keterangan bunyi di dalam kurung siku, seperti "[door creaks]".
// Mesin terjemahan sering keliru di sini karena keterangan bukan kalimat:
// "[rifle cocks]" menjadi "[Ayam senapan]".
//
// Cara kerjanya: benda + yang terjadi + keterangan tambahan.
//   "cell door slams in distance" -> "pintu sel dibanting di kejauhan"
// Bila ada satu kata saja yang tidak dikenal, hasilnya null dan mesin yang bekerja.
//
// Berkas ini tidak menyentuh halaman.

(function () {
  const inNode = typeof module !== "undefined";

  // "kata=arti, kata=arti" menjadi Map. "a/b=arti" berarti a dan b sama artinya.
  const list = (text) =>
    new Map(
      text
        .split(/[,\n]/)
        .map((item) => item.trim())
        .filter(Boolean)
        .flatMap((item) => {
          const [keys, meaning] = item.split("=");
          return keys.split("/").map((key) => [key.trim(), meaning.trim()]);
        })
    );

  const WHOLE = list(`
    indistinct chatter/indistinct chattering/indistinct conversation/indistinct conversations=obrolan tidak jelas, indistinct=tidak jelas
    inaudible=tidak terdengar, inaudible dialogue=dialog tidak terdengar, unintelligible=tidak jelas, silence=hening, no audible dialogue=tanpa dialog
    indistinct talking/indistinct speech=ucapan tidak jelas, indistinct shouting/indistinct yelling=teriakan tidak jelas, indistinct whispering=bisikan tidak jelas
    indistinct announcement/indistinct pa announcement=pengumuman tidak jelas, indistinct radio chatter/police radio chatter/radio chatter=suara radio tidak jelas
    knocking=ketukan, beeping=bunyi bip, buzzing=dengung, clicks tongue/clicking tongue=berdecak, whispers=berbisik, whispering=berbisik, all=semua, both=keduanya, others=yang lain, crowd=kerumunan, knock on door/knocks on door/knocking on door/knock at door/knocking at door=ketukan di pintu
    clears throat/clearing throat=berdeham, catches breath=mengatur napas, smacks lips=mengecap, blows nose=membuang ingus, blows whistle=meniup peluit, sucks teeth=berdecak
    inhales deeply/breathes deeply/deep breath/takes deep breath=menarik napas dalam-dalam, exhales deeply/exhales sharply=mengembuskan napas, inhales sharply=menarik napas tajam
    gunshot/gunshots/gunfire=suara tembakan, explosion/explosions=ledakan, footsteps=langkah kaki, applause=tepuk tangan, laughter=tawa, thunder=guntur
    static/radio static/static crackling/static crackles/static hisses/static hissing=bunyi kresek-kresek, tv static=bunyi kresek-kresek TV, feedback=bunyi dengung, music=musik, no audio=tanpa suara, birdsong=kicau burung, splash=ceburan air, thud=bunyi gedebuk, crash=bunyi benturan
    clang=bunyi dentang, bang=bunyi dentuman, click=bunyi klik, buzzer=bunyi bel, siren/sirens=sirene, chatter=obrolan, snoring=mendengkur, heartbeat=detak jantung
    theme music playing/theme music plays/theme song playing=musik tema mengalun, no response=tidak ada jawaban, muffled speech/muffled talking=suara teredam, mumbles/mumbling=bergumam
    imitates gunshot=menirukan tembakan, speaking indistinctly/speaks indistinctly=berbicara tidak jelas, singing indistinctly=bernyanyi tidak jelas, dial tone=nada telepon
    line ringing=nada sambung, line rings=nada sambung, line trilling=nada sambung, line disconnects=sambungan terputus, call ends=panggilan berakhir, keypad beeping=tombol ditekan
    distorted=suara terdistorsi, narrator=narator, chanting=bersorak serempak, ship horn/ship's horn=klakson kapal, fog horn/foghorn=terompet kabut, plays softly=mengalun pelan
    something crashes=sesuatu jatuh, voice breaks/voice breaking=suara bergetar, voice shaking/voice trembling=suara bergetar, slurring/slurred=cadel karena mabuk
  `);

  // Yang bersuara atau bergerak.
  const THINGS = list(`
    door/doors=pintu, gate/gates=gerbang, window/windows=jendela, floor/floorboard/floorboards=lantai, stairs/stair/steps=tangga, chair/chairs=kursi, table=meja, drawer/drawers=laci, bed=tempat tidur
    curtain/curtains=tirai, lock=kunci, latch=selot, key/keys=kunci, doorknob/knob/handle=gagang pintu, hinge/hinges=engsel, doorbell=bel pintu, bell/bells/buzzer=bel, church bell/church bells=lonceng gereja
    phone/telephone/cell phone/cellphone=telepon, cell=sel, alarm/alarms/alarm clock=alarm, car alarm=alarm mobil, clock=jam, watch=jam tangan, radio=radio, tv/television=televisi, computer=komputer, laptop=laptop
    keyboard/keys on keyboard=papan ketik, typewriter=mesin ketik, printer=printer, camera=kamera, camera shutter/shutter=rana kamera, tape recorder/recorder=alat perekam, tape=pita, microphone/mic=mikrofon, speaker/speakers=pelantang
    monitor/heart monitor/ekg/ekg machine=monitor jantung, machine/machines=mesin, ice machine=mesin es, coffee machine=mesin kopi, ventilator=alat bantu napas, projector=proyektor, elevator/lift=lift, fan=kipas, fridge/refrigerator=kulkas
    oven=oven, stove=kompor, microwave=microwave, kettle=ceret, pan/pans/pot/pots=panci, dish/dishes/plate/plates=piring, glass=kaca, glasses=gelas, bottle/bottles=botol, cup/cups/mug=cangkir, spoon=sendok, knife/knives=pisau, cutlery/silverware=alat makan
    car/cars/vehicle/vehicles=mobil, engine/engines/motor=mesin, truck=truk, train=kereta, train horn=klakson kereta, plane/airplane/jet=pesawat, helicopter/chopper=helikopter, motorcycle/motorbike=motor, bus=bus, bike=sepeda, boat=perahu, ship=kapal
    tire/tires/tyres=ban, brake/brakes=rem, horn/horns/car horn=klakson, traffic=lalu lintas, siren/sirens/police siren/police sirens=sirene, turn signal=lampu sein, trunk=bagasi, seat belt=sabuk pengaman, wheel/wheels=roda
    gun/guns/pistol/revolver/weapon/weapons=senjata, rifle/rifles/shotgun=senapan, bullet/bullets=peluru, gunshot/gunshots/shots/gunfire=tembakan, machine gun=senapan mesin, artillery/cannon/cannons=meriam, bomb/bombs=bom, explosion/explosions=ledakan, sword/swords/blade=pedang
    rain/raindrops=hujan, thunder=guntur, wind=angin, storm=badai, wave/waves=ombak, water=air, faucet/tap=keran, shower=pancuran, toilet=toilet, river/stream=sungai, fire/flames/campfire=api, leaves=daun, twig/branch/branches=ranting, ice=es
    dog/dogs=anjing, cat/cats/kitten=kucing, bird/birds=burung, crow/crows/raven=gagak, owl=burung hantu, seagull/seagulls/gulls=camar, rooster=ayam jantan, chicken/chickens/hens=ayam, horse/horses=kuda, cow/cows/cattle/calf=sapi, sheep/lamb=domba, goat/goats=kambing, pig/pigs=babi
    wolf/wolves/coyote/coyotes=serigala, insect/insects/bugs=serangga, cricket/crickets=jangkrik, cicadas=tonggeret, frog/frogs=katak, bee/bees=lebah, fly/flies=lalat, snake=ular, lion=singa, bear=beruang, monkey/monkeys=monyet, elephant=gajah, rat/rats/mouse/mice=tikus, creature/monster=makhluk
    man/men/guy=pria, woman/women/lady=wanita, boy/boys=anak laki-laki, girl/girls=anak perempuan, child/kid=anak, children/kids=anak-anak, both=keduanya, all=semua, others/other=yang lain, everyone=semua orang, baby/infant=bayi, people=orang-orang, crowd=kerumunan, audience/spectators=penonton, students/class=murid-murid, guard/guards=penjaga
    officer/officers/cop=polisi, soldiers=para prajurit, mourners=para pelayat, guests=para tamu, reporters=para wartawan, announcer=penyiar, commentator=komentator, reporter=wartawan, driver=sopir, nurse=perawat, doctor=dokter, teacher=guru, mother/mom=ibu, father/dad=ayah
    voice/voices=suara, footstep/footsteps=langkah kaki, breath/breathing=napas, heart/heartbeat=jantung, stomach=perut, bone/bones=tulang, knuckles=buku jari, fingers=jari, hands=tangan, throat=tenggorokan, body=tubuh
    song=lagu, band=band, orchestra=orkestra, choir=paduan suara, guitar/guitars=gitar, piano=piano, organ=organ, violin/violins/strings=biola, trumpet/trumpets=trompet, drum/drums=drum, saxophone=saksofon, flute=seruling, harmonica=harmonika, record=piringan hitam, whistle=peluit, bagpipes=bagpipe
    paper/papers=kertas, page/pages=halaman, book=buku, newspaper=koran, envelope=amplop, bag=tas, zipper=ritsleting, lighter=korek api, match=korek api, cigarette=rokok, chain/chains=rantai, handcuffs/cuffs=borgol, rope=tali, metal=logam, wood=kayu, coin/coins=koin, card/cards=kartu, chips=chip
    gavel=palu hakim, hammer=palu, saw/chainsaw=gergaji, drill=bor, tool/tools/wrench=perkakas, gear/gears=roda gigi, ladder=tangga, shovel=sekop, switch=sakelar, light/lights=lampu, balloon=balon, fireworks=kembang api, ball=bola, bucket=ember, cork=sumbat botol
    school=sekolah, church=gereja, police=polisi, computer keys=papan ketik, cash register=mesin kasir, notification/text alert/message alert=notifikasi, propeller/rotor/blades=baling-baling, hooves/hoofbeats=derap kaki kuda, saloon=saloon, prison=penjara, front=depan, chime/wind chimes=lonceng angin, bubbles=gelembung
  `);

  // Bentuk dasar kata kerja. Bentuk -s dan -ing dikembalikan ke sini.
  const ACTIONS = list(`
    sigh=menghela napas, laugh=tertawa, chuckle=terkekeh, giggle=cekikikan, snicker/snigger=terkikik, cackle=terbahak-bahak, scoff=mendengus, snort=mendengus, sniff/sniffle=mengisap ingus, sob=terisak, cry=menangis, weep=menangis, whimper=merintih, wail=meratap
    groan=mengerang, moan=mengerang, grunt=menggeram, growl=menggeram, snarl=menggeram, gasp=terkesiap, pant=terengah-engah, exhale=mengembuskan napas, inhale=menarik napas, breathe=bernapas, cough=batuk, sneeze=bersin, hiccup=cegukan, burp/belch=bersendawa, yawn=menguap
    gulp=menelan ludah, swallow=menelan ludah, spit=meludah, gag=tercekik, choke=tersedak, retch=mual, vomit=muntah, snore=mendengkur, slurp=menyeruput, munch=mengunyah, chew=mengunyah, stammer/stutter=tergagap, mumble/mutter/murmur=bergumam, whisper=berbisik, hum=bersenandung
    shout=berteriak, yell=berteriak, scream=menjerit, shriek=memekik, squeal=memekik, holler=berteriak, cheer=bersorak, boo=menyoraki, applaud=bertepuk tangan, clap=bertepuk tangan, chant=bersorak serempak, whoop=bersorak, exclaim=berseru, whistle=bersiul, sing=bernyanyi, vocalize=bersenandung
    talk=berbicara, speak=berbicara, chatter=mengobrol, chat=mengobrol, argue=bertengkar, pray=berdoa, read=membaca, dance=menari, kiss=berciuman, shudder=bergidik, tut=berdecak, shush=menyuruh diam, hush=menyuruh diam, babble=mengoceh, coo=berceloteh, roar=mengaum
    ring=berdering, buzz=berdengung, beep=berbunyi, chime=berbunyi, ding=berdenting, tick=berdetik, toll=berdentang, blare=meraung, wail=meraung, sound=berbunyi, honk=berbunyi, toot=berbunyi, vibrate=bergetar, trill=berdering, ping=berbunyi, alert=berbunyi, chirp=berbunyi
    creak=berderit, squeak=berdecit, slam=dibanting, shut=tertutup, close=tertutup, open=terbuka, lock=terkunci, unlock=dibuka kuncinya, click=berbunyi klik, clack=berketak, clatter=berkelontang, clang=berdentang, clank=berdentang, clink=berdenting, rattle=bergemeretak, jingle=bergemerincing, jangle=bergemerincing
    thud=berdebuk, thump=berdebuk, bang=berdentum, boom=berdentum, crash=jatuh, shatter=pecah, break=pecah, crack=retak, snap=patah, crunch=berderak, crackle=bergemeretak, rustle=berdesir, crumple=diremas, rip=robek, tear=robek, scrape=bergesekan, scratch=menggaruk, slide=digeser, squelch=berdecap
    whir=berputar, hiss=mendesis, sizzle=mendesis, bubble=menggelegak, boil=mendidih, pour=dituang, drip=menetes, trickle=mengalir, run=mengalir, flow=mengalir, gush=mengalir deras, splash=berkecipak, patter=menitik, flush=disiram, slosh=berkecipak, lap=berdebur, gurgle=berdeguk, fizz=mendesis
    howl=melolong, blow=bertiup, whoosh=berdesing, rush=menderu, rumble=bergemuruh, bark=menggonggong, meow=mengeong, purr=mendengkur, neigh=meringkik, whinny=meringkik, moo=melenguh, low=melenguh, bellow=melenguh, bleat=mengembik, crow=berkokok, cluck=berkotek, tweet=berkicau, caw=berkaok, hoot=bersuara
    squawk=berkaok, screech=berdecit, whine=merengek, yelp=mendengking, start=menyala, stop=berhenti, stall=mogok, rev=meraung, idle=menyala pelan, sputter=tersendat, hum=berdengung, approach=mendekat, depart=menjauh, recede=menjauh, pass=lewat, arrive=datang, skid=selip
    fire=ditembakkan, cock=dikokang, load=diisi, reload=diisi ulang, ricochet=memantul, explode=meledak, detonate=meledak, play=mengalun, continue=berlanjut, fade=mereda, end=berakhir, resume=berlanjut, swell=mengeras, intensify=makin kencang, tune=menyetel nada, crescendo=mengeras, tap=mengetuk, knock=mengetuk
    type=mengetik, write=menulis, flip=dibalik, turn=dibalik, shuffle=dikocok, clunk=berdentang, pop=meletus, beat=berdetak, pound=berdetak kencang, throb=berdenyut, pulse=berdenyut, stomp=mengentakkan kaki, gallop=berderap, trot=berderap, walk=berjalan, land=mendarat, fall=jatuh, drop=jatuh, shiver=menggigil, tremble=gemetar, power down=mati, turn on=menyala, turn off=mati
    zip=ditutup, unzip=dibuka, flap=mengepak, flutter=berkibar, flick=dinyalakan, strike=dinyalakan, distort=terdistorsi, echo=bergema, reverberate=bergema, swish=berdesir, swoosh=berdesir, quack=berkwek, croak=berkuak, oink=menguik, trumpet=melengking
  `);

  // Arti yang bergantung pada bendanya: "keys clacking", "door knocking".
  const PAIRS = list(`
    water run=air mengalir, engine run=mesin menyala, engine stop=mesin mati, engine start=mesin menyala, engine turn off=mesin mati, engine hum=mesin berdengung, engine shut off=mesin mati, engine roar=mesin menderu, engine die=mesin mati, engine rumble=mesin menderu
    bell ring=bel berbunyi, bells ring=lonceng berbunyi, alarm ring=alarm berbunyi, phone buzz=telepon bergetar, phone chime=telepon berbunyi, telephone ring=telepon berdering, cellphone buzz=telepon bergetar, cell phone buzz=telepon bergetar, doorbell ring=bel pintu berbunyi, alarm buzz=alarm berbunyi, buzzer sound=bel berbunyi, buzzer buzz=bel berbunyi
    horn blare=klakson meraung, gavel bang=palu hakim diketuk, gavel pound=palu hakim diketuk, gavel tap=palu hakim diketuk, camera click=kamera menjepret, camera shutter click=kamera menjepret, cameras click=kamera menjepret, camera flash=kamera menjepret, lights buzz=lampu berdengung
    page turn=halaman dibalik, pages turn=halaman dibalik, pages flip=halaman dibalik, tires squeal=ban berdecit, tires screech=ban berdecit, brakes squeal=rem berdecit, brakes screech=rem berdecit, glass clink=gelas berdenting, glasses clink=gelas berdenting, wind howl=angin menderu, wind whistle=angin menderu
    crowd roar=penonton bersorak, crowd murmur=kerumunan bergumam, audience laugh=penonton tertawa, crowd gasp=kerumunan terkesiap, lighter click=korek api dinyalakan, match strike=korek api dinyalakan, whistle blow=peluit ditiup, horn blow=klakson berbunyi, kettle whistle=ceret berbunyi
    door buzz=bel pintu berbunyi, door beep=pintu berbunyi, door chime=bel pintu berbunyi, fan whir=kipas berputar, motor whir=mesin berdengung, machine whir=mesin berdengung, stomach growl=perut keroncongan, stomach rumble=perut keroncongan, stomach grumble=perut keroncongan, heart pound=jantung berdebar, heart beat=jantung berdetak
    heartbeat pound=jantung berdebar, blade scrape=pedang bergesekan, seat belt click=sabuk pengaman dipasang, lock click=kunci berbunyi klik, bone crack=tulang retak, bones crack=tulang retak, knuckles crack=buku jari digemeretakkan, voice echo=suara bergema, cork pop=sumbat botol lepas, paper tear=kertas dirobek, metal scrape=logam bergesekan
    rain fall=hujan turun, rain patter=hujan rintik-rintik, rain pour=hujan deras, body thud=tubuh jatuh berdebuk, baby cry=bayi menangis, baby coo=bayi berceloteh, toilet flush=toilet disiram, elevator ding=lift berdenting, elevator hum=lift berdengung, elevator chime=lift berdenting, elevator beep=lift berbunyi
    monitor beep=monitor jantung berbunyi, monitor flatline=monitor jantung berbunyi datar, band play=band bermain, orchestra play=orkestra bermain, orchestra tune=orkestra menyetel nada, guitar tune=gitar disetel, guitar strum=gitar dipetik, guitars strum=gitar dipetik, choir sing=paduan suara bernyanyi, organ play=organ mengalun, tv play=televisi menyala, radio play=radio menyala
    boat creak=perahu berderit, bed creak=tempat tidur berderit, insects chirp=serangga berderik, crickets chirp=jangkrik mengerik, cicadas chirp=tonggeret berderik, birds chirp=burung berkicau, bird chirp=burung berkicau, birds sing=burung berkicau, bird sing=burung berkicau, wolf howl=serigala melolong, crow caw=gagak berkaok
    keyboard clack=papan ketik berketak, keys clack=papan ketik berketak, line click=telepon ditutup, phone click=telepon ditutup, tape recorder click=alat perekam berbunyi klik, helicopter whir=baling-baling helikopter berputar, chains rattle=rantai bergemerincing, siren wail=sirene meraung, lights click=lampu dinyalakan
    chair scrape=kursi digeser, chairs scrape=kursi digeser, table scrape=meja digeser, cat purr=kucing mendengkur, dog whine=anjing merengek, dog growl=anjing menggeram, dog pant=anjing terengah-engah, door knock=pintu diketuk, water drip=air menetes, water splash=air berkecipak, waves crash=ombak berdebur, fire crackle=api bergemeretak
    ball bounce=bola memantul, bat crack=bola dipukul, coins clink=koin bergemerincing, coin clink=koin berdenting, chips clatter=chip berkelontang, footsteps approach=langkah kaki mendekat, footsteps recede=langkah kaki menjauh, footsteps depart=langkah kaki menjauh, lion roar=singa mengaum, lights hum=lampu berdengung
  `);

  const EXTRAS = list(`
    in distance/in the distance/distantly=di kejauhan, nearby=di dekat situ, outside=di luar, inside=di dalam, upstairs=di lantai atas, downstairs=di lantai bawah, offscreen/off-screen/off screen=di luar layar, backstage=di belakang panggung, overhead=di atas
    over phone/over the phone/on phone/on the phone/through phone=lewat telepon, over radio/through radio=lewat radio, on radio/on the radio=di radio, over speaker/over speakers/over loudspeaker/on speaker/over pa/on pa/over intercom/on intercom/through speaker/through intercom=lewat pelantang
    on tv/over tv/on television/on the tv=di televisi, on computer/on laptop/on screen/on video/on recording/on tape=di rekaman, over headphones=lewat headphone, over comms/on comms/over headset/over earpiece=lewat radio, on voicemail=di pesan suara, on stage=di panggung, in background=di latar belakang
    softly/quietly/faintly/gently/lightly/faint/soft=pelan, loudly/loud=keras, heavily=berat, nervously=gugup, sarcastically=sinis, bitterly=getir, sadly=sedih, angrily=marah, happily/excitedly=gembira, awkwardly=canggung, weakly=lemah, hysterically=histeris, maniacally=seperti orang gila
    rapidly/quickly/fast/steadily=cepat, slowly=perlahan, continuously/repeatedly/continues/continuing/continue=terus-menerus, sharply/shrilly=nyaring, deeply=dalam-dalam, shakily=gemetar, indistinctly=tidak jelas, together/in unison=bersama-sama, again=lagi, open=terbuka, shut/closed=tertutup
    to a stop/to a halt=lalu berhenti, down=ke bawah, away=menjauh, off=mati, on=menyala, at door/on door=di pintu, mockingly=mengejek, playfully=dengan jahil, dryly=datar, tearfully=sambil menangis, wearily=lelah, off-key=sumbang, by=lewat
  `);

  const MOODS = list(`
    dramatic=dramatis, tense/suspenseful=menegangkan, ominous/foreboding/sinister=mencekam, soft/gentle/quiet=lembut, sad/somber/melancholy/melancholic/mournful=sedih, upbeat/lively/cheerful/happy/jaunty=ceria, slow=pelan, eerie/creepy/unsettling/haunting=menyeramkan, romantic/tender=romantis, triumphant=kemenangan, uplifting/inspiring/hopeful=penuh harapan
    whimsical/playful/quirky=jenaka, mysterious=misterius, classical=klasik, jazz=jazz, rock=rock, pop=pop, country=country, electronic=elektronik, dance=dansa, hip-hop/hip hop=hip-hop, folk=folk, organ=organ, piano=piano, guitar=gitar, orchestral=orkestra, epic=megah, intense=menegangkan, energetic=bersemangat, funky=funk, smooth=santai
    calm/peaceful/serene/pensive/reflective/contemplative=tenang, dark=kelam, light=ringan, loud=keras, faint=sayup, christmas=Natal, latin=Latin, traditional=tradisional, rap=rap, heavy metal/metal=metal, action/adventurous=laga, solemn=khidmat, emotional/poignant=mengharukan, ethereal=syahdu, festive=meriah, opera=opera, blues=blues, carnival/circus=sirkus, wedding=pernikahan, funeral=pemakaman
    distant=di kejauhan, muffled=teredam, deep/low=berat, heavy=berat, mechanical/robotic=mekanis, nervous=gugup, indistinct=tidak jelas, evil=jahat, high-pitched=melengking, light-hearted/lighthearted=ringan, bright=ceria, warm=hangat, chilling=mencekam, thrilling=menegangkan
  `);

  // Jenis musik disebut sebelum suasananya: "musik piano lembut".
  const GENRES = new Set("klasik jazz rock pop country elektronik dansa hip-hop folk organ piano gitar orkestra funk Natal Latin tradisional rap metal opera blues sirkus pernikahan pemakaman".split(" "));

  const LANGUAGES = list(`
    english=Inggris, spanish=Spanyol, french=Prancis, german=Jerman, italian=Italia, portuguese=Portugis, russian=Rusia, chinese=Tionghoa, mandarin=Mandarin, cantonese=Kanton, japanese=Jepang, korean=Korea, arabic=Arab, hebrew=Ibrani, hindi=Hindi, latin=Latin, dutch=Belanda, polish=Polandia, turkish=Turki
    greek=Yunani, swedish=Swedia, norwegian=Norwegia, danish=Denmark, ukrainian=Ukraina, vietnamese=Vietnam, thai=Thailand, tagalog=Tagalog, indonesian=Indonesia, farsi=Persia, persian=Persia, urdu=Urdu, punjabi=Punjabi, yiddish=Yiddish, irish=Irlandia, welsh=Wales, czech=Ceko, hungarian=Hungaria, romanian=Rumania, foreign language=asing
  `);

  const SOUNDS = list(`
    ringing=dering, knocking/knock=ketukan, beeping=bunyi bip, buzzing=dengung, laughter/laughing=tawa, screaming/scream/screams=jeritan, shouting/yelling=teriakan, crying/sobbing=tangisan, whispering=bisikan, breathing=napas, footsteps=langkah kaki, applause=tepuk tangan, cheering=sorakan, gunfire/gunshot/gunshots=tembakan
    explosion/explosions=ledakan, sirens/siren=sirene, thunder=guntur, chatter/conversation/talking=obrolan, voices/voice=suara, thud/thuds=bunyi gedebuk, crash=bunyi benturan, clatter/clattering=bunyi berkelontang, rumble/rumbling=gemuruh, humming=dengung, barking=gonggongan, traffic=lalu lintas, static=bunyi statis, noise=suara, whirring=dengung, whispers=bisikan, singing=nyanyian, howling=lolongan, growling/growl=geraman, clicking=bunyi klik
  `);

  // Bentuk dasar yang mungkin dari "creaks", "slamming", "whining".
  function bases(word) {
    const options = [word];
    if (/s$/.test(word)) options.push(word.slice(0, -1), word.replace(/es$/, ""), word.replace(/ies$/, "y"));
    if (/ing$/.test(word)) {
      const stem = word.slice(0, -3);
      options.push(stem, stem + "e", stem.replace(/(.)\1$/, "$1"));
    }
    if (/ed$/.test(word)) options.push(word.slice(0, -2), word.slice(0, -1));
    return options;
  }
  const actionBase = (word) => bases(word).find((base) => ACTIONS.has(base) || /^(?:flatline|flash|die|bounce|strum)$/.test(base));

  // "cell door" -> "pintu sel". Benda utamanya selalu di belakang.
  function thing(parts) {
    if (!parts.length) return null;
    const whole = THINGS.get(parts.join(" "));
    if (whole) return whole;
    if (/^(?:the|a|an|his|her|their)$/.test(parts[0])) return thing(parts.slice(1));
    if (parts.length === 1) return null;
    if (parts.length > 2 && THINGS.has(parts.slice(-2).join(" "))) {
      const owner = thing(parts.slice(0, -2));
      return owner && `${THINGS.get(parts.slice(-2).join(" "))} ${owner}`;
    }
    const main = THINGS.get(parts.at(-1));
    const mood = parts.length === 2 && MOODS.get(parts[0]);
    const owner = mood || thing(parts.slice(0, -1));
    return main && owner && `${main} ${owner}`;
  }

  // Keterangan tambahan di belakang: "softly", "in distance".
  function takeExtras(parts) {
    const extras = [];
    let rest = parts;
    for (let found = true; found && rest.length > 1; ) {
      found = false;
      for (const size of [3, 2, 1]) {
        const tail = rest.slice(-size).join(" ");
        if (rest.length > size && EXTRAS.has(tail)) {
          extras.unshift(EXTRAS.get(tail));
          rest = rest.slice(0, -size);
          found = true;
          break;
        }
      }
    }
    return [rest, extras];
  }

  function music(parts) {
    const at = parts.findIndex((word) => word === "music" || word === "song" || word === "tune" || word === "melody");
    if (at < 0) return null;
    const moods = parts.slice(0, at).map((word) => MOODS.get(word));
    if (!moods.every(Boolean)) return null;
    const after = parts.slice(at + 1).join(" ");
    const state = {
      "": "", playing: "mengalun", plays: "mengalun", "playing softly": "mengalun pelan", "playing loudly": "mengalun keras", continues: "berlanjut", "continues playing": "berlanjut", stops: "berhenti", ends: "berakhir",
      fades: "mereda", "fades out": "mereda", "fades in": "mulai terdengar", swells: "mengeras", builds: "makin kencang", intensifies: "makin kencang", resumes: "berlanjut", starts: "dimulai", blaring: "menggelegar", "stops abruptly": "mendadak berhenti", crescendos: "mengeras",
    }[after];
    if (state === undefined) {
      const [rest, extras] = takeExtras(parts.slice(at));
      const inner = extras.length ? music([...parts.slice(0, at), ...rest]) : null;
      return inner && [inner, ...extras].join(" ");
    }
    const what = parts[at] === "song" ? "lagu" : parts[at] === "music" ? "musik" : "nada";
    const kinds = [...new Set(moods)].sort((a, b) => GENRES.has(b) - GENRES.has(a));
    return [what, ...kinds, state].filter(Boolean).join(" ");
  }

  function phrase(text) {
    const ready = WHOLE.get(text) || EXTRAS.get(text); // "[over radio]", "[quietly]"
    if (ready) return ready;
    const [, spoken, tongue] = text.match(/^(?:(speaking|speaks|singing|sings|shouting|whispering|yelling|in) )(?:in )?(.+)$/) || [];
    if (tongue && LANGUAGES.has(tongue)) {
      const how = { singing: "bernyanyi dalam", sings: "bernyanyi dalam", shouting: "berteriak dalam", yelling: "berteriak dalam", whispering: "berbisik dalam", in: "dalam" }[spoken] || "berbicara dalam";
      return `${how} bahasa ${LANGUAGES.get(tongue)}`;
    }
    const all = text.split(" ");
    const numbered = all.length === 2 && /^\d$/.test(all[1]) && THINGS.get(all[0]); // "man 2"
    if (numbered) return `${numbered} ${all[1]}`;

    const tune = music(all);
    if (tune) return tune;
    const [parts, extras] = takeExtras(all);
    const finish = (result) => [result, ...extras].join(" ");
    if (extras.length && WHOLE.has(parts.join(" "))) return finish(WHOLE.get(parts.join(" ")));

    // "distant explosion", "muffled screaming"
    const sound = SOUNDS.get(parts.at(-1));
    if (sound && parts.length > 1) {
      const moods = parts.slice(0, -1).map((word) => MOODS.get(word));
      if (moods.every(Boolean)) return finish([sound, ...moods].join(" "));
    }
    const last = actionBase(parts.at(-1));
    if (last && parts.length === 1 && ACTIONS.has(last) && /(?:s|ing)$/.test(parts[0])) return finish(ACTIONS.get(last));
    if (last && parts.length > 1) {
      const subject = parts.slice(0, -1);
      const pair = PAIRS.get(`${subject.join(" ")} ${last}`) || PAIRS.get(`${subject.at(-1)} ${last}`);
      const owner = subject.length > 1 && thing(subject.slice(0, -1));
      if (pair && (subject.length === 1 || PAIRS.has(`${subject.join(" ")} ${last}`))) return finish(pair);
      if (pair && owner) {
        const main = THINGS.get(subject.at(-1));
        if (main && pair.startsWith(main)) return finish(pair.replace(main, `${main} ${owner}`));
      }
      const name = thing(subject);
      if (name && ACTIONS.has(last)) return finish(`${name} ${ACTIONS.get(last)}`);
    }
    const alone = thing(parts);
    return alone && finish(alone);
  }

  // Isi kurung menjadi bahasa Indonesia, atau null bila ada yang tidak dikenal.
  function inside(content) {
    const text = content.trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
    // Nama pembicara: "[Tom]", "[Mrs. Hill]", "[Anna and Tom]"
    if (/^(?:\p{Lu}[\p{L}.'-]*)(?: (?:and |& )?\p{Lu}[\p{L}.'-]*){0,2}$/u.test(text) && !/^\p{Lu}+$/u.test(text) && !phrase(text.toLowerCase())) {
      return text.replace(/\bMr\.? /, "Pak ").replace(/\bM(?:r)?s\.? /, "Bu ").replace(/ (?:and|&) /, " dan ");
    }
    const pieces = text.toLowerCase().split(/(, and |, | and )/);
    const translated = pieces.map((piece, index) => (index % 2 ? (piece === ", " ? ", " : " dan ") : phrase(piece)));
    if (translated.every(Boolean)) return translated.join("");
    // "Tom sighs", "Anna laughing softly"
    const [, name, rest] = text.match(/^(\p{Lu}\p{Ll}+) (\p{Ll}.*)$/u) || [];
    const action = name && !THINGS.has(name.toLowerCase()) && !MOODS.has(name.toLowerCase()) && phrase(rest);
    return action ? `${name} ${action}` : null;
  }

  const CAPTION = /^([\s\-–]*)([[(])([^\])]+)([\])])([\s.:]*)$/;
  const isCaption = (text) => CAPTION.test(text);

  // "[door creaks]" -> "[pintu berderit]"
  // active: jenis adegannya. "Horn" di istana atau medan perang adalah terompet.
  function caption(text, active = []) {
    const [, before, open, content, close, after] = text.match(CAPTION) || [];
    let translated = content && inside(content);
    if (translated && active.some((topic) => ["royal", "war", "western"].includes(topic))) translated = translated.replace("klakson", "terompet");
    return translated ? before + open + translated + close + after : null;
  }

  const api = { caption, isCaption };
  globalThis.NDS_CAPTIONS = api;
  if (inNode) module.exports = api;
})();
