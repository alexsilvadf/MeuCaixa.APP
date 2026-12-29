import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Perfil, Usuario } from '../../shared/models/models';

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule, ReactiveFormsModule, Button, Dialog, InputText, Select, TableModule, PageHeader, StatusTag],
  templateUrl: './usuarios.html',
})
export class UsuariosPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  busca = '';
  itens: Usuario[] = [];
  perfis: Perfil[] = [];
  dialog = false;
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];
  readonly form = this.fb.nonNullable.group({
    id: [''],
    nome: ['', Validators.required],
    usuario: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    senha: [''],
    perfilId: ['', Validators.required],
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
      const [usuarios, perfis] = await Promise.all([this.cadastro.usuarios(), this.cadastro.perfis()]);
      this.itens = usuarios;
      this.perfis = perfis;
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  get filtrados() {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => `${item.nome} ${item.usuario} ${item.email}`.toLowerCase().includes(termo));
  }

  nomePerfil(id: string): string {
    return this.perfis.find((item) => item.id === id)?.nome ?? '-';
  }

  novo(): void {
    this.form.reset({ id: '', nome: '', usuario: '', email: '', senha: '', perfilId: this.perfis[0]?.id ?? '', situacao: 'Ativo' });
    this.dialog = true;
  }

  editar(item: Usuario): void {
    this.form.patchValue({ ...item, senha: '' });
    this.dialog = true;
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    try {
      await this.cadastro.salvarUsuario({
        ...this.form.getRawValue(),
        situacao: this.form.controls.situacao.value as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Usuário salvo.');
      this.dialog = false;
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excluir(item: Usuario): void {
    this.feedback.confirmar(`Excluir o usuário ${item.nome}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: Usuario): Promise<void> {
    try {
      await this.cadastro.excluirUsuario(item.id);
      this.feedback.sucesso('Usuário excluído.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
