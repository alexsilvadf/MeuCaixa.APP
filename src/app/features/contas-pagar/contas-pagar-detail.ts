import { Component } from '@angular/core';
import { TituloDetail } from '../../shared/components/titulo-detail';

@Component({
  selector: 'app-contas-pagar-detail',
  imports: [TituloDetail],
  template: `<app-titulo-detail tipo="pagar" />`,
})
export class ContasPagarDetailPage {}
