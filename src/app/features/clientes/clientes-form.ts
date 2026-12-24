import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { PageHeader } from '../../shared/components/page-header';

@Component({
  selector: 'app-clientes-form',
  imports: [ReactiveFormsModule, RouterLink, Button, InputNumber, InputText, Select, Textarea, PageHeader],
  templateUrl: './clientes-form.html',
})
export class ClientesFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  id = '';
  tipos = [
    { label: 'Pessoa física', value: 'Fisica' },
    { label: 'Pessoa jurídica', value: 'Juridica' },
  ];
  situacoes = [
    { label: 'Ativo', value: 'Ativo' },
    { label: 'Inativo', value: 'Inativo' },
  ];

  readonly form = this.fb.nonNullable.group({
    nome: ['', Validators.required],
    cpfCnpj: ['', Validators.required],
    tipoPessoa: ['Juridica', Validators.required],
    telefone: [''],
    whatsapp: [''],
    email: ['', Validators.email],
    cep: [''],
    endereco: [''],
    numero: [''],
    complemento: [''],
    bairro: [''],
    cidade: [''],
    estado: [''],
    observacoes: [''],
    situacao: ['Ativo', Validators.required],
    limiteCredito: [0, [Validators.required, Validators.min(0)]],
    prazoPadraoDias: [30, [Validators.required, Validators.min(0)]],
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    if (this.id) {
      const atual = this.cadastro.cliente(this.id);
      if (!atual) {
        this.feedback.erro('Cliente não encontrado.');
        this.router.navigateByUrl('/clientes');
        return;
      }
      this.form.patchValue(atual);
    }
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.feedback.erro('Preencha os campos obrigatórios.');
      return;
    }
    try {
      const salvo = this.cadastro.salvarCliente({
        id: this.id,
        ...this.form.getRawValue(),
        tipoPessoa: this.form.controls.tipoPessoa.value as 'Fisica' | 'Juridica',
        situacao: this.form.controls.situacao.value as 'Ativo' | 'Inativo',
      });
      this.feedback.sucesso('Cliente salvo.');
      this.router.navigate(['/clientes', salvo.id]);
    } catch (error) {
      this.feedback.erro((error as Error).message);
    }
  }
}
