import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private readonly currentTitleKey = signal<string | null>(null);

  constructor() {
    super();
    effect(() => {
      this.i18n.lang();
      const key = this.currentTitleKey();
      if (key) {
        this.title.setTitle(this.i18n.t(key));
      }
    });
  }

  override updateTitle(routerState: RouterStateSnapshot): void {
    const titleKey = this.buildTitle(routerState);
    if (!titleKey) return;
    this.currentTitleKey.set(titleKey);
    this.title.setTitle(this.i18n.t(titleKey));
  }
}
