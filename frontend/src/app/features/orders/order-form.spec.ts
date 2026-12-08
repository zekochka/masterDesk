import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthService } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { OrderFormPage } from './order-form';

describe('OrderFormPage', () => {
  const create = vi.fn().mockResolvedValue({ id: 'request-1' });
  const success = vi.fn();
  const error = vi.fn();
  let page: OrderFormPage;
  let router: Router;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [OrderFormPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: () => ({ id: 'user-1' }) } },
        { provide: RepairRequestService, useValue: { create } },
        { provide: NotificationService, useValue: { success, error } },
      ],
    });
    page = TestBed.createComponent(OrderFormPage).componentInstance;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  it('rejects a short phone number without creating a request', () => {
    page.form.setValue({
      deviceType: 'Ноутбук', brandModel: 'ThinkPad', problem: 'Не включается',
      phone: '123 456 789', comment: '',
    });

    page.submit();

    expect(page.form.controls.phone.hasError('pattern')).toBe(true);
    expect(create).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('Проверьте обязательные поля заявки');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('sends trimmed fields without a client id and navigates after the API succeeds', async () => {
    page.form.setValue({
      deviceType: 'Ноутбук', brandModel: ' ThinkPad ', problem: ' Не включается ',
      phone: '+7 700 000 00 00 ', comment: ' После 18:00 ',
    });

    await page.submit();

    expect(create).toHaveBeenCalledWith({
      deviceType: 'Ноутбук', brandModel: 'ThinkPad',
      description: 'Не включается', contactPhone: '+7 700 000 00 00', comment: 'После 18:00',
    });
    expect(success).toHaveBeenCalledWith('Заявка отправлена');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/requests/my');
  });

  it('displays localized device labels in EN/KK while keeping canonical deviceType values in API payload', async () => {
    const i18n = TestBed.inject(I18nService);
    const fixture = TestBed.createComponent(OrderFormPage);
    fixture.detectChanges();

    i18n.setLang('en');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Laptop');
    expect(el.textContent).toContain('Desktop PC');

    fixture.componentInstance.selectDeviceType('Компьютер');
    fixture.componentInstance.form.patchValue({
      brandModel: 'HP ProDesk',
      problem: 'No video output',
      phone: '+7 700 123 45 67',
      comment: '',
    });

    await fixture.componentInstance.submit();

    expect(create).toHaveBeenCalledWith({
      deviceType: 'Компьютер',
      brandModel: 'HP ProDesk',
      description: 'No video output',
      contactPhone: '+7 700 123 45 67',
      comment: '',
    });
    expect(success).toHaveBeenCalledWith('Request submitted');

    i18n.setLang('ru');
  });
});
