import { Injectable, signal } from '@angular/core';
import { SessaoUsuario } from '../../shared/models/models';

const SESSION_KEY = 'meucaixa.session';
const REMEMBER_KEY = 'meucaixa.remember';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly sessaoSignal = signal<SessaoUsuario | null>(this.read());

  readonly sessao = this.sessaoSignal.asReadonly();

  token(): string | null {
    return this.sessaoSignal()?.token ?? null;
  }

  save(sessao: SessaoUsuario): void {
    this.sessaoSignal.set(sessao);
    const payload = JSON.stringify(sessao);
    sessionStorage.setItem(SESSION_KEY, payload);
    if (sessao.manterConectado) {
      localStorage.setItem(REMEMBER_KEY, payload);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
  }

  clear(): void {
    this.sessaoSignal.set(null);
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_KEY);
  }

  private read(): SessaoUsuario | null {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(REMEMBER_KEY);
    if (!raw) {
      return null;
    }
    try {
      const sessao = JSON.parse(raw) as SessaoUsuario;
      return sessao?.token ? sessao : null;
    } catch {
      return null;
    }
  }
}
