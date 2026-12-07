import { DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { RepairRequestStatus, formatDateTime } from '../../models/masterdesk.models';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { registerTabResumeRefresh } from '../../shared/tab-resume';

export type ClientStatusFilter = 'all' | RepairRequestStatus;
export type ClientSortOrder = 'newest' | 'oldest';
export type MasterStatusFilter = 'all' | 'accepted' | 'completed';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
})
export class OrdersPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly requests = inject(RepairRequestService);
  private readonly notification = inject(NotificationService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private reloadInFlight = false;

  readonly mode = this.route.snapshot.routeConfig?.path === 'requests/available' ? 'available'
    : this.route.snapshot.routeConfig?.path === 'requests/assigned' ? 'assigned' : 'mine';
  readonly items = this.requests.requests;
  readonly loading = signal(true);
  readonly refreshing = signal(false);
  readonly error = signal('');
  readonly busyId = signal<string | null>(null);
  readonly formatDateTime = formatDateTime;
  readonly statusLabels: Record<RepairRequestStatus, string> = {
    new: 'Новая', accepted: 'Принята', completed: 'Завершена',
  };

  // Client-only (mode === 'mine') filter, search, sort & expand state
  readonly statusFilter = signal<ClientStatusFilter>('all');
  readonly searchQuery = signal('');
  readonly sortOrder = signal<ClientSortOrder>('newest');
  readonly expandedId = signal<string | null>(null);

  readonly newCount = computed(() => this.items().filter((r) => r.status === 'new').length);
  readonly acceptedCount = computed(() => this.items().filter((r) => r.status === 'accepted').length);
  readonly completedCount = computed(() => this.items().filter((r) => r.status === 'completed').length);

  readonly hasActiveFilters = computed(() =>
    this.statusFilter() !== 'all' || this.searchQuery().trim().length > 0 || this.sortOrder() !== 'newest',
  );

  readonly filteredItems = computed(() => {
    const status = this.statusFilter();
    const query = this.searchQuery().trim().toLowerCase();
    const sort = this.sortOrder();

    const filtered = this.items().filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!query) return true;
      return (
        item.requestNumber.toLowerCase().includes(query) ||
        item.deviceType.toLowerCase().includes(query) ||
        item.brandModel.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.comment ?? '').toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) =>
      sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt),
    );
  });

  // Master-only (mode === 'available' | 'assigned') state
  readonly masterStatusFilter = signal<MasterStatusFilter>('all');
  readonly masterDeviceFilter = signal<string>('all');
  readonly masterSearchQuery = signal('');
  readonly masterSortOrder = signal<ClientSortOrder>(this.mode === 'available' ? 'oldest' : 'newest');
  readonly confirmCompleteId = signal<string | null>(null);

  readonly masterDeviceTypes = computed(() =>
    Array.from(new Set(this.items().map((r) => r.deviceType))).sort((a, b) => a.localeCompare(b, 'ru')),
  );

  readonly hasMasterFilters = computed(() =>
    (this.mode === 'assigned' && this.masterStatusFilter() !== 'all') ||
    (this.mode === 'available' && this.masterDeviceFilter() !== 'all') ||
    this.masterSearchQuery().trim().length > 0 ||
    this.masterSortOrder() !== (this.mode === 'available' ? 'oldest' : 'newest'),
  );

  readonly masterFilteredItems = computed(() => {
    const status = this.masterStatusFilter();
    const device = this.masterDeviceFilter();
    const query = this.masterSearchQuery().trim().toLowerCase();
    const sort = this.masterSortOrder();

    const filtered = this.items().filter((item) => {
      if (this.mode === 'assigned' && status !== 'all' && item.status !== status) return false;
      if (this.mode === 'available' && device !== 'all' && item.deviceType !== device) return false;
      if (!query) return true;
      return (
        item.requestNumber.toLowerCase().includes(query) ||
        item.deviceType.toLowerCase().includes(query) ||
        item.brandModel.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.contactPhone.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      if (this.mode === 'assigned' && status === 'all' && a.status !== b.status) {
        return a.status === 'accepted' ? -1 : 1;
      }
      return sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt);
    });
  });

  ngOnInit(): void {
    void this.reload();
    registerTabResumeRefresh(this.document, this.destroyRef, () => {
      void this.reload(true);
    });
  }

  async reload(background = false): Promise<void> {
    if (this.reloadInFlight) return;
    if (background && (this.busyId() !== null || this.confirmCompleteId() !== null)) return;

    this.reloadInFlight = true;
    const preserveData = background && this.items().length > 0;
    if (!background) this.confirmCompleteId.set(null);

    if (!preserveData) {
      if (this.items().length === 0) this.loading.set(true);
      else this.refreshing.set(true);
      this.error.set('');
    } else {
      this.refreshing.set(true);
    }

    try {
      if (this.mode === 'available') await this.requests.loadAvailable(preserveData);
      else if (this.mode === 'assigned') await this.requests.loadAssigned(preserveData);
      else await this.requests.loadMine(preserveData);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось загрузить заявки';
      if (preserveData) this.notification.error(message);
      else this.error.set(message);
    } finally {
      this.loading.set(false);
      this.refreshing.set(false);
      this.reloadInFlight = false;
    }
  }

  toggleDetails(id: string): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  resetFilters(): void {
    this.statusFilter.set('all');
    this.searchQuery.set('');
    this.sortOrder.set('newest');
  }

  resetMasterFilters(): void {
    this.masterStatusFilter.set('all');
    this.masterDeviceFilter.set('all');
    this.masterSearchQuery.set('');
    this.masterSortOrder.set(this.mode === 'available' ? 'oldest' : 'newest');
  }

  requestCompleteConfirm(id: string): void {
    this.confirmCompleteId.set(id);
  }

  cancelCompleteConfirm(): void {
    this.confirmCompleteId.set(null);
  }

  phoneHref(phone: string): string {
    return phone.replace(/[^\d+]/g, '');
  }

  async act(id: string): Promise<void> {
    if (this.busyId() === id) return;
    this.busyId.set(id);
    try {
      if (this.mode === 'available') await this.requests.accept(id);
      else await this.requests.complete(id);
      this.confirmCompleteId.set(null);
      this.notification.success(this.mode === 'available' ? 'Заявка принята' : 'Ремонт завершён');
    } catch (error) {
      this.confirmCompleteId.set(null);
      this.notification.error(error instanceof Error ? error.message : 'Не удалось изменить статус');
      await this.reload();
    } finally {
      this.busyId.set(null);
    }
  }
}
