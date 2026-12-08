import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, RouterStateSnapshot } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app';
import { User } from '../../models/masterdesk.models';
import { AuthService, localizedApiError } from '../../services/auth.service';
import { LanguageSwitcher } from '../../shared/language-switcher';
import { NotificationService } from '../../shared/notification.service';
import en from './en.json';
import { I18nService } from './i18n.service';
import { LANG_STORAGE_KEY } from './i18n.types';
import kk from './kk.json';
import { LocalizedTitleStrategy } from './localized-title.strategy';
import ru from './ru.json';
import { TranslatePipe } from './translate.pipe';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('I18nService & Phase 4.3A localization infrastructure', () => {
  let memoryStorage: Storage;

  function installStorage(): void {
    const doc = TestBed.inject(DOCUMENT);
    if (doc.defaultView) {
      Object.defineProperty(doc.defaultView, 'localStorage', {
        value: memoryStorage,
        configurable: true,
        writable: true,
      });
    }
  }

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    TestBed.resetTestingModule();
    installStorage();
  });

  afterEach(() => {
    memoryStorage.clear();
    vi.restoreAllMocks();
  });

  it('defaults to Russian (ru / ru-KZ) and synchronizes document.documentElement.lang', () => {
    const service = TestBed.inject(I18nService);
    const doc = TestBed.inject(DOCUMENT);

    expect(service.lang()).toBe('ru');
    expect(service.locale()).toBe('ru-KZ');
    expect(doc.documentElement.lang).toBe('ru');
    expect(service.t('routes.home')).toBe('Главная — MasterDesk');
  });

  it('switches reactively between Russian, Kazakh, and English and updates document.documentElement.lang', () => {
    const service = TestBed.inject(I18nService);
    const doc = TestBed.inject(DOCUMENT);

    service.setLang('kk');
    expect(service.lang()).toBe('kk');
    expect(service.locale()).toBe('kk-KZ');
    expect(doc.documentElement.lang).toBe('kk');
    expect(service.t('routes.home')).toBe('Басты бет — MasterDesk');

    service.setLang('en');
    expect(service.lang()).toBe('en');
    expect(service.locale()).toBe('en-US');
    expect(doc.documentElement.lang).toBe('en');
    expect(service.t('routes.home')).toBe('Home — MasterDesk');

    service.setLang('ru');
    expect(service.lang()).toBe('ru');
    expect(service.locale()).toBe('ru-KZ');
    expect(doc.documentElement.lang).toBe('ru');
  });

  it('persists selected language in localStorage under masterdesk-lang and restores it on init', () => {
    const first = TestBed.inject(I18nService);
    first.setLang('kk');
    expect(memoryStorage.getItem(LANG_STORAGE_KEY)).toBe('kk');

    TestBed.resetTestingModule();
    installStorage();
    const restored = TestBed.inject(I18nService);
    const doc = TestBed.inject(DOCUMENT);

    expect(restored.lang()).toBe('kk');
    expect(restored.locale()).toBe('kk-KZ');
    expect(doc.documentElement.lang).toBe('kk');
  });

  it('falls back to Russian when localStorage contains an invalid language value', () => {
    memoryStorage.setItem(LANG_STORAGE_KEY, 'de-invalid');

    const service = TestBed.inject(I18nService);
    const doc = TestBed.inject(DOCUMENT);

    expect(service.lang()).toBe('ru');
    expect(service.locale()).toBe('ru-KZ');
    expect(doc.documentElement.lang).toBe('ru');
  });

  it('interpolates parameterized translations and preserves missing placeholders safely', () => {
    const service = TestBed.inject(I18nService);

    expect(service.t('common.countOf', { shown: 4, total: 12 })).toBe('4 из 12');
    expect(service.t('common.welcome', { name: 'Амир' })).toBe('Добро пожаловать, Амир');

    service.setLang('kk');
    expect(service.t('common.countOf', { shown: 4, total: 12 })).toBe('12 ішінен 4');
    expect(service.t('common.welcome', { name: 'Амир' })).toBe('Қош келдіңіз, Амир');

    service.setLang('en');
    expect(service.t('common.countOf', { shown: 4, total: 12 })).toBe('4 of 12');
    expect(service.t('common.welcome', {})).toBe('Welcome, {{name}}');
  });

  it('returns the key itself as a safe fallback for missing or invalid translation keys', () => {
    const service = TestBed.inject(I18nService);

    expect(service.t('nonexistent.key.example')).toBe('nonexistent.key.example');
    expect(service.hasKey('nonexistent.key.example')).toBe(false);
    expect(service.hasKey('routes.home')).toBe(true);
  });

  it('preserves Kazakh Cyrillic characters accurately in translations and options', () => {
    const service = TestBed.inject(I18nService);
    service.setLang('kk');

    expect(service.t('lang.kk')).toBe('Қазақша');
    expect(service.t('routes.shop')).toBe('Дүкен — MasterDesk');
    expect(service.t('routes.requestsNew')).toBe('Өтінім жасау — MasterDesk');
    expect(service.t('routes.requestsMy')).toBe('Менің өтінімдерім — MasterDesk');
    expect(service.t('api.error.credentialsRequired')).toBe('Логин мен құпиясөз міндетті');
  });

  it('translates known backend API errors and passes unknown errors through unchanged', () => {
    const service = TestBed.inject(I18nService);
    service.setLang('en');

    expect(service.translateApiError('Неверный логин или пароль', 'api.error.invalidCredentials')).toBe(
      'Invalid username or password',
    );
    expect(service.translateApiError('Custom upstream gateway error', 'api.error.invalidCredentials')).toBe(
      'Custom upstream gateway error',
    );
    expect(service.translateApiError('', 'api.error.requestNotFound')).toBe('Request not found');
  });

  it('updates document title reactively via LocalizedTitleStrategy when route or language changes', () => {
    const strategy = TestBed.inject(LocalizedTitleStrategy);
    const title = TestBed.inject(Title);
    const service = TestBed.inject(I18nService);

    vi.spyOn(strategy, 'buildTitle').mockReturnValue('routes.shop');
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(title.getTitle()).toBe('Магазин — MasterDesk');

    service.setLang('en');
    TestBed.tick();
    expect(title.getTitle()).toBe('Shop — MasterDesk');

    service.setLang('kk');
    TestBed.tick();
    expect(title.getTitle()).toBe('Дүкен — MasterDesk');
  });

  it('renders Русский, Қазақша, English in LanguageSwitcher and switches language without reload', () => {
    const fixture = TestBed.createComponent(LanguageSwitcher);
    const service = TestBed.inject(I18nService);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.lang-trigger') as HTMLButtonElement;
    expect(trigger.textContent).toContain('RU');

    trigger.click();
    fixture.detectChanges();

    const options = Array.from(
      fixture.nativeElement.querySelectorAll('.lang-option-label') as NodeListOf<HTMLElement>,
    ).map((el) => el.textContent?.trim());
    expect(options).toEqual(['Русский', 'Қазақша', 'English']);

    const buttons = fixture.nativeElement.querySelectorAll('.lang-option') as NodeListOf<HTMLButtonElement>;
    buttons[1].click();
    fixture.detectChanges();

    expect(service.lang()).toBe('kk');
    expect(trigger.textContent).toContain('KK');
    expect(fixture.nativeElement.querySelector('.lang-menu')).toBeNull();
  });

  it('transforms keys via TranslatePipe reactively across language switches', () => {
    const service = TestBed.inject(I18nService);
    const pipe = TestBed.runInInjectionContext(() => new TranslatePipe());

    expect(pipe.transform('routes.login')).toBe('Вход — MasterDesk');
    service.setLang('en');
    expect(pipe.transform('routes.login')).toBe('Sign In — MasterDesk');
  });

  it('keeps ru.json, kk.json, and en.json key sets identical with no empty values', () => {
    const ruKeys = Object.keys(ru).sort();
    const kkKeys = Object.keys(kk).sort();
    const enKeys = Object.keys(en).sort();

    expect(kkKeys).toEqual(ruKeys);
    expect(enKeys).toEqual(ruKeys);

    for (const key of ruKeys) {
      expect((ru as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
      expect((kk as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
      expect((en as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
    }
  });

  it('localizes network errors (status 0) and preserves User/Master navigation across languages in App shell', () => {
    TestBed.resetTestingModule();
    const userSignal = signal<User | null>({ id: 'u1', username: 'client', role: 'User', firstName: 'Амир' });
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: userSignal,
            displayName: () => 'Амир',
            refreshProfile: vi.fn().mockResolvedValue(undefined),
            logout: vi.fn(),
          },
        },
      ],
    });
    installStorage();

    const i18n = TestBed.inject(I18nService);
    const notification = TestBed.inject(NotificationService);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Кабинет');
    expect(el.textContent).toContain('Пользователь');

    // Reactive toast via translation key
    notification.errorKey('api.error.network');
    fixture.detectChanges();
    expect(el.querySelector('.toast-message')?.textContent?.trim()).toBe(
      'Не удалось подключиться к серверу. Проверьте соединение.',
    );

    // Switch to EN: nav, role, and active toast update immediately
    i18n.setLang('en');
    fixture.detectChanges();
    expect(el.textContent).toContain('Dashboard');
    expect(el.textContent).toContain('Customer');
    expect(el.querySelector('.toast-message')?.textContent?.trim()).toBe(
      'Could not connect to the server. Please check your connection.',
    );

    // Switch role to Master and language to KK: Master nav items appear in Kazakh
    userSignal.set({ id: 'm1', username: 'master', role: 'Master', firstName: 'Ерлан' });
    i18n.setLang('kk');
    fixture.detectChanges();
    expect(el.textContent).toContain('Жаңа өтінімдер');
    expect(el.textContent).toContain('Менің жөндеулерім');
    expect(el.textContent).toContain('Шебер');

    // Network HttpErrorResponse status 0 translates properly
    const netErr = localizedApiError(new HttpErrorResponse({ status: 0 }), i18n, 'api.error.loadRequestsFailed');
    expect(netErr.message).toBe('Серверге қосылу мүмкін болмады. Байланысты тексеріңіз.');

    notification.clear();
  });
});
