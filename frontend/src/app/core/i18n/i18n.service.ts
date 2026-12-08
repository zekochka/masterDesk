import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { ProductCategory, RepairRequestStatus, UserRole } from '../../models/masterdesk.models';
import en from './en.json';
import kk from './kk.json';
import ru from './ru.json';
import {
  APP_LOCALES,
  AppLang,
  DEFAULT_LANG,
  isAppLang,
  LANG_STORAGE_KEY,
  LANGUAGE_OPTIONS,
  TranslationDictionary,
  TranslationKey,
  TranslationParams,
} from './i18n.types';

const DICTIONARIES: Record<AppLang, TranslationDictionary> = {
  ru,
  kk,
  en,
};

const DEVICE_TYPE_KEYS: Record<string, TranslationKey> = {
  Ноутбук: 'deviceType.laptop',
  Компьютер: 'deviceType.computer',
  Смартфон: 'deviceType.smartphone',
  Монитор: 'deviceType.monitor',
  Другое: 'deviceType.other',
};

const PRODUCT_CATEGORY_KEYS: Record<ProductCategory, TranslationKey> = {
  Ноутбуки: 'shop.category.laptops',
  Компьютеры: 'shop.category.computers',
  Мониторы: 'shop.category.monitors',
  Смартфоны: 'shop.category.smartphones',
  Комплектующие: 'shop.category.components',
  Периферия: 'shop.category.peripherals',
};

const KNOWN_API_ERRORS: Record<string, TranslationKey> = {
  'Логин и пароль обязательны': 'api.error.credentialsRequired',
  'Пароли не совпадают': 'api.error.passwordsMismatch',
  'Этот логин уже занят': 'api.error.loginTaken',
  'Неверный логин или пароль': 'api.error.invalidCredentials',
  'Пользователь не найден': 'api.error.userNotFound',
  'Заполните обязательные поля заявки': 'api.error.requiredRequestFields',
  'Заявка не найдена': 'api.error.requestNotFound',
  'Заявка уже принята': 'api.error.requestAlreadyAccepted',
  'Заявка назначена другому мастеру': 'api.error.requestAssignedOther',
  'Заявку нельзя завершить в текущем статусе': 'api.error.requestInvalidStatus',
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly currentLang = signal<AppLang>(this.readInitialLang());

  readonly lang = this.currentLang.asReadonly();
  readonly locale = computed(() => APP_LOCALES[this.currentLang()]);
  readonly options = LANGUAGE_OPTIONS;

  constructor() {
    this.syncDocumentLang(this.currentLang());
    effect(() => {
      this.syncDocumentLang(this.currentLang());
    });
  }

  setLang(lang: AppLang): void {
    const next = isAppLang(lang) ? lang : DEFAULT_LANG;
    this.currentLang.set(next);
    this.syncDocumentLang(next);
    this.writeStoredLang(next);
  }

  t(key: TranslationKey | string, params?: TranslationParams): string {
    const active = DICTIONARIES[this.currentLang()] as Record<string, string | undefined>;
    const fallback = DICTIONARIES[DEFAULT_LANG] as Record<string, string | undefined>;
    const raw = active[key] || fallback[key] || key;
    return this.interpolate(raw, params);
  }

  hasKey(key: string): key is TranslationKey {
    return Object.prototype.hasOwnProperty.call(DICTIONARIES[DEFAULT_LANG], key);
  }

  roleLabel(role: UserRole): string {
    return this.t(`roles.${role}` as TranslationKey);
  }

  statusLabel(status: RepairRequestStatus): string {
    return this.t(`status.${status}` as TranslationKey);
  }

  deviceTypeLabel(deviceType: string): string {
    const key = DEVICE_TYPE_KEYS[deviceType];
    return key ? this.t(key) : deviceType;
  }

  productCategoryLabel(category: ProductCategory): string {
    return this.t(PRODUCT_CATEGORY_KEYS[category]);
  }

  translateApiError(rawMessage: string | undefined | null, fallbackKey: TranslationKey): string {
    const trimmed = rawMessage?.trim();
    if (!trimmed) return this.t(fallbackKey);
    const mapped = KNOWN_API_ERRORS[trimmed];
    return mapped ? this.t(mapped) : trimmed;
  }

  formatMoney(value: number): string {
    return `${new Intl.NumberFormat(this.locale()).format(value)} ₸`;
  }

  formatDate(value: string | Date): string {
    return new Intl.DateTimeFormat(this.locale(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(value instanceof Date ? value : new Date(value));
  }

  formatDateTime(value: string | Date): string {
    return new Intl.DateTimeFormat(this.locale(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(value instanceof Date ? value : new Date(value));
  }

  compare(a: string, b: string): number {
    return a.localeCompare(b, this.locale());
  }

  private interpolate(template: string, params?: TranslationParams): string {
    if (!params) return template;
    return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, token: string) =>
      Object.prototype.hasOwnProperty.call(params, token) ? String(params[token]) : match,
    );
  }

  private syncDocumentLang(lang: AppLang): void {
    if (this.document?.documentElement) {
      this.document.documentElement.lang = lang;
    }
  }

  private readInitialLang(): AppLang {
    try {
      const saved = this.document?.defaultView?.localStorage?.getItem(LANG_STORAGE_KEY);
      return isAppLang(saved) ? saved : DEFAULT_LANG;
    } catch {
      return DEFAULT_LANG;
    }
  }

  private writeStoredLang(lang: AppLang): void {
    try {
      this.document?.defaultView?.localStorage?.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  }
}
