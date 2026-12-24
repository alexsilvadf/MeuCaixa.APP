import { Injectable, computed, signal } from '@angular/core';
import { SessaoUsuario } from '../../shared/models/models';
import { DataStoreService } from '../../data/repositories/data-store.service';

const SESSION_KEY = 'meucaixa.session';
const REMEMBER_KEY = 'meucaixa.remember';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessaoSignal = signal<SessaoUsuario | null>(this.readSession());

  readonly sessao = this.sessaoSignal.asReadonly();
  readonly autenticado = computed(() => this.sessaoSignal() !== null);
  readonly isAdmin = computed(() => this.sessaoSignal()?.perfilNome === 'Administrador');

  constructor(private readonly store: DataStoreService) {}

  login(identificador: string, senha: string, manterConectado: boolean): { ok: boolean; mensagem?: string } {
    const db = this.store.snapshot();
    const termo = identificador.trim().toLowerCase();
    const usuario = db.usuarios.find(
      (item) =>
        item.situacao === 'Ativo' &&
        (item.usuario.toLowerCase() === termo || item.email.toLowerCase() === termo),
    );

    if (!usuario || usuario.senha !== senha) {
      return { ok: false, mensagem: 'Usuário ou senha inválidos.' };
    }

    const perfil = db.perfis.find((item) => item.id === usuario.perfilId);
    if (!perfil || perfil.situacao !== 'Ativo') {
      return { ok: false, mensagem: 'Perfil de acesso inativo.' };
    }

    const sessao: SessaoUsuario = {
      usuarioId: usuario.id,
      nome: usuario.nome,
      usuario: usuario.usuario,
      email: usuario.email,
      perfilId: perfil.id,
      perfilNome: perfil.nome,
      permissoes: perfil.permissoes,
      manterConectado,
    };

    this.sessaoSignal.set(sessao);
    const payload = JSON.stringify(sessao);
    sessionStorage.setItem(SESSION_KEY, payload);
    if (manterConectado) {
      localStorage.setItem(REMEMBER_KEY, payload);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
    return { ok: true };
  }

  logout(): void {
    this.sessaoSignal.set(null);
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_KEY);
  }

  hasPermission(permission: string): boolean {
    const sessao = this.sessaoSignal();
    if (!sessao) {
      return false;
    }
    return sessao.permissoes.includes('*') || sessao.permissoes.includes(permission);
  }

  validarAdministrador(identificador: string, senha: string): boolean {
    const db = this.store.snapshot();
    const termo = identificador.trim().toLowerCase();
    const usuario = db.usuarios.find(
      (item) =>
        item.situacao === 'Ativo' &&
        (item.usuario.toLowerCase() === termo || item.email.toLowerCase() === termo),
    );
    if (!usuario || usuario.senha !== senha) {
      return false;
    }
    const perfil = db.perfis.find((item) => item.id === usuario.perfilId);
    return perfil?.nome === 'Administrador';
  }

  nomeAtual(): string {
    return this.sessaoSignal()?.nome ?? 'Sistema';
  }

  private readSession(): SessaoUsuario | null {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(REMEMBER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as SessaoUsuario;
    } catch {
      return null;
    }
  }
}
