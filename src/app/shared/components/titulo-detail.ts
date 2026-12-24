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
import { TipoTitulo, Titulo } from '../models/models';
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

  get contas() {
    return this.cadastro.contasFinanceiras().filter((item) => item.situacao === 'Ativo');
  }

  get formas() {
    return (this.tipo === 'receber' ? this.cadastro.formasRecebimento() : this.cadastro.formasPagamento()).filter(
      (item) => item.situacao === 'Ativo',
    );
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.titulo = this.titulos.obter(this.tipo, id);
    if (!this.titulo) {
      this.feedback.erro('Título não encontrado.');
      this.router.navigateByUrl(this.rotaBase);
      return;
    }
    this.statusAtual = this.status.status(this.titulo);
    this.pessoaNome =
      this.tipo === 'receber'
        ? this.cadastro.cliente(this.titulo.pessoaId)?.nome ?? '-'
        : this.cadastro.fornecedor(this.titulo.pessoaId)?.nome ?? '-';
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

  confirmarLiquidacao(): void {
    if (!this.titulo || this.liquidacaoForm.invalid) {
      this.liquidacaoForm.markAllAsTouched();
      this.feedback.erro('Preencha os dados da liquidação.');
      return;
    }
    try {
      this.titulos.liquidar(this.tipo, this.titulo.id, this.liquidacaoForm.getRawValue());
      this.feedback.sucesso(this.tipo === 'receber' ? 'Recebimento registrado.' : 'Pagamento registrado.');
      this.liquidacaoVisivel = false;
      this.carregar();
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }

  gerarParcelas(): void {
    if (!this.titulo || this.parcelasForm.invalid) {
      this.feedback.erro('Informe quantidade e intervalo válidos.');
      return;
    }
    try {
      const gerados = this.titulos.gerarParcelas(
        this.tipo,
        this.titulo.id,
        this.parcelasForm.controls.quantidade.value,
        this.parcelasForm.controls.intervaloDias.value,
      );
      this.feedback.sucesso('Parcelas geradas.');
      this.parcelasVisivel = false;
      this.router.navigate([this.rotaBase, gerados[0].id]);
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }

  duplicar(): void {
    if (!this.titulo) {
      return;
    }
    try {
      const copia = this.titulos.duplicar(this.tipo, this.titulo.id);
      this.feedback.sucesso('Lançamento duplicado.');
      this.router.navigate([this.rotaBase, copia.id]);
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }

  cancelar(): void {
    if (!this.titulo) {
      return;
    }
    this.feedback.confirmar('Cancelar este título?', () => {
      try {
        this.titulos.cancelar(this.tipo, this.titulo!.id);
        this.feedback.sucesso('Título cancelado.');
        this.carregar();
      } catch (error) {
        this.feedback.erro((error as Error).message);
      }
    });
  }

  excluir(): void {
    if (!this.titulo) {
      return;
    }
    this.feedback.confirmar('Excluir este título?', () => {
      try {
        this.titulos.excluir(this.tipo, this.titulo!.id);
        this.feedback.sucesso('Título excluído.');
        this.router.navigateByUrl(this.rotaBase);
      } catch (error) {
        this.feedback.erro((error as Error).message);
      }
    });
  }

  nomeConta(id: string): string {
    return this.cadastro.contaFinanceira(id)?.nome ?? '-';
  }
}
