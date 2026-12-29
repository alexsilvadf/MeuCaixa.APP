import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Button, Checkbox, InputText, Password, Message],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  erro = '';
  enviando = false;

  readonly form = this.fb.nonNullable.group({
    identificador: ['', Validators.required],
    senha: ['', Validators.required],
    manterConectado: [true],
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  async entrar(): Promise<void> {
    this.erro = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erro = 'Informe o usuário ou e-mail e a senha.';
      return;
    }
    const { identificador, senha, manterConectado } = this.form.getRawValue();
    this.enviando = true;
    try {
      const resultado = await this.auth.login(identificador, senha, manterConectado);
      if (!resultado.ok) {
        this.erro = resultado.mensagem ?? 'Não foi possível entrar.';
        return;
      }
      await this.router.navigateByUrl('/dashboard');
    } finally {
      this.enviando = false;
    }
  }
}
