import { Component } from '@angular/core';
import { TituloForm } from '../../shared/components/titulo-form';

@Component({
  selector: 'app-contas-receber-form',
  imports: [TituloForm],
  template: `<app-titulo-form tipo="receber" />`,
})
export class ContasReceberFormPage {}
