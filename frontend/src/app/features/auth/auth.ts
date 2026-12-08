import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/i18n.types';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService, LocalizedApiError } from '../../services/auth.service';

interface AuthErrorState {
  key?: TranslationKey;
  raw?: string;
  fallbackKey?: TranslationKey;
}

@Component({
  selector: 'app-auth',
  imports: [ReactiveFormsModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './auth.html',
  styleUrl: './auth.scss',
})
export class AuthPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly errorState = signal<AuthErrorState | null>(null);

  readonly registration = this.route.snapshot.routeConfig?.path === 'register';
  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
  readonly error = computed(() => {
    const state = this.errorState();
    if (!state) return '';
    if (state.key) return this.i18n.t(state.key);
    const fallback: TranslationKey = state.fallbackKey ?? (this.registration ? 'api.error.registerFailed' : 'api.error.loginFailed');
    return this.i18n.translateApiError(state.raw, fallback);
  });
  readonly saving = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(this.registration ? 8 : 1)]],
    confirmPassword: [''],
  });

  async submit(): Promise<void> {
    if (this.saving()) return;
    this.errorState.set(null);
    const value = this.form.getRawValue();
    if (!value.username.trim()) this.form.controls.username.setErrors({ required: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.registration && value.password !== value.confirmPassword) {
      this.form.controls.confirmPassword.setErrors({ mismatch: true });
      this.errorState.set({ key: 'auth.passwordsMismatch' });
      return;
    }
    this.saving.set(true);
    try {
      if (this.registration) await this.auth.register(value.username, value.password, value.confirmPassword);
      else await this.auth.login(value.username, value.password);
      const fallback = this.auth.user()?.role === 'Master' ? '/requests/available' : '/dashboard';
      const destination = this.returnUrl?.startsWith('/') && !this.returnUrl.startsWith('//') ? this.returnUrl : fallback;
      await this.router.navigateByUrl(destination);
    } catch (error) {
      if (error instanceof LocalizedApiError) {
        if (error.isNetworkError) {
          this.errorState.set({ key: 'api.error.network' });
        } else {
          this.errorState.set({ raw: error.rawMessage, fallbackKey: error.fallbackKey });
        }
      } else if (error instanceof Error) {
        this.errorState.set({ raw: error.message });
      } else {
        this.errorState.set({ key: this.registration ? 'api.error.registerFailed' : 'api.error.loginFailed' });
      }
    } finally {
      this.saving.set(false);
    }
  }
}
