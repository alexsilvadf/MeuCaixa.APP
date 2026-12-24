import { Component } from '@angular/core';
import { TituloList } from '../../shared/components/titulo-list';

@Component({
  selector: 'app-contas-pagar-list',
  imports: [TituloList],
  template: `<app-titulo-list tipo="pagar" />`,
})
export class ContasPagarListPage {}
