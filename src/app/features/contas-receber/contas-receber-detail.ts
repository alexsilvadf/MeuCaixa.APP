import { Component } from '@angular/core';
import { TituloDetail } from '../../shared/components/titulo-detail';

@Component({
  selector: 'app-contas-receber-detail',
  imports: [TituloDetail],
  template: `<app-titulo-detail tipo="receber" />`,
})
export class ContasReceberDetailPage {}
