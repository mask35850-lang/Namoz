// Намоз вақтлари — диний мазмун.
// Ўзбекча матнлар лотинда ёзилган, кириллга илова ўзи ўгиради (o‘ g‘ — ‘ белгиси билан, айн/ҳамза — ' белгиси билан).
// Қуръон оятларининг арабча матни иловада api.alquran.cloud'дан (Usmoniy rasm) олинади ва телефонда сақланади.
(function (g) {
  "use strict";

  // ---------- Ракатлар (ҳанафий мазҳаби) ----------
  // [калит, [[тур, ракат], ...]]  тур: s — суннат, f — фарз, v — витр (вожиб), o — хоҳишга кўра суннат
  var RAKAT = [
    ["fajr", [["s", 2], ["f", 2]]],
    ["dhuhr", [["s", 4], ["f", 4], ["s", 2]]],
    ["asr", [["o", 4], ["f", 4]]],
    ["magh", [["f", 3], ["s", 2]]],
    ["isha", [["o", 4], ["f", 4], ["s", 2], ["v", 3]]],
    ["juma", [["s", 4], ["f", 2], ["s", 4]]]
  ];

  // ---------- Намоз ўқиш тартиби (islom.uz «Намоз ўқиш тартиби» асосида) ----------
  var STEPS = {
    uz: [
      ["Niyat", "Tahorat bilan, toza joyda qiblaga yuzlanib, qaysi namozni o‘qiyotganingizni dildan niyat qilasiz (masalan: «Bomdod namozining ikki rakat farzini xolis Alloh uchun o‘qishga niyat qildim»)."],
      ["Takbiri tahrima", "Ikki qo‘l kaftini qiblaga qaratib ko‘tarib, bosh barmoqlarni quloq yumshog‘iga tekkizasiz va «Allohu akbar» deb namozni boshlaysiz."],
      ["Qiyom", "Qo‘llarni kindik ostida bog‘lab, Sano o‘qiysiz. So‘ng «A'uzu billahi minash-shaytonir rojiym», «Bismillahir rohmanir rohiym» deb Fotiha surasini, keyin biror sura o‘qiysiz."],
      ["Ruku'", "«Allohu akbar» deb egilasiz va uch marta «Subhana robbiyal 'aziym» deysiz."],
      ["Qavma", "Qaddingizni rostlayotib «Sami'allohu liman hamidah», tik turgach «Robbana lakal hamd» deysiz."],
      ["Sajda", "«Allohu akbar» deb sajdaga borasiz va uch marta «Subhana robbiyal a'laa» deysiz. Takbir bilan boshni ko‘tarib, chap oyoq ustida o‘tirasiz, so‘ng takbir bilan ikkinchi sajdani qilasiz."],
      ["Ikkinchi rakat", "Takbir bilan, qo‘llarga tayanmasdan turasiz. Bismilla bilan Fotiha va biror sura o‘qib, birinchi rakatdagidek ruku' va ikki sajda qilasiz."],
      ["Qa'da", "Ikkinchi sajdadan keyin o‘tirib Tashahhud (Attahiyyat) o‘qiysiz. Ikki rakatli namozda shu o‘tirish oxirgisi bo‘ladi: Tashahhuddan keyin Salovotlar va duo o‘qiysiz."],
      ["3 va 4-rakat", "Uch va to‘rt rakatli namozda birinchi o‘tirishda faqat Tashahhud o‘qib, takbir bilan turasiz. Farzning 3 va 4-rakatlarida faqat Fotiha o‘qiladi, sunnatda Fotihadan keyin sura ham qo‘shiladi."],
      ["Salom", "Oxirgi o‘tirishda Tashahhud, Salovotlar va duodan so‘ng avval o‘ngga, keyin chapga «Assalomu 'alaykum va rohmatulloh» deb salom berasiz."]
    ],
    ru: [
      ["Намерение (ният)", "Совершив омовение, в чистом месте, лицом к Кибле, намереваетесь сердцем совершить конкретный намаз (например: «Намереваюсь совершить два ракаата фарза утреннего намаза ради Аллаха»)."],
      ["Начальный такбир", "Подняв руки ладонями к Кибле и коснувшись большими пальцами мочек ушей, говорите «Аллаху акбар» и начинаете намаз."],
      ["Стояние (кыям)", "Сложив руки ниже пупка, читаете Сана, затем «А‘узу билляхи…», «Бисмилляхи…», суру Фатиха и ещё одну суру."],
      ["Поясной поклон (руку‘)", "Со словами «Аллаху акбар» наклоняетесь и трижды говорите «Субхана раббияль ‘азым»."],
      ["Выпрямление (кавма)", "Выпрямляясь, говорите «Сами‘аллаху лиман хамидах», а встав — «Раббана ляка-ль-хамд»."],
      ["Земной поклон (саджда)", "Со словами «Аллаху акбар» совершаете земной поклон и трижды говорите «Субхана раббияль а‘ля». С такбиром садитесь на левую ногу, затем с такбиром делаете второй земной поклон."],
      ["Второй ракаат", "С такбиром встаёте, не опираясь на руки. Читаете «Бисмилля», Фатиху и суру, затем совершаете руку‘ и два земных поклона, как в первом ракаате."],
      ["Сидение (ка‘да)", "После второго земного поклона садитесь и читаете Ташаххуд (Аттахият). В двухракаатном намазе это последнее сидение: после Ташаххуда читаете Салаваты и дуа."],
      ["3-й и 4-й ракааты", "В трёх- и четырёхракаатном намазе в первом сидении читаете только Ташаххуд и с такбиром встаёте. В 3-м и 4-м ракаатах фарза читается только Фатиха, в сунне — Фатиха и сура."],
      ["Салям", "В последнем сидении после Ташаххуда, Салаватов и дуа произносите «Ассаляму ‘алейкум ва рахматуллах», повернув голову сначала вправо, затем влево."]
    ]
  };
  // Намозда ўқиладиган матнлар (транслитерация)
  var TEXTS = [
    ["Sano", "Subhanakallohumma va bihamdika va tabaarokasmuka va ta'aalaa jadduka va laa ilaaha g‘oyruk.", "Ey Alloh, Seni poklab hamd aytaman. Isming muborak, ulug‘liging oliydir, Sendan o‘zga iloh yo‘q.", "О Аллах, Ты пречист, хвала Тебе. Благословенно имя Твоё, превыше всего величие Твоё, нет божества, кроме Тебя."],
    ["Ruku' tasbehi", "Subhana robbiyal 'aziym. (3 marta)", "Ulug‘ Robbim pokdir.", "Пречист мой Великий Господь."],
    ["Sajda tasbehi", "Subhana robbiyal a'laa. (3 marta)", "Oliy Robbim pokdir.", "Пречист мой Всевышний Господь."],
    ["Tashahhud (Attahiyyat)", "Attahiyyatu lillahi vas-solavaatu vat-toyyibaat. Assalaamu 'alayka ayyuhan-nabiyyu va rohmatullohi va barokaatuh. Assalaamu 'alaynaa va 'alaa 'ibaadillahis-solihiyn. Ashhadu allaa ilaaha illallohu va ashhadu anna Muhammadan 'abduhu va rosuluh.", "Barcha ehtirom, duolar va pok amallar Alloh uchundir. Ey Nabiy, sizga salom, Allohning rahmati va barakoti bo‘lsin. Bizga va Allohning solih bandalariga salom bo‘lsin. Allohdan o‘zga iloh yo‘qligiga va Muhammad Uning bandasi va elchisi ekaniga guvohlik beraman.", "Приветствия, молитвы и благие дела — Аллаху. Мир тебе, о Пророк, милость Аллаха и Его благословение. Мир нам и праведным рабам Аллаха. Свидетельствую, что нет божества, кроме Аллаха, и что Мухаммад — Его раб и посланник."],
    ["Salovotlar", "Allohumma solli 'alaa Muhammadin va 'alaa aali Muhammad, kamaa sollayta 'alaa Ibrohiyma va 'alaa aali Ibrohiym, innaka hamiydum majiyd. Allohumma baarik 'alaa Muhammadin va 'alaa aali Muhammad, kamaa baarokta 'alaa Ibrohiyma va 'alaa aali Ibrohiym, innaka hamiydum majiyd.", "Ey Alloh, Ibrohimga va uning oilasiga rahmat va baraka berganingdek, Muhammadga va uning oilasiga ham rahmat va baraka ber. Albatta, Sen maqtovga loyiq va ulug‘san.", "О Аллах, благослови Мухаммада и семью Мухаммада, как Ты благословил Ибрахима и семью Ибрахима. Воистину, Ты Достохвальный, Славный."],
    ["Duo (Robbanaa)", "Robbanaa aatinaa fid-dunyaa hasanatan va fil aaxiroti hasanatan va qinaa 'azaaban-naar.", "Robbimiz, bizga dunyoda ham, oxiratda ham yaxshilik ber va bizni do‘zax azobidan saqla.", "Господь наш, даруй нам благо в этом мире и благо в мире вечном и защити нас от мучений Огня."],
    ["Qunut duosi (vitrda)", "Allohumma innaa nasta'iynuka va nastag‘firuka va nu'minu bika va natavakkalu 'alayka va nusniy 'alaykal xoyr. Nashkuruka va laa nakfuruk. Va naxla'u va natruku man yafjuruk. Allohumma iyyaaka na'budu va laka nusolliy va nasjudu va ilayka nas'aa va nahfidu. Narjuu rohmataka va naxshaa 'azaabaka inna 'azaabaka bil kuffaari mulhiq.", "Ey Alloh, Sendan yordam va mag‘firat so‘raymiz, Senga iymon keltirib, Senga tavakkal qilamiz, Seni yaxshilik bilan maqtaymiz, Senga shukr qilamiz. Faqat Senga ibodat qilib, Senga sajda qilamiz, rahmatingni umid qilib, azobingdan qo‘rqamiz.", "О Аллах, мы просим Тебя о помощи и прощении, веруем в Тебя, уповаем на Тебя, восхваляем Тебя и благодарим. Тебе одному поклоняемся и Тебе совершаем земной поклон, надеемся на Твою милость и страшимся Твоего наказания."]
  ];

  // ---------- Қисқа суралар: [рақам, номи, транслитерация, мазмуни (uz), мазмуни (ru)] ----------
  var SURAS = [
    [1, "Fotiha", "Bismillahir rohmanir rohiym. Alhamdu lillahi robbil 'aalamiyn. Ar-rohmanir rohiym. Maaliki yavmid-diyn. Iyyaaka na'budu va iyyaaka nasta'iyn. Ihdinas-sirotol mustaqiym. Sirotollaziyna an'amta 'alayhim g‘oyril mag‘zubi 'alayhim va laz-zoolliyn.",
      "Olamlar Robbi, mehribon va rahmli Allohga hamd. U hisob kunining egasi. Faqat Senga ibodat qilamiz va faqat Sendan yordam so‘raymiz. Bizni to‘g‘ri yo‘lga — ne'mat berganlaring yo‘liga boshla, g‘azabga uchraganlar va adashganlar yo‘liga emas.",
      "Хвала Аллаху, Господу миров, Милостивому, Милосердному, Владыке Судного дня. Тебе одному поклоняемся и у Тебя одного просим помощи. Веди нас прямым путём — путём тех, кого Ты облагодетельствовал, а не тех, на кого пал гнев, и не заблудших."],
    [103, "Asr", "Val 'asr. Innal insaana lafiy xusr. Illallaziyna aamanuu va 'amilus-solihaati va tavaasov bil haqqi va tavaasov bis-sobr.",
      "Asr (zamon) bilan qasam: inson ziyondadir. Faqat iymon keltirib, yaxshi amal qilgan, bir-biriga haqni va sabrni tavsiya qilganlar bundan mustasno.",
      "Клянусь предвечерним временем: человек в убытке, кроме тех, кто уверовал, творил добро, заповедовал друг другу истину и терпение."],
    [105, "Fil", "Alam taro kayfa fa'ala robbuka bi ashaabil fiyl. Alam yaj'al kaydahum fiy tazliyl. Va arsala 'alayhim toyron abaabiyl. Tarmiyhim bihijaarotim min sijjiyl. Faja'alahum ka'asfim ma'kuul.",
      "Ka'baga fil bilan hujum qilganlarni Alloh qanday qilganini ko‘rmadingmi? Ularning hiylasini barbod qildi, ustlariga to‘da-to‘da qushlar yuborib, ularni sopol toshlar bilan urdi.",
      "Разве ты не видел, как Господь поступил с войском слона? Он расстроил их козни, наслал на них стаи птиц, бросавших в них камни из обожжённой глины."],
    [106, "Quraysh", "Li iylaafi Qurayshin. Iylaafihim rihlatash-shitaa'i vas-soyf. Falya'buduu robba haazal bayt. Allaziy at'amahum min juu'iv va aamanahum min xavf.",
      "Qurayshning qishki va yozgi safarlari odatiga ko‘ra, ular shu Uyning Robbiga ibodat qilsinlar — U ularni ochlikdan to‘ydirdi va xavfdan omon qildi.",
      "Ради единения курайшитов в их зимних и летних поездках пусть поклоняются Господу этого Дома, который накормил их в голод и избавил от страха."],
    [107, "Mo'un", "Aro'aytallaziy yukazzibu bid-diyn. Fazaalikallaziy yadu''ul yatiym. Va laa yahuzzu 'alaa to'aamil miskiyn. Favaylul lil musolliyn. Allaziyna hum 'an solaatihim saahuun. Allaziyna hum yuroo'uun. Va yamna'uunal maa'uun.",
      "Dinni yolg‘on deganni ko‘rdingmi? U yetimni haydaydi va miskinni to‘ydirishga undamaydi. Namozidan g‘ofil, ko‘z-ko‘z uchun amal qiladigan va arzimas yordamni ham qizg‘anadiganlarga voy bo‘lsin.",
      "Видел ли ты того, кто считает ложью воздаяние? Он отталкивает сироту и не побуждает кормить бедного. Горе молящимся, которые небрежны к молитве, совершают дела напоказ и отказывают даже в малой помощи."],
    [108, "Kavsar", "Innaa a'toynaakal kavsar. Fasolli lirobbika vanhar. Inna shaani'aka huval abtar.",
      "Biz senga Kavsarni berdik. Bas, Robbing uchun namoz o‘qi va qurbonlik qil. Albatta, seni yomon ko‘ruvchining o‘zi zurriyotsizdir.",
      "Мы даровали тебе Каусар. Молись же Господу и закалывай жертву. Воистину, ненавистник твой сам будет без потомства."],
    [109, "Kofirun", "Qul yaa ayyuhal kaafiruun. Laa a'budu maa ta'buduun. Va laa antum 'aabiduuna maa a'bud. Va laa ana 'aabidum maa 'abadtum. Va laa antum 'aabiduuna maa a'bud. Lakum diynukum va liya diyn.",
      "Ayt: ey kofirlar, men siz ibodat qiladigan narsaga ibodat qilmayman, siz ham men ibodat qiladigan Zotga ibodat qiluvchi emassiz. Sizga o‘z diningiz, menga o‘z dinim.",
      "Скажи: о неверующие, я не поклоняюсь тому, чему поклоняетесь вы, и вы не поклоняетесь Тому, Кому поклоняюсь я. У вас своя религия, у меня — своя."],
    [110, "Nasr", "Izaa jaa'a nasrullohi val fath. Va ro'aytan-naasa yadxuluuna fiy diynillahi afvaajaa. Fasabbih bihamdi robbika vastag‘firh, innahu kaana tavvaabaa.",
      "Allohning yordami va g‘alaba kelib, odamlarning Allohning diniga to‘da-to‘da kirayotganini ko‘rsang, Robbingga hamd bilan tasbeh ayt va Undan mag‘firat so‘ra. U tavbalarni qabul qiluvchidir.",
      "Когда придёт помощь Аллаха и победа и ты увидишь, как люди толпами принимают Его религию, славь Господа хвалой и проси у Него прощения. Он — Принимающий покаяние."],
    [111, "Masad", "Tabbat yadaa abiy lahabiv va tabb. Maa ag‘naa 'anhu maaluhu va maa kasab. Sayaslaa naaron zaata lahab. Vamro'atuhu hammaalatal hatob. Fiy jiydihaa hablum mim masad.",
      "Abu Lahabning qo‘llari qurisin. Uning moli ham, topgani ham foyda bermadi. U alangali olovga kiradi, o‘tin tashuvchi xotini ham — bo‘ynida xurmo po‘stlog‘idan arqon.",
      "Да пропадут руки Абу Лахаба! Не помогло ему ни богатство, ни нажитое. Войдёт он в пылающий огонь, и жена его, носильщица дров, с верёвкой из пальмовых волокон на шее."],
    [112, "Ixlos", "Qul huvallohu ahad. Allohus-somad. Lam yalid va lam yuulad. Va lam yakul lahu kufuvan ahad.",
      "Ayt: U — Alloh yagonadir. Alloh hech narsaga muhtoj emas, hamma Unga muhtoj. U tug‘magan va tug‘ilmagan. Unga hech kim teng emas.",
      "Скажи: Он — Аллах Единый, Аллах Самодостаточный. Он не родил и не был рождён, и нет никого, равного Ему."],
    [113, "Falaq", "Qul a'uuzu birobbil falaq. Min sharri maa xolaq. Va min sharri g‘osiqin izaa vaqob. Va min sharrin-naffaasaati fil 'uqod. Va min sharri haasidin izaa hasad.",
      "Ayt: tong Robbidan panoh so‘rayman — U yaratgan narsalarning yomonligidan, qorong‘ulik cho‘kkandagi kechaning yomonligidan, tugunlarga dam soluvchilarning yomonligidan va hasad qilgan hasadchining yomonligidan.",
      "Скажи: прибегаю к защите Господа рассвета от зла того, что Он сотворил, от зла сгущающейся тьмы, от зла колдуний, дующих на узлы, и от зла завистника, когда он завидует."],
    [114, "Nos", "Qul a'uuzu birobbin-naas. Malikin-naas. Ilaahin-naas. Min sharril vasvaasil xonnaas. Allaziy yuvasvisu fiy suduurin-naas. Minal jinnati van-naas.",
      "Ayt: odamlarning Robbi, odamlarning Podshohi, odamlarning Ilohidan panoh so‘rayman — odamlar ko‘ksiga vasvasa soladigan, yashirinib oladigan vasvasachining yomonligidan, u jinlardan bo‘lsin yoki odamlardan.",
      "Скажи: прибегаю к защите Господа людей, Царя людей, Бога людей от зла искусителя, отступающего при поминании Аллаха, который нашёптывает в груди людей, — из джиннов и людей."]
  ];
  var KURSI = ["Oyatal Kursiy", "Allohu laa ilaaha illaa huval hayyul qoyyuum. Laa ta'xuzuhu sinatuv va laa navm. Lahu maa fis-samaavaati va maa fil arz. Man zallaziy yashfa'u 'indahuu illaa bi iznih. Ya'lamu maa bayna aydiyhim va maa xolfahum. Va laa yuhiytuuna bishay'im min 'ilmihii illaa bimaa shaa'. Vasi'a kursiyyuhus-samaavaati val arz. Va laa ya'uuduhu hifzuhumaa va huval 'aliyyul 'aziym.",
    "Alloh — Undan o‘zga iloh yo‘q. U tirik va hamma narsani tutib turuvchi. Uni mudroq ham, uyqu ham tutmaydi. Osmonlar va yerdagi hamma narsa Unikidir. Uning izni bo‘lmasa, kim Uning huzurida shafoat qila oladi? U bandalarning oldidagi va ortidagi narsalarni biladi, ular esa Uning ilmidan faqat U xohlaganichagina biladi. Uning Kursiysi osmonlar va yerni qamrab olgan, ularni saqlash Uni charchatmaydi. U Oliy va Ulug‘dir.",
    "Аллах — нет божества, кроме Него, Живого, Вседержителя. Не овладевают Им ни дремота, ни сон. Ему принадлежит всё на небесах и на земле. Кто заступится перед Ним без Его дозволения? Он знает, что было до них и что будет после, а они постигают из Его знания лишь то, что Он пожелает. Его Престол объемлет небеса и землю, и не тяготит Его оберегать их. Он — Возвышенный, Великий."];

  // ---------- Тонг ва кеч зикрлари: [вақт m/e/b, нечта, транслит, мазмун uz, мазмун ru, манба] ----------
  var AZKAR = [
    ["b", 1, "@kursi", "", "", "Nasoiy"],
    ["b", 3, "@112,113,114", "Ixlos, Falaq va Nos suralari — tong va kechda uch martadan.", "Суры Ихлас, Фаляк и Нас — утром и вечером по три раза.", "Abu Dovud, Termiziy"],
    ["b", 1, "Allohumma anta robbiy, laa ilaaha illaa anta, xolaqtaniy va ana 'abduka, va ana 'alaa 'ahdika va va'dika mastato'tu, a'uuzu bika min sharri maa sona'tu, abuu'u laka bini'matika 'alayya, va abuu'u bizanbiy, fag‘firliy, fa innahu laa yag‘firuz-zunuuba illaa ant.",
      "Sayyidul istig‘for. Ey Alloh, Sen Robbimsan, Sendan o‘zga iloh yo‘q. Meni Sen yaratding, men Sening bandangman, qo‘limdan kelgancha ahdingda turaman. Qilgan yomonligimdan Senga panoh so‘rayman, ne'matlaringni va gunohimni tan olaman. Meni kechir, gunohlarni faqat Sen kechirasan.",
      "Господин молитв о прощении. О Аллах, Ты мой Господь, нет божества, кроме Тебя. Ты сотворил меня, и я Твой раб, и я верен завету с Тобой, насколько могу. Прибегаю к Тебе от зла содеянного мною, признаю Твою милость ко мне и признаю свой грех. Прости меня, ведь никто не прощает грехи, кроме Тебя.", "Buxoriy"],
    ["b", 100, "Subhaanallohi va bihamdihi.", "Allohni hamd bilan poklab yod etaman.", "Пречист Аллах, и хвала Ему.", "Muslim"],
    ["b", 10, "Laa ilaaha illallohu vahdahu laa shariyka lah, lahul mulku va lahul hamdu va huva 'alaa kulli shay'in qodiyr.",
      "Allohdan o‘zga iloh yo‘q, U yagona, sherigi yo‘q. Mulk ham, hamd ham Unikidir, U hamma narsaga qodir.",
      "Нет божества, кроме одного Аллаха, у Которого нет сотоварища. Ему принадлежит власть и хвала, и Он над всякой вещью мощен.", "Buxoriy, Muslim"],
    ["b", 3, "Bismillahillaziy laa yazurru ma'asmihii shay'un fil arzi va laa fis-samaa'i va huvas-samiy'ul 'aliym.",
      "Ismi bilan yerda ham, osmonda ham hech narsa zarar yetkaza olmaydigan Allohning ismi bilan. U eshituvchi va biluvchidir.",
      "С именем Аллаха, с именем Которого ничто не причинит вреда ни на земле, ни на небе. Он — Слышащий, Знающий.", "Abu Dovud, Termiziy"],
    ["b", 3, "Roziytu billahi robban va bil islaami diynan va bi Muhammadin sollallohu 'alayhi va sallama nabiyyaa.",
      "Allohni Robb, Islomni din va Muhammad alayhissalomni payg‘ambar deb rozi bo‘ldim.",
      "Я доволен Аллахом как Господом, исламом как религией и Мухаммадом ﷺ как пророком.", "Abu Dovud, Termiziy"],
    ["b", 7, "Hasbiyallohu laa ilaaha illaa huva 'alayhi tavakkaltu va huva robbul 'arshil 'aziym.",
      "Menga Alloh kifoya, Undan o‘zga iloh yo‘q. Unga tavakkal qildim, U ulug‘ Arshning Robbidir.",
      "Достаточно мне Аллаха, нет божества, кроме Него. На Него я уповаю, Он — Господь великого Трона.", "Abu Dovud"],
    ["m", 1, "Asbahnaa va asbahal mulku lillah, val hamdu lillah, laa ilaaha illallohu vahdahu laa shariyka lah.",
      "Tongga yetdik, mulk ham Allohga tegishli holda tong otdi. Hamd Allohgadir, Undan o‘zga iloh yo‘q, U yagona, sherigi yo‘q.",
      "Мы дожили до утра, и власть принадлежит Аллаху. Хвала Аллаху, нет божества, кроме одного Аллаха, у Которого нет сотоварища.", "Muslim"],
    ["e", 1, "Amsaynaa va amsal mulku lillah, val hamdu lillah, laa ilaaha illallohu vahdahu laa shariyka lah.",
      "Kechga yetdik, mulk ham Allohga tegishli holda kech kirdi. Hamd Allohgadir, Undan o‘zga iloh yo‘q, U yagona, sherigi yo‘q.",
      "Мы дожили до вечера, и власть принадлежит Аллаху. Хвала Аллаху, нет божества, кроме одного Аллаха, у Которого нет сотоварища.", "Muslim"],
    ["e", 3, "A'uuzu bikalimaatillahit-taammaati min sharri maa xolaq.",
      "Allohning mukammal so‘zlari bilan U yaratgan narsalarning yomonligidan panoh so‘rayman.",
      "Прибегаю к совершенным словам Аллаха от зла того, что Он сотворил.", "Muslim"]
  ];

  // ---------- Аллоҳнинг 99 исми (Термизий ривояти): [арабча, транслит, мазмун uz, мазмун ru] ----------
  var NAMES = [
    ["الرحمن","Ar-Rohman","Dunyoda barchaga mehribon","Милостивый"],["الرحيم","Ar-Rohiym","Oxiratda mo‘minlarga rahmli","Милосердный"],
    ["الملك","Al-Malik","Haqiqiy Podshoh","Царь, Властелин"],["القدوس","Al-Quddus","Har qanday nuqsondan pok","Пресвятой"],
    ["السلام","As-Salom","Tinchlik va omonlik beruvchi","Мир, Дарующий мир"],["المؤمن","Al-Mu'min","Omonlik beruvchi, ishonchli","Дарующий безопасность"],
    ["المهيمن","Al-Muhaymin","Hamma narsani kuzatib turuvchi","Хранитель"],["العزيز","Al-'Aziz","Qudratli, g‘olib","Могущественный"],
    ["الجبار","Al-Jabbor","Irodasini o‘tkazuvchi","Всепокоряющий"],["المتكبر","Al-Mutakabbir","Ulug‘likda tengsiz","Превосходящий"],
    ["الخالق","Al-Xoliq","Yaratuvchi","Творец"],["البارئ","Al-Bori'","Yo‘qdan bor qiluvchi","Создатель"],
    ["المصور","Al-Musavvir","Shakl beruvchi","Придающий облик"],["الغفار","Al-G‘offor","Ko‘p kechiruvchi","Всепрощающий"],
    ["القهار","Al-Qahhor","Hamma narsadan g‘olib","Господствующий"],["الوهاب","Al-Vahhob","Beminnat hadya qiluvchi","Дарующий"],
    ["الرزاق","Ar-Rozzoq","Rizq beruvchi","Наделяющий уделом"],["الفتاح","Al-Fattoh","Ochuvchi, hukm qiluvchi","Открывающий"],
    ["العليم","Al-'Aliym","Hamma narsani biluvchi","Всезнающий"],["القابض","Al-Qobiz","Toraytiruvchi","Сжимающий"],
    ["الباسط","Al-Bosit","Kengaytiruvchi","Расширяющий"],["الخافض","Al-Xofiz","Pasaytiruvchi","Принижающий"],
    ["الرافع","Ar-Rofi'","Yuksaltiruvchi","Возвышающий"],["المعز","Al-Mu'izz","Aziz qiluvchi","Дарующий могущество"],
    ["المذل","Al-Muzill","Xor qiluvchi","Унижающий"],["السميع","As-Samiy'","Hamma narsani eshituvchi","Всеслышащий"],
    ["البصير","Al-Basiyr","Hamma narsani ko‘ruvchi","Всевидящий"],["الحكم","Al-Hakam","Hakam, hukm chiqaruvchi","Судья"],
    ["العدل","Al-'Adl","Adolatli","Справедливый"],["اللطيف","Al-Latiyf","Lutfli, nozik ishlarni biluvchi","Добрый, Проницательный"],
    ["الخبير","Al-Xobiyr","Har narsadan xabardor","Сведущий"],["الحليم","Al-Haliym","Halim, shoshilmaydigan","Кроткий"],
    ["العظيم","Al-'Aziym","Ulug‘","Великий"],["الغفور","Al-G‘afur","Gunohlarni kechiruvchi","Прощающий"],
    ["الشكور","Ash-Shakur","Oz amalga ko‘p savob beruvchi","Благодарный"],["العلي","Al-'Aliyy","Oliy","Высочайший"],
    ["الكبير","Al-Kabiyr","Buyuk","Большой"],["الحفيظ","Al-Hafiyz","Saqlovchi","Хранящий"],
    ["المقيت","Al-Muqiyt","Quvvat va rizq beruvchi","Питающий"],["الحسيب","Al-Hasiyb","Hisob oluvchi, kifoya qiluvchi","Достаточный"],
    ["الجليل","Al-Jaliyl","Ulug‘vor","Величественный"],["الكريم","Al-Kariym","Saxiy","Щедрый"],
    ["الرقيب","Ar-Roqiyb","Kuzatib turuvchi","Наблюдающий"],["المجيب","Al-Mujiyb","Duolarni ijobat qiluvchi","Отвечающий на мольбы"],
    ["الواسع","Al-Vosi'","Keng, hamma narsani qamrovchi","Объемлющий"],["الحكيم","Al-Hakiym","Hikmatli","Мудрый"],
    ["الودود","Al-Vadud","Bandalarini sevuvchi","Любящий"],["المجيد","Al-Majiyd","Sharafli","Славный"],
    ["الباعث","Al-Bo'is","Qayta tiriltiruvchi","Воскрешающий"],["الشهيد","Ash-Shahiyd","Hamma narsaga guvoh","Свидетель"],
    ["الحق","Al-Haqq","Haq, rost","Истина"],["الوكيل","Al-Vakiyl","Ishlarni boshqaruvchi","Попечитель"],
    ["القوي","Al-Qaviyy","Kuchli","Сильный"],["المتين","Al-Matiyn","Mustahkam","Крепкий"],
    ["الولي","Al-Valiyy","Do‘st, yordamchi","Покровитель"],["الحميد","Al-Hamiyd","Maqtovga loyiq","Достохвальный"],
    ["المحصي","Al-Muhsiy","Hamma narsani hisoblovchi","Исчисляющий"],["المبدئ","Al-Mubdi'","Avval boshdan yaratuvchi","Начинающий"],
    ["المعيد","Al-Mu'iyd","Qaytaruvchi","Возвращающий"],["المحيي","Al-Muhyiy","Hayot beruvchi","Оживляющий"],
    ["المميت","Al-Mumiyt","O‘lim beruvchi","Умерщвляющий"],["الحي","Al-Hayy","Abadiy tirik","Живой"],
    ["القيوم","Al-Qayyum","Hamma narsani tutib turuvchi","Вседержитель"],["الواجد","Al-Vojid","Hech narsaga muhtoj emas","Находящий"],
    ["الماجد","Al-Mojid","Ulug‘, sharafli","Славнейший"],["الواحد","Al-Vohid","Yagona","Единственный"],
    ["الأحد","Al-Ahad","Bir, tengsiz","Единый"],["الصمد","As-Somad","Hamma Unga muhtoj, U hech kimga","Самодостаточный"],
    ["القادر","Al-Qodir","Qodir","Могущий"],["المقتدر","Al-Muqtadir","Qudrat egasi","Всемогущий"],
    ["المقدم","Al-Muqaddim","Oldinga suruvchi","Выдвигающий вперёд"],["المؤخر","Al-Mu'axxir","Ortga suruvchi","Отодвигающий назад"],
    ["الأول","Al-Avval","Avvalgi, boshlanishi yo‘q","Первый"],["الآخر","Al-Oxir","Oxirgi, oxiri yo‘q","Последний"],
    ["الظاهر","Az-Zohir","Oshkor, dalillari ochiq","Явный"],["الباطن","Al-Botin","Yashirin, ko‘zga ko‘rinmas","Скрытый"],
    ["الوالي","Al-Voliy","Hamma ishni boshqaruvchi","Управитель"],["المتعالي","Al-Muta'oliy","Hamma narsadan yuksak","Превышающий"],
    ["البر","Al-Barr","Yaxshilik qiluvchi","Благостный"],["التواب","At-Tavvob","Tavbalarni qabul qiluvchi","Принимающий покаяние"],
    ["المنتقم","Al-Muntaqim","Jazo beruvchi","Карающий"],["العفو","Al-'Afuvv","Gunohlarni o‘chiruvchi","Снисходительный"],
    ["الرؤوف","Ar-Ro'uf","Shafqatli","Сострадательный"],["مالك الملك","Molikul-Mulk","Mulkning egasi","Владыка царства"],
    ["ذو الجلال والإكرام","Zul-Jaloli val-Ikrom","Ulug‘lik va karam egasi","Обладатель величия и щедрости"],["المقسط","Al-Muqsit","Adolat bilan ish ko‘ruvchi","Беспристрастный"],
    ["الجامع","Al-Jomi'","Jamlovchi","Собирающий"],["الغني","Al-G‘aniyy","Behojat, boy","Богатый"],
    ["المغني","Al-Mug‘niy","Boy qiluvchi","Обогащающий"],["المانع","Al-Moni'","To‘suvchi, saqlovchi","Препятствующий"],
    ["الضار","Az-Zorr","Zarar yetkazishga qodir","Наводящий вред"],["النافع","An-Nofi'","Foyda beruvchi","Приносящий пользу"],
    ["النور","An-Nur","Nur","Свет"],["الهادي","Al-Hodiy","Hidoyat qiluvchi","Ведущий прямым путём"],
    ["البديع","Al-Badiy'","Benazir yaratuvchi","Несравненный Создатель"],["الباقي","Al-Boqiy","Abadiy qoluvchi","Вечный"],
    ["الوارث","Al-Voris","Hamma narsa oxiri Unga qoladi","Наследующий"],["الرشيد","Ar-Roshiyd","To‘g‘ri yo‘lga boshlovchi","Направляющий"],
    ["الصبور","As-Sobur","Sabrli","Терпеливый"]
  ];

  // ---------- Закот (Ўзбекистон мусулмонлари идораси Фатво маркази, 2026) ----------
  var ZAKAT = { year: 2026, nisob: 100000000, fitr: [["bug‘doy", "пшеница", 2, 10000], ["bug‘doy uni", "мука", 2, 12000], ["arpa", "ячмень", 4, 20000], ["mayiz", "изюм", 2, 110000], ["xurmo", "финики", 4, 200000]] };

  // Дуолар: [бўлим, сарлавҳа (uz), сарлавҳа (ru), ўқилиши, маъноси (uz), маъноси (ru), манба]
  var DUAS = [
    ["n", "Tahoratdan so‘ng", "После омовения", "Ashhadu allaa ilaaha illallohu vahdahu laa shariyka lah, va ashhadu anna Muhammadan 'abduhu va rosuuluh. Allohummaj'alniy minat-tavvaabiyna vaj'alniy minal mutatohhiriyn.",
      "Guvohlik beramanki, Allohdan o‘zga iloh yo‘q, U yagona, sherigi yo‘q. Va guvohlik beramanki, Muhammad Uning bandasi va elchisidir. Ey Alloh, meni tavba qiluvchilardan va poklanuvchilardan qil.",
      "Свидетельствую, что нет божества, кроме Аллаха, Единого, у Которого нет сотоварища, и свидетельствую, что Мухаммад — Его раб и посланник. О Аллах, сделай меня из числа кающихся и очищающихся.", "Muslim, Termiziy"],
    ["n", "Azondan so‘ng", "После азана", "Allohumma robba haazihid-da'vatit-taammah, vas-solaatil qoo'imah, aati Muhammadanil vasiylata val faziylah, vab'ashu maqoomam mahmuudanillaziy va'adtah.",
      "Ey Alloh, bu mukammal da'vatning va qoim bo‘ladigan namozning Robbi! Muhammadga vasila va fazilat ber, Sen va'da qilgan maqtovli maqomga yetkaz.",
      "О Аллах, Господь этого совершенного призыва и наступающей молитвы! Даруй Мухаммаду близость и превосходство и воздвигни его на славное место, которое Ты ему обещал.", "Buxoriy"],
    ["n", "Masjidga kirishda", "При входе в мечеть", "Allohummaftah liy abvaaba rohmatik.",
      "Ey Alloh, menga rahmating eshiklarini och.", "О Аллах, открой мне врата Твоей милости.", "Muslim"],
    ["n", "Masjiddan chiqishda", "При выходе из мечети", "Allohumma inniy as'aluka min fazlik.",
      "Ey Alloh, Sendan fazlingni so‘rayman.", "О Аллах, прошу у Тебя Твоей щедрости.", "Muslim"],
    ["n", "Farz namozidan so‘ng", "После обязательной молитвы", "Astag‘firulloh (3 marta). Allohumma antas-salaamu va minkas-salaam, tabaarakta yaa zal jalaali val ikroom.",
      "Allohdan mag‘firat so‘rayman. Ey Alloh, Sen Salomsan, tinchlik Sendandir. Barakotlisan, ey ulug‘lik va ikrom egasi.",
      "Прошу прощения у Аллаха (3 раза). О Аллах, Ты — Мир, и от Тебя мир. Благословен Ты, о Обладатель величия и почёта.", "Muslim"],
    ["n", "Qunut duosi (vitrda)", "Дуа кунут (в витре)", "Allohumma innaa nasta'iynuka va nastag‘firuka va nu'minu bika va natavakkalu 'alayka va nusniy 'alaykal xoyr, nashkuruka va laa nakfuruk, va naxla'u va natruku man yafjuruk. Allohumma iyyaka na'budu va laka nusolliy va nasjud, va ilayka nas'aa va nahfid, narjuu rohmataka va naxshaa 'azaabak, inna 'azaabaka bil kuffaari mulhiq.",
      "Ey Alloh, Sendan yordam va mag‘firat so‘raymiz, Senga iymon keltiramiz, Senga tavakkul qilamiz, Seni yaxshilik bilan maqtaymiz. Senga shukr qilamiz, noshukrlik qilmaymiz, Senga itoatsizlik qilganlarni tark etamiz. Ey Alloh, faqat Senga ibodat qilamiz, Senga namoz o‘qib sajda qilamiz, Sen tomon intilamiz. Rahmatingni umid qilamiz, azobingdan qo‘rqamiz, albatta azobing kofirlarga yetuvchidir.",
      "О Аллах, мы просим Тебя о помощи и прощении, веруем в Тебя, уповаем на Тебя и восхваляем Тебя добром. Благодарим Тебя и не отвергаем Тебя, оставляем тех, кто ослушается Тебя. О Аллах, Тебе одному поклоняемся, Тебе молимся и падаем ниц, к Тебе стремимся. Надеемся на Твою милость и страшимся Твоего наказания, ведь Твоё наказание постигнет неверных.", "Ibn Abu Shayba; Hanafiy mazhabida vitrda o‘qiladi"],
    ["k", "Uxlashdan oldin", "Перед сном", "Bismika Allohumma amuutu va ahyaa.",
      "Ey Alloh, Sening isming bilan o‘laman va tirilaman.", "С Твоим именем, о Аллах, я умираю и оживаю.", "Buxoriy"],
    ["k", "Uyg‘onganda", "При пробуждении", "Alhamdu lillaahillaziy ahyaanaa ba'da maa amaatanaa va ilayhin-nushuur.",
      "Bizni o‘ldirgandan keyin tiriltirgan Allohga hamd bo‘lsin, qaytish ham Uning huzuriga.", "Хвала Аллаху, Который оживил нас после того, как умертвил, и к Нему воскрешение.", "Buxoriy"],
    ["k", "Ovqatdan oldin", "Перед едой", "Bismillah. (Unutib qo‘ysa: Bismillaahi avvalahu va aaxirah.)",
      "Alloh nomi bilan. (Unutgan bo‘lsa: avvalida ham, oxirida ham Alloh nomi bilan.)", "С именем Аллаха. (Если забыл: С именем Аллаха в начале и в конце.)", "Abu Dovud, Termiziy"],
    ["k", "Ovqatdan so‘ng", "После еды", "Alhamdu lillaahillaziy at'amaniy haazaa va rozaqoniyhi min g‘oyri havlin minniy va laa quvvah.",
      "Menga buni yedirgan va mening kuch-quvvatimsiz rizq qilib bergan Allohga hamd bo‘lsin.", "Хвала Аллаху, Который накормил меня этим и наделил этим без всякой силы и мощи с моей стороны.", "Abu Dovud, Termiziy"],
    ["k", "Uydan chiqishda", "При выходе из дома", "Bismillaahi tavakkaltu 'alallooh, va laa havla va laa quvvata illaa billaah.",
      "Alloh nomi bilan, Allohga tavakkul qildim. Kuch-quvvat faqat Alloh bilandir.", "С именем Аллаха, уповаю на Аллаха, и нет силы и мощи, кроме как у Аллаха.", "Abu Dovud, Termiziy"],
    ["k", "Safarga chiqishda", "В начале поездки", "Subhaanallaziy saxxoro lanaa haazaa va maa kunnaa lahu muqriniyn, va innaa ilaa robbinaa lamunqolibuun.",
      "Buni bizga bo‘ysundirib qo‘ygan Zot pokdir, biz o‘zimiz bunga qodir emas edik. Albatta, biz Robbimizga qaytuvchimiz.", "Пречист Тот, Кто подчинил нам это, ведь сами мы не были бы на это способны. Воистину, мы вернёмся к нашему Господу.", "Muslim; Zuxruf 13–14"],
    ["k", "Qiyinchilik va g‘amda", "В трудности и печали", "Laa ilaaha illaa anta subhaanaka inniy kuntu minaz-zoolimiyn.",
      "Sendan o‘zga iloh yo‘q, Sen poksan, men zolimlardan bo‘ldim. (Yunus alayhissalomning duosi)", "Нет божества, кроме Тебя, Пречист Ты, воистину я был из несправедливых. (Мольба пророка Юнуса)", "Anbiyo 87; Termiziy"],
    ["q", "Dunyo va oxirat yaxshiligi", "Благо этого и того мира", "Robbanaa aatinaa fid-dunyaa hasanatan va fil aaxiroti hasanatan va qinaa 'azaaban-naar.",
      "Robbimiz, bizga dunyoda ham yaxshilik, oxiratda ham yaxshilik ber va bizni do‘zax azobidan saqla.", "Господь наш, даруй нам благо в этом мире и благо в Последней жизни и защити нас от мучений Огня.", "Baqara 201"],
    ["q", "Ota-ona uchun", "За родителей", "Robbirhamhumaa kamaa robbayaaniy sog‘iyroo.",
      "Robbim, ular meni go‘dakligimda tarbiya qilganlaridek, Sen ham ularga rahm qil.", "Господь мой, помилуй их, как они растили меня маленьким.", "Isro 24"],
    ["q", "Kechirim so‘rash", "О прощении", "Robbanag‘firliy va livaalidayya va lil mu'miniyna yavma yaquumul hisaab.",
      "Robbimiz, hisob-kitob qoim bo‘ladigan kunda meni, ota-onamni va mo‘minlarni mag‘firat qil.", "Господь наш, прости меня, моих родителей и верующих в День, когда состоится расчёт.", "Ibrohim 41"],
    ["q", "Ilm so‘rash", "О знании", "Robbi zidniy 'ilmaa.", "Robbim, ilmimni ziyoda qil.", "Господь мой, приумножь мои знания.", "Toha 114"],
    ["q", "Qalb mustahkamligi", "О твёрдости сердца", "Robbanaa laa tuzig‘ quluubanaa ba'da iz hadaytanaa va hab lanaa min ladunka rohmah, innaka antal vahhaab.",
      "Robbimiz, bizni hidoyat qilganingdan keyin qalblarimizni og‘dirma va bizga O‘z huzuringdan rahmat ato et. Albatta, Sen ko‘p ato etuvchisan.", "Господь наш, не уклоняй наши сердца после того, как Ты наставил нас, и даруй нам милость от Себя. Воистину, Ты — Дарующий.", "Oli Imron 8"]
  ];
  g.NamozContent = { RAKAT: RAKAT, STEPS: STEPS, TEXTS: TEXTS, SURAS: SURAS, KURSI: KURSI, AZKAR: AZKAR, DUAS: DUAS, NAMES: NAMES, ZAKAT: ZAKAT };
})(self);
