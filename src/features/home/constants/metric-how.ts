import { localized } from "@/shared/i18n/uz-cyrillic";

import type { MetricKey } from "../api/get-metrics";

/** `important`: och qizil fonli ogohlantirish bloki ("Muhim"). */
export type HowSection = { heading: string; text: string; important?: boolean };

// "Soat qanday o'lchaydi" tabi: soat ma'lumotni qanday oladi va ilova u bilan nima qiladi.
// Manba: synapse-soat veb ilovasidagi explain.ts (watch-rn.vercel.app). "Ilova nima qiladi" qismlari shu ilovaga
// moslab qayta yozilgan (docs/measurements.md, src/shared/watch/measure.ts). Baholash chegaralari "Standart" tabida.
// HRV, stress va tana tarkibi uchun matn yangi yozilgan. Tibbiy tashxis emas.

const NOTE: HowSection = {
  heading: "Hisoblash kim tomonidan",
  text: "Signalni qayta ishlash va yakuniy qiymatni hisoblash soatning ichki dasturida bajariladi (Veepoo SDK). Uning aniq algoritmi ochiq emas, shuning uchun bu yerda umumiy ishlash tamoyili va ilovaning o'z qadamlari yozilgan.",
};

const DISCLAIMER: HowSection = {
  heading: "Muhim",
  important: true,
  text: "Bu tibbiy asbob emas. Natija ma'lumot uchun va tashxis qo'yish yoki davolashni o'zgartirish uchun asos bo'la olmaydi. O'zingizni yomon his qilsangiz, shifokorga murojaat qiling.",
};

const PPG =
  "Soat orqasidagi yorug'lik diodlari (LED) teriga nur yuboradi, fotodiod qaytgan nurni o'qiydi. Har yurak urishida bilakdagi qon hajmi o'zgaradi va qaytgan nur biroz o'zgaradi. Bu usul fotopletizmografiya (PPG) deyiladi.";

const UZ: Record<MetricKey, HowSection[]> = {
  pulse: [
    {
      heading: "Soat qanday o'lchaydi",
      text: `${PPG} Pulsatsiyalar sanalib, bir daqiqadagi zarbalarga (zarba/daq) aylantiriladi.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Soat 30 soniya davomida qiymatlarni oqim bilan yuboradi, joriy puls doira ichida ko'rinib turadi. Ilova 30–250 oralig'idagi qiymatlarni oladi va oxirgi 8 tasining medianasini natija qiladi (o'lchov boshidagi beqaror qiymatlar va bitta tasodifiy sakrash natijani buzmasligi uchun).",
    },
    {
      heading: "Aniqlikka ta'sir qiladi",
      text: "Qo'l harakati, bo'sh taqilgan tasma, sovuq qo'l yoki tatuirovka signalni buzishi mumkin. O'lchash paytida qimirlamang va soat bilakka zich tursin. Sport bilan shug'ullanadiganlarda tinch puls pastroq bo'lishi tabiiy.",
    },
    NOTE,
    DISCLAIMER,
  ],
  oxygen: [
    {
      heading: "Soat qanday o'lchaydi",
      text: `${PPG} Kislorod uchun ikki xil to'lqin uzunligidagi nur (qizil va infraqizil) ishlatiladi: kislorodga to'yingan va to'yinmagan gemoglobin ularni turlicha yutadi. Ikki signalning nisbatidan gemoglobinning necha foizi kislorod tashiyotgani (SpO₂) taxmin qilinadi.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Soat 30 soniya qiymat yuboradi. Ilova 70–100 % oralig'idagi qiymatlarni oladi va oxirgi 8 tasining medianasini ko'rsatadi.",
    },
    {
      heading: "Cheklov",
      text: "Bilakdan o'lchash barmoqqa qo'yiladigan tibbiy pulsoksimetrdan kamroq aniq. Past natija chiqsa, qayta o'lchab ko'ring: sovuq qo'l va harakat natijani pasaytirib ko'rsatadi.",
    },
    NOTE,
    DISCLAIMER,
  ],
  pressurePump: [
    {
      heading: "Soat qanday o'lchaydi",
      text: "Tasmadagi havo yostiqchasi (mini nasos) bilakni siqadi, keyin havo asta chiqariladi. Bu paytda arteriyadagi pulsatsiyalar bosim datchigi bilan o'qiladi. Manjetli apparatlarda keng qo'llaniladigan osillometrik usul shunga asoslanadi: pulsatsiya amplitudasidan sistolik (yuqori) va diastolik (pastki) bosim aniqlanadi.",
    },
    {
      heading: "Ilova nima qiladi",
      text: "Ilova soatga o'lchash buyrug'ini yuboradi: soat ekranida 3 soniya sanab, yostiqchani to'ldiradi. O'lchov taxminan 45 soniya davom etadi, yostiqchadagi bosim doira ichida jonli ko'rinadi. Hisoblashni soatning o'zi qiladi, ilova natijani tekshirib saqlaydi. Agar soat ilovadan boshlashga javob bermasa, bosimni soatning o'zida o'lchaysiz va ilova natijani soat xotirasidan o'qib oladi.",
    },
    {
      heading: "To'g'ri o'lchash",
      text: "Soatni yurak balandligida tuting, o'tirib, orqani suyab, qimirlamang va gapirmang. Soat qo'l holati va harakatni ichidagi harakat datchigi bilan tekshiradi va ogohlantiradi, lekin o'lchovni oxiriga yetkazadi. Soat bilakka juda bo'sh yoki juda qattiq taqilgan bo'lsa, natija xato chiqadi.",
    },
    NOTE,
    DISCLAIMER,
  ],
  temperature: [
    {
      heading: "Soat qanday o'lchaydi",
      text: "Soat orqasidagi harorat datchigi bilak terisining haroratini o'lchaydi. Teri harorati tana ichki haroratidan past bo'ladi, shuning uchun soat tana haroratini teri harorati asosida model bilan taxmin qiladi.",
    },
    {
      heading: "Ilova nima qiladi",
      text: "Soat o'lchash progressini yuboradi va 100 % bo'lganda o'zi yakunlaydi (ilova ko'pi bilan 2 daqiqa kutadi). Ilova 30–43 °C oralig'idagi oxirgi qiymatni 0,1 aniqlik bilan qabul qiladi.",
    },
    {
      heading: "Aniqlikka ta'sir qiladi",
      text: "Sovuq yoki issiq xona, yaqinda qilingan sport, qo'lning tashqarida turishi, ho'l teri natijani o'zgartiradi. Termometr o'rnini bosmaydi.",
    },
    NOTE,
    DISCLAIMER,
  ],
  ecg: [
    {
      heading: "Soat qanday o'lchaydi",
      text: "Soat orqasidagi elektrod bilak terisiga, korpusdagi metall elektrod esa boshqa qo'l barmog'iga tegadi. Shunda zanjir yopilib, yurakning elektr signali (mV) yozib olinadi. Bu bitta kanalli (bitta ulanishli) EKG: shifoxonadagi 12 ulanishli EKG ning o'rnini bosmaydi.",
    },
    {
      heading: "Ilova nima qiladi",
      text: "To'lqin o'lchash paytida jonli chiziladi. Soat yozuvni o'zi tugatguncha kutiladi (ko'pi bilan 3 daqiqa). 15 soniya ichida barmoq elektrodga tegmasa yoki barmoq ko'p marta ko'tarilsa, o'lchov to'xtaydi. Natijada puls, HRV, QT/QTc va nafas soni ko'rsatiladi, to'liq yozuv hisobot bilan Tarix sahifasida saqlanadi.",
    },
    {
      heading: "Atamalar",
      text: "HRV: bir urishdan keyingisigacha vaqt qanchalik o'zgarishi. QTc: yurakning qisqarib bo'shashish vaqti, puls bo'yicha tuzatilgan. Bu qiymatlar faqat taxminiy.",
    },
    {
      heading: "To'g'ri o'lchash",
      text: "Qo'llarni stolga qo'ying, qimirlamang, gapirmang. Quruq teri va elektrodga yengil bosish yaxshi signal beradi.",
    },
    NOTE,
    DISCLAIMER,
  ],
  sugar: [
    {
      heading: "Muhim ogohlantirish",
      important: true,
      text: "Bu o'lchov qon olinmasdan, bilakdan optik usulda taxmin qilinadi va juda kam ishonchli. Uni diabetni nazorat qilish, insulin yoki dori dozasini tanlash uchun ishlatmang. Faqat glyukometr yoki laboratoriya natijasi ishonchli.",
    },
    {
      heading: "Soat qanday o'lchaydi",
      text: `${PPG} Qon shakari terini teshmasdan, nurning qon va to'qimadan o'tishidagi o'zgarishlarga algoritm qo'llab taxmin qilinadi. Bunday usul invaziv bo'lmagan taxmin deyiladi: u glyukometrning o'rnini bosa olmaydi.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Soat taxminan bir daqiqa o'lchaydi va 0–100 % progress yuboradi, oxirida qiymatni mmol/L da va o'zining xavf bahosini beradi. Ilova 1–35 mmol/L dan tashqaridagi qiymatni qabul qilmaydi. Natija yonida \"taxminiy\" belgisi turadi.",
    },
    {
      heading: "Aniqlikka ta'sir qiladi",
      text: "Ovqatlanish vaqti, qo'lning harorati, harakat, tasmaning zichligi va shaxsga moslash (kalibrlash) natijani o'zgartiradi. Glyukometr bilan kalibrlash bu ilovada hali yo'q.",
    },
    NOTE,
    DISCLAIMER,
  ],
  blood: [
    {
      heading: "Soat qanday o'lchaydi",
      text: `Qon olinmaydi. ${PPG} Soat optik signalni algoritm bilan qayta ishlab, lipidlar (umumiy xolesterin, triglitseridlar, HDL, LDL) va siydik kislotasini taxmin qiladi. Bu invaziv bo'lmagan usul: natija taxmin, laboratoriya o'lchovi emas.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Soat taxminan bir daqiqa o'lchaydi va 0–100 % progress yuboradi. Oxirida xolesterin, TG, HDL, LDL (mmol/L) va siydik kislotasi (µmol/L) keladi. Ilova mantiqsiz qiymatlarni (juda kichik yoki juda katta) qabul qilmaydi va beshala ko'rsatkichni bitta kartada me'yori bilan ko'rsatadi.",
    },
    {
      heading: "Atamalar",
      text: "HDL — \"yaxshi\" xolesterin, LDL — \"yomon\" xolesterin, TG — triglitseridlar (qondagi yog'lar). Siydik kislotasi yuqori bo'lsa, bo'g'imlar (podagra) bilan bog'liq bo'lishi mumkin.",
    },
    {
      heading: "Cheklov",
      text: "Bu eng kam ishonchli o'lchovlardan biri. Qaror qilishdan oldin laboratoriya tahlili bilan taqqoslang. Soat bilakda zich tursin va o'lchash paytida qimirlamang.",
    },
    NOTE,
    DISCLAIMER,
  ],
  hrv: [
    {
      heading: "Soat qanday o'lchaydi",
      text: `${PPG} Soat har bir yurak urishining vaqtini aniqlaydi va ketma-ket urishlar orasidagi vaqt (millisekundlarda) qanchalik o'zgarishini hisoblaydi. Bu yurak urishi o'zgaruvchanligi (HRV) deyiladi.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Bu soatda HRV ni ilovadan boshlab bo'lmaydi: uni soat menyusidan o'lchaysiz. Ilova shu paytda soat xotirasini har 5 soniyada tekshirib turadi va yangi yozuv paydo bo'lishi bilan natijani oladi. O'lchov taxminan bir daqiqa davom etadi.",
    },
    {
      heading: "Atamalar",
      text: "HRV yuqoriroq bo'lsa, odatda organizm dam olgan va tiklangan bo'ladi; charchoq, stress, kasallik yoki kam uyquda u pasayadi. HRV har bir odamda turlicha, shuning uchun uni boshqalar bilan emas, o'zingizning oldingi natijalaringiz bilan solishtiring.",
    },
    {
      heading: "Aniqlikka ta'sir qiladi",
      text: "Harakat, gaplashish, chuqur nafas olish va bo'sh taqilgan soat natijani buzadi. Har kuni bir xil vaqtda (masalan, ertalab uyg'ongach), tinch o'tirgan holda o'lchang.",
    },
    NOTE,
    DISCLAIMER,
  ],
  stress: [
    {
      heading: "Soat qanday o'lchaydi",
      text: `${PPG} Stress to'g'ridan-to'g'ri o'lchanmaydi: soat puls va yurak urishlari oralig'ining o'zgaruvchanligini (HRV) tahlil qilib, asab tizimining zo'riqish darajasini 0 dan 100 gacha ball bilan baholaydi.`,
    },
    {
      heading: "Ilova nima qiladi",
      text: "Ilova soatga o'lchash buyrug'ini yuboradi, soat 0–100 % progress yuboradi va oxirida ballni beradi. Hisoblashni soatning o'zi qiladi.",
    },
    {
      heading: "Atamalar",
      text: "Ball qancha yuqori bo'lsa, organizm shuncha zo'riqqan. Bu ruhiy holat tashxisi emas: jismoniy yuklama, kofe, kasallik yoki kam uyqu ham ballni oshiradi.",
    },
    {
      heading: "Aniqlikka ta'sir qiladi",
      text: "O'lchashdan oldin bir necha daqiqa tinch o'tiring. Harakat, gaplashish va yaqinda qilingan sport natijani oshirib ko'rsatadi.",
    },
    NOTE,
    DISCLAIMER,
  ],
  bodyComp: [
    {
      heading: "Soat qanday o'lchaydi",
      text: "Soat elektrodlari orqali tanadan juda kuchsiz, sezilmaydigan tok o'tkaziladi va uning qarshiligi o'lchanadi. Yog' to'qimasi tokni yomon, suv va mushak esa yaxshi o'tkazadi. Bu usul bioimpedans tahlili (BIA) deyiladi: qarshilik bo'yicha yog', mushak va suv ulushi taxmin qilinadi.",
    },
    {
      heading: "Ilova nima qiladi",
      text: "O'lchash paytida boshqa qo'l barmog'i soatning metall qismiga tegib turishi kerak. Ilova soatga buyruq yuboradi va soat hisoblagan natijani oladi. Hisob bo'y, vazn, yosh va jinsga tayanadi: hozircha soatda H Band ilovasi orqali kiritilgan ma'lumotlar ishlatiladi.",
    },
    {
      heading: "Cheklov",
      text: "Bilakdagi bioimpedans tarozi yoki tibbiy BIA asbobidan kamroq aniq. Suv ichish, ovqatlanish, terlash va sport natijani o'zgartiradi: har gal bir xil sharoitda (masalan, ertalab och qoringa) o'lchang. Yurak stimulyatori (kardiostimulyator) bo'lsa yoki homiladorlikda bu o'lchovdan foydalanmang.",
    },
    NOTE,
    DISCLAIMER,
  ],
};

const RU_NOTE: HowSection = {
  heading: "Кто выполняет расчёт",
  text: "Обработка сигнала и расчёт итогового значения выполняются во встроенной программе часов (Veepoo SDK). Её точный алгоритм не раскрывается, поэтому здесь описаны общий принцип работы и собственные шаги приложения.",
};

const RU_DISCLAIMER: HowSection = {
  heading: "Важно",
  important: true,
  text: "Это не медицинский прибор. Результат носит справочный характер и не может быть основанием для диагноза или изменения лечения. Если вы плохо себя чувствуете, обратитесь к врачу.",
};

const RU_PPG =
  "Светодиоды (LED) на обратной стороне часов направляют свет в кожу, а фотодиод считывает отражённый свет. С каждым ударом сердца объём крови в запястье меняется, и отражённый свет немного меняется. Этот метод называется фотоплетизмографией (PPG).";

const RU: Record<MetricKey, HowSection[]> = {
  pulse: [
    {
      heading: "Как измеряют часы",
      text: `${RU_PPG} Пульсации подсчитываются и пересчитываются в удары в минуту (уд/мин).`,
    },
    {
      heading: "Что делает приложение",
      text: "Часы 30 секунд передают значения потоком, текущий пульс виден внутри круга. Приложение берёт значения в диапазоне 30–250 и выдаёт медиану последних 8 (чтобы нестабильные значения в начале и случайный скачок не испортили результат).",
    },
    {
      heading: "Что влияет на точность",
      text: "Движение руки, слабо затянутый ремешок, холодная рука или татуировка могут исказить сигнал. Во время измерения не двигайтесь, часы должны плотно прилегать к запястью. У тех, кто занимается спортом, пульс в покое естественно ниже.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  oxygen: [
    {
      heading: "Как измеряют часы",
      text: `${RU_PPG} Для кислорода используется свет двух длин волн (красный и инфракрасный): насыщенный и ненасыщенный кислородом гемоглобин поглощает их по-разному. По соотношению двух сигналов оценивается, какой процент гемоглобина переносит кислород (SpO₂).`,
    },
    {
      heading: "Что делает приложение",
      text: "Часы передают значения 30 секунд. Приложение берёт значения в диапазоне 70–100 % и показывает медиану последних 8.",
    },
    {
      heading: "Ограничение",
      text: "Измерение на запястье менее точное, чем медицинский пульсоксиметр на пальце. Если результат низкий, измерьте ещё раз: холодная рука и движение занижают показатель.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  pressurePump: [
    {
      heading: "Как измеряют часы",
      text: "Воздушная подушка в ремешке (мини-насос) сжимает запястье, затем воздух постепенно выпускается. В это время датчик давления считывает пульсации в артерии. На этом основан осциллометрический метод, широко используемый в манжетных тонометрах: по амплитуде пульсаций определяется систолическое (верхнее) и диастолическое (нижнее) давление.",
    },
    {
      heading: "Что делает приложение",
      text: "Приложение отправляет часам команду измерения: часы отсчитывают 3 секунды на экране и накачивают подушку. Измерение длится около 45 секунд, давление в подушке видно внутри круга в реальном времени. Расчёт выполняют сами часы, приложение проверяет и сохраняет результат. Если часы не отвечают на запуск из приложения, измерьте давление на самих часах, и приложение прочитает результат из памяти часов.",
    },
    {
      heading: "Как измерять правильно",
      text: "Держите часы на уровне сердца, сидите, опираясь на спинку, не двигайтесь и не разговаривайте. Часы проверяют положение руки и движение встроенным датчиком движения и предупреждают, но доводят измерение до конца. Если часы надеты слишком свободно или слишком туго, результат будет ошибочным.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  temperature: [
    {
      heading: "Как измеряют часы",
      text: "Датчик температуры на обратной стороне часов измеряет температуру кожи запястья. Температура кожи ниже внутренней температуры тела, поэтому часы оценивают температуру тела по температуре кожи с помощью модели.",
    },
    {
      heading: "Что делает приложение",
      text: "Часы передают ход измерения и сами завершают его на 100 % (приложение ждёт не больше 2 минут). Приложение принимает последнее значение в диапазоне 30–43 °C с точностью 0,1.",
    },
    {
      heading: "Что влияет на точность",
      text: "Холодное или жаркое помещение, недавняя тренировка, рука на улице, влажная кожа меняют результат. Не заменяет термометр.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  ecg: [
    {
      heading: "Как измеряют часы",
      text: "Электрод на обратной стороне часов касается кожи запястья, а металлический электрод на корпусе — пальца другой руки. Цепь замыкается, и записывается электрический сигнал сердца (мВ). Это одноканальная (одно отведение) ЭКГ: она не заменяет 12-канальную ЭКГ в больнице.",
    },
    {
      heading: "Что делает приложение",
      text: "Во время измерения кривая рисуется в реальном времени. Приложение ждёт, пока часы сами завершат запись (не больше 3 минут). Если за 15 секунд палец не коснулся электрода или палец много раз отрывался, измерение останавливается. В результате показываются пульс, ВСР, QT/QTc и частота дыхания, полная запись с отчётом сохраняется на странице «История».",
    },
    {
      heading: "Термины",
      text: "ВСР (HRV): насколько меняется время от одного удара до следующего. QTc: время сокращения и расслабления сердца, скорректированное по пульсу. Эти значения только примерные.",
    },
    {
      heading: "Как измерять правильно",
      text: "Положите руки на стол, не двигайтесь, не разговаривайте. Сухая кожа и лёгкое касание электрода дают хороший сигнал.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  sugar: [
    {
      heading: "Важное предупреждение",
      important: true,
      text: "Это измерение оценивается оптическим методом на запястье, без забора крови, и очень ненадёжно. Не используйте его для контроля диабета или подбора дозы инсулина и лекарств. Надёжен только результат глюкометра или лаборатории.",
    },
    {
      heading: "Как измеряют часы",
      text: `${RU_PPG} Сахар крови оценивается без прокола кожи: алгоритм анализирует изменения света при прохождении через кровь и ткани. Такой метод называется неинвазивной оценкой: он не может заменить глюкометр.`,
    },
    {
      heading: "Что делает приложение",
      text: "Часы измеряют около минуты и передают ход 0–100 %, в конце выдают значение в ммоль/л и свою оценку риска. Приложение не принимает значения вне диапазона 1–35 ммоль/л. Рядом с результатом стоит отметка «примерно».",
    },
    {
      heading: "Что влияет на точность",
      text: "Время приёма пищи, температура руки, движение, плотность ремешка и индивидуальная настройка (калибровка) меняют результат. Калибровки по глюкометру в этом приложении пока нет.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  blood: [
    {
      heading: "Как измеряют часы",
      text: `Кровь не берётся. ${RU_PPG} Часы обрабатывают оптический сигнал алгоритмом и оценивают липиды (общий холестерин, триглицериды, HDL, LDL) и мочевую кислоту. Это неинвазивный метод: результат — оценка, а не лабораторное измерение.`,
    },
    {
      heading: "Что делает приложение",
      text: "Часы измеряют около минуты и передают ход 0–100 %. В конце приходят холестерин, TG, HDL, LDL (ммоль/л) и мочевая кислота (мкмоль/л). Приложение не принимает нелогичные значения (слишком маленькие или слишком большие) и показывает все пять показателей на одной карточке с нормами.",
    },
    {
      heading: "Термины",
      text: "HDL — «хороший» холестерин, LDL — «плохой» холестерин, TG — триглицериды (жиры в крови). Высокая мочевая кислота может быть связана с суставами (подагра).",
    },
    {
      heading: "Ограничение",
      text: "Это одно из наименее надёжных измерений. Перед принятием решений сравните с лабораторным анализом. Часы должны плотно сидеть на запястье, во время измерения не двигайтесь.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  hrv: [
    {
      heading: "Как измеряют часы",
      text: `${RU_PPG} Часы определяют время каждого удара сердца и рассчитывают, насколько меняется время (в миллисекундах) между соседними ударами. Это называется вариабельностью сердечного ритма (ВСР, HRV).`,
    },
    {
      heading: "Что делает приложение",
      text: "На этих часах ВСР нельзя запустить из приложения: её измеряют из меню часов. В это время приложение каждые 5 секунд проверяет память часов и забирает результат, как только появляется новая запись. Измерение длится около минуты.",
    },
    {
      heading: "Термины",
      text: "Чем выше ВСР, тем обычно лучше организм отдохнул и восстановился; при усталости, стрессе, болезни или недосыпе она снижается. ВСР у каждого своя, поэтому сравнивайте её не с другими, а со своими прошлыми результатами.",
    },
    {
      heading: "Что влияет на точность",
      text: "Движение, разговор, глубокое дыхание и слабо надетые часы искажают результат. Измеряйте каждый день в одно и то же время (например, утром после пробуждения), сидя спокойно.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  stress: [
    {
      heading: "Как измеряют часы",
      text: `${RU_PPG} Стресс не измеряется напрямую: часы анализируют пульс и вариабельность интервалов между ударами (ВСР) и оценивают уровень напряжения нервной системы баллами от 0 до 100.`,
    },
    {
      heading: "Что делает приложение",
      text: "Приложение отправляет часам команду измерения, часы передают ход 0–100 % и в конце выдают балл. Расчёт выполняют сами часы.",
    },
    {
      heading: "Термины",
      text: "Чем выше балл, тем сильнее напряжён организм. Это не диагноз психического состояния: физическая нагрузка, кофе, болезнь или недосып тоже повышают балл.",
    },
    {
      heading: "Что влияет на точность",
      text: "Перед измерением посидите спокойно несколько минут. Движение, разговор и недавняя тренировка завышают результат.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
  bodyComp: [
    {
      heading: "Как измеряют часы",
      text: "Через электроды часов по телу проходит очень слабый, неощутимый ток, и измеряется его сопротивление. Жировая ткань проводит ток плохо, а вода и мышцы — хорошо. Этот метод называется биоимпедансным анализом (BIA): по сопротивлению оценивается доля жира, мышц и воды.",
    },
    {
      heading: "Что делает приложение",
      text: "Во время измерения палец другой руки должен касаться металлической части часов. Приложение отправляет команду часам и получает рассчитанный ими результат. Расчёт учитывает рост, вес, возраст и пол: пока используются данные, введённые в часы через приложение H Band.",
    },
    {
      heading: "Ограничение",
      text: "Биоимпеданс на запястье менее точен, чем весы или медицинский прибор BIA. Питьё, еда, потоотделение и спорт меняют результат: измеряйте каждый раз в одинаковых условиях (например, утром натощак). Не используйте это измерение при кардиостимуляторе или во время беременности.",
    },
    RU_NOTE,
    RU_DISCLAIMER,
  ],
};

// `important` — belgi, matn emas.
export const METRIC_HOW = localized(UZ, RU, ["important"]);
