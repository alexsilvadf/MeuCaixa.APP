import { Injectable } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  constructor(
    private readonly messages: MessageService,
    private readonly confirmation: ConfirmationService,
  ) {}

  sucesso(detail: string, summary = 'Sucesso'): void {
    this.messages.add({ severity: 'success', summary, detail, life: 3500 });
  }

  erro(detail: string, summary = 'Não foi possível concluir'): void {
    this.messages.add({ severity: 'error', summary, detail, life: 5000 });
  }

  alerta(detail: string, summary = 'Atenção'): void {
    this.messages.add({ severity: 'warn', summary, detail, life: 4500 });
  }

  info(detail: string, summary = 'Informação'): void {
    this.messages.add({ severity: 'info', summary, detail, life: 3500 });
  }

  confirmar(message: string, accept: () => void, header = 'Confirmar operação'): void {
    this.confirmation.confirm({
      header,
      message,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Confirmar',
      rejectLabel: 'Cancelar',
      accept,
    });
  }
}
