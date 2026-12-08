import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { LocalizedTitleStrategy } from './core/i18n/localized-title.strategy';
import { LocalStorageDataSource } from './core/local-storage-data-source';
import { MasterDeskDataSource } from './services/data-source';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: TitleStrategy, useClass: LocalizedTitleStrategy },
    { provide: MasterDeskDataSource, useClass: LocalStorageDataSource },
  ]
};
