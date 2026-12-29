import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { Cliente, CreditoCliente, Titulo } from '../../shared/models/models';
import { roundMoney } from '../../shared/utils/format';
import { CadastroService } from './cadastro.service';
import { TituloService } from './titulo.service';
import { TituloStatusService } from './titulo-status.service';

@Injectable({ providedIn: 'root' })
export class CreditoService {
  constructor(
    private readonly api: ApiClient,
    private readonly cadastro: CadastroService,
    private readonly titulos: TituloService,
    private readonly status: TituloStatusService,
  ) {}

  calcular(cliente: Cliente | string): Promise<CreditoCliente> {
    const id = typeof cliente === 'string' ? cliente : cliente.id;
    return this.api.get<CreditoCliente>(`/api/Credito/${id}`);
  }

  titulosCliente(clienteId: string): Promise<Titulo[]> {
    return this.api.get<Titulo[]>(`/api/Clientes/${clienteId}/titulos`);
  }

  async validarVendaPrazo(
    clienteId: string,
    valor: number,
    tituloAtualId?: string,
  ): Promise<{ permitido: boolean; credito: CreditoCliente; mensagem: string }> {
    const cliente = await this.cadastro.cliente(clienteId);
    if (cliente.situacao !== 'Ativo') {
      return {
        permitido: false,
        credito: await this.calcular(clienteId),
        mensagem: 'Cliente inativo não pode receber venda a prazo.',
      };
    }
    const credito = await this.calcular(clienteId);
    let saldoAtual = 0;
    if (tituloAtualId) {
      const tituloAtual = await this.titulos.obter('receber', tituloAtualId);
      saldoAtual = this.status.isAberto(tituloAtual) ? tituloAtual.saldoAberto : 0;
    }
    const disponivelAjustado = roundMoney(credito.disponivel + saldoAtual);
    if (valor > disponivelAjustado) {
      return {
        permitido: false,
        credito,
        mensagem: `A venda ultrapassa o crédito disponível de ${disponivelAjustado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`,
      };
    }
    return { permitido: true, credito, mensagem: '' };
  }
}
