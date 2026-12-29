import { Component, Input, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Textarea } from 'primeng/textarea';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloService } from '../../core/services/titulo.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { mensagemErro } from '../../core/api/api-error';
import { ContaFinanceira, FormaFinanceira, TipoTitulo, Titulo } from '../models/models';
import { DataBrPipe } from '../pipes/data-br.pipe';
import { MoedaPipe } from '../pipes/moeda.pipe';
import { parseIsoDate, todayIso } from '../utils/format';
import { PageHeader } from './page-header';
import { StatusTag } from './status-tag';

@Component({
  selector: 'app-titulo-detail',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Button,
    DatePicker,
    Dialog,
    InputNumber,
    Select,
    TableModule,
    Textarea,
    PageHeader,
    StatusTag,
    MoedaPipe,
    DataBrPipe,
  ],
  templateUrl: './titulo-detail.html',
})
export class TituloDetail implements OnInit {
  @Input({ required: true }) tipo: TipoTitulo = 'receber';
  private readonly fb = inject(FormBuilder);

  titulo?: Titulo;
  statusAtual = '';
  pessoaNome = '';
  liquidacaoVisivel = false;
  parcelasVisivel = false;
  contas: ContaFinanceira[] = [];
  formas: FormaFinanceira[] = [];
  private contasPorId = new Map<string, string>();

  readonly liquidacaoForm = this.fb.nonNullable.group({
    data: [parseIsoDate(todayIso()), Validators.required],
    valor: [0, [Validators.required, Validators.min(0.01)]],
    desconto: [0, [Validators.min(0)]],
    juros: [0, [Validators.min(0)]],
    multa: [0, [Validators.min(0)]],
    contaFinanceiraId: ['', Validators.required],
    formaId: ['', Validators.required],
    observacoes: [''],
  });

  readonly parcelasForm = this.fb.nonNullable.group({
    quantidade: [2, [Validators.required, Validators.min(2)]],
    intervaloDias: [30, [Validators.required, Validators.min(1)]],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly titulos: TituloService,
    private readonly status: TituloStatusService,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  get rotaBase(): string {
    return this.tipo === 'receber' ? '/contas-receber' : '/contas-pagar';
  }

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    try {
      const [titulo, contas, formas] = await Promise.all([
        this.titulos.obter(this.tipo, id),
        this.cadastro.contasFinanceiras(),
        this.tipo === 'receber' ? this.cadastro.formasRecebimento() : this.cadastro.formasPagamento(),
      ]);
      this.titulo = titulo;
      this.contas = contas.filter((item) => item.situacao === 'Ativo');
      this.formas = formas.filter((item) => item.situacao === 'Ativo');
      this.contasPorId = new Map(contas.map((item) => [item.id, item.nome]));
      this.statusAtual = titulo.status || this.status.status(titulo);
      this.pessoaNome =
        this.tipo === 'receber'
          ? (await this.cadastro.cliente(titulo.pessoaId)).nome
          : (await this.cadastro.fornecedor(titulo.pessoaId)).nome;
    } catch (error) {
      this.feedback.erro(mensagemErro(error, 'Título não encontrado.'));
      this.router.navigateByUrl(this.rotaBase);
    }
  }

  abrirLiquidacao(total: boolean): void {
    if (!this.titulo) {
      return;
    }
    this.liquidacaoForm.reset({
      data: parseIsoDate(todayIso()),
      valor: total ? this.titulo.saldoAberto : Math.min(this.titulo.saldoAberto, this.titulo.saldoAberto / 2 || this.titulo.saldoAberto),
      desconto: 0,
      juros: 0,
      multa: 0,
      contaFinanceiraId: this.contas[0]?.id ?? '',
      formaId: this.titulo.formaId || this.formas[0]?.id || '',
      observacoes: '',
    });
    this.liquidacaoVisivel = true;
  }

  async confirmarLiquidacao(): Promise<void> {
    if (!this.titulo || this.liquidacaoForm.invalid) {
      this.liquidacaoForm.markAllAsTouched();
      this.feedback.erro('Preencha os dados da liquidação.');
      return;
    }
    try {
      await this.titulos.liquidar(this.tipo, this.titulo.id, this.liquidacaoForm.getRawValue());
      this.feedback.sucesso(this.tipo === 'receber' ? 'Recebimento registrado.' : 'Pagamento registrado.');
      this.liquidacaoVisivel = false;
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  async gerarParcelas(): Promise<void> {
    if (!this.titulo || this.parcelasForm.invalid) {
      this.feedback.erro('Informe quantidade e intervalo válidos.');
      return;
    }
    try {
      const gerados = await this.titulos.gerarParcelas(
        this.tipo,
        this.titulo.id,
        this.parcelasForm.controls.quantidade.value,
        this.parcelasForm.controls.intervaloDias.value,
      );
      this.feedback.sucesso('Parcelas geradas.');
      this.parcelasVisivel = false;
      this.router.navigate([this.rotaBase, gerados[0].id]);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  async duplicar(): Promise<void> {
    if (!this.titulo) {
      return;
    }
    try {
      const copia = await this.titulos.duplicar(this.tipo, this.titulo.id);
      this.feedback.sucesso('Lançamento duplicado.');
      this.router.navigate([this.rotaBase, copia.id]);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  cancelar(): void {
    if (!this.titulo) {
      return;
    }
    this.feedback.confirmar('Cancelar este título?', () => {
      void this.executarCancelamento();
    });
  }

  excluir(): void {
    if (!this.titulo) {
      return;
    }
    this.feedback.confirmar('Excluir este título?', () => {
      void this.executarExclusao();
    });
  }

  nomeConta(id: string): string {
    return this.contasPorId.get(id) ?? '-';
  }

  private async executarCancelamento(): Promise<void> {
    try {
      await this.titulos.cancelar(this.tipo, this.titulo!.id);
      this.feedback.sucesso('Título cancelado.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  private async executarExclusao(): Promise<void> {
    try {
      await this.titulos.excluir(this.tipo, this.titulo!.id);
      this.feedback.sucesso('Título excluído.');
      this.router.navigateByUrl(this.rotaBase);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
