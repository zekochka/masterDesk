import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/i18n.types';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService, LocalizedApiError } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';

function requiredNonWhitespace(control: AbstractControl<string>): ValidationErrors | null {
  return (control.value ?? '').trim().length > 0 ? null : { required: true };
}

export interface DeviceTypeOption {
  value: string;
  labelKey: TranslationKey;
}

interface SubmitErrorState {
  key?: TranslationKey;
  raw?: string;
}

@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './order-form.html',
})
export class OrderFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly requests = inject(RepairRequestService);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  readonly i18n = inject(I18nService);
  private readonly submitErrorState = signal<SubmitErrorState | null>(null);

  // Canonical backend deviceType values (never translated in API payloads)
  readonly deviceTypes = ['Ноутбук', 'Компьютер', 'Смартфон', 'Монитор', 'Другое'];
  readonly deviceOptions: DeviceTypeOption[] = [
    { value: 'Ноутбук', labelKey: 'deviceType.laptop' },
    { value: 'Компьютер', labelKey: 'deviceType.computer' },
    { value: 'Смартфон', labelKey: 'deviceType.smartphone' },
    { value: 'Монитор', labelKey: 'deviceType.monitor' },
    { value: 'Другое', labelKey: 'deviceType.other' },
  ];

  readonly saving = signal(false);
  readonly submitError = computed(() => {
    const state = this.submitErrorState();
    if (!state) return '';
    if (state.key) return this.i18n.t(state.key);
    return this.i18n.translateApiError(state.raw, 'api.error.createRequestFailed');
  });

  readonly form = this.fb.nonNullable.group({
    deviceType: ['', Validators.required],
    brandModel: ['', [requiredNonWhitespace, Validators.maxLength(200)]],
    problem: ['', requiredNonWhitespace],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s()-]{10,20}$/)]],
    comment: [''],
  });

  readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly completedRequiredCount = computed(() => {
    const val = this.formValue();
    let count = 0;
    if ((val.deviceType ?? '').trim()) count += 1;
    if ((val.brandModel ?? '').trim()) count += 1;
    if ((val.problem ?? '').trim()) count += 1;
    const phone = (val.phone ?? '').trim();
    if (phone && /^\+?[\d\s()-]{10,20}$/.test(phone) && phone.replace(/\D/g, '').length >= 10) count += 1;
    return count;
  });

  readonly isReadyToSubmit = computed(() => this.completedRequiredCount() === 4 && this.form.valid);

  selectDeviceType(value: string): void {
    this.form.controls.deviceType.setValue(value);
    this.form.controls.deviceType.markAsTouched();
    this.form.controls.deviceType.markAsDirty();
  }

  async submit(): Promise<void> {
    if (this.saving()) return;
    this.submitErrorState.set(null);
    const value = this.form.getRawValue();
    if (!value.brandModel.trim()) this.form.controls.brandModel.setErrors({ required: true });
    if (!value.problem.trim()) this.form.controls.problem.setErrors({ required: true });
    if (value.phone.replace(/\D/g, '').length < 10) this.form.controls.phone.setErrors({ pattern: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error(this.i18n.t('requestForm.validationToast'));
      return;
    }
    if (!this.auth.user()) return;
    this.saving.set(true);
    try {
      await this.requests.create({
        deviceType: value.deviceType,
        brandModel: value.brandModel.trim(),
        description: value.problem.trim(),
        contactPhone: value.phone.trim(),
        comment: value.comment.trim(),
      });
      this.notification.success(this.i18n.t('requestForm.submitSuccess'));
      await this.router.navigateByUrl('/requests/my');
    } catch (error) {
      if (error instanceof LocalizedApiError) {
        this.submitErrorState.set(error.isNetworkError ? { key: 'api.error.network' } : { raw: error.rawMessage });
        this.notification.error(error.message);
      } else if (error instanceof Error) {
        this.submitErrorState.set({ raw: error.message });
        this.notification.error(error.message);
      } else {
        this.submitErrorState.set({ key: 'api.error.createRequestFailed' });
        this.notification.error(this.i18n.t('api.error.createRequestFailed'));
      }
    } finally {
      this.saving.set(false);
    }
  }
}
