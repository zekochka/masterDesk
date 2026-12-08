import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthService, localizedApiError } from '../../services/auth.service';
import { AuthPage } from './auth';

describe('AuthPage localization & flow', () => {
  const login = vi.fn().mockResolvedValue(undefined);
  const register = vi.fn().mockResolvedValue(undefined);
  const user = vi.fn().mockReturnValue({ id: 'u1', username: 'client', role: 'User' });

  function createFixture(mode: 'login' | 'register'): ComponentFixture<AuthPage> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [AuthPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              routeConfig: { path: mode },
              queryParamMap: { get: () => null },
            },
          },
        },
        {
          provide: AuthService,
          useValue: { login, register, user },
        },
      ],
    });
    const fixture = TestBed.createComponent(AuthPage);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('switches login headings, labels, and password toggle aria-labels reactively across RU, KK, and EN', () => {
    const fixture = createFixture('login');
    const i18n = TestBed.inject(I18nService);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Вход в MasterDesk');
    expect(el.querySelector('.password-toggle-btn')?.getAttribute('aria-label')).toBe('Показать пароль');

    i18n.setLang('kk');
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('MasterDesk жүйесіне кіру');
    expect(el.querySelector('.password-toggle-btn')?.getAttribute('aria-label')).toBe('Құпиясөзді көрсету');

    i18n.setLang('en');
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Sign in to MasterDesk');
    expect(el.querySelector('.password-toggle-btn')?.getAttribute('aria-label')).toBe('Show password');
  });

  it('re-translates password mismatch error reactively on registration when language changes', async () => {
    const fixture = createFixture('register');
    const i18n = TestBed.inject(I18nService);
    const page = fixture.componentInstance;

    page.form.setValue({
      username: 'newuser',
      password: 'password123',
      confirmPassword: 'different123',
    });

    await page.submit();
    fixture.detectChanges();

    expect(page.error()).toBe('Пароли не совпадают');
    expect(register).not.toHaveBeenCalled();

    i18n.setLang('kk');
    expect(page.error()).toBe('Құпиясөздер сәйкес келмейді');

    i18n.setLang('en');
    expect(page.error()).toBe('Passwords do not match');
  });

  it('re-translates known backend API errors and preserves unknown backend errors verbatim', async () => {
    const fixture = createFixture('login');
    const i18n = TestBed.inject(I18nService);
    const page = fixture.componentInstance;

    login.mockRejectedValueOnce(
      localizedApiError(
        new HttpErrorResponse({ status: 401, error: { error: 'Неверный логин или пароль' } }),
        i18n,
        'api.error.loginFailed',
      ),
    );

    page.form.setValue({ username: 'client', password: 'wrong', confirmPassword: '' });
    await page.submit();

    expect(page.error()).toBe('Неверный логин или пароль');
    i18n.setLang('en');
    expect(page.error()).toBe('Invalid username or password');
    i18n.setLang('kk');
    expect(page.error()).toBe('Логин немесе құпиясөз қате');

    login.mockRejectedValueOnce(
      localizedApiError(
        new HttpErrorResponse({ status: 503, error: { error: 'Maintenance window until 22:00' } }),
        i18n,
        'api.error.loginFailed',
      ),
    );
    await page.submit();
    expect(page.error()).toBe('Maintenance window until 22:00');
  });

  it('navigates to client dashboard on successful login without altering auth payloads', async () => {
    const fixture = createFixture('login');
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const page = fixture.componentInstance;

    page.form.setValue({ username: 'client', password: 'secret', confirmPassword: '' });
    await page.submit();

    expect(login).toHaveBeenCalledWith('client', 'secret');
    expect(navSpy).toHaveBeenCalledWith('/dashboard');
  });
});
