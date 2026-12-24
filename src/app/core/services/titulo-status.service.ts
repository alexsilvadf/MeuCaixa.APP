import { Injectable } from '@angular/core';
import { StatusTitulo, TipoTitulo, Titulo } from '../../shared/models/models';
import { roundMoney, todayIso } from '../../shared/utils/format';

@Injectable({ providedIn: 'root' })
export class TituloStatusService {
  status(titulo: Titulo, hoje = todayIso()): StatusTitulo {
    if (titulo.cancelado) {
      return 'Cancelado';
    }
    if (titulo.saldoAberto <= 0) {
      return titulo.tipo === 'receber' ? 'Recebido' : 'Pago';
    }
    if (titulo.dataVencimento < hoje) {
      return 'Vencido';
    }
    if (titulo.liquidacoes.length > 0) {
      return titulo.tipo === 'receber' ? 'Parcialmente recebido' : 'Parcialmente pago';
    }
    return 'Pendente';
  }

  isAberto(titulo: Titulo): boolean {
    return !titulo.cancelado && titulo.saldoAberto > 0;
  }

  isLiquidado(titulo: Titulo): boolean {
    return !titulo.cancelado && titulo.saldoAberto <= 0;
  }

  valorTotal(valorOriginal: number, desconto: number, juros: number, multa: number): number {
    return roundMoney(valorOriginal - desconto + juros + multa);
  }

  liquidado(titulo: Titulo): number {
    return roundMoney(titulo.liquidacoes.reduce((acc, item) => acc + item.valor, 0));
  }

  labelTipo(tipo: TipoTitulo): string {
    return tipo === 'receber' ? 'Conta a receber' : 'Conta a pagar';
  }
}
