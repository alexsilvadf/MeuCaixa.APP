import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import { Cliente, CreditoCliente, Titulo } from '../../shared/models/models';
import { roundMoney } from '../../shared/utils/format';
import { TituloStatusService } from './titulo-status.service';

@Injectable({ providedIn: 'root' })
export class CreditoService {
  constructor(
    private readonly store: DataStoreService,
    private readonly status: TituloStatusService,
  ) {}

  calcular(cliente: Cliente): CreditoCliente {
    const titulos = this.titulosAbertos(cliente.id);
    const utilizado = roundMoney(titulos.reduce((acc, item) => acc + item.saldoAberto, 0));
    const disponivel = roundMoney(cliente.limiteCredito - utilizado);
    const inadimplente = titulos.some((item) => this.status.status(item) === 'Vencido');
    let situacao: CreditoCliente['situacao'] = 'Regular';
    if (inadimplente) {
      situacao = 'Inadimplente';
    } else if (disponivel <= 0) {
      situacao = 'Bloqueado';
    } else if (cliente.limiteCredito > 0 && utilizado / cliente.limiteCredito >= 0.8) {
      situacao = 'Atenção';
    }
    return {
      limite: cliente.limiteCredito,
      utilizado,
      disponivel,
      prazoPadraoDias: cliente.prazoPadraoDias,
      situacao,
    };
  }

  titulosAbertos(clienteId: string): Titulo[] {
    return this.store
      .snapshot()
      .titulosReceber.filter((item) => item.pessoaId === clienteId && this.status.isAberto(item));
  }

  titulosCliente(clienteId: string): Titulo[] {
    return this.store.snapshot().titulosReceber.filter((item) => item.pessoaId === clienteId);
  }

  validarVendaPrazo(clienteId: string, valor: number, tituloAtualId?: string): { permitido: boolean; credito: CreditoCliente; mensagem: string } {
    const cliente = this.store.snapshot().clientes.find((item) => item.id === clienteId);
    if (!cliente) {
      return {
        permitido: false,
        credito: { limite: 0, utilizado: 0, disponivel: 0, prazoPadraoDias: 0, situacao: 'Bloqueado' },
        mensagem: 'Cliente não encontrado.',
      };
    }
    if (cliente.situacao !== 'Ativo') {
      return { permitido: false, credito: this.calcular(cliente), mensagem: 'Cliente inativo não pode receber venda a prazo.' };
    }
    const credito = this.calcular(cliente);
    const tituloAtual = tituloAtualId
      ? this.store.snapshot().titulosReceber.find((item) => item.id === tituloAtualId)
      : undefined;
    const saldoAtual = tituloAtual && this.status.isAberto(tituloAtual) ? tituloAtual.saldoAberto : 0;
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
