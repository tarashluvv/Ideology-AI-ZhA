export type Lang = "en" | "ru" | "kk";

export const LANGUAGES: { id: Lang; label: string; native: string }[] = [
  { id: "en", label: "English", native: "English" },
  { id: "ru", label: "Russian", native: "Русский" },
  { id: "kk", label: "Kazakh", native: "Қазақша" },
];

type Dict = Record<string, string>;

const en: Dict = {
  "app.name": "ZhanaAI",
  "app.subtitle": "AI workspace",
  "chat.title": "What is the problem today?",
  "chat.subtitle":
    "Chat with frontier models, ground answers in your own documents, and train a local adapter that writes in your style.",
  "chat.placeholder": "Message ZhanaAI...",
  "chat.send": "Send",
  "chat.stop": "Stop",
  "chat.thinking": "Thinking…",
  "chat.new": "New chat",
  "chat.recents": "Recents",
  "chat.emptyKb": "Knowledge base empty — upload docs to enable citations",
  "chat.kbDocs": "{count} documents in your knowledge base",
  "nav.chat": "Chat",
  "nav.knowledge": "Knowledge",
  "nav.training": "Training",
  "nav.settings": "Settings",
  "sidebar.expand": "Expand menu",
  "sidebar.collapse": "Collapse menu",
  "sidebar.newChat": "New chat",
  "sidebar.connected": "OpenRouter connected",
  "sidebar.notConfigured": "Not configured",
  "sidebar.live": "Live model inference",
  "sidebar.setKey": "Set key in .env.local",
  "sidebar.noConversations": "Your conversations will appear here.",
  "settings.title": "Settings",
  "settings.description": "Tune defaults and manage the local knowledge and training data.",
  "settings.save": "Save changes",
  "settings.saved": "Saved",
  "settings.discard": "Discard",
  "settings.language": "Language",
  "settings.languageDesc": "Choose the interface language.",
  "suggest.summarize": "Summarize a document",
  "suggest.summarizePrompt": "Summarize the key points of this document and list the decisions I need to make.",
  "suggest.build": "Build a component",
  "suggest.buildPrompt": "Build a polished React component for a pricing table with three tiers and a monthly/yearly toggle.",
  "suggest.analyze": "Analyze data",
  "suggest.analyzePrompt": "Help me analyze a dataset. Ask me for the columns first, then propose an analysis plan.",
  "suggest.brainstorm": "Brainstorm ideas",
  "suggest.brainstormPrompt": "Give me ten unusual product ideas for an AI workspace, each with a one-line rationale.",
  "quick.explain": "Explain a concept simply",
  "quick.debug": "Debug this error",
  "quick.email": "Write a launch email",
  "quick.plan": "Plan my week",
  "common.cancel": "Cancel",
  "common.delete": "Delete",
  "common.rename": "Rename",
  "common.save": "Save",
};

const ru: Dict = {
  "app.name": "ZhanaAI",
  "app.subtitle": "ИИ-рабочее пространство",
  "chat.title": "Какая сегодня проблема?",
  "chat.subtitle":
    "Общайтесь с передовыми моделями, опирайтесь на свои документы и обучайте локальный адаптер своему стилю.",
  "chat.placeholder": "Напишите ZhanaAI...",
  "chat.send": "Отправить",
  "chat.stop": "Стоп",
  "chat.thinking": "Думаю…",
  "chat.new": "Новый чат",
  "chat.recents": "Недавние",
  "chat.emptyKb": "База знаний пуста — загрузите документы, чтобы включить цитирование",
  "chat.kbDocs": "Документов в базе знаний: {count}",
  "nav.chat": "Чат",
  "nav.knowledge": "База знаний",
  "nav.training": "Обучение",
  "nav.settings": "Настройки",
  "sidebar.expand": "Развернуть меню",
  "sidebar.collapse": "Свернуть меню",
  "sidebar.newChat": "Новый чат",
  "sidebar.connected": "OpenRouter подключён",
  "sidebar.notConfigured": "Не настроено",
  "sidebar.live": "Живой вывод модели",
  "sidebar.setKey": "Укажите ключ в .env.local",
  "sidebar.noConversations": "Здесь появятся ваши диалоги.",
  "settings.title": "Настройки",
  "settings.description": "Настройте параметры по умолчанию и управляйте локальными данными.",
  "settings.save": "Сохранить изменения",
  "settings.saved": "Сохранено",
  "settings.discard": "Отменить",
  "settings.language": "Язык",
  "settings.languageDesc": "Выберите язык интерфейса.",
  "suggest.summarize": "Суммировать документ",
  "suggest.summarizePrompt": "Кратко изложи ключевые пункты этого документа и перечисли решения, которые мне нужно принять.",
  "suggest.build": "Создать компонент",
  "suggest.buildPrompt": "Создай аккуратный React-компонент таблицы тарифов с тремя планами и переключателем месяц/год.",
  "suggest.analyze": "Проанализировать данные",
  "suggest.analyzePrompt": "Помоги проанализировать набор данных. Сначала спроси меня о столбцах, затем предложи план анализа.",
  "suggest.brainstorm": "Придумать идеи",
  "suggest.brainstormPrompt": "Дай десять необычных идей продукта для ИИ-рабочего пространства, каждую с кратким обоснованием.",
  "quick.explain": "Объясни просто",
  "quick.debug": "Найди ошибку",
  "quick.email": "Напиши письмо о запуске",
  "quick.plan": "Спланируй неделю",
  "common.cancel": "Отмена",
  "common.delete": "Удалить",
  "common.rename": "Переименовать",
  "common.save": "Сохранить",
};

const kk: Dict = {
  "app.name": "ZhanaAI",
  "app.subtitle": "ЖИ жұмыс кеңістігі",
  "chat.title": "Бүгін қандай мәселе бар?",
  "chat.subtitle":
    "Алдыңғы қатарлы модельдермен сөйлесіңіз, жауаптарды өз құжаттарыңызға негіздеңіз және өз стиліңізге үйретілген жергілікті адаптерді қолданыңыз.",
  "chat.placeholder": "ZhanaAI-ға жазыңыз...",
  "chat.send": "Жіберу",
  "chat.stop": "Тоқтату",
  "chat.thinking": "Ойлануда…",
  "chat.new": "Жаңа чат",
  "chat.recents": "Соңғылар",
  "chat.emptyKb": "Білім қоры бос — дәйексөздерді қосу үшін құжат жүктеңіз",
  "chat.kbDocs": "Білім қорында {count} құжат бар",
  "nav.chat": "Чат",
  "nav.knowledge": "Білім қоры",
  "nav.training": "Оқыту",
  "nav.settings": "Баптаулар",
  "sidebar.expand": "Мәзірді ашу",
  "sidebar.collapse": "Мәзірді жию",
  "sidebar.newChat": "Жаңа чат",
  "sidebar.connected": "OpenRouter қосылған",
  "sidebar.notConfigured": "Бапталмаған",
  "sidebar.live": "Нақты модель жұмысы",
  "sidebar.setKey": ".env.local ішінде кілт орнатыңыз",
  "sidebar.noConversations": "Әңгімелеріңіз осында пайда болады.",
  "settings.title": "Баптаулар",
  "settings.description": "Әдепкі параметрлерді реттеңіз және жергілікті деректерді басқарыңыз.",
  "settings.save": "Өзгерістерді сақтау",
  "settings.saved": "Сақталды",
  "settings.discard": "Болдырмау",
  "settings.language": "Тіл",
  "settings.languageDesc": "Интерфейс тілін таңдаңыз.",
  "suggest.summarize": "Құжатты қысқаша мазмұндау",
  "suggest.summarizePrompt": "Осы құжаттың негізгі тұстарын қысқаша айтып бер және қандай шешім қабылдау керегін тізіп шық.",
  "suggest.build": "Компонент жасау",
  "suggest.buildPrompt": "Үш тарифі және айлық/жылдық ауыстырғышы бар әдемі React баға кестесі компонентін жаса.",
  "suggest.analyze": "Деректерді талдау",
  "suggest.analyzePrompt": "Деректер жиынын талдауға көмектес. Алдымен бағандар туралы сұра, содан кейін талдау жоспарын ұсын.",
  "suggest.brainstorm": "Идеялар ұсыну",
  "suggest.brainstormPrompt": "ЖИ жұмыс кеңістігіне арналған он ерекше өнім идеясын, әрқайсысына қысқа негіздемемен ұсын.",
  "quick.explain": "Қарапайым түсіндір",
  "quick.debug": "Қатені тап",
  "quick.email": "Іске қосу хатын жаз",
  "quick.plan": "Аптаны жоспарла",
  "common.cancel": "Бас тарту",
  "common.delete": "Жою",
  "common.rename": "Атын өзгерту",
  "common.save": "Сақтау",
};

const DICTS: Record<Lang, Dict> = { en, ru, kk };

export function t(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const dict = DICTS[lang] ?? en;
  let value = dict[key] ?? en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.replaceAll(`{${k}}`, String(v));
    }
  }
  return value;
}

export function normalizeLang(v: unknown): Lang {
  return v === "ru" || v === "kk" || v === "en" ? v : "en";
}
