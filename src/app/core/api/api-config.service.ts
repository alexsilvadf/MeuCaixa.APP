import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const LOCAL_API_URL = 'http://localhost:5088';
const RENDER_API_URL = 'https://meucaixa-api.onrender.com';

@Injectable({ providedIn: 'root' })
export class ApiConfigService {
  private url = this.resolverUrlPadrao();

  get apiUrl(): string {
    return this.url;
  }

  async load(): Promise<void> {
    if (this.emDesenvolvimentoLocal()) {
      this.url = LOCAL_API_URL;
      return;
    }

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
      // Mantém a URL do Render quando o arquivo não estiver disponível.
    }
  }

  private resolverUrlPadrao(): string {
    if (this.emDesenvolvimentoLocal()) {
      return (environment.apiUrl || LOCAL_API_URL).replace(/\/$/, '');
    }
    return RENDER_API_URL;
  }

  private emDesenvolvimentoLocal(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1';
  }
}
