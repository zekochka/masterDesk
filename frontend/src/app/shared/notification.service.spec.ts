import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T10:00:00Z'));
    service = new NotificationService();
  });

  afterEach(() => {
    service.ngOnDestroy();
    vi.useRealTimers();
  });

  it('supports all four variants and backwards-compatible message/isError signals', () => {
    service.success('Успех');
    expect(service.toasts().at(-1)).toMatchObject({ message: 'Успех', variant: 'success' });
    expect(service.message()).toBe('Успех');
    expect(service.isError()).toBe(false);

    service.info('Информация');
    expect(service.toasts().at(-1)).toMatchObject({ message: 'Информация', variant: 'info' });

    service.warning('Предупреждение');
    expect(service.toasts().at(-1)).toMatchObject({ message: 'Предупреждение', variant: 'warning' });

    service.clear();
    service.error('Ошибка');
    expect(service.toasts().at(-1)).toMatchObject({ message: 'Ошибка', variant: 'error' });
    expect(service.message()).toBe('Ошибка');
    expect(service.isError()).toBe(true);
  });

  it('auto-dismisses after 4500ms and cleans up on manual dismiss and clear', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');

    service.success('Первое');
    service.info('Второе');
    const firstId = service.toasts()[0].id;

    service.dismiss(firstId);
    expect(clearSpy).toHaveBeenCalled();
    expect(service.toasts().map((t) => t.message)).toEqual(['Второе']);

    vi.advanceTimersByTime(4499);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);

    service.warning('Третье');
    service.error('Четвёртое');
    service.clear();
    expect(service.toasts()).toHaveLength(0);
    expect(service.message()).toBe('');
  });

  it('deduplicates identical active (variant, message) without resetting timer, but allows different variants', () => {
    service.error('Повтор');
    vi.advanceTimersByTime(3000);

    // Duplicate error should be ignored and NOT reset the remaining 1500ms
    service.error('Повтор');
    expect(service.toasts()).toHaveLength(1);

    // Same text with different variant is allowed to coexist
    service.info('Повтор');
    expect(service.toasts()).toHaveLength(2);

    vi.advanceTimersByTime(1500);
    // Original error should have dismissed at 4500ms total; info remains for another 3000ms
    expect(service.toasts().map((t) => t.variant)).toEqual(['info']);

    vi.advanceTimersByTime(3000);
    expect(service.toasts()).toHaveLength(0);
  });

  it('caps stack at 3 toasts and evicts the oldest with timer cleanup', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');

    service.info('1');
    service.info('2');
    service.info('3');
    service.info('4');

    expect(service.toasts().map((t) => t.message)).toEqual(['2', '3', '4']);
    expect(clearSpy).toHaveBeenCalledTimes(1);

    service.dismissLatest();
    expect(service.toasts().map((t) => t.message)).toEqual(['2', '3']);
  });

  it('pauses and resumes using the remaining duration rather than a fresh 4500ms', () => {
    service.success('Проверка паузы');
    const id = service.toasts()[0].id;

    vi.advanceTimersByTime(3000);
    service.pause(id);

    // Advancing while paused must not dismiss
    vi.advanceTimersByTime(10_000);
    expect(service.toasts()).toHaveLength(1);

    // Resuming should dismiss after the remaining 1500ms
    service.resume(id);
    vi.advanceTimersByTime(1499);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);
  });
});
