import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';

function requiredNonWhitespace(control: AbstractControl<string>): ValidationErrors | null {
  return (control.value ?? '').trim().length > 0 ? null : { required: true };
}

export interface DeviceTypeOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './order-form.html',
})
export class OrderFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly requests = inject(RepairRequestService);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  readonly deviceTypes = ['Ноутбук', 'Компьютер', 'Смартфон', 'Монитор', 'Другое'];
  readonly deviceOptions: DeviceTypeOption[] = [
    { value: 'Ноутбук', label: 'Ноутбук' },
    { value: 'Компьютер', label: 'Компьютер' },
    { value: 'Смартфон', label: 'Смартфон' },
    { value: 'Монитор', label: 'Монитор' },
    { value: 'Другое', label: 'Другое' },
  ];

  readonly saving = signal(false);
  readonly submitError = signal('');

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
    this.submitError.set('');
    const value = this.form.getRawValue();
    if (!value.brandModel.trim()) this.form.controls.brandModel.setErrors({ required: true });
    if (!value.problem.trim()) this.form.controls.problem.setErrors({ required: true });
    if (value.phone.replace(/\D/g, '').length < 10) this.form.controls.phone.setErrors({ pattern: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Проверьте обязательные поля заявки');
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
      this.notification.success('Заявка отправлена');
      await this.router.navigateByUrl('/requests/my');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось отправить заявку';
      this.submitError.set(message);
      this.notification.error(message);
    } finally {
      this.saving.set(false);
    }
  }
}
