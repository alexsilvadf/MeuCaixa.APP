import { Component, Input, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { AuthService } from '../../core/auth/auth.service';
import { CadastroService } from '../../core/services/cadastro.service';
import { CreditoService } from '../../core/services/credito.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloService } from '../../core/services/titulo.service';
import { TipoTitulo } from '../models/models';
import { parseIsoDate, todayIso } from '../utils/format';
import { PageHeader } from './page-header';

@Component({
  selector: 'app-titulo-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Button,
    DatePicker,
    Dialog,
    InputNumber,
    InputText,
    Select,
    Textarea,
    PageHeader,
  ],
  templateUrl: './titulo-form.html',
})
export class TituloForm implements OnInit {
  @Input({ required: true }) tipo: TipoTitulo = 'receber';

  private readonly fb = inject(FormBuilder);
  id = '';
  pessoas: { id: string; nome: string }[] = [];
  autorizacaoVisivel = false;
  creditoMensagem = '';

  readonly form = this.fb.nonNullable.group({
    pessoaId: ['', Validators.required],
    descricao: ['', Validators.required],
    numeroDocumento: ['', Validators.required],
    tipoDocumentoId: ['', Validators.required],
    dataEmissao: [new Date(), Validators.required],
    dataVencimento: [new Date(), Validators.required],
    valorOriginal: [0, [Validators.required, Validators.min(0.01)]],
    desconto: [0, [Validators.min(0)]],
    juros: [0, [Validators.min(0)]],
    multa: [0, [Validators.min(0)]],
    formaId: ['', Validators.required],
    categoriaId: ['', Validators.required],
    centroCustoId: ['', Validators.required],
    condicaoPagamentoId: [''],
    observacoes: [''],
    adminUsuario: [''],
    adminSenha: [''],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly titulos: TituloService,
    private readonly cadastro: CadastroService,
    private readonly credito: CreditoService,
    private readonly feedback: FeedbackService,
    private readonly auth: AuthService,
  ) {}

  get rotaBase(): string {
    return this.tipo === 'receber' ? '/contas-receber' : '/contas-pagar';
  }

  get tiposDocumento() {
    return this.cadastro.tiposDocumento().filter((item) => item.situacao === 'Ativo');
  }

  get formas() {
    return (this.tipo === 'receber' ? this.cadastro.formasRecebimento() : this.cadastro.formasPagamento()).filter(
      (item) => item.situacao === 'Ativo',
    );
  }

  get categorias() {
    return this.cadastro.categorias().filter((item) => item.situacao === 'Ativo');
  }

  get centros() {
    return this.cadastro.centrosCusto().filter((item) => item.situacao === 'Ativo');
  }

  get condicoes() {
    return this.cadastro.condicoesPagamento().filter((item) => item.situacao === 'Ativo');
  }

  ngOnInit(): void {
    this.pessoas =
      this.tipo === 'receber'
        ? this.cadastro.clientes().filter((item) => item.situacao === 'Ativo').map((item) => ({ id: item.id, nome: item.nome }))
        : this.cadastro.fornecedores().filter((item) => item.situacao === 'Ativo').map((item) => ({ id: item.id, nome: item.nome }));

    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    if (this.id && this.id !== 'novo') {
      const atual = this.titulos.obter(this.tipo, this.id);
      if (!atual) {
        this.feedback.erro('Título não encontrado.');
        this.router.navigateByUrl(this.rotaBase);
        return;
      }
      this.form.patchValue({
        pessoaId: atual.pessoaId,
        descricao: atual.descricao,
        numeroDocumento: atual.numeroDocumento,
        tipoDocumentoId: atual.tipoDocumentoId,
        dataEmissao: parseIsoDate(atual.dataEmissao),
        dataVencimento: parseIsoDate(atual.dataVencimento),
        valorOriginal: atual.valorOriginal,
        desconto: atual.desconto,
        juros: atual.juros,
        multa: atual.multa,
        formaId: atual.formaId,
        categoriaId: atual.categoriaId,
        centroCustoId: atual.centroCustoId,
        observacoes: atual.observacoes,
      });
    } else {
      this.id = '';
      this.form.patchValue({
        tipoDocumentoId: this.tiposDocumento[0]?.id ?? '',
        formaId: this.formas[0]?.id ?? '',
        categoriaId: this.categorias[0]?.id ?? '',
        centroCustoId: this.centros[0]?.id ?? '',
        dataEmissao: parseIsoDate(todayIso()),
        dataVencimento: parseIsoDate(todayIso()),
      });
    }
  }

  salvar(autorizado = false): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    const value = this.form.getRawValue();
    if (this.tipo === 'receber' && !autorizado) {
      const total = value.valorOriginal - value.desconto + value.juros + value.multa;
      const validacao = this.credito.validarVendaPrazo(value.pessoaId, total, this.id || undefined);
      if (!validacao.permitido) {
        this.creditoMensagem = validacao.mensagem;
        this.autorizacaoVisivel = true;
        return;
      }
    }

    try {
      const salvos = this.titulos.salvar(
        this.tipo,
        {
          ...value,
          autorizacaoCredito: autorizado,
        },
        this.id || undefined,
      );
      this.feedback.sucesso(this.id ? 'Título atualizado.' : 'Título cadastrado.');
      this.router.navigate([this.rotaBase, salvos[0].id]);
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }

  autorizar(): void {
    const { adminUsuario, adminSenha } = this.form.getRawValue();
    if (!this.auth.validarAdministrador(adminUsuario, adminSenha)) {
      this.feedback.erro('Autorização administrativa inválida.');
      return;
    }
    this.autorizacaoVisivel = false;
    this.salvar(true);
  }
}
