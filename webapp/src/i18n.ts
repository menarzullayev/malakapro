type Dict = Record<string, Record<string, string>>;

const dict: Dict = {
  uz: {
    loading: "Yuklanmoqda...",
    login_ok: "Tizimga kirdingiz",
    open_in_tg: "Bu ilova faqat Telegram orqali ochiladi",
    premium: "Premium",
    free: "Bepul",
  },
  ru: {
    loading: "Загрузка...",
    login_ok: "Вы вошли в систему",
    open_in_tg: "Откройте приложение через Telegram",
    premium: "Премиум",
    free: "Бесплатно",
  },
  en: {
    loading: "Loading...",
    login_ok: "Logged in",
    open_in_tg: "Open this app via Telegram",
    premium: "Premium",
    free: "Free",
  },
};

export function t(lang: string, key: string): string {
  return dict[lang]?.[key] ?? dict.uz[key] ?? key;
}
