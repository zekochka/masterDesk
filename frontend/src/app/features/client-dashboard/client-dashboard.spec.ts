import { DOCUMENT } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RepairRequest, User } from '../../models/masterdesk.models';
import { AuthService } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { ClientDashboardPage } from './client-dashboard';

function makeRequest(id: string, status: RepairRequest['status'], createdAt: string): RepairRequest {
  return {
    id,
    requestNumber: `MD-2026-${id}`,
    clientId: 'client-1',
    masterId: status === 'new' ? null : 'master-1',
    deviceType: 'Ноутбук',
    brandModel: `ThinkPad ${id}`,
    description: 'Не включается',
    contactPhone: '+7 700 000 00 00',
    comment: null,
    createdAt,
    acceptedAt: status === 'new' ? null : createdAt,
    completedAt: status === 'completed' ? createdAt : null,
    status,
  };
}

describe('ClientDashboardPage', () => {
  const requestsSignal = signal<RepairRequest[]>([]);
  const userSignal = signal<User | null>({ id: 'client-1', username: 'client', role: 'User', firstName: 'Амир' });
  const loadMine = vi.fn().mockResolvedValue(undefined);
  const notifyError = vi.fn();

  let now = 1_700_000_000_000;

  function createFixture(): ComponentFixture<ClientDashboardPage> {
    const fixture = TestBed.createComponent(ClientDashboardPage);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    now = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    requestsSignal.set([]);
    loadMine.mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [ClientDashboardPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { user: userSignal, displayName: () => 'Амир' },
        },
        {
          provide: RepairRequestService,
          useValue: { requests: requestsSignal, loadMine },
        },
        {
          provide: NotificationService,
          useValue: { error: notifyError, success: vi.fn() },
        },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives total, active, completed counts and recent requests from loaded data', async () => {
    requestsSignal.set([
      makeRequest('5', 'new', '2026-12-05T10:00:00Z'),
      makeRequest('4', 'accepted', '2026-12-04T10:00:00Z'),
      makeRequest('3', 'completed', '2026-12-03T10:00:00Z'),
      makeRequest('2', 'completed', '2026-12-02T10:00:00Z'),
      makeRequest('1', 'new', '2026-12-01T10:00:00Z'),
    ]);

    const fixture = createFixture();
    await fixture.whenStable();
    const component = fixture.componentInstance;

    expect(loadMine).toHaveBeenCalledWith(false);
    expect(component.totalCount()).toBe(5);
    expect(component.newCount()).toBe(2);
    expect(component.acceptedCount()).toBe(1);
    expect(component.activeCount()).toBe(3);
    expect(component.completedCount()).toBe(2);
    expect(component.recentRequests()).toHaveLength(4);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('handles empty request state cleanly', async () => {
    const fixture = createFixture();
    await fixture.whenStable();
    const component = fixture.componentInstance;

    expect(component.totalCount()).toBe(0);
    expect(component.activeCount()).toBe(0);
    expect(component.completedCount()).toBe(0);
    expect(component.recentRequests()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('captures error message and stops loading when initial loadMine fails', async () => {
    loadMine.mockRejectedValueOnce(new Error('Сервер недоступен'));

    const fixture = createFixture();
    await fixture.whenStable();
    const component = fixture.componentInstance;

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('Сервер недоступен');
  });

  it('refreshes on tab resume with cooldown deduplication and preserves metrics on background error', async () => {
    requestsSignal.set([makeRequest('1', 'accepted', '2026-12-05T10:00:00Z')]);
    const fixture = createFixture();
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const doc = TestBed.inject(DOCUMENT);

    expect(loadMine).toHaveBeenCalledTimes(1);

    // Trigger visibilitychange + focus back-to-back: only 1 background refresh should fire
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.defaultView?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    expect(loadMine).toHaveBeenCalledTimes(2);
    expect(loadMine).toHaveBeenLastCalledWith(true);

    // Advance past 2500ms cooldown and simulate background refresh failure
    now += 3000;
    loadMine.mockRejectedValueOnce(new Error('Сеть недоступна'));
    doc.defaultView?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    expect(loadMine).toHaveBeenCalledTimes(3);
    expect(component.totalCount()).toBe(1);
    expect(component.activeCount()).toBe(1);
    expect(component.error()).toBe('');
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('Сеть недоступна');

    // Cleanup removes listeners
    fixture.destroy();
    now += 3000;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(loadMine).toHaveBeenCalledTimes(3);
  });
});
