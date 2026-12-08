import ru from './ru.json';

export type AppLang = 'ru' | 'kk' | 'en';

export type LocaleMap = Record<AppLang, string>;

export type TranslationKey = keyof typeof ru;

export type TranslationDictionary = Record<TranslationKey, string>;

export type TranslationParams = Record<string, string | number>;

export interface LanguageOption {
  code: AppLang;
  shortLabel: string;
  nativeLabel: string;
}

export const DEFAULT_LANG: AppLang = 'ru';

export const LANG_STORAGE_KEY = 'masterdesk-lang';

export const SUPPORTED_LANGS: readonly AppLang[] = ['ru', 'kk', 'en'] as const;

export const APP_LOCALES: LocaleMap = {
  ru: 'ru-KZ',
  kk: 'kk-KZ',
  en: 'en-US',
};

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'ru', shortLabel: 'RU', nativeLabel: 'Русский' },
  { code: 'kk', shortLabel: 'KK', nativeLabel: 'Қазақша' },
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English' },
] as const;

export function isAppLang(value: unknown): value is AppLang {
  return value === 'ru' || value === 'kk' || value === 'en';
}
