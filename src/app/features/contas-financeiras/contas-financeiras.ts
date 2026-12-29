import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { ContaSaldoService } from '../../core/services/conta-saldo.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { ContaFinanceira } from '../../shared/models/models';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';

@Component({
  selector: 'app-contas-financeiras',
  imports: [FormsModule, ReactiveFormsModule, Button, Dialog, InputNumber, InputText, Select, TableModule, PageHeader, StatusTag, MoedaPipe],
  templateUrl: './contas-financeiras.html',
})
export class ContasFinanceirasPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  busca = '';
  itens: Array<ContaFinanceira & { saldoAtual: number }> = [];
  dialog = false;
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];
  readonly form = this.fb.nonNullable.group({
    id: [''],
    nome: ['', Validators.required],
    banco: ['', Validators.required],
    agencia: [''],
    numero: [''],
    tipo: ['Conta corrente', Validators.required],
    saldoInicial: [0, [Validators.required, Validators.min(0)]],
    situacao: ['Ativo', Validators.required],
  });

  constructor(
    private readonly cadastro: CadastroService,
    private readonly saldos: ContaSaldoService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    try {
      this.itens = await this.saldos.saldos();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  get filtrados() {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => `${item.nome} ${item.banco} ${item.numero}`.toLowerCase().includes(termo));
  }

  novo(): void {
    this.form.reset({ id: '', nome: '', banco: '', agencia: '', numero: '', tipo: 'Conta corrente', saldoInicial: 0, situacao: 'Ativo' });
    this.dialog = true;
  }

  editar(item: ContaFinanceira): void {
    this.form.patchValue(item);
    this.dialog = true;
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    try {
      await this.cadastro.salvarContaFinanceira({
        ...this.form.getRawValue(),
        situacao: this.form.controls.situacao.value as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Conta financeira salva.');
      this.dialog = false;
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excluir(item: ContaFinanceira): void {
    this.feedback.confirmar(`Excluir a conta ${item.nome}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: ContaFinanceira): Promise<void> {
    try {
      await this.cadastro.excluirContaFinanceira(item.id);
      this.feedback.sucesso('Conta excluída.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
