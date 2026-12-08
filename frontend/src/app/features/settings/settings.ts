import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../shared/notification.service';

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsPage {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly notification = inject(NotificationService);
  private readonly fb = inject(FormBuilder);
  readonly saving = signal(false);

  readonly userInitials = computed(() => {
    const name = this.auth.displayName().trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/);
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2);
  });

  readonly form = this.fb.nonNullable.group({
    firstName: [this.auth.user()?.firstName ?? ''],
    lastName: [this.auth.user()?.lastName ?? ''],
    email: [this.auth.user()?.email ?? '', Validators.email],
    phone: [this.auth.user()?.phone ?? '', Validators.pattern(/^$|^\+?[\d\s()-]{10,20}$/)],
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user || this.form.dirty) return;
      this.form.patchValue({
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
        email: user.email ?? '',
        phone: user.phone ?? '',
      }, { emitEvent: false });
    });
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid || (this.form.controls.phone.value && this.form.controls.phone.value.replace(/\D/g, '').length < 10)) {
      this.form.markAllAsTouched();
      this.notification.error(this.i18n.t('settings.validationToast'));
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    try {
      await this.auth.updateProfile({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        email: value.email.trim(),
        phone: value.phone.trim(),
      });
      this.form.markAsPristine();
      this.notification.success(this.i18n.t('settings.saveSuccess'));
    } catch (error) {
      this.notification.error(error instanceof Error ? error.message : this.i18n.t('api.error.saveProfileFailed'));
    } finally {
      this.saving.set(false);
    }
  }
}
