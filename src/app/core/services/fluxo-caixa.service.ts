import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { Movimentacao, PeriodoFiltro, VisaoFluxo } from '../../shared/models/models';
import { addDaysIso, endOfMonthIso, endOfWeekIso, startOfMonthIso, startOfWeekIso, todayIso } from '../../shared/utils/format';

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
  constructor(private readonly api: ApiClient) {}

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

  consultar(visao: VisaoFluxo, referencia: string, inicio?: string, fim?: string): Promise<FluxoResumo> {
    return this.api.get<FluxoResumo>('/api/FluxoCaixa', {
      visao,
      referencia,
      inicio,
      fim,
    });
  }

  hoje(): string {
    return todayIso();
  }

  ontem(): string {
    return addDaysIso(todayIso(), -1);
  }
}
