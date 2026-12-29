import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { CadastroAuxiliarTipo } from '../../shared/models/models';

const TITULOS: Record<CadastroAuxiliarTipo, string> = {
  categorias: 'Categorias financeiras',
  centrosCusto: 'Centros de custo',
  formasPagamento: 'Formas de pagamento',
  formasRecebimento: 'Formas de recebimento',
  tiposDocumento: 'Tipos de documentos',
  condicoesPagamento: 'Condições de pagamento',
};

@Component({
  selector: 'app-cadastros',
  imports: [FormsModule, ReactiveFormsModule, Button, Dialog, InputNumber, InputText, Select, TableModule, PageHeader, StatusTag],
  templateUrl: './cadastros.html',
})
export class CadastrosPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  tipo: CadastroAuxiliarTipo = 'categorias';
  busca = '';
  itens: Array<Record<string, unknown>> = [];
  dialog = false;
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];
  tiposCategoria = [
    { label: 'Receita', value: 'Receita' },
    { label: 'Despesa', value: 'Despesa' },
    { label: 'Ambos', value: 'Ambos' },
  ];
  readonly form = this.fb.nonNullable.group({
    id: [''],
    nome: ['', Validators.required],
    codigo: [''],
    tipo: ['Ambos'],
    parcelas: [1],
    intervaloDias: [0],
    situacao: ['Ativo', Validators.required],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  get titulo(): string {
    return TITULOS[this.tipo];
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.tipo = (params.get('tipo') as CadastroAuxiliarTipo) || 'categorias';
      void this.carregar();
    });
  }

  async carregar(): Promise<void> {
    try {
      this.itens = await this.cadastro.listarAuxiliar(this.tipo);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  get filtrados() {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => JSON.stringify(item).toLowerCase().includes(termo));
  }

  novo(): void {
    this.form.reset({ id: '', nome: '', codigo: '', tipo: 'Ambos', parcelas: 1, intervaloDias: 0, situacao: 'Ativo' });
    this.dialog = true;
  }

  editar(item: Record<string, unknown>): void {
    this.form.patchValue({
      id: String(item['id'] ?? ''),
      nome: String(item['nome'] ?? ''),
      codigo: String(item['codigo'] ?? ''),
      tipo: String(item['tipo'] ?? 'Ambos'),
      parcelas: Number(item['parcelas'] ?? 1),
      intervaloDias: Number(item['intervaloDias'] ?? 0),
      situacao: String(item['situacao'] ?? 'Ativo'),
    });
    this.dialog = true;
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Informe o nome.');
      return;
    }
    try {
      await this.cadastro.salvarAuxiliar(this.tipo, this.form.getRawValue());
      this.feedback.sucesso('Cadastro salvo.');
      this.dialog = false;
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excluir(item: Record<string, unknown>): void {
    this.feedback.confirmar(`Excluir ${item['nome']}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: Record<string, unknown>): Promise<void> {
    try {
      await this.cadastro.excluirAuxiliar(this.tipo, String(item['id']));
      this.feedback.sucesso('Registro excluído.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
