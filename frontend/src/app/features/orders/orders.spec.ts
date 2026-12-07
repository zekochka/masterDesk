import { DOCUMENT } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RepairRequest } from '../../models/masterdesk.models';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { OrdersPage } from './orders';

function makeOrder(
  id: string,
  status: RepairRequest['status'],
  deviceType: string,
  brandModel: string,
  createdAt: string,
): RepairRequest {
  return {
    id,
    requestNumber: `MD-2026-${id}`,
    clientId: 'client-1',
    masterId: status === 'new' ? null : 'master-1',
    deviceType,
    brandModel,
    description: `Проблема ${id}`,
    contactPhone: '+7 700 111 22 33',
    comment: null,
    createdAt,
    acceptedAt: status === 'new' ? null : createdAt,
    completedAt: status === 'completed' ? createdAt : null,
    status,
  };
}

describe('OrdersPage', () => {
  const requestsSignal = signal<RepairRequest[]>([]);
  const loadMine = vi.fn().mockResolvedValue(undefined);
  const loadAvailable = vi.fn().mockResolvedValue(undefined);
  const loadAssigned = vi.fn().mockResolvedValue(undefined);
  const accept = vi.fn().mockResolvedValue(undefined);
  const complete = vi.fn().mockResolvedValue(undefined);
  const success = vi.fn();
  const error = vi.fn();

  let now = 1_700_000_000_000;

  function createFixture(routePath: 'requests/my' | 'requests/available' | 'requests/assigned'): ComponentFixture<OrdersPage> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [OrdersPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { routeConfig: { path: routePath } } } },
        {
          provide: RepairRequestService,
          useValue: { requests: requestsSignal, loadMine, loadAvailable, loadAssigned, accept, complete },
        },
        { provide: NotificationService, useValue: { success, error } },
      ],
    });
    const fixture = TestBed.createComponent(OrdersPage);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    now = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    requestsSignal.set([]);
    loadMine.mockResolvedValue(undefined);
    loadAvailable.mockResolvedValue(undefined);
    loadAssigned.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('filters, searches, sorts, and toggles details in client mode (requests/my)', async () => {
    requestsSignal.set([
      makeOrder('1', 'new', 'Ноутбук', 'ThinkPad T14', '2026-12-01T10:00:00Z'),
      makeOrder('2', 'accepted', 'Смартфон', 'iPhone 13', '2026-12-02T10:00:00Z'),
      makeOrder('3', 'completed', 'Монитор', 'Dell P2422H', '2026-12-03T10:00:00Z'),
    ]);

    const fixture = createFixture('requests/my');
    await fixture.whenStable();
    const page = fixture.componentInstance;

    expect(page.mode).toBe('mine');
    expect(loadMine).toHaveBeenCalledWith(false);
    expect(loadAvailable).not.toHaveBeenCalled();
    expect(page.filteredItems().map((r) => r.id)).toEqual(['3', '2', '1']);

    page.statusFilter.set('accepted');
    expect(page.filteredItems().map((r) => r.id)).toEqual(['2']);

    page.statusFilter.set('all');
    page.searchQuery.set('ThinkPad');
    expect(page.filteredItems().map((r) => r.id)).toEqual(['1']);

    page.resetFilters();
    page.sortOrder.set('oldest');
    expect(page.filteredItems().map((r) => r.id)).toEqual(['1', '2', '3']);

    page.toggleDetails('2');
    expect(page.expandedId()).toBe('2');
    page.toggleDetails('2');
    expect(page.expandedId()).toBeNull();
  });

  it('defaults to FIFO oldest-first and filters by device type in master available mode', async () => {
    requestsSignal.set([
      makeOrder('2', 'new', 'Смартфон', 'Galaxy A55', '2026-12-02T10:00:00Z'),
      makeOrder('1', 'new', 'Ноутбук', 'Vivobook 15', '2026-12-01T10:00:00Z'),
    ]);

    const fixture = createFixture('requests/available');
    await fixture.whenStable();
    const page = fixture.componentInstance;

    expect(page.mode).toBe('available');
    expect(loadAvailable).toHaveBeenCalledWith(false);
    expect(loadMine).not.toHaveBeenCalled();
    expect(page.masterFilteredItems().map((r) => r.id)).toEqual(['1', '2']);

    page.masterDeviceFilter.set('Смартфон');
    expect(page.masterFilteredItems().map((r) => r.id)).toEqual(['2']);

    await page.act('2');
    expect(accept).toHaveBeenCalledWith('2');
    expect(success).toHaveBeenCalledWith('Заявка принята');
  });

  it('prioritizes active repairs above completed ones and enforces two-step completion in assigned mode', async () => {
    requestsSignal.set([
      makeOrder('3', 'completed', 'Ноутбук', 'ThinkPad', '2026-12-03T10:00:00Z'),
      makeOrder('1', 'accepted', 'Смартфон', 'iPhone 13', '2026-12-01T10:00:00Z'),
      makeOrder('2', 'accepted', 'Монитор', 'Dell', '2026-12-02T10:00:00Z'),
    ]);

    const fixture = createFixture('requests/assigned');
    await fixture.whenStable();
    const page = fixture.componentInstance;

    expect(page.mode).toBe('assigned');
    expect(loadAssigned).toHaveBeenCalledWith(false);
    expect(page.masterFilteredItems().map((r) => r.id)).toEqual(['2', '1', '3']);

    page.masterStatusFilter.set('completed');
    expect(page.masterFilteredItems().map((r) => r.id)).toEqual(['3']);

    page.masterStatusFilter.set('all');
    page.requestCompleteConfirm('2');
    expect(page.confirmCompleteId()).toBe('2');
    page.cancelCompleteConfirm();
    expect(page.confirmCompleteId()).toBeNull();
    expect(complete).not.toHaveBeenCalled();

    page.requestCompleteConfirm('2');
    await page.act('2');
    expect(complete).toHaveBeenCalledWith('2');
    expect(page.confirmCompleteId()).toBeNull();
    expect(success).toHaveBeenCalledWith('Ремонт завершён');
  });

  it('refreshes client mode on tab resume while preserving filters, details, and handling errors safely', async () => {
    requestsSignal.set([
      makeOrder('1', 'new', 'Ноутбук', 'ThinkPad T14', '2026-12-01T10:00:00Z'),
      makeOrder('2', 'accepted', 'Смартфон', 'iPhone 13', '2026-12-02T10:00:00Z'),
    ]);

    const fixture = createFixture('requests/my');
    await fixture.whenStable();
    const page = fixture.componentInstance;
    const doc = TestBed.inject(DOCUMENT);

    page.statusFilter.set('accepted');
    page.searchQuery.set('iPhone');
    page.sortOrder.set('oldest');
    page.toggleDetails('2');

    // Hidden document must not refresh
    Object.defineProperty(doc, 'visibilityState', { value: 'hidden', configurable: true });
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(loadMine).toHaveBeenCalledTimes(1);

    // Visible document triggers refresh, but back-to-back focus within 2500ms is deduplicated
    Object.defineProperty(doc, 'visibilityState', { value: 'visible', configurable: true });
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.defaultView?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    expect(loadMine).toHaveBeenCalledTimes(2);
    expect(loadMine).toHaveBeenLastCalledWith(true);
    expect(page.statusFilter()).toBe('accepted');
    expect(page.searchQuery()).toBe('iPhone');
    expect(page.sortOrder()).toBe('oldest');
    expect(page.expandedId()).toBe('2');

    // Manual refresh is NOT blocked by the 2500ms cooldown
    await page.reload();
    expect(loadMine).toHaveBeenCalledTimes(3);

    // Background refresh failure preserves existing data and shows 1 toast
    now += 3000;
    loadMine.mockRejectedValueOnce(new Error('Ошибка сети'));
    doc.defaultView?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    expect(loadMine).toHaveBeenCalledTimes(4);
    expect(page.items()).toHaveLength(2);
    expect(page.error()).toBe('');
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith('Ошибка сети');

    fixture.destroy();
  });

  it('skips automatic refresh in master mode when busy or confirming completion', async () => {
    requestsSignal.set([makeOrder('2', 'accepted', 'Монитор', 'Dell', '2026-12-02T10:00:00Z')]);
    const fixture = createFixture('requests/assigned');
    await fixture.whenStable();
    const page = fixture.componentInstance;
    const doc = TestBed.inject(DOCUMENT);

    expect(loadAssigned).toHaveBeenCalledTimes(1);

    page.requestCompleteConfirm('2');
    doc.defaultView?.dispatchEvent(new Event('focus'));
    expect(loadAssigned).toHaveBeenCalledTimes(1);

    page.cancelCompleteConfirm();
    page.busyId.set('2');
    now += 3000;
    doc.defaultView?.dispatchEvent(new Event('focus'));
    expect(loadAssigned).toHaveBeenCalledTimes(1);

    page.busyId.set(null);
    now += 3000;
    doc.defaultView?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();
    expect(loadAssigned).toHaveBeenCalledTimes(2);
    expect(loadAssigned).toHaveBeenLastCalledWith(true);

    fixture.destroy();
  });
});
