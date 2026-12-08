import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { I18nService } from './core/i18n/i18n.service';
import { TranslationKey } from './core/i18n/i18n.types';
import { TranslatePipe } from './core/i18n/translate.pipe';
import { AuthService } from './services/auth.service';
import { LanguageSwitcher } from './shared/language-switcher';
import { NotificationService } from './shared/notification.service';

export type SectionKey = 'home' | 'dashboard' | 'shop' | 'requests' | 'settings' | 'login' | 'register';

const SECTION_TITLE_KEYS: Record<SectionKey, TranslationKey> = {
  home: 'nav.home',
  dashboard: 'nav.dashboard',
  shop: 'nav.shop',
  requests: 'nav.requests',
  settings: 'nav.settings',
  login: 'nav.login',
  register: 'nav.register',
};

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LanguageSwitcher, TranslatePipe],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  readonly notification = inject(NotificationService);
  readonly menuOpen = signal(false);
  readonly menuAnimate = signal(false);
  readonly requestsOpen = signal(this.router.url.startsWith('/requests'));
  readonly path = signal(this.router.url);
  readonly initials = computed(() => {
    const name = this.auth.displayName().trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/);
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2);
  });
  readonly section = computed<SectionKey>(() => {
    const path = this.path();
    if (path.startsWith('/dashboard')) return 'dashboard';
    if (path.startsWith('/shop')) return 'shop';
    if (path.startsWith('/requests')) return 'requests';
    if (path.startsWith('/settings')) return 'settings';
    if (path.startsWith('/login')) return 'login';
    if (path.startsWith('/register')) return 'register';
    return 'home';
  });
  readonly sectionTitleKey = computed<TranslationKey>(() => SECTION_TITLE_KEYS[this.section()]);

  constructor() {
    void this.auth.refreshProfile();
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe((event) => {
      this.path.set(event.urlAfterRedirects);
      if (event.urlAfterRedirects.startsWith('/requests')) this.requestsOpen.set(true);
      this.menuOpen.set(false);
    });
  }

  openMenu(): void {
    this.menuAnimate.set(true);
    this.menuOpen.set(true);
  }

  closeMenu(): void {
    if (this.menuOpen()) this.menuAnimate.set(true);
    this.menuOpen.set(false);
  }

  onSidebarTransitionEnd(): void {
    if (!this.menuOpen()) this.menuAnimate.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.notification.toasts().length > 0) {
      this.notification.dismissLatest();
    }
  }

  onToastFocusOut(event: FocusEvent, id: number): void {
    const container = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (!container || !next || !container.contains(next)) {
      this.notification.resume(id);
    }
  }

  logout(): void {
    this.auth.logout();
    this.closeMenu();
    void this.router.navigateByUrl('/');
  }
}
