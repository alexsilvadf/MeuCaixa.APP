import { Component } from '@angular/core';
import { TituloForm } from '../../shared/components/titulo-form';

@Component({
  selector: 'app-contas-pagar-form',
  imports: [TituloForm],
  template: `<app-titulo-form tipo="pagar" />`,
})
export class ContasPagarFormPage {}
