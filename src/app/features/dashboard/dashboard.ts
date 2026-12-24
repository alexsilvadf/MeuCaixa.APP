import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { DatePicker } from 'primeng/datepicker';
import { TableModule } from 'primeng/table';
import { DashboardIndicadores, DashboardService } from '../../core/services/dashboard.service';
import { CadastroService } from '../../core/services/cadastro.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';
import { endOfMonthIso, parseIsoDate, startOfMonthIso, todayIso } from '../../shared/utils/format';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, ChartModule, DatePicker, TableModule, PageHeader, StatusTag, MoedaPipe, DataBrPipe],
  templateUrl: './dashboard.html',
})
export class DashboardPage implements OnInit {
  inicio = parseIsoDate(startOfMonthIso(todayIso()));
  fim = parseIsoDate(endOfMonthIso(todayIso()));
  indicadores: DashboardIndicadores | null = null;
  receitasChart: object | undefined;
  fluxoChart: object | undefined;
  receberChart: object | undefined;
  pagarChart: object | undefined;

  constructor(
    private readonly dashboard: DashboardService,
    private readonly cadastro: CadastroService,
    readonly status: TituloStatusService,
  ) {}

  ngOnInit(): void {
    this.atualizar();
  }

  atualizar(): void {
    const periodo = {
      inicio: this.toIso(this.inicio),
      fim: this.toIso(this.fim),
    };
    this.indicadores = this.dashboard.indicadores(periodo);
    const barras = this.dashboard.receitasDespesasPorMes(periodo);
    this.receitasChart = {
      labels: barras.labels,
      datasets: [
        { label: 'Receitas', data: barras.receitas, backgroundColor: '#0f766e' },
        { label: 'Despesas', data: barras.despesas, backgroundColor: '#b91c1c' },
      ],
    };
    const fluxo = this.dashboard.evolucaoFluxo(periodo);
    this.fluxoChart = {
      labels: fluxo.labels,
      datasets: [{ label: 'Saldo', data: fluxo.saldos, borderColor: '#1d4ed8', tension: 0.3, fill: false }],
    };
    const receber = this.dashboard.distribuicaoReceber();
    this.receberChart = {
      labels: receber.labels,
      datasets: [{ data: receber.valores, backgroundColor: ['#f59e0b', '#38bdf8', '#16a34a', '#dc2626', '#64748b'] }],
    };
    const pagar = this.dashboard.distribuicaoPagar();
    this.pagarChart = {
      labels: pagar.labels,
      datasets: [{ data: pagar.valores, backgroundColor: ['#f59e0b', '#38bdf8', '#16a34a', '#dc2626', '#64748b'] }],
    };
  }

  receberHoje() {
    return this.dashboard.receberHoje();
  }

  pagarHoje() {
    return this.dashboard.pagarHoje();
  }

  proximos() {
    return this.dashboard.proximosVencimentos();
  }

  ultimosRecebimentos() {
    return this.dashboard.ultimosRecebimentos();
  }

  ultimosPagamentos() {
    return this.dashboard.ultimosPagamentos();
  }

  nomeCliente(id: string): string {
    return this.cadastro.cliente(id)?.nome ?? '-';
  }

  nomeFornecedor(id: string): string {
    return this.cadastro.fornecedor(id)?.nome ?? '-';
  }

  private toIso(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
}
