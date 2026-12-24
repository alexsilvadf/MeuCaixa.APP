import { Component } from '@angular/core';
import { TituloList } from '../../shared/components/titulo-list';

@Component({
  selector: 'app-contas-receber-list',
  imports: [TituloList],
  template: `<app-titulo-list tipo="receber" />`,
})
export class ContasReceberListPage {}
