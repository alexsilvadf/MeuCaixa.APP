import { KeyValuePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { ExportService } from '../../core/services/export.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { RELATORIOS, RelatorioId, RelatorioService, formatarCelula } from '../../core/services/relatorio.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import {
  Categoria,
  CentroCusto,
  Cliente,
  ContaFinanceira,
  FormaFinanceira,
  Fornecedor,
  RelatorioFiltro,
  RelatorioResultado,
} from '../../shared/models/models';
import { addDaysIso, parseIsoDate, todayIso } from '../../shared/utils/format';

@Component({
  selector: 'app-relatorios',
  imports: [FormsModule, Button, DatePicker, Select, TableModule, PageHeader, KeyValuePipe],
  templateUrl: './relatorios.html',
})
export class RelatoriosPage implements OnInit {
  relatorios = RELATORIOS.map((item) => ({ label: item.nome, value: item.id }));
  relatorioId: RelatorioId = 'receber';
  inicio = parseIsoDate(addDaysIso(todayIso(), -60));
  fim = parseIsoDate(addDaysIso(todayIso(), 60));
  clienteId = '';
  fornecedorId = '';
  status = '';
  categoriaId = '';
  centroCustoId = '';
  contaFinanceiraId = '';
  formaId = '';
  resultado: RelatorioResultado | null = null;
  clientes: Cliente[] = [];
  fornecedores: Fornecedor[] = [];
  categorias: Categoria[] = [];
  centros: CentroCusto[] = [];
  contas: ContaFinanceira[] = [];
  formas: FormaFinanceira[] = [];
  statusOpcoes = [
    { label: 'Todos', value: '' },
    { label: 'Pendente', value: 'Pendente' },
    { label: 'Parcialmente recebido', value: 'Parcialmente recebido' },
    { label: 'Parcialmente pago', value: 'Parcialmente pago' },
    { label: 'Recebido', value: 'Recebido' },
    { label: 'Pago', value: 'Pago' },
    { label: 'Vencido', value: 'Vencido' },
    { label: 'Cancelado', value: 'Cancelado' },
  ];

  constructor(
    private readonly relatorio: RelatorioService,
    private readonly exportacao: ExportService,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.iniciar();
  }

  async iniciar(): Promise<void> {
    try {
      const [clientes, fornecedores, categorias, centros, contas, formasPagamento, formasRecebimento] = await Promise.all([
        this.cadastro.clientes(),
        this.cadastro.fornecedores(),
        this.cadastro.categorias(),
        this.cadastro.centrosCusto(),
        this.cadastro.contasFinanceiras(),
        this.cadastro.formasPagamento(),
        this.cadastro.formasRecebimento(),
      ]);
      this.clientes = clientes;
      this.fornecedores = fornecedores;
      this.categorias = categorias;
      this.centros = centros;
      this.contas = contas;
      this.formas = [...formasPagamento, ...formasRecebimento];
      await this.gerar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  async gerar(): Promise<void> {
    try {
      this.resultado = await this.relatorio.gerar(this.relatorioId, this.filtro());
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excel(): void {
    if (this.resultado) {
      this.exportacao.excel(this.resultado);
      this.feedback.sucesso('Arquivo Excel gerado.');
    }
  }

  pdf(): void {
    if (this.resultado) {
      this.exportacao.pdf(this.resultado);
      this.feedback.sucesso('Arquivo PDF gerado.');
    }
  }

  imprimir(): void {
    if (!this.resultado) {
      return;
    }
    try {
      this.exportacao.imprimir(this.resultado);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  celula(linha: Record<string, string | number | null>, field: string, tipo?: string): string {
    return formatarCelula(linha[field] ?? '', tipo);
  }

  celulaTotal(field: string, value: number): string {
    const coluna = this.resultado?.colunas.find((item) => item.field === field);
    return formatarCelula(value, coluna?.tipo ?? (field === 'quantidade' ? 'texto' : 'moeda'));
  }

  formatarSubtotal(totais: Record<string, number>): string {
    return Object.entries(totais)
      .map(([campo, valor]) => `${this.rotuloTotal(campo)}: ${this.celulaTotal(campo, valor)}`)
      .join(' · ');
  }

  private rotuloTotal(campo: string): string {
    const rotulos: Record<string, string> = {
      quantidade: 'Quantidade',
      saldo: 'Saldo',
      saldoAtual: 'Saldo atual',
      valor: 'Valor',
      limite: 'Limite',
      utilizado: 'Utilizado',
      disponivel: 'Disponível',
      receitas: 'Receitas',
      despesas: 'Despesas',
      resultado: 'Resultado',
    };
    return rotulos[campo] ?? this.resultado?.colunas.find((item) => item.field === campo)?.header ?? campo;
  }

  private filtro(): RelatorioFiltro {
    return {
      inicio: this.toIso(this.inicio),
      fim: this.toIso(this.fim),
      clienteId: this.clienteId,
      fornecedorId: this.fornecedorId,
      status: this.status,
      categoriaId: this.categoriaId,
      centroCustoId: this.centroCustoId,
      contaFinanceiraId: this.contaFinanceiraId,
      formaId: this.formaId,
    };
  }

  private toIso(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
}
