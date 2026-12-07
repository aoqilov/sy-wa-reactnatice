import { localized } from "@/shared/i18n/uz-cyrillic";

import type { MetricKey } from "../api/get-metrics";

export type MetricInfo = {
  about: string; // bu nima
  how: string; // qanday o'lchanadi
  tips: string[]; // maslahatlar
};

// Har bir o'lchov haqida umumiy (statik) ma'lumot. Tibbiy tashxis emas.
const UZ: Record<MetricKey, MetricInfo> = {
  pulse: {
    about:
      "Puls — yurakning bir daqiqada necha marta urishi. Dam olish holatida kattalar uchun odatda 60–100 zarb/daq bo'ladi.",
    how: "Soat teri ostidagi qon oqimini yorug'lik (optik datchik) yordamida sezadi. O'lchash paytida qo'lni tinch tuting.",
    tips: [
      "O'lchashdan oldin 5 daqiqa dam oling.",
      "Soatni bilakka zich, lekin siqmasdan taqing.",
      "Kofe, stress va jismoniy yuklamadan keyin puls oshishi mumkin.",
    ],
  },
  pressurePump: {
    about:
      "Qon bosimi — qon tomirlar devoriga ta'sir qiladigan kuch. U ikki son bilan yoziladi: yuqori (sistolik) va pastki (diastolik), masalan 120/80.",
    how: "Soatdagi kichik nasos bilakni havo bilan siqadi va bosimni manjetli usulda o'lchaydi. Bu optik usuldan aniqroq.",
    tips: [
      "O'tirib, orqangizni suyab, oyoqlarni kesishtirmasdan o'lchang.",
      "Qo'l yurak balandligida tursin.",
      "O'lchash vaqtida gaplashmang va harakatlanmang.",
    ],
  },
  oxygen: {
    about:
      "Kislorod (SpO2) — qondagi gemoglobin qanchasi kislorod bilan to'yinganini ko'rsatadi. Sog'lom odamda odatda 95–100 %.",
    how: "Soat qizil va infraqizil yorug'lik yordamida qonning rangini o'lchab, to'yinish darajasini hisoblaydi.",
    tips: [
      "Qo'lni tinch tuting, soat terini zich ushlab tursin.",
      "Sovuq qo'l yoki lak surtilgan tirnoq natijani buzishi mumkin.",
      "Doimiy 92 % dan past bo'lsa, shifokorga murojaat qiling.",
    ],
  },
  temperature: {
    about:
      "Tana harorati — organizmning issiqlik darajasi. Normal harorat odatda 36.1–37.2 °C oralig'ida bo'ladi.",
    how: "Soat teri sirtining haroratini o'lchaydi. Tashqi havo va kiyim natijaga ta'sir qilishi mumkin.",
    tips: [
      "Sovuq yoki juda issiq xonada o'lchamang.",
      "Jismoniy yuklamadan keyin 15 daqiqa kuting.",
      "Harorat 38 °C dan yuqori bo'lsa, shifokorga murojaat qiling.",
    ],
  },
  ecg: {
    about:
      "EKG — yurakning elektr faolligi yozuvi. U yurak ritmini baholashga yordam beradi.",
    how: "Barmog'ingizni soatning tegishli datchigiga qo'yib, taxminan 30 soniya tinch turasiz.",
    tips: [
      "Qo'llaringizni stolga qo'yib, bo'shashtiring.",
      "O'lchash paytida harakatlanmang.",
      "Qo'l quruq va toza bo'lsin.",
    ],
  },
  blood: {
    about:
      "Qon tahlili — beshta ko'rsatkich: siydik kislotasi, umumiy xolesterin, triglitseridlar, HDL (yaxshi xolesterin) va LDL (yomon xolesterin). Ular yurak-qon tomir va almashinuv holatini baholashga yordam beradi.",
    how: "Soat optik datchik orqali beshala ko'rsatkichni bitta o'lchovda taxminiy baholaydi. Natija laboratoriya tahlilini almashtirmaydi.",
    tips: [
      "Natijani vaqt o'tishi bilan kuzating, bitta o'lchovga qarab xulosa qilmang.",
      "Xolesterin yoki LDL doimiy yuqori, HDL past bo'lsa, shifokorga murojaat qiling.",
      "Aniq tahlil uchun laboratoriyada och qoringa qon topshiring.",
    ],
  },
  sugar: {
    about:
      "Shakar (glyukoza) — qondagi qand miqdori. Och qoringa normal ko'rsatkich odatda 3.9–5.6 mmol/l.",
    how: "Soat terini teshmasdan, optik datchik orqali qand miqdorini taxminiy baholaydi. Natija glyukometr o'rnini bosmaydi.",
    tips: [
      "Eng ishonchli taqqoslash uchun och qoringa o'lchang.",
      "Diabet bo'lsa, davolash qarorlarini glyukometr natijasiga tayanib qiling.",
      "Ko'rsatkich doimiy 7 mmol/l dan yuqori bo'lsa, shifokorga murojaat qiling.",
    ],
  },
  hrv: {
    about:
      "HRV (yurak ritmi o'zgaruvchanligi) — yurak urishlari orasidagi vaqtning qanchalik o'zgarib turishi, millisekundda. Odatda yuqori HRV dam olgan, tiklangan holatni bildiradi. Me'yor yoshga va odamga qarab ancha farq qiladi.",
    how: "Soat optik datchik bilan yurak urishlarini sezadi va ular orasidagi vaqt farqlarini hisoblaydi. O'lchash taxminan bir daqiqa davom etadi.",
    tips: [
      "Tinch o'tirib, har kuni bir xil vaqtda (masalan ertalab) o'lchang.",
      "Bitta natijaga emas, kunlar bo'yicha o'zgarishga qarang.",
      "Kam uyqu, kasallik, spirtli ichimlik va stress HRV ni pasaytiradi.",
    ],
  },
  stress: {
    about:
      "Stress indeksi — soatning 0 dan 100 gacha bo'lgan bahosi: qanchalik yuqori bo'lsa, organizm shunchalik zo'riqqan. Bu soatning o'z shkalasi, tibbiy o'lchov emas.",
    how: "Soat yurak urishi va uning o'zgaruvchanligi asosida (optik datchik) stress darajasini baholaydi.",
    tips: [
      "O'lchashdan oldin bir necha daqiqa tinch o'tiring.",
      "Jismoniy yuklama, kofe va kasallik natijani oshirishi mumkin.",
      "Doimiy yuqori bo'lsa, dam olish va uyqu tartibiga e'tibor bering.",
    ],
  },
  bodyComp: {
    about:
      "Tana tarkibi — tanadagi yog', mushak, suv va suyak ulushi. Kartadagi asosiy qiymat — yog' ulushi (%). Natija taxminiy, tibbiy tashxis emas.",
    how: "Soat elektrodlar orqali tanadan juda kuchsiz tok o'tkazadi va qarshilikni o'lchaydi (bioimpedans). Buning uchun boshqa qo'l barmog'i soatning metall qismiga tegib turishi kerak. Hisob bo'y, vazn, yosh va jinsga tayanadi.",
    tips: [
      "Ovqat, ko'p suv ichish va mashqdan keyin darhol o'lchamang: natija o'zgaradi.",
      "Har safar bir xil vaqtda o'lchang.",
      "Yurak stimulyatori (pacemaker) yoki boshqa implant bo'lsa, o'lchamang va shifokor bilan maslahatlashing.",
    ],
  },
};

const RU: Record<MetricKey, MetricInfo> = {
  pulse: {
    about: "Пульс — сколько раз сердце сокращается за минуту. В покое у взрослых обычно 60–100 уд/мин.",
    how: "Часы улавливают кровоток под кожей с помощью света (оптический датчик). Во время измерения держите руку неподвижно.",
    tips: [
      "Перед измерением отдохните 5 минут.",
      "Носите часы плотно на запястье, но не пережимайте его.",
      "После кофе, стресса и физической нагрузки пульс может быть выше.",
    ],
  },
  pressurePump: {
    about:
      "Артериальное давление — сила, с которой кровь давит на стенки сосудов. Записывается двумя числами: верхнее (систолическое) и нижнее (диастолическое), например 120/80.",
    how: "Небольшой насос в часах сжимает запястье воздухом и измеряет давление манжетным методом. Это точнее оптического метода.",
    tips: [
      "Измеряйте сидя, опираясь на спинку и не скрещивая ноги.",
      "Рука должна быть на уровне сердца.",
      "Во время измерения не разговаривайте и не двигайтесь.",
    ],
  },
  oxygen: {
    about:
      "Кислород (SpO2) показывает, какая часть гемоглобина в крови насыщена кислородом. У здорового человека обычно 95–100 %.",
    how: "Часы измеряют цвет крови с помощью красного и инфракрасного света и рассчитывают уровень насыщения.",
    tips: [
      "Держите руку неподвижно, часы должны плотно прилегать к коже.",
      "Холодная рука или покрытые лаком ногти могут исказить результат.",
      "Если показатель постоянно ниже 92 %, обратитесь к врачу.",
    ],
  },
  temperature: {
    about: "Температура тела — уровень тепла организма. Нормальная температура обычно 36.1–37.2 °C.",
    how: "Часы измеряют температуру поверхности кожи. На результат могут влиять окружающий воздух и одежда.",
    tips: [
      "Не измеряйте в холодном или очень жарком помещении.",
      "После физической нагрузки подождите 15 минут.",
      "Если температура выше 38 °C, обратитесь к врачу.",
    ],
  },
  ecg: {
    about: "ЭКГ — запись электрической активности сердца. Помогает оценить сердечный ритм.",
    how: "Приложите палец к соответствующему датчику часов и посидите спокойно около 30 секунд.",
    tips: [
      "Положите руки на стол и расслабьтесь.",
      "Не двигайтесь во время измерения.",
      "Руки должны быть сухими и чистыми.",
    ],
  },
  blood: {
    about:
      "Анализ крови — пять показателей: мочевая кислота, общий холестерин, триглицериды, ЛПВП (HDL, «хороший» холестерин) и ЛПНП (LDL, «плохой» холестерин). Они помогают оценить состояние сердечно-сосудистой системы и обмена веществ.",
    how: "Часы с помощью оптического датчика примерно оценивают все пять показателей за одно измерение. Результат не заменяет лабораторный анализ.",
    tips: [
      "Следите за результатом в динамике, не делайте выводов по одному измерению.",
      "Если холестерин или LDL постоянно высокие, а HDL низкий, обратитесь к врачу.",
      "Для точного анализа сдайте кровь в лаборатории натощак.",
    ],
  },
  sugar: {
    about: "Сахар (глюкоза) — количество глюкозы в крови. Натощак норма обычно 3.9–5.6 ммоль/л.",
    how: "Часы примерно оценивают уровень глюкозы оптическим датчиком, без прокола кожи. Результат не заменяет глюкометр.",
    tips: [
      "Для наиболее надёжного сравнения измеряйте натощак.",
      "При диабете принимайте решения о лечении по показаниям глюкометра.",
      "Если показатель постоянно выше 7 ммоль/л, обратитесь к врачу.",
    ],
  },
  hrv: {
    about:
      "ВСР (HRV, вариабельность сердечного ритма) — насколько меняется время между ударами сердца, в миллисекундах. Обычно высокая ВСР говорит об отдыхе и восстановлении. Норма сильно зависит от возраста и человека.",
    how: "Часы улавливают удары сердца оптическим датчиком и рассчитывают разницу во времени между ними. Измерение длится около минуты.",
    tips: [
      "Измеряйте сидя спокойно, каждый день в одно и то же время (например, утром).",
      "Смотрите не на один результат, а на изменения по дням.",
      "Недосып, болезнь, алкоголь и стресс снижают ВСР.",
    ],
  },
  stress: {
    about:
      "Индекс стресса — оценка часов от 0 до 100: чем выше, тем сильнее напряжён организм. Это собственная шкала часов, а не медицинский показатель.",
    how: "Часы оценивают уровень стресса по пульсу и его вариабельности (оптический датчик).",
    tips: [
      "Перед измерением посидите спокойно несколько минут.",
      "Физическая нагрузка, кофе и болезнь могут повысить результат.",
      "Если показатель постоянно высокий, обратите внимание на отдых и режим сна.",
    ],
  },
  bodyComp: {
    about:
      "Состав тела — доля жира, мышц, воды и костей в организме. Основное значение на карточке — доля жира (%). Результат примерный, это не диагноз.",
    how: "Часы пропускают через тело очень слабый ток через электроды и измеряют сопротивление (биоимпеданс). Для этого палец другой руки должен касаться металлической части часов. Расчёт учитывает рост, вес, возраст и пол.",
    tips: [
      "Не измеряйте сразу после еды, обильного питья и тренировки: результат изменится.",
      "Измеряйте каждый раз в одно и то же время.",
      "Если у вас кардиостимулятор или другой имплант, не измеряйте и посоветуйтесь с врачом.",
    ],
  },
};

export const METRIC_INFO = localized(UZ, RU);
