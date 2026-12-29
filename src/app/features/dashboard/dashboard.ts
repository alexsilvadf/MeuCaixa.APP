import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { DatePicker } from 'primeng/datepicker';
import { TableModule } from 'primeng/table';
import { DashboardIndicadores, DashboardService } from '../../core/services/dashboard.service';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Movimentacao, Titulo } from '../../shared/models/models';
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
  receberHoje: Titulo[] = [];
  pagarHoje: Titulo[] = [];
  proximos: Array<Titulo & { statusAtual: string }> = [];
  ultimosRecebimentos: Movimentacao[] = [];
  ultimosPagamentos: Movimentacao[] = [];
  private clientes = new Map<string, string>();
  private fornecedores = new Map<string, string>();

  constructor(
    private readonly dashboard: DashboardService,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
    readonly status: TituloStatusService,
  ) {}

  ngOnInit(): void {
    void this.atualizar();
  }

  async atualizar(): Promise<void> {
    const periodo = {
      inicio: this.toIso(this.inicio),
      fim: this.toIso(this.fim),
    };
    try {
      const [consulta, clientes, fornecedores] = await Promise.all([
        this.dashboard.consultar(periodo),
        this.cadastro.clientes(),
        this.cadastro.fornecedores(),
      ]);
      this.clientes = new Map(clientes.map((item) => [item.id, item.nome]));
      this.fornecedores = new Map(fornecedores.map((item) => [item.id, item.nome]));
      this.indicadores = consulta.indicadores;
      this.receitasChart = {
        labels: consulta.receitasDespesas.labels,
        datasets: [
          { label: 'Receitas', data: consulta.receitasDespesas.receitas, backgroundColor: '#0f766e' },
          { label: 'Despesas', data: consulta.receitasDespesas.despesas, backgroundColor: '#b91c1c' },
        ],
      };
      this.fluxoChart = {
        labels: consulta.evolucaoFluxo.labels,
        datasets: [{ label: 'Saldo', data: consulta.evolucaoFluxo.saldos, borderColor: '#1d4ed8', tension: 0.3, fill: false }],
      };
      this.receberChart = {
        labels: consulta.distribuicaoReceber.labels,
        datasets: [{ data: consulta.distribuicaoReceber.valores, backgroundColor: ['#f59e0b', '#38bdf8', '#16a34a', '#dc2626', '#64748b'] }],
      };
      this.pagarChart = {
        labels: consulta.distribuicaoPagar.labels,
        datasets: [{ data: consulta.distribuicaoPagar.valores, backgroundColor: ['#f59e0b', '#38bdf8', '#16a34a', '#dc2626', '#64748b'] }],
      };
      this.receberHoje = consulta.receberHoje;
      this.pagarHoje = consulta.pagarHoje;
      this.proximos = consulta.proximosVencimentos.map((item) => ({
        ...item,
        statusAtual: item.status || this.status.status(item),
      }));
      this.ultimosRecebimentos = consulta.ultimosRecebimentos;
      this.ultimosPagamentos = consulta.ultimosPagamentos;
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  nomeCliente(id: string): string {
    return this.clientes.get(id) ?? '-';
  }

  nomeFornecedor(id: string): string {
    return this.fornecedores.get(id) ?? '-';
  }

  private toIso(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
}
