import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const DEFAULT_API_URL = 'http://localhost:5088';

@Injectable({ providedIn: 'root' })
export class ApiConfigService {
  private url = (environment.apiUrl || DEFAULT_API_URL).replace(/\/$/, '');

  get apiUrl(): string {
    return this.url;
  }

  async load(): Promise<void> {
    try {
      const response = await fetch('config.json', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const body = (await response.json()) as { apiUrl?: string };
      if (body.apiUrl?.trim()) {
        this.url = body.apiUrl.trim().replace(/\/$/, '');
      }
    } catch {
      // Mantém o padrão de environment quando o arquivo não estiver disponível.
    }
  }
}
