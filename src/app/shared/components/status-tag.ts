import { Component, Input } from '@angular/core';
import { Tag } from 'primeng/tag';

@Component({
  selector: 'app-status-tag',
  imports: [Tag],
  template: `<p-tag [value]="status" [severity]="severity" />`,
})
export class StatusTag {
  @Input({ required: true }) status = '';

  get severity(): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const value = this.status.toLowerCase();
    if (value.includes('vencid') || value.includes('inadimpl') || value.includes('bloqueado') || value.includes('cancel')) {
      return 'danger';
    }
    if (value.includes('parcial') || value.includes('atenção') || value.includes('pendente')) {
      return 'warn';
    }
    if (value.includes('recebido') || value.includes('pago') || value.includes('ativo') || value.includes('regular')) {
      return 'success';
    }
    if (value.includes('inativo')) {
      return 'secondary';
    }
    return 'info';
  }
}
