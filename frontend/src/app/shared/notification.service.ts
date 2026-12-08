import { computed, Injectable, OnDestroy, signal } from '@angular/core';
import { TranslationKey, TranslationParams } from '../core/i18n/i18n.types';

export type NotificationVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  variant: NotificationVariant;
  key?: TranslationKey;
  params?: TranslationParams;
}

interface ToastTimerState {
  timeoutId?: ReturnType<typeof setTimeout>;
  remainingMs: number;
  startedAt: number;
  paused: boolean;
}

const DEFAULT_DURATION_MS = 4500;
const MAX_TOASTS = 3;

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private nextId = 1;
  private readonly timers = new Map<number, ToastTimerState>();

  readonly toasts = signal<ToastItem[]>([]);
  readonly message = computed(() => {
    const list = this.toasts();
    return list.length ? list[list.length - 1].message : '';
  });
  readonly isError = computed(() => {
    const list = this.toasts();
    return list.length ? list[list.length - 1].variant === 'error' : false;
  });

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  successKey(key: TranslationKey, params?: TranslationParams): void {
    this.show(key, 'success', key, params);
  }

  errorKey(key: TranslationKey, params?: TranslationParams): void {
    this.show(key, 'error', key, params);
  }

  warningKey(key: TranslationKey, params?: TranslationParams): void {
    this.show(key, 'warning', key, params);
  }

  infoKey(key: TranslationKey, params?: TranslationParams): void {
    this.show(key, 'info', key, params);
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.toasts.update((list) => list.filter((item) => item.id !== id));
  }

  dismissLatest(): void {
    const list = this.toasts();
    if (list.length === 0) return;
    this.dismiss(list[list.length - 1].id);
  }

  pause(id: number): void {
    const state = this.timers.get(id);
    if (!state || state.paused) return;
    if (state.timeoutId !== undefined) {
      clearTimeout(state.timeoutId);
      state.timeoutId = undefined;
    }
    const elapsed = Date.now() - state.startedAt;
    state.remainingMs = Math.max(0, state.remainingMs - elapsed);
    state.paused = true;
  }

  resume(id: number): void {
    const state = this.timers.get(id);
    if (!state || !state.paused) return;
    state.paused = false;
    state.startedAt = Date.now();
    if (state.remainingMs <= 0) {
      this.dismiss(id);
      return;
    }
    state.timeoutId = setTimeout(() => this.dismiss(id), state.remainingMs);
  }

  clear(): void {
    for (const id of Array.from(this.timers.keys())) {
      this.clearTimer(id);
    }
    this.toasts.set([]);
  }

  ngOnDestroy(): void {
    this.clear();
  }

  private show(
    message: string,
    variant: NotificationVariant,
    key?: TranslationKey,
    params?: TranslationParams,
  ): void {
    const current = this.toasts();
    if (current.some((item) => item.variant === variant && item.message === message && item.key === key)) {
      return;
    }

    const id = this.nextId++;
    const nextList = [...current, { id, message, variant, key, params }];
    while (nextList.length > MAX_TOASTS) {
      const evicted = nextList.shift();
      if (evicted) this.clearTimer(evicted.id);
    }

    this.toasts.set(nextList);
    const timeoutId = setTimeout(() => this.dismiss(id), DEFAULT_DURATION_MS);
    this.timers.set(id, {
      timeoutId,
      remainingMs: DEFAULT_DURATION_MS,
      startedAt: Date.now(),
      paused: false,
    });
  }

  private clearTimer(id: number): void {
    const state = this.timers.get(id);
    if (state?.timeoutId !== undefined) {
      clearTimeout(state.timeoutId);
    }
    this.timers.delete(id);
  }
}
