import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../core/i18n/i18n.service';
import { RepairRequest } from '../models/masterdesk.models';
import { localizedApiError } from './auth.service';

export type CreateRepairRequest = Pick<RepairRequest, 'deviceType' | 'brandModel' | 'description' | 'contactPhone' | 'comment'>;

@Injectable({ providedIn: 'root' })
export class RepairRequestService {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18nService);
  readonly requests = signal<RepairRequest[]>([]);

  async loadMine(preserveOnError = false): Promise<void> { await this.load('/api/requests/me', preserveOnError); }
  async loadAvailable(preserveOnError = false): Promise<void> { await this.load('/api/requests/available', preserveOnError); }
  async loadAssigned(preserveOnError = false): Promise<void> { await this.load('/api/requests/assigned', preserveOnError); }

  async create(input: CreateRepairRequest): Promise<RepairRequest> {
    try {
      return await firstValueFrom(this.http.post<RepairRequest>('/api/requests', input));
    } catch (error) {
      throw localizedApiError(error, this.i18n, 'api.error.createRequestFailed');
    }
  }

  async accept(id: string): Promise<void> {
    await this.transition(id, 'accept');
    await this.loadAvailable();
  }

  async complete(id: string): Promise<void> {
    await this.transition(id, 'complete');
    await this.loadAssigned();
  }

  private async load(url: string, preserveOnError = false): Promise<void> {
    try {
      this.requests.set(await firstValueFrom(this.http.get<RepairRequest[]>(url)));
    } catch (error) {
      if (!preserveOnError) this.requests.set([]);
      throw localizedApiError(error, this.i18n, 'api.error.loadRequestsFailed');
    }
  }

  private async transition(id: string, action: 'accept' | 'complete'): Promise<void> {
    try {
      await firstValueFrom(this.http.patch(`/api/requests/${id}/${action}`, {}));
    } catch (error) {
      throw localizedApiError(error, this.i18n, 'api.error.updateRequestFailed');
    }
  }
}
