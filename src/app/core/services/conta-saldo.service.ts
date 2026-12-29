import { Injectable } from '@angular/core';
import { ContaFinanceira } from '../../shared/models/models';
import { roundMoney } from '../../shared/utils/format';
import { CadastroService } from './cadastro.service';

@Injectable({ providedIn: 'root' })
export class ContaSaldoService {
  constructor(private readonly cadastro: CadastroService) {}

  async saldoAtual(contaId: string): Promise<number> {
    const conta = await this.cadastro.contaFinanceira(contaId);
    return conta.saldoAtual ?? 0;
  }

  async saldos(): Promise<Array<ContaFinanceira & { saldoAtual: number }>> {
    const contas = await this.cadastro.contasFinanceiras();
    return contas.map((conta) => ({
      ...conta,
      saldoAtual: conta.saldoAtual ?? 0,
    }));
  }

  async saldoDisponivelTotal(): Promise<number> {
    const contas = await this.saldos();
    return roundMoney(contas.filter((item) => item.situacao === 'Ativo').reduce((acc, item) => acc + item.saldoAtual, 0));
  }
}
