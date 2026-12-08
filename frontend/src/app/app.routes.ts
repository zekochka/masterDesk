import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './services/auth.service';

const requireRole = (role: 'User' | 'Master'): CanActivateFn => (_route, state) => {
  const user = inject(AuthService).user();
  const router = inject(Router);
  if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  return user.role === role ? true : router.createUrlTree([user.role === 'Master' ? '/requests/available' : '/requests/my']);
};

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage), title: 'routes.home' },
  { path: 'dashboard', canActivate: [requireRole('User')], loadComponent: () => import('./features/client-dashboard/client-dashboard').then((m) => m.ClientDashboardPage), title: 'routes.dashboard' },
  { path: 'shop', loadComponent: () => import('./features/shop/shop').then((m) => m.ShopPage), title: 'routes.shop' },
  { path: 'requests/new', canActivate: [requireRole('User')], loadComponent: () => import('./features/orders/order-form').then((m) => m.OrderFormPage), title: 'routes.requestsNew' },
  { path: 'requests/my', canActivate: [requireRole('User')], loadComponent: () => import('./features/orders/orders').then((m) => m.OrdersPage), title: 'routes.requestsMy' },
  { path: 'requests/available', canActivate: [requireRole('Master')], loadComponent: () => import('./features/orders/orders').then((m) => m.OrdersPage), title: 'routes.requestsAvailable' },
  { path: 'requests/assigned', canActivate: [requireRole('Master')], loadComponent: () => import('./features/orders/orders').then((m) => m.OrdersPage), title: 'routes.requestsAssigned' },
  { path: 'settings', canActivate: [(_route, state) => inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })], loadComponent: () => import('./features/settings/settings').then((m) => m.SettingsPage), title: 'routes.settings' },
  { path: 'login', loadComponent: () => import('./features/auth/auth').then((m) => m.AuthPage), title: 'routes.login' },
  { path: 'register', loadComponent: () => import('./features/auth/auth').then((m) => m.AuthPage), title: 'routes.register' },
  { path: '**', redirectTo: '' },
];
