import { Component, computed, ElementRef, HostListener, inject, signal } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';
import { AppLang } from '../core/i18n/i18n.types';

@Component({
  selector: 'app-language-switcher',
  template: `
    <div class="lang-switcher">
      <button
        type="button"
        class="lang-trigger"
        [attr.aria-label]="i18n.t('lang.label')"
        [attr.aria-expanded]="open()"
        aria-haspopup="menu"
        (click)="toggle()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <path d="M2 12h20"/>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
        </svg>
        <span class="lang-trigger-code">{{ activeShortLabel() }}</span>
        <svg class="lang-trigger-chevron" [class.rotated]="open()" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      @if (open()) {
        <div class="lang-menu" role="menu" [attr.aria-label]="i18n.t('lang.label')">
          @for (option of i18n.options; track option.code) {
            <button
              type="button"
              class="lang-option"
              role="menuitemradio"
              [class.selected]="i18n.lang() === option.code"
              [attr.aria-checked]="i18n.lang() === option.code"
              (click)="select(option.code)">
              <span class="lang-option-label">{{ option.nativeLabel }}</span>
              <span class="lang-option-code">{{ option.shortLabel }}</span>
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class LanguageSwitcher {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly i18n = inject(I18nService);
  readonly open = signal(false);

  readonly activeShortLabel = computed(() => {
    const code = this.i18n.lang();
    return this.i18n.options.find((opt) => opt.code === code)?.shortLabel ?? 'RU';
  });

  toggle(): void {
    this.open.update((value) => !value);
  }

  select(lang: AppLang): void {
    this.i18n.setLang(lang);
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.host.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!this.open()) return;
    event.stopPropagation();
    this.open.set(false);
  }
}
