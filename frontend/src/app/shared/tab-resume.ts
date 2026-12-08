import { DestroyRef } from '@angular/core';

export function registerTabResumeRefresh(
  doc: Document,
  destroyRef: DestroyRef,
  onResume: () => void,
  minIntervalMs = 2500,
): void {
  let lastTriggeredAt = -Infinity;

  const handleResume = (): void => {
    if (doc.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastTriggeredAt < minIntervalMs) return;
    lastTriggeredAt = now;
    onResume();
  };

  const win = doc.defaultView;
  doc.addEventListener('visibilitychange', handleResume);
  win?.addEventListener('focus', handleResume);

  destroyRef.onDestroy(() => {
    doc.removeEventListener('visibilitychange', handleResume);
    win?.removeEventListener('focus', handleResume);
  });
}
