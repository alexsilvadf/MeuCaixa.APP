import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
import { RelatorioFiltro, RelatorioResultado } from '../../shared/models/models';
import { formatCurrencyBr } from '../../shared/utils/format';

export const RELATORIOS = [
  { id: 'receber', nome: 'Contas a receber' },
  { id: 'pagar', nome: 'Contas a pagar' },
  { id: 'vencidos', nome: 'Títulos vencidos' },
  { id: 'recebidos', nome: 'Títulos recebidos' },
  { id: 'pagos', nome: 'Títulos pagos' },
  { id: 'fluxo', nome: 'Fluxo de caixa' },
  { id: 'extrato', nome: 'Extrato financeiro' },
  { id: 'credito', nome: 'Posição de crédito dos clientes' },
  { id: 'inadimplencia', nome: 'Inadimplência por cliente' },
  { id: 'categorias', nome: 'Receitas e despesas por categoria' },
  { id: 'contas', nome: 'Movimentações por conta financeira' },
] as const;

export type RelatorioId = (typeof RELATORIOS)[number]['id'];

@Injectable({ providedIn: 'root' })
export class RelatorioService {
  constructor(private readonly api: ApiClient) {}

  gerar(id: RelatorioId, filtro: RelatorioFiltro): Promise<RelatorioResultado> {
    return this.api.get<RelatorioResultado>(`/api/Relatorios/${id}`, {
      inicio: filtro.inicio,
      fim: filtro.fim,
      clienteId: filtro.clienteId,
      fornecedorId: filtro.fornecedorId,
      status: filtro.status,
      categoriaId: filtro.categoriaId,
      centroCustoId: filtro.centroCustoId,
      contaFinanceiraId: filtro.contaFinanceiraId,
      formaId: filtro.formaId,
    });
  }
}

export function formatarCelula(valor: string | number | null, tipo?: string): string {
  if (valor === null || valor === undefined) {
    return '';
  }
  if (tipo === 'moeda') {
    return formatCurrencyBr(Number(valor));
  }
  return String(valor);
}
