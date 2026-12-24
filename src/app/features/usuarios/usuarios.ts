import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Usuario } from '../../shared/models/models';

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule, ReactiveFormsModule, Button, Dialog, InputText, Select, TableModule, PageHeader, StatusTag],
  templateUrl: './usuarios.html',
})
export class UsuariosPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  busca = '';
  itens: Usuario[] = [];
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

  get perfis() {
    return this.cadastro.perfis();
  }

  ngOnInit(): void {
    this.itens = this.cadastro.usuarios();
  }

  get filtrados() {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => `${item.nome} ${item.usuario} ${item.email}`.toLowerCase().includes(termo));
  }

  nomePerfil(id: string): string {
    return this.cadastro.perfil(id)?.nome ?? '-';
  }

  novo(): void {
    this.form.reset({ id: '', nome: '', usuario: '', email: '', senha: '', perfilId: this.perfis[0]?.id ?? '', situacao: 'Ativo' });
    this.dialog = true;
  }

  editar(item: Usuario): void {
    this.form.patchValue({ ...item, senha: '' });
    this.dialog = true;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    try {
      this.cadastro.salvarUsuario({
        ...this.form.getRawValue(),
        situacao: this.form.controls.situacao.value as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Usuário salvo.');
      this.dialog = false;
      this.itens = this.cadastro.usuarios();
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }

  excluir(item: Usuario): void {
    this.feedback.confirmar(`Excluir o usuário ${item.nome}?`, () => {
      try {
        this.cadastro.excluirUsuario(item.id);
        this.feedback.sucesso('Usuário excluído.');
        this.itens = this.cadastro.usuarios();
      } catch (error) {
        this.feedback.erro((error as Error).message);
      }
    });
  }
}
