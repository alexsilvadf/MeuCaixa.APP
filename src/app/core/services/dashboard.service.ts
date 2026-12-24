import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import { PeriodoFiltro, Titulo } from '../../shared/models/models';
import {
  addMonthsIso,
  endOfMonthIso,
  monthLabel,
  roundMoney,
  startOfMonthIso,
  todayIso,
} from '../../shared/utils/format';
import { ContaSaldoService } from './conta-saldo.service';
import { TituloStatusService } from './titulo-status.service';

export interface DashboardIndicadores {
  saldoDisponivel: number;
  receberHoje: number;
  pagarHoje: number;
  vencidasReceber: number;
  vencidasPagar: number;
  recebimentosMes: number;
  pagamentosMes: number;
  saldoProjetado: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(
    private readonly store: DataStoreService,
    private readonly status: TituloStatusService,
    private readonly contas: ContaSaldoService,
  ) {}

  indicadores(periodo: PeriodoFiltro): DashboardIndicadores {
    const db = this.store.snapshot();
    const hoje = todayIso();
    const receber = db.titulosReceber;
    const pagar = db.titulosPagar;

    const receberHoje = this.somaSaldo(receber.filter((item) => this.status.isAberto(item) && item.dataVencimento === hoje));
    const pagarHoje = this.somaSaldo(pagar.filter((item) => this.status.isAberto(item) && item.dataVencimento === hoje));
    const vencidasReceber = this.somaSaldo(receber.filter((item) => this.status.status(item) === 'Vencido'));
    const vencidasPagar = this.somaSaldo(pagar.filter((item) => this.status.status(item) === 'Vencido'));

    const recebimentosMes = roundMoney(
      db.movimentacoes
        .filter((item) => item.natureza === 'Realizado' && item.tipo === 'Entrada' && item.data >= periodo.inicio && item.data <= periodo.fim)
        .reduce((acc, item) => acc + item.valor, 0),
    );
    const pagamentosMes = roundMoney(
      db.movimentacoes
        .filter((item) => item.natureza === 'Realizado' && item.tipo === 'Saida' && item.data >= periodo.inicio && item.data <= periodo.fim)
        .reduce((acc, item) => acc + item.valor, 0),
    );

    const previstosReceber = this.somaSaldo(
      receber.filter((item) => this.status.isAberto(item) && item.dataVencimento >= periodo.inicio && item.dataVencimento <= periodo.fim),
    );
    const previstosPagar = this.somaSaldo(
      pagar.filter((item) => this.status.isAberto(item) && item.dataVencimento >= periodo.inicio && item.dataVencimento <= periodo.fim),
    );
    const saldoDisponivel = this.contas.saldoDisponivelTotal();

    return {
      saldoDisponivel,
      receberHoje,
      pagarHoje,
      vencidasReceber,
      vencidasPagar,
      recebimentosMes,
      pagamentosMes,
      saldoProjetado: roundMoney(saldoDisponivel + previstosReceber - previstosPagar),
    };
  }

  receitasDespesasPorMes(periodo: PeriodoFiltro): { labels: string[]; receitas: number[]; despesas: number[] } {
    const meses = this.mesesDoPeriodo(periodo);
    const db = this.store.snapshot();
    const labels = meses.map((mes) => monthLabel(mes));
    const receitas = meses.map((mes) =>
      roundMoney(
        db.movimentacoes
          .filter((item) => item.natureza === 'Realizado' && item.tipo === 'Entrada' && item.data.startsWith(mes.slice(0, 7)))
          .reduce((acc, item) => acc + item.valor, 0),
      ),
    );
    const despesas = meses.map((mes) =>
      roundMoney(
        db.movimentacoes
          .filter((item) => item.natureza === 'Realizado' && item.tipo === 'Saida' && item.data.startsWith(mes.slice(0, 7)))
          .reduce((acc, item) => acc + item.valor, 0),
      ),
    );
    return { labels, receitas, despesas };
  }

  evolucaoFluxo(periodo: PeriodoFiltro): { labels: string[]; saldos: number[] } {
    const meses = this.mesesDoPeriodo(periodo);
    const saldoBase = this.contas.saldoDisponivelTotal();
    const db = this.store.snapshot();
    let acumulado = saldoBase;
    const realizadosFuturos = db.movimentacoes.filter((item) => item.natureza === 'Realizado' && item.data > periodo.fim);
    for (const mov of realizadosFuturos) {
      acumulado = roundMoney(acumulado - (mov.tipo === 'Entrada' ? mov.valor : -mov.valor));
    }

    const saldos: number[] = [];
    for (const mes of meses) {
      const fim = endOfMonthIso(mes);
      const inicio = startOfMonthIso(mes);
      const movimentos = db.movimentacoes.filter(
        (item) => item.natureza === 'Realizado' && item.data >= inicio && item.data <= fim,
      );
      const delta = movimentos.reduce((acc, item) => acc + (item.tipo === 'Entrada' ? item.valor : -item.valor), 0);
      acumulado = roundMoney(acumulado + delta);
      saldos.push(acumulado);
    }

    // Recalcula de trás para frente a partir do saldo atual para manter coerência.
    let cursor = this.contas.saldoDisponivelTotal();
    const invertidos: number[] = [];
    for (let i = meses.length - 1; i >= 0; i--) {
      invertidos[i] = cursor;
      const inicio = startOfMonthIso(meses[i]);
      const fim = endOfMonthIso(meses[i]);
      const movimentos = db.movimentacoes.filter(
        (item) => item.natureza === 'Realizado' && item.data >= inicio && item.data <= fim,
      );
      const delta = movimentos.reduce((acc, item) => acc + (item.tipo === 'Entrada' ? item.valor : -item.valor), 0);
      cursor = roundMoney(cursor - delta);
    }
    return { labels: meses.map((mes) => monthLabel(mes)), saldos: invertidos };
  }

  distribuicaoReceber(): { labels: string[]; valores: number[] } {
    return this.distribuicao(this.store.snapshot().titulosReceber, ['Pendente', 'Parcialmente recebido', 'Recebido', 'Vencido', 'Cancelado']);
  }

  distribuicaoPagar(): { labels: string[]; valores: number[] } {
    return this.distribuicao(this.store.snapshot().titulosPagar, ['Pendente', 'Parcialmente pago', 'Pago', 'Vencido', 'Cancelado']);
  }

  receberHoje(): Titulo[] {
    const hoje = todayIso();
    return this.store.snapshot().titulosReceber.filter((item) => this.status.isAberto(item) && item.dataVencimento === hoje);
  }

  pagarHoje(): Titulo[] {
    const hoje = todayIso();
    return this.store.snapshot().titulosPagar.filter((item) => this.status.isAberto(item) && item.dataVencimento === hoje);
  }

  proximosVencimentos(): Array<Titulo & { statusAtual: string }> {
    const hoje = todayIso();
    const db = this.store.snapshot();
    return [...db.titulosReceber, ...db.titulosPagar]
      .filter((item) => this.status.isAberto(item) && item.dataVencimento >= hoje)
      .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento))
      .slice(0, 8)
      .map((item) => ({ ...item, statusAtual: this.status.status(item) }));
  }

  ultimosRecebimentos() {
    return this.store
      .snapshot()
      .movimentacoes.filter((item) => item.natureza === 'Realizado' && item.tipo === 'Entrada' && item.origem === 'Recebimento')
      .sort((a, b) => b.data.localeCompare(a.data))
      .slice(0, 6);
  }

  ultimosPagamentos() {
    return this.store
      .snapshot()
      .movimentacoes.filter((item) => item.natureza === 'Realizado' && item.tipo === 'Saida' && item.origem === 'Pagamento')
      .sort((a, b) => b.data.localeCompare(a.data))
      .slice(0, 6);
  }

  private distribuicao(titulos: Titulo[], labels: string[]): { labels: string[]; valores: number[] } {
    const valores = labels.map((label) => titulos.filter((item) => this.status.status(item) === label).length);
    return { labels, valores };
  }

  private somaSaldo(titulos: Titulo[]): number {
    return roundMoney(titulos.reduce((acc, item) => acc + item.saldoAberto, 0));
  }

  private mesesDoPeriodo(periodo: PeriodoFiltro): string[] {
    const meses: string[] = [];
    let cursor = startOfMonthIso(periodo.inicio);
    const fim = startOfMonthIso(periodo.fim);
    while (cursor <= fim) {
      meses.push(cursor);
      cursor = startOfMonthIso(addMonthsIso(cursor, 1));
    }
    return meses.length ? meses : [startOfMonthIso(todayIso())];
  }
}
