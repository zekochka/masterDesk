import { DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RepairRequestStatus, USER_ROLE_LABELS, formatDateTime } from '../../models/masterdesk.models';
import { AuthService } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { registerTabResumeRefresh } from '../../shared/tab-resume';

@Component({
  selector: 'app-client-dashboard',
  imports: [RouterLink],
  templateUrl: './client-dashboard.html',
  styleUrl: './client-dashboard.scss',
})
export class ClientDashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  private readonly repairRequests = inject(RepairRequestService);
  private readonly notification = inject(NotificationService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private reloadInFlight = false;

  readonly loading = signal(true);
  readonly refreshing = signal(false);
  readonly error = signal('');
  readonly roleLabels = USER_ROLE_LABELS;
  readonly formatDateTime = formatDateTime;
  readonly statusLabels: Record<RepairRequestStatus, string> = {
    new: 'Новая',
    accepted: 'Принята',
    completed: 'Завершена',
  };

  readonly allRequests = this.repairRequests.requests;
  readonly totalCount = computed(() => this.allRequests().length);
  readonly newCount = computed(() => this.allRequests().filter((r) => r.status === 'new').length);
  readonly acceptedCount = computed(() => this.allRequests().filter((r) => r.status === 'accepted').length);
  readonly activeCount = computed(() => this.newCount() + this.acceptedCount());
  readonly completedCount = computed(() => this.allRequests().filter((r) => r.status === 'completed').length);
  readonly recentRequests = computed(() => this.allRequests().slice(0, 4));

  readonly userInitials = computed(() => {
    const name = this.auth.displayName().trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/);
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2);
  });

  ngOnInit(): void {
    void this.reload();
    registerTabResumeRefresh(this.document, this.destroyRef, () => {
      void this.reload(true);
    });
  }

  async reload(background = false): Promise<void> {
    if (this.reloadInFlight) return;
    this.reloadInFlight = true;
    const preserveData = background && this.allRequests().length > 0;

    if (!preserveData) {
      if (this.allRequests().length === 0) this.loading.set(true);
      else this.refreshing.set(true);
      this.error.set('');
    } else {
      this.refreshing.set(true);
    }

    try {
      await this.repairRequests.loadMine(preserveData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить данные кабинета';
      if (preserveData) this.notification.error(message);
      else this.error.set(message);
    } finally {
      this.loading.set(false);
      this.refreshing.set(false);
      this.reloadInFlight = false;
    }
  }
}
