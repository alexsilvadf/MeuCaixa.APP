import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';

@Component({
  selector: 'app-fornecedores-form',
  imports: [ReactiveFormsModule, RouterLink, Button, InputText, Select, Textarea, PageHeader],
  templateUrl: './fornecedores-form.html',
})
export class FornecedoresFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  id = '';
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];
  readonly form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    cpfCnpj: ['', Validators.required],
    telefone: [''],
    email: ['', Validators.email],
    endereco: [''],
    cidade: [''],
    estado: [''],
    observacoes: [''],
    situacao: ['Ativo', Validators.required],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.id) {
      return;
    }
    try {
      const atual = await this.cadastro.fornecedor(this.id);
      this.form.patchValue(atual);
    } catch (error) {
      this.feedback.erro(mensagemErro(error, 'Fornecedor não encontrado.'));
      this.router.navigateByUrl('/fornecedores');
    }
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    try {
      const salvo = await this.cadastro.salvarFornecedor({
        id: this.id,
        ...this.form.getRawValue(),
        situacao: this.form.controls.situacao.value as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Fornecedor salvo.');
      this.router.navigate(['/fornecedores', salvo.id]);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
