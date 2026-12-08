import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationKey } from '../../core/i18n/i18n.types';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

export interface ServiceBookItem {
  id: string;
  titleKey: TranslationKey;
  summaryKey: TranslationKey;
  descriptionKey: TranslationKey;
  metaKey: TranslationKey;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './dashboard.html',
})
export class DashboardPage {
  readonly activeServiceId = signal<string | null>(null);

  readonly services: ServiceBookItem[] = [
    {
      id: 'diagnostics',
      titleKey: 'home.service.diagnostics.title',
      summaryKey: 'home.service.diagnostics.summary',
      descriptionKey: 'home.service.diagnostics.description',
      metaKey: 'home.service.diagnostics.meta',
    },
    {
      id: 'laptop-pc',
      titleKey: 'home.service.laptopPc.title',
      summaryKey: 'home.service.laptopPc.summary',
      descriptionKey: 'home.service.laptopPc.description',
      metaKey: 'home.service.laptopPc.meta',
    },
    {
      id: 'smartphones',
      titleKey: 'home.service.smartphones.title',
      summaryKey: 'home.service.smartphones.summary',
      descriptionKey: 'home.service.smartphones.description',
      metaKey: 'home.service.smartphones.meta',
    },
    {
      id: 'components',
      titleKey: 'home.service.components.title',
      summaryKey: 'home.service.components.summary',
      descriptionKey: 'home.service.components.description',
      metaKey: 'home.service.components.meta',
    },
    {
      id: 'software',
      titleKey: 'home.service.software.title',
      summaryKey: 'home.service.software.summary',
      descriptionKey: 'home.service.software.description',
      metaKey: 'home.service.software.meta',
    },
    {
      id: 'upgrade',
      titleKey: 'home.service.upgrade.title',
      summaryKey: 'home.service.upgrade.summary',
      descriptionKey: 'home.service.upgrade.description',
      metaKey: 'home.service.upgrade.meta',
    },
  ];

  readonly leftServices = this.services.slice(0, 3);
  readonly rightServices = this.services.slice(3, 6);

  readonly stepKeys: TranslationKey[] = [
    'home.step1',
    'home.step2',
    'home.step3',
    'home.step4',
  ];

  toggleService(id: string): void {
    this.activeServiceId.update((current) => (current === id ? null : id));
  }

  isExpanded(id: string): boolean {
    return this.activeServiceId() === id;
  }
}
