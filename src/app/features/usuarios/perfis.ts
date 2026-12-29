import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Textarea } from 'primeng/textarea';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Perfil } from '../../shared/models/models';

@Component({
  selector: 'app-perfis',
  imports: [FormsModule, ReactiveFormsModule, Button, Dialog, InputText, Select, TableModule, Textarea, PageHeader, StatusTag],
  templateUrl: './perfis.html',
})
export class PerfisPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  itens: Perfil[] = [];
  dialog = false;
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];
  readonly form = this.fb.nonNullable.group({
    id: [''],
    nome: ['', Validators.required],
    descricao: [''],
    permissoesTexto: ['dashboard,contas-receber,contas-pagar'],
    situacao: ['Ativo', Validators.required],
  });

  constructor(
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    try {
      this.itens = await this.cadastro.perfis();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  novo(): void {
    this.form.reset({ id: '', nome: '', descricao: '', permissoesTexto: 'dashboard', situacao: 'Ativo' });
    this.dialog = true;
  }

  editar(item: Perfil): void {
    this.form.patchValue({
      id: item.id,
      nome: item.nome,
      descricao: item.descricao,
      permissoesTexto: item.permissoes.join(','),
      situacao: item.situacao,
    });
    this.dialog = true;
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Informe o nome do perfil.');
      return;
    }
    const value = this.form.getRawValue();
    try {
      await this.cadastro.salvarPerfil({
        id: value.id,
        nome: value.nome,
        descricao: value.descricao,
        permissoes: value.permissoesTexto.split(',').map((item) => item.trim()).filter(Boolean),
        situacao: value.situacao as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Perfil salvo.');
      this.dialog = false;
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excluir(item: Perfil): void {
    this.feedback.confirmar(`Excluir o perfil ${item.nome}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: Perfil): Promise<void> {
    try {
      await this.cadastro.excluirPerfil(item.id);
      this.feedback.sucesso('Perfil excluído.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
