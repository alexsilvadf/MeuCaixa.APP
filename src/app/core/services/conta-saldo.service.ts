import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import { ContaFinanceira } from '../../shared/models/models';
import { roundMoney } from '../../shared/utils/format';

@Injectable({ providedIn: 'root' })
export class ContaSaldoService {
  constructor(private readonly store: DataStoreService) {}

  saldoAtual(contaId: string): number {
    const db = this.store.snapshot();
    const conta = db.contasFinanceiras.find((item) => item.id === contaId);
    if (!conta) {
      return 0;
    }
    const movimentos = db.movimentacoes.filter(
      (item) => item.contaFinanceiraId === contaId && item.natureza === 'Realizado',
    );
    const entradas = movimentos.filter((item) => item.tipo === 'Entrada').reduce((acc, item) => acc + item.valor, 0);
    const saidas = movimentos.filter((item) => item.tipo === 'Saida').reduce((acc, item) => acc + item.valor, 0);
    return roundMoney(conta.saldoInicial + entradas - saidas);
  }

  saldos(): Array<ContaFinanceira & { saldoAtual: number }> {
    return this.store.snapshot().contasFinanceiras.map((conta) => ({
      ...conta,
      saldoAtual: this.saldoAtual(conta.id),
    }));
  }

  saldoDisponivelTotal(): number {
    return roundMoney(
      this.saldos()
        .filter((item) => item.situacao === 'Ativo')
        .reduce((acc, item) => acc + item.saldoAtual, 0),
    );
  }
}
