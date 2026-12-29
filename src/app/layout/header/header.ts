import { Component, EventEmitter, Output } from '@angular/core';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { AuthService } from '../../core/auth/auth.service';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';

@Component({
  selector: 'app-header',
  imports: [Button],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  @Output() toggleMenu = new EventEmitter<void>();

  constructor(
    readonly auth: AuthService,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
    private readonly router: Router,
  ) {}

  sair(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  restaurar(): void {
    this.feedback.confirmar('Restaurar os dados originais da demonstração? As alterações atuais serão perdidas.', () => {
      void this.executarRestauracao();
    });
  }

  private async executarRestauracao(): Promise<void> {
    try {
      await this.cadastro.restaurarDemonstracao();
      this.feedback.sucesso('Dados da demonstração restaurados.');
      window.location.reload();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
