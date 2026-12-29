import { Injectable, computed, inject } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { mensagemErro } from '../api/api-error';
import { SessaoUsuario } from '../../shared/models/models';
import { TokenStorageService } from './token-storage.service';

interface LoginResponseApi {
  token: string;
  usuarioId: string;
  nome: string;
  usuario: string;
  email: string;
  perfilId: string;
  perfilNome: string;
  permissoes: string[];
  manterConectado: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClient);
  private readonly storage = inject(TokenStorageService);

  readonly sessao = this.storage.sessao;
  readonly autenticado = computed(() => this.storage.sessao() !== null && !!this.storage.token());
  readonly isAdmin = computed(() => this.storage.sessao()?.perfilNome === 'Administrador');

  async login(identificador: string, senha: string, manterConectado: boolean): Promise<{ ok: boolean; mensagem?: string }> {
    try {
      const resposta = await this.api.post<LoginResponseApi>('/api/Autenticacao/autenticar', {
        identificador,
        usuario: identificador,
        email: identificador,
        senha,
        manterConectado,
      });
      const sessao: SessaoUsuario = {
        token: resposta.token,
        usuarioId: resposta.usuarioId,
        nome: resposta.nome,
        usuario: resposta.usuario,
        email: resposta.email,
        perfilId: resposta.perfilId,
        perfilNome: resposta.perfilNome,
        permissoes: resposta.permissoes ?? [],
        manterConectado,
      };
      this.storage.save(sessao);
      return { ok: true };
    } catch (error) {
      return { ok: false, mensagem: mensagemErro(error, 'Usuário ou senha inválidos.') };
    }
  }

  logout(): void {
    this.storage.clear();
  }

  hasPermission(permission: string): boolean {
    const sessao = this.storage.sessao();
    if (!sessao) {
      return false;
    }
    return sessao.permissoes.includes('*') || sessao.permissoes.includes(permission);
  }

  async validarAdministrador(identificador: string, senha: string): Promise<boolean> {
    try {
      const resposta = await this.api.post<LoginResponseApi>('/api/Autenticacao/autenticar', {
        identificador,
        usuario: identificador,
        email: identificador,
        senha,
        manterConectado: false,
      });
      return resposta.perfilNome === 'Administrador' || (resposta.permissoes ?? []).includes('*');
    } catch {
      return false;
    }
  }

  nomeAtual(): string {
    return this.storage.sessao()?.nome ?? 'Sistema';
  }
}
