import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { Movimentacao, PeriodoFiltro, Titulo } from '../../shared/models/models';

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

export interface DashboardConsulta {
  indicadores: DashboardIndicadores;
  receitasDespesas: { labels: string[]; receitas: number[]; despesas: number[] };
  evolucaoFluxo: { labels: string[]; saldos: number[] };
  distribuicaoReceber: { labels: string[]; valores: number[] };
  distribuicaoPagar: { labels: string[]; valores: number[] };
  receberHoje: Titulo[];
  pagarHoje: Titulo[];
  proximosVencimentos: Titulo[];
  ultimosRecebimentos: Movimentacao[];
  ultimosPagamentos: Movimentacao[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly api: ApiClient) {}

  consultar(periodo: PeriodoFiltro): Promise<DashboardConsulta> {
    return this.api.get<DashboardConsulta>('/api/Dashboard', {
      inicio: periodo.inicio,
      fim: periodo.fim,
    });
  }
}
