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
import { mensagemErro } from '../../core/api/api-error';
import { Categoria, CentroCusto, CondicaoPagamento, FormaFinanceira, TipoDocumento, TipoTitulo } from '../models/models';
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
  tiposDocumento: TipoDocumento[] = [];
  formas: FormaFinanceira[] = [];
  categorias: Categoria[] = [];
  centros: CentroCusto[] = [];
  condicoes: CondicaoPagamento[] = [];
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

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    try {
      const [pessoas, tipos, formas, categorias, centros, condicoes] = await Promise.all([
        this.tipo === 'receber' ? this.cadastro.clientes() : this.cadastro.fornecedores(),
        this.cadastro.tiposDocumento(),
        this.tipo === 'receber' ? this.cadastro.formasRecebimento() : this.cadastro.formasPagamento(),
        this.cadastro.categorias(),
        this.cadastro.centrosCusto(),
        this.cadastro.condicoesPagamento(),
      ]);
      this.pessoas = pessoas.filter((item) => item.situacao === 'Ativo').map((item) => ({ id: item.id, nome: item.nome }));
      this.tiposDocumento = tipos.filter((item) => item.situacao === 'Ativo');
      this.formas = formas.filter((item) => item.situacao === 'Ativo');
      this.categorias = categorias.filter((item) => item.situacao === 'Ativo');
      this.centros = centros.filter((item) => item.situacao === 'Ativo');
      this.condicoes = condicoes.filter((item) => item.situacao === 'Ativo');

      this.id = this.route.snapshot.paramMap.get('id') ?? '';
      if (this.id && this.id !== 'novo') {
        const atual = await this.titulos.obter(this.tipo, this.id);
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
    } catch (error) {
      this.feedback.erro(mensagemErro(error, 'Título não encontrado.'));
      this.router.navigateByUrl(this.rotaBase);
    }
  }

  async salvar(autorizado = false): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    const value = this.form.getRawValue();
    if (this.tipo === 'receber' && !autorizado) {
      const total = value.valorOriginal - value.desconto + value.juros + value.multa;
      try {
        const validacao = await this.credito.validarVendaPrazo(value.pessoaId, total, this.id || undefined);
        if (!validacao.permitido) {
          this.creditoMensagem = validacao.mensagem;
          this.autorizacaoVisivel = true;
          return;
        }
      } catch (error) {
        this.feedback.erro(mensagemErro(error));
        return;
      }
    }

    try {
      const salvos = await this.titulos.salvar(
        this.tipo,
        {
          ...value,
          autorizacaoCredito: autorizado,
          autorizacaoUsuario: autorizado ? value.adminUsuario : undefined,
          autorizacaoSenha: autorizado ? value.adminSenha : undefined,
        },
        this.id || undefined,
      );
      this.feedback.sucesso(this.id ? 'Título atualizado.' : 'Título cadastrado.');
      this.router.navigate([this.rotaBase, salvos[0].id]);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  async autorizar(): Promise<void> {
    const { adminUsuario, adminSenha } = this.form.getRawValue();
    if (!(await this.auth.validarAdministrador(adminUsuario, adminSenha))) {
      this.feedback.erro('Autorização administrativa inválida.');
      return;
    }
    this.autorizacaoVisivel = false;
    await this.salvar(true);
  }
}
