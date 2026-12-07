import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  function createPage(routePath: 'requests/my' | 'requests/available' | 'requests/assigned'): OrdersPage {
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
    return TestBed.createComponent(OrdersPage).componentInstance;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    requestsSignal.set([]);
  });

  it('filters, searches, sorts, and toggles details in client mode (requests/my)', async () => {
    requestsSignal.set([
      makeOrder('1', 'new', 'Ноутбук', 'ThinkPad T14', '2026-12-01T10:00:00Z'),
      makeOrder('2', 'accepted', 'Смартфон', 'iPhone 13', '2026-12-02T10:00:00Z'),
      makeOrder('3', 'completed', 'Монитор', 'Dell P2422H', '2026-12-03T10:00:00Z'),
    ]);

    const page = createPage('requests/my');
    await page.reload();

    expect(page.mode).toBe('mine');
    expect(loadMine).toHaveBeenCalled();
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

    const page = createPage('requests/available');
    await page.reload();

    expect(page.mode).toBe('available');
    expect(loadAvailable).toHaveBeenCalled();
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

    const page = createPage('requests/assigned');
    await page.reload();

    expect(page.mode).toBe('assigned');
    expect(loadAssigned).toHaveBeenCalled();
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
});
