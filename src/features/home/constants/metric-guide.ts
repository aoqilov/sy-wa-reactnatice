import { localized } from "@/shared/i18n/uz-cyrillic";

import type { MetricKey } from "../api/get-metrics";

export type RangeTone = "success" | "warning" | "danger" | "info";

export type MetricGuide = {
  steps: string[]; // qanday o'lchash (matn ko'rsatmasi)
  standard: {
    name: string; // qaysi standart/mezon bo'yicha baholanadi
    ranges: { label: string; range: string; tone: RangeTone }[];
  };
};

// Hozircha namuna (mock) ma'lumot. Keyin shifokor tasdiqlagan haqiqiy ko'rsatmalar bilan almashtiriladi.
const UZ: Record<MetricKey, MetricGuide> = {
  pulse: {
    steps: [
      "Qulay o'tiring va 5 daqiqa dam oling.",
      "Soatni bilakka zich taqing (suyakdan bir barmoq yuqoriroq).",
      "Qo'lni stol ustiga, yurak balandligida qo'ying.",
      "\"Boshlash\" ni bosing va o'lchash tugaguncha qimirlamang.",
    ],
    standard: {
      name: "Dam olish holatidagi kattalar uchun umumiy mezon",
      ranges: [
        { label: "Past", range: "60 dan kam", tone: "info" },
        { label: "Normal", range: "60–100 zarb/daq", tone: "success" },
        { label: "Yuqori", range: "100 dan ko'p", tone: "warning" },
      ],
    },
  },
  pressurePump: {
    steps: [
      "Orqangizni suyab o'tiring, oyoqlarni kesishtirmang.",
      "Soatni bilakka taqing. Soatli qo'lni tirsakdan bukib, soatni ko'krak oldida yurak balandligida tuting: soat qo'l holatini ichidagi harakat datchigi bilan tekshiradi.",
      "\"Boshlash\" ni bosing, nasos bilakni havo bilan siqadi.",
      "Gaplashmang va qimirlamang, natija chiqquncha kuting.",
    ],
    standard: {
      name: "Qon bosimi bo'yicha umumiy tavsiyalar (mock)",
      ranges: [
        { label: "Normal", range: "120/80 dan kam", tone: "success" },
        { label: "Yuqori-normal", range: "120–139 / 80–89", tone: "warning" },
        { label: "Yuqori", range: "140/90 dan ko'p", tone: "danger" },
      ],
    },
  },
  oxygen: {
    steps: [
      "Qo'lingiz iliq va quruq bo'lsin, lak surtilgan tirnoqdan saqlaning.",
      "Soatni bilakka zich taqing.",
      "Qo'lni yurak balandligida tinch tuting.",
      "\"Boshlash\" ni bosing va o'lchash tugaguncha qimirlamang.",
    ],
    standard: {
      name: "SpO2 bo'yicha umumiy mezon (mock)",
      ranges: [
        { label: "Normal", range: "95–100 %", tone: "success" },
        { label: "Past", range: "90–94 %", tone: "warning" },
        { label: "Xavfli", range: "90 % dan kam", tone: "danger" },
      ],
    },
  },
  temperature: {
    steps: [
      "Juda sovuq yoki issiq xonada o'lchamang.",
      "Jismoniy yuklamadan keyin 15 daqiqa kuting.",
      "Soat teriga zich tegib tursin.",
      "\"Boshlash\" ni bosing va natijani kuting.",
    ],
    standard: {
      name: "Tana harorati bo'yicha umumiy mezon (mock)",
      ranges: [
        { label: "Past", range: "36.1 dan kam", tone: "info" },
        { label: "Normal", range: "36.1–37.2 °C", tone: "success" },
        { label: "Ko'tarilgan", range: "37.3–38.0 °C", tone: "warning" },
        { label: "Isitma", range: "38.0 dan yuqori", tone: "danger" },
      ],
    },
  },
  ecg: {
    steps: [
      "Stulda o'tiring, qo'llaringizni stolga qo'ying va bo'shashtiring.",
      "Qo'l quruq va toza bo'lsin.",
      "Soatni bilakka zich taqing. \"Boshlash\" ni bosib, soatli qo'lni ko'krak oldida gorizontal tuting va boshqa qo'lingizning bosh va ko'rsatkich barmog'i bilan soatning metall yonlarini (elektrodni) bosmasdan ushlang.",
      "Natija chiqquncha barmoqni ko'tarmang, qimirlamang va gaplashmang.",
    ],
    standard: {
      name: "Yurak ritmi bo'yicha umumiy tasnif (mock)",
      ranges: [
        { label: "Sinus ritm", range: "Normal", tone: "success" },
        { label: "Shubhali", range: "Ritm buzilishi belgilari", tone: "warning" },
        { label: "Aniqlanmadi", range: "Qayta o'lchang", tone: "info" },
      ],
    },
  },
  blood: {
    steps: [
      "Soatni bilakka zich taqing, qo'l harakatsiz bo'lsin.",
      "Qo'lni yurak balandligida tuting.",
      "\"Boshlash\" ni bosing va natijani kuting.",
      "Natijani vaqt bo'yicha kuzating, aniq tahlil uchun laboratoriyaga boring.",
    ],
    standard: {
      name: "Kattalar uchun umumiy me'yorlar",
      ranges: [
        { label: "Umumiy xolesterin", range: "5.2 mmol/l dan kam", tone: "success" },
        { label: "Triglitseridlar", range: "1.7 mmol/l dan kam", tone: "success" },
        { label: "HDL", range: "1.0 mmol/l dan ko'p", tone: "success" },
        { label: "LDL", range: "3.4 mmol/l dan kam", tone: "success" },
        { label: "Siydik kislotasi", range: "150–420 µmol/l", tone: "success" },
      ],
    },
  },
  sugar: {
    steps: [
      "Imkon bo'lsa, och qoringa o'lchang.",
      "Soatni bilakka zich taqing, qo'l harakatsiz bo'lsin.",
      "\"Boshlash\" ni bosing va natijani kuting.",
      "Diabet bo'lsa, qarorlarni glyukometr natijasiga tayanib qiling.",
    ],
    standard: {
      name: "Och qoringa glyukoza bo'yicha umumiy mezon (mock)",
      ranges: [
        { label: "Past", range: "3.9 mmol/l dan kam", tone: "warning" },
        { label: "Normal", range: "3.9–5.6 mmol/l", tone: "success" },
        { label: "Yuqori-normal", range: "5.7–6.9 mmol/l", tone: "warning" },
        { label: "Yuqori", range: "7.0 mmol/l dan ko'p", tone: "danger" },
      ],
    },
  },
  hrv: {
    steps: [
      "Qulay o'tiring va 5 daqiqa dam oling.",
      "Soatni bilakka zich taqing.",
      "Qo'lni stolga, yurak balandligida qo'ying.",
      "\"Boshlash\" ni bosing va taxminan bir daqiqa qimirlamang, gaplashmang.",
      "Soat HRV ni ilovadan boshlashga ruxsat bermasa, ilova aytadi: soat menyusidan «HRV» ni ochib o'lchang, natija ilovada o'zi paydo bo'ladi.",
    ],
    standard: {
      name: "Umumiy yo'naltiruvchi qiymatlar (yoshga bog'liq)",
      ranges: [
        { label: "Past", range: "20 ms dan kam", tone: "warning" },
        { label: "Odatiy", range: "20–100 ms", tone: "success" },
        { label: "Yuqori", range: "100 ms dan ko'p", tone: "info" },
      ],
    },
  },
  stress: {
    steps: [
      "Tinch joyda o'tiring va bir necha daqiqa dam oling.",
      "Soatni bilakka zich taqing.",
      "Qo'lni stolga qo'ying, qimirlamang.",
      "\"Boshlash\" ni bosing va natijani kuting.",
    ],
    standard: {
      name: "Soatning stress shkalasi (0–100)",
      ranges: [
        { label: "Bo'shashgan", range: "0–25", tone: "success" },
        { label: "Normal", range: "26–50", tone: "success" },
        { label: "O'rtacha", range: "51–75", tone: "warning" },
        { label: "Yuqori", range: "76–100", tone: "danger" },
      ],
    },
  },
  bodyComp: {
    steps: [
      "Ovqat va mashqdan keyin kamida 2 soat kuting.",
      "Soatni bilakka zich taqing, qo'l quruq va toza bo'lsin.",
      "\"Boshlash\" ni bosib, boshqa qo'l barmog'ini soatning metall qismiga (elektrodga) tegizing.",
      "Natija chiqquncha barmoqni ko'tarmang va qimirlamang.",
    ],
    standard: {
      name: "Yog' ulushi, umumiy yo'naltiruvchi (taxminiy)",
      ranges: [
        { label: "Erkaklar", range: "~10–20 %", tone: "success" },
        { label: "Ayollar", range: "~18–28 %", tone: "success" },
      ],
    },
  },
};

const RU: Record<MetricKey, MetricGuide> = {
  pulse: {
    steps: [
      "Сядьте удобно и отдохните 5 минут.",
      "Плотно наденьте часы на запястье (на палец выше косточки).",
      "Положите руку на стол на уровне сердца.",
      "Нажмите «Начать» и не двигайтесь до конца измерения.",
    ],
    standard: {
      name: "Общий критерий для взрослых в состоянии покоя",
      ranges: [
        { label: "Низкий", range: "меньше 60", tone: "info" },
        { label: "Норма", range: "60–100 уд/мин", tone: "success" },
        { label: "Высокий", range: "больше 100", tone: "warning" },
      ],
    },
  },
  pressurePump: {
    steps: [
      "Сядьте, опираясь на спинку, не скрещивайте ноги.",
      "Наденьте часы на запястье. Согните руку с часами в локте и держите часы у груди на уровне сердца: часы проверяют положение руки встроенным датчиком движения.",
      "Нажмите «Начать», насос сожмёт запястье воздухом.",
      "Не разговаривайте и не двигайтесь, дождитесь результата.",
    ],
    standard: {
      name: "Общие рекомендации по артериальному давлению (mock)",
      ranges: [
        { label: "Норма", range: "меньше 120/80", tone: "success" },
        { label: "Высокое нормальное", range: "120–139 / 80–89", tone: "warning" },
        { label: "Высокое", range: "больше 140/90", tone: "danger" },
      ],
    },
  },
  oxygen: {
    steps: [
      "Рука должна быть тёплой и сухой, избегайте лака на ногтях.",
      "Плотно наденьте часы на запястье.",
      "Держите руку неподвижно на уровне сердца.",
      "Нажмите «Начать» и не двигайтесь до конца измерения.",
    ],
    standard: {
      name: "Общий критерий SpO2 (mock)",
      ranges: [
        { label: "Норма", range: "95–100 %", tone: "success" },
        { label: "Низкий", range: "90–94 %", tone: "warning" },
        { label: "Опасно", range: "меньше 90 %", tone: "danger" },
      ],
    },
  },
  temperature: {
    steps: [
      "Не измеряйте в очень холодном или жарком помещении.",
      "После физической нагрузки подождите 15 минут.",
      "Часы должны плотно прилегать к коже.",
      "Нажмите «Начать» и дождитесь результата.",
    ],
    standard: {
      name: "Общий критерий температуры тела (mock)",
      ranges: [
        { label: "Низкая", range: "меньше 36.1", tone: "info" },
        { label: "Норма", range: "36.1–37.2 °C", tone: "success" },
        { label: "Повышенная", range: "37.3–38.0 °C", tone: "warning" },
        { label: "Жар", range: "выше 38.0", tone: "danger" },
      ],
    },
  },
  ecg: {
    steps: [
      "Сядьте на стул, положите руки на стол и расслабьтесь.",
      "Руки должны быть сухими и чистыми.",
      "Плотно наденьте часы. Нажмите «Начать», держите руку с часами горизонтально перед грудью и возьмите часы большим и указательным пальцами другой руки за металлические бока (электрод), не надавливая.",
      "Не убирайте палец, не двигайтесь и не разговаривайте до появления результата.",
    ],
    standard: {
      name: "Общая классификация сердечного ритма (mock)",
      ranges: [
        { label: "Синусовый ритм", range: "Норма", tone: "success" },
        { label: "Сомнительно", range: "Признаки нарушения ритма", tone: "warning" },
        { label: "Не определено", range: "Повторите измерение", tone: "info" },
      ],
    },
  },
  blood: {
    steps: [
      "Плотно наденьте часы, рука должна быть неподвижна.",
      "Держите руку на уровне сердца.",
      "Нажмите «Начать» и дождитесь результата.",
      "Следите за результатом в динамике, для точного анализа обратитесь в лабораторию.",
    ],
    standard: {
      name: "Общие нормы для взрослых",
      ranges: [
        { label: "Общий холестерин", range: "меньше 5.2 ммоль/л", tone: "success" },
        { label: "Триглицериды", range: "меньше 1.7 ммоль/л", tone: "success" },
        { label: "HDL", range: "больше 1.0 ммоль/л", tone: "success" },
        { label: "LDL", range: "меньше 3.4 ммоль/л", tone: "success" },
        { label: "Мочевая кислота", range: "150–420 мкмоль/л", tone: "success" },
      ],
    },
  },
  sugar: {
    steps: [
      "По возможности измеряйте натощак.",
      "Плотно наденьте часы, рука должна быть неподвижна.",
      "Нажмите «Начать» и дождитесь результата.",
      "При диабете принимайте решения по показаниям глюкометра.",
    ],
    standard: {
      name: "Общий критерий глюкозы натощак (mock)",
      ranges: [
        { label: "Низкий", range: "меньше 3.9 ммоль/л", tone: "warning" },
        { label: "Норма", range: "3.9–5.6 ммоль/л", tone: "success" },
        { label: "Высокий нормальный", range: "5.7–6.9 ммоль/л", tone: "warning" },
        { label: "Высокий", range: "больше 7.0 ммоль/л", tone: "danger" },
      ],
    },
  },
  hrv: {
    steps: [
      "Сядьте удобно и отдохните 5 минут.",
      "Плотно наденьте часы на запястье.",
      "Положите руку на стол на уровне сердца.",
      "Нажмите «Начать» и около минуты не двигайтесь и не разговаривайте.",
      "Если часы не дают запустить ВСР из приложения, приложение сообщит: откройте «HRV» в меню часов и измерьте, результат сам появится в приложении.",
    ],
    standard: {
      name: "Общие ориентировочные значения (зависят от возраста)",
      ranges: [
        { label: "Низкая", range: "меньше 20 мс", tone: "warning" },
        { label: "Обычная", range: "20–100 мс", tone: "success" },
        { label: "Высокая", range: "больше 100 мс", tone: "info" },
      ],
    },
  },
  stress: {
    steps: [
      "Сядьте в спокойном месте и отдохните несколько минут.",
      "Плотно наденьте часы на запястье.",
      "Положите руку на стол, не двигайтесь.",
      "Нажмите «Начать» и дождитесь результата.",
    ],
    standard: {
      name: "Шкала стресса часов (0–100)",
      ranges: [
        { label: "Расслаблен", range: "0–25", tone: "success" },
        { label: "Норма", range: "26–50", tone: "success" },
        { label: "Средний", range: "51–75", tone: "warning" },
        { label: "Высокий", range: "76–100", tone: "danger" },
      ],
    },
  },
  bodyComp: {
    steps: [
      "После еды и тренировки подождите не меньше 2 часов.",
      "Плотно наденьте часы, рука должна быть сухой и чистой.",
      "Нажмите «Начать» и коснитесь пальцем другой руки металлической части часов (электрода).",
      "Не убирайте палец и не двигайтесь до появления результата.",
    ],
    standard: {
      name: "Доля жира, общий ориентир (примерно)",
      ranges: [
        { label: "Мужчины", range: "~10–20 %", tone: "success" },
        { label: "Женщины", range: "~18–28 %", tone: "success" },
      ],
    },
  },
};

// `tone` — rang nomi, matn emas: kirillga o'girilmaydi.
export const METRIC_GUIDE = localized(UZ, RU, ["tone"]);
