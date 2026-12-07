import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RepairRequest, User } from '../../models/masterdesk.models';
import { AuthService } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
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

  beforeEach(() => {
    vi.clearAllMocks();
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
      ],
    });
  });

  it('derives total, active, completed counts and recent requests from loaded data', async () => {
    requestsSignal.set([
      makeRequest('5', 'new', '2026-12-05T10:00:00Z'),
      makeRequest('4', 'accepted', '2026-12-04T10:00:00Z'),
      makeRequest('3', 'completed', '2026-12-03T10:00:00Z'),
      makeRequest('2', 'completed', '2026-12-02T10:00:00Z'),
      makeRequest('1', 'new', '2026-12-01T10:00:00Z'),
    ]);

    const component = TestBed.createComponent(ClientDashboardPage).componentInstance;
    await component.reload();

    expect(loadMine).toHaveBeenCalled();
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
    const component = TestBed.createComponent(ClientDashboardPage).componentInstance;
    await component.reload();

    expect(component.totalCount()).toBe(0);
    expect(component.activeCount()).toBe(0);
    expect(component.completedCount()).toBe(0);
    expect(component.recentRequests()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('captures error message and stops loading when loadMine fails', async () => {
    loadMine.mockRejectedValueOnce(new Error('Сервер недоступен'));

    const component = TestBed.createComponent(ClientDashboardPage).componentInstance;
    await component.reload();

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('Сервер недоступен');
  });
});
