import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import { Movimentacao, PeriodoFiltro, VisaoFluxo } from '../../shared/models/models';
import {
  addDaysIso,
  endOfMonthIso,
  endOfWeekIso,
  roundMoney,
  startOfMonthIso,
  startOfWeekIso,
  todayIso,
} from '../../shared/utils/format';
import { ContaSaldoService } from './conta-saldo.service';
import { TituloStatusService } from './titulo-status.service';

export interface FluxoResumo {
  saldoInicial: number;
  entradasRealizadas: number;
  saidasRealizadas: number;
  saldoFinal: number;
  recebimentosPrevistos: number;
  pagamentosPrevistos: number;
  saldoProjetado: number;
  movimentacoes: Movimentacao[];
}

@Injectable({ providedIn: 'root' })
export class FluxoCaixaService {
  constructor(
    private readonly store: DataStoreService,
    private readonly contas: ContaSaldoService,
    private readonly status: TituloStatusService,
  ) {}

  periodoPorVisao(visao: VisaoFluxo, referencia: string, inicio?: string, fim?: string): PeriodoFiltro {
    if (visao === 'diario') {
      return { inicio: referencia, fim: referencia };
    }
    if (visao === 'semanal') {
      return { inicio: startOfWeekIso(referencia), fim: endOfWeekIso(referencia) };
    }
    if (visao === 'mensal') {
      return { inicio: startOfMonthIso(referencia), fim: endOfMonthIso(referencia) };
    }
    return { inicio: inicio || referencia, fim: fim || referencia };
  }

  consultar(periodo: PeriodoFiltro): FluxoResumo {
    this.garantirPrevistos();
    const db = this.store.snapshot();
    const movimentosPeriodo = db.movimentacoes
      .filter((item) => item.data >= periodo.inicio && item.data <= periodo.fim)
      .sort((a, b) => a.data.localeCompare(b.data) || a.descricao.localeCompare(b.descricao));

    const realizadosAntes = db.movimentacoes.filter((item) => item.natureza === 'Realizado' && item.data < periodo.inicio);
    const saldoInicialContas = roundMoney(db.contasFinanceiras.reduce((acc, item) => acc + item.saldoInicial, 0));
    const deltaAntes = realizadosAntes.reduce((acc, item) => acc + (item.tipo === 'Entrada' ? item.valor : -item.valor), 0);
    const saldoInicial = roundMoney(saldoInicialContas + deltaAntes);

    const realizados = movimentosPeriodo.filter((item) => item.natureza === 'Realizado');
    const entradasRealizadas = roundMoney(realizados.filter((item) => item.tipo === 'Entrada').reduce((acc, item) => acc + item.valor, 0));
    const saidasRealizadas = roundMoney(realizados.filter((item) => item.tipo === 'Saida').reduce((acc, item) => acc + item.valor, 0));
    const saldoFinal = roundMoney(saldoInicial + entradasRealizadas - saidasRealizadas);

    const recebimentosPrevistos = roundMoney(
      db.titulosReceber
        .filter((item) => this.status.isAberto(item) && item.dataVencimento >= periodo.inicio && item.dataVencimento <= periodo.fim)
        .reduce((acc, item) => acc + item.saldoAberto, 0),
    );
    const pagamentosPrevistos = roundMoney(
      db.titulosPagar
        .filter((item) => this.status.isAberto(item) && item.dataVencimento >= periodo.inicio && item.dataVencimento <= periodo.fim)
        .reduce((acc, item) => acc + item.saldoAberto, 0),
    );

    return {
      saldoInicial,
      entradasRealizadas,
      saidasRealizadas,
      saldoFinal,
      recebimentosPrevistos,
      pagamentosPrevistos,
      saldoProjetado: roundMoney(saldoFinal + recebimentosPrevistos - pagamentosPrevistos),
      movimentacoes: movimentosPeriodo,
    };
  }

  garantirPrevistos(): void {
    const db = this.store.snapshot();
    const previstosAtuais = new Set(
      db.movimentacoes.filter((item) => item.natureza === 'Previsto' && item.tituloId).map((item) => item.tituloId),
    );
    const abertos = [...db.titulosReceber, ...db.titulosPagar].filter((item) => this.status.isAberto(item));
    const faltantes = abertos.filter((item) => !previstosAtuais.has(item.id));
    if (!faltantes.length) {
      return;
    }
    this.store.mutate((state) => {
      for (const titulo of faltantes) {
        state.movimentacoes.push({
          id: crypto.randomUUID(),
          data: titulo.dataVencimento,
          tipo: titulo.tipo === 'receber' ? 'Entrada' : 'Saida',
          natureza: 'Previsto',
          valor: titulo.saldoAberto,
          descricao: `${titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento'} previsto ${titulo.numeroDocumento}`,
          origem: titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento',
          tituloId: titulo.id,
          contaFinanceiraId: '',
          categoriaId: titulo.categoriaId,
          historico: [],
        });
      }
    });
  }

  saldoAtualCaixa(): number {
    return this.contas.saldoDisponivelTotal();
  }

  hoje(): string {
    return todayIso();
  }

  ontem(): string {
    return addDaysIso(todayIso(), -1);
  }
}
