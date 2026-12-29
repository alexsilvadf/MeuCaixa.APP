import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { LiquidacaoFormValue, TipoTitulo, Titulo, TituloFormValue } from '../../shared/models/models';
import { toIsoDate } from '../../shared/utils/format';

@Injectable({ providedIn: 'root' })
export class TituloService {
  constructor(private readonly api: ApiClient) {}

  listar(tipo: TipoTitulo): Promise<Titulo[]> {
    return this.api.get<Titulo[]>(this.base(tipo));
  }

  obter(tipo: TipoTitulo, id: string): Promise<Titulo> {
    return this.api.get<Titulo>(`${this.base(tipo)}/${id}`);
  }

  porPessoa(tipo: TipoTitulo, pessoaId: string): Promise<Titulo[]> {
    return this.api.get<Titulo[]>(`${this.base(tipo)}/pessoa/${pessoaId}`);
  }

  salvar(tipo: TipoTitulo, form: TituloFormValue, id?: string): Promise<Titulo[]> {
    const payload = {
      ...form,
      dataEmissao: toIsoDate(form.dataEmissao),
      dataVencimento: toIsoDate(form.dataVencimento),
      observacoes: form.observacoes ?? '',
      autorizacaoCredito: !!form.autorizacaoCredito,
      autorizacaoUsuario: form.autorizacaoUsuario,
      autorizacaoSenha: form.autorizacaoSenha,
    };
    return id ? this.api.put<Titulo[]>(`${this.base(tipo)}/${id}`, payload) : this.api.post<Titulo[]>(this.base(tipo), payload);
  }

  gerarParcelas(tipo: TipoTitulo, id: string, quantidade: number, intervaloDias: number): Promise<Titulo[]> {
    return this.api.post<Titulo[]>(`${this.base(tipo)}/${id}/parcelar`, { quantidade, intervaloDias });
  }

  duplicar(tipo: TipoTitulo, id: string): Promise<Titulo> {
    return this.api.post<Titulo>(`${this.base(tipo)}/${id}/duplicar`);
  }

  cancelar(tipo: TipoTitulo, id: string): Promise<boolean> {
    return this.api.post<boolean>(`${this.base(tipo)}/${id}/cancelar`);
  }

  excluir(tipo: TipoTitulo, id: string): Promise<boolean> {
    return this.api.delete<boolean>(`${this.base(tipo)}/${id}`);
  }

  liquidar(tipo: TipoTitulo, id: string, form: LiquidacaoFormValue): Promise<Titulo> {
    return this.api.post<Titulo>(`${this.base(tipo)}/${id}/liquidar`, {
      ...form,
      data: toIsoDate(form.data),
      observacoes: form.observacoes ?? '',
    });
  }

  private base(tipo: TipoTitulo): string {
    return tipo === 'receber' ? '/api/ContasReceber' : '/api/ContasPagar';
  }
}
