export const languages = Object.freeze({
  de: 'Deutsch', ru: 'Русский', fr: 'Français', en: 'English',
  ar: 'العربية', fa: 'فارسی', vi: 'Tiếng Việt', pl: 'Polski', pt: 'Português',
});
export const localeCodes = Object.freeze(Object.keys(languages));
export const direction = code => code === 'ar' || code === 'fa' ? 'rtl' : 'ltr';
export const isLanguage = code => Object.hasOwn(languages, code);
