import { DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/i18n.types';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService, LocalizedApiError } from '../../services/auth.service';
import { RepairRequestService } from '../../services/repair-request.service';
import { NotificationService } from '../../shared/notification.service';
import { registerTabResumeRefresh } from '../../shared/tab-resume';

interface DashboardErrorState {
  key?: TranslationKey;
  raw?: string;
}

@Component({
  selector: 'app-client-dashboard',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './client-dashboard.html',
  styleUrl: './client-dashboard.scss',
})
export class ClientDashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly repairRequests = inject(RepairRequestService);
  private readonly notification = inject(NotificationService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private reloadInFlight = false;
  private readonly errorState = signal<DashboardErrorState | null>(null);

  readonly loading = signal(true);
  readonly refreshing = signal(false);
  readonly error = computed(() => {
    const state = this.errorState();
    if (!state) return '';
    if (state.key) return this.i18n.t(state.key);
    return this.i18n.translateApiError(state.raw, 'dashboard.loadErrorFallback');
  });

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
      this.errorState.set(null);
    } else {
      this.refreshing.set(true);
    }

    try {
      await this.repairRequests.loadMine(preserveData);
    } catch (err) {
      if (preserveData) {
        const message = err instanceof Error ? err.message : this.i18n.t('dashboard.loadErrorFallback');
        this.notification.error(message);
      } else if (err instanceof LocalizedApiError) {
        this.errorState.set(err.isNetworkError ? { key: 'api.error.network' } : { raw: err.rawMessage });
      } else if (err instanceof Error) {
        this.errorState.set({ raw: err.message });
      } else {
        this.errorState.set({ key: 'dashboard.loadErrorFallback' });
      }
    } finally {
      this.loading.set(false);
      this.refreshing.set(false);
      this.reloadInFlight = false;
    }
  }
}
