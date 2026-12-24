import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import { RelatorioFiltro, RelatorioLinha, RelatorioResultado, Titulo } from '../../shared/models/models';
import { formatCurrencyBr, formatDateBr, roundMoney } from '../../shared/utils/format';
import { CadastroService } from './cadastro.service';
import { ContaSaldoService } from './conta-saldo.service';
import { CreditoService } from './credito.service';
import { TituloStatusService } from './titulo-status.service';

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
  constructor(
    private readonly store: DataStoreService,
    private readonly status: TituloStatusService,
    private readonly cadastro: CadastroService,
    private readonly credito: CreditoService,
    private readonly contas: ContaSaldoService,
  ) {}

  gerar(id: RelatorioId, filtro: RelatorioFiltro): RelatorioResultado {
    switch (id) {
      case 'receber':
        return this.titulos('Contas a receber', this.filtrarTitulos(this.store.snapshot().titulosReceber, filtro, 'receber'), 'Cliente');
      case 'pagar':
        return this.titulos('Contas a pagar', this.filtrarTitulos(this.store.snapshot().titulosPagar, filtro, 'pagar'), 'Fornecedor');
      case 'vencidos':
        return this.vencidos(filtro);
      case 'recebidos':
        return this.liquidados('Títulos recebidos', this.store.snapshot().titulosReceber, filtro, 'receber');
      case 'pagos':
        return this.liquidados('Títulos pagos', this.store.snapshot().titulosPagar, filtro, 'pagar');
      case 'fluxo':
        return this.fluxo(filtro);
      case 'extrato':
        return this.extrato(filtro);
      case 'credito':
        return this.posicaoCredito(filtro);
      case 'inadimplencia':
        return this.inadimplencia(filtro);
      case 'categorias':
        return this.porCategoria(filtro);
      case 'contas':
        return this.porConta(filtro);
    }
  }

  private titulos(titulo: string, lista: Titulo[], pessoaLabel: string): RelatorioResultado {
    const linhas: RelatorioLinha[] = lista.map((item) => ({
      documento: item.numeroDocumento,
      pessoa: this.nomePessoa(item),
      descricao: item.descricao,
      vencimento: formatDateBr(item.dataVencimento),
      vencimentoIso: item.dataVencimento,
      status: this.status.status(item),
      valor: item.valorTotal,
      saldo: item.saldoAberto,
      categoria: this.nomeCategoria(item.categoriaId),
    }));
    return {
      titulo,
      colunas: [
        { field: 'documento', header: 'Documento' },
        { field: 'pessoa', header: pessoaLabel },
        { field: 'descricao', header: 'Descrição' },
        { field: 'vencimento', header: 'Vencimento', tipo: 'data' },
        { field: 'status', header: 'Status', tipo: 'status' },
        { field: 'categoria', header: 'Categoria' },
        { field: 'valor', header: 'Valor', tipo: 'moeda' },
        { field: 'saldo', header: 'Saldo', tipo: 'moeda' },
      ],
      linhas,
      totais: {
        valor: roundMoney(lista.reduce((acc, item) => acc + item.valorTotal, 0)),
        saldo: roundMoney(lista.reduce((acc, item) => acc + item.saldoAberto, 0)),
      },
    };
  }

  private vencidos(filtro: RelatorioFiltro): RelatorioResultado {
    const receber = this.filtrarTitulos(this.store.snapshot().titulosReceber, filtro, 'receber').filter(
      (item) => this.status.status(item) === 'Vencido',
    );
    const pagar = this.filtrarTitulos(this.store.snapshot().titulosPagar, filtro, 'pagar').filter(
      (item) => this.status.status(item) === 'Vencido',
    );
    const linhas: RelatorioLinha[] = [
      ...receber.map((item) => this.linhaVencido(item, 'Receber')),
      ...pagar.map((item) => this.linhaVencido(item, 'Pagar')),
    ];
    return {
      titulo: 'Títulos vencidos',
      colunas: [
        { field: 'tipo', header: 'Tipo' },
        { field: 'documento', header: 'Documento' },
        { field: 'pessoa', header: 'Cliente/Fornecedor' },
        { field: 'vencimento', header: 'Vencimento' },
        { field: 'saldo', header: 'Saldo', tipo: 'moeda' },
      ],
      linhas,
      totais: { saldo: roundMoney([...receber, ...pagar].reduce((acc, item) => acc + item.saldoAberto, 0)) },
    };
  }

  private liquidados(titulo: string, origem: Titulo[], filtro: RelatorioFiltro, tipo: 'receber' | 'pagar'): RelatorioResultado {
    const lista = this.filtrarTitulos(origem, filtro, tipo).filter((item) => this.status.isLiquidado(item));
    const linhas: RelatorioLinha[] = [];
    for (const item of lista) {
      for (const liq of item.liquidacoes.filter((mov) => mov.data >= filtro.inicio && mov.data <= filtro.fim)) {
        if (filtro.contaFinanceiraId && liq.contaFinanceiraId !== filtro.contaFinanceiraId) {
          continue;
        }
        if (filtro.formaId && liq.formaId !== filtro.formaId) {
          continue;
        }
        linhas.push({
          documento: item.numeroDocumento,
          pessoa: this.nomePessoa(item),
          data: formatDateBr(liq.data),
          conta: this.nomeConta(liq.contaFinanceiraId),
          valor: liq.valor,
        });
      }
    }
    return {
      titulo,
      colunas: [
        { field: 'documento', header: 'Documento' },
        { field: 'pessoa', header: tipo === 'receber' ? 'Cliente' : 'Fornecedor' },
        { field: 'data', header: 'Data' },
        { field: 'conta', header: 'Conta' },
        { field: 'valor', header: 'Valor', tipo: 'moeda' },
      ],
      linhas,
      totais: { valor: roundMoney(linhas.reduce((acc, item) => acc + Number(item['valor'] ?? 0), 0)) },
    };
  }

  private fluxo(filtro: RelatorioFiltro): RelatorioResultado {
    const movimentos = this.filtrarMovimentos(filtro);
    const linhas = movimentos.map((item) => ({
      data: formatDateBr(item.data),
      natureza: item.natureza,
      tipo: item.tipo === 'Entrada' ? 'Entrada' : 'Saída',
      descricao: item.descricao,
      origem: item.origem,
      valor: item.valor,
    }));
    const realizados = movimentos.filter((item) => item.natureza === 'Realizado');
    return {
      titulo: 'Fluxo de caixa',
      colunas: [
        { field: 'data', header: 'Data' },
        { field: 'natureza', header: 'Natureza' },
        { field: 'tipo', header: 'Tipo' },
        { field: 'descricao', header: 'Descrição' },
        { field: 'origem', header: 'Origem' },
        { field: 'valor', header: 'Valor', tipo: 'moeda' },
      ],
      linhas,
      totais: {
        entradas: roundMoney(realizados.filter((item) => item.tipo === 'Entrada').reduce((acc, item) => acc + item.valor, 0)),
        saidas: roundMoney(realizados.filter((item) => item.tipo === 'Saida').reduce((acc, item) => acc + item.valor, 0)),
      },
    };
  }

  private extrato(filtro: RelatorioFiltro): RelatorioResultado {
    const movimentos = this.filtrarMovimentos(filtro).filter((item) => item.natureza === 'Realizado');
    let saldo = 0;
    if (filtro.contaFinanceiraId) {
      const conta = this.cadastro.contaFinanceira(filtro.contaFinanceiraId);
      saldo = conta?.saldoInicial ?? 0;
      const anteriores = this.store
        .snapshot()
        .movimentacoes.filter(
          (item) =>
            item.natureza === 'Realizado' &&
            item.contaFinanceiraId === filtro.contaFinanceiraId &&
            item.data < filtro.inicio,
        );
      saldo = roundMoney(saldo + anteriores.reduce((acc, item) => acc + (item.tipo === 'Entrada' ? item.valor : -item.valor), 0));
    }
    const linhas = movimentos.map((item) => {
      saldo = roundMoney(saldo + (item.tipo === 'Entrada' ? item.valor : -item.valor));
      return {
        data: formatDateBr(item.data),
        conta: this.nomeConta(item.contaFinanceiraId),
        descricao: item.descricao,
        entrada: item.tipo === 'Entrada' ? item.valor : 0,
        saida: item.tipo === 'Saida' ? item.valor : 0,
        saldo,
      };
    });
    return {
      titulo: 'Extrato financeiro',
      colunas: [
        { field: 'data', header: 'Data' },
        { field: 'conta', header: 'Conta' },
        { field: 'descricao', header: 'Descrição' },
        { field: 'entrada', header: 'Entrada', tipo: 'moeda' },
        { field: 'saida', header: 'Saída', tipo: moedaTipo() },
        { field: 'saldo', header: 'Saldo', tipo: 'moeda' },
      ],
      linhas,
      totais: {
        entrada: roundMoney(linhas.reduce((acc, item) => acc + Number(item['entrada'] ?? 0), 0)),
        saida: roundMoney(linhas.reduce((acc, item) => acc + Number(item['saida'] ?? 0), 0)),
      },
    };
  }

  private posicaoCredito(filtro: RelatorioFiltro): RelatorioResultado {
    const clientes = this.cadastro.clientes().filter((item) => !filtro.clienteId || item.id === filtro.clienteId);
    const linhas = clientes.map((cliente) => {
      const credito = this.credito.calcular(cliente);
      return {
        cliente: cliente.nome,
        limite: credito.limite,
        utilizado: credito.utilizado,
        disponivel: credito.disponivel,
        prazo: credito.prazoPadraoDias,
        situacao: credito.situacao,
      };
    });
    return {
      titulo: 'Posição de crédito dos clientes',
      colunas: [
        { field: 'cliente', header: 'Cliente' },
        { field: 'limite', header: 'Limite', tipo: 'moeda' },
        { field: 'utilizado', header: 'Utilizado', tipo: 'moeda' },
        { field: 'disponivel', header: 'Disponível', tipo: 'moeda' },
        { field: 'prazo', header: 'Prazo (dias)' },
        { field: 'situacao', header: 'Situação', tipo: 'status' },
      ],
      linhas,
      totais: {
        limite: roundMoney(linhas.reduce((acc, item) => acc + Number(item['limite'] ?? 0), 0)),
        utilizado: roundMoney(linhas.reduce((acc, item) => acc + Number(item['utilizado'] ?? 0), 0)),
        disponivel: roundMoney(linhas.reduce((acc, item) => acc + Number(item['disponivel'] ?? 0), 0)),
      },
    };
  }

  private inadimplencia(filtro: RelatorioFiltro): RelatorioResultado {
    const vencidos = this.store
      .snapshot()
      .titulosReceber.filter((item) => this.status.status(item) === 'Vencido')
      .filter((item) => !filtro.clienteId || item.pessoaId === filtro.clienteId)
      .filter((item) => item.dataVencimento >= filtro.inicio && item.dataVencimento <= filtro.fim);
    const grupos = new Map<string, { cliente: string; quantidade: number; saldo: number }>();
    for (const titulo of vencidos) {
      const atual = grupos.get(titulo.pessoaId) ?? { cliente: this.nomePessoa(titulo), quantidade: 0, saldo: 0 };
      atual.quantidade += 1;
      atual.saldo = roundMoney(atual.saldo + titulo.saldoAberto);
      grupos.set(titulo.pessoaId, atual);
    }
    const linhas = [...grupos.values()].map((item) => ({
      cliente: item.cliente,
      quantidade: item.quantidade,
      saldo: item.saldo,
    }));
    return {
      titulo: 'Inadimplência por cliente',
      colunas: [
        { field: 'cliente', header: 'Cliente' },
        { field: 'quantidade', header: 'Títulos vencidos' },
        { field: 'saldo', header: 'Saldo vencido', tipo: 'moeda' },
      ],
      linhas,
      totais: {
        quantidade: linhas.reduce((acc, item) => acc + Number(item['quantidade'] ?? 0), 0),
        saldo: roundMoney(linhas.reduce((acc, item) => acc + Number(item['saldo'] ?? 0), 0)),
      },
      subtotais: linhas.map((item) => ({ grupo: String(item['cliente']), totais: { saldo: Number(item['saldo'] ?? 0) } })),
    };
  }

  private porCategoria(filtro: RelatorioFiltro): RelatorioResultado {
    const movimentos = this.filtrarMovimentos(filtro).filter((item) => item.natureza === 'Realizado');
    const grupos = new Map<string, { categoria: string; receitas: number; despesas: number }>();
    for (const mov of movimentos) {
      const nome = this.nomeCategoria(mov.categoriaId) || 'Sem categoria';
      const atual = grupos.get(nome) ?? { categoria: nome, receitas: 0, despesas: 0 };
      if (mov.tipo === 'Entrada') {
        atual.receitas = roundMoney(atual.receitas + mov.valor);
      } else {
        atual.despesas = roundMoney(atual.despesas + mov.valor);
      }
      grupos.set(nome, atual);
    }
    const linhas = [...grupos.values()].map((item) => ({
      categoria: item.categoria,
      receitas: item.receitas,
      despesas: item.despesas,
      resultado: roundMoney(item.receitas - item.despesas),
    }));
    return {
      titulo: 'Receitas e despesas por categoria',
      colunas: [
        { field: 'categoria', header: 'Categoria' },
        { field: 'receitas', header: 'Receitas', tipo: 'moeda' },
        { field: 'despesas', header: 'Despesas', tipo: 'moeda' },
        { field: 'resultado', header: 'Resultado', tipo: 'moeda' },
      ],
      linhas,
      totais: {
        receitas: roundMoney(linhas.reduce((acc, item) => acc + Number(item['receitas'] ?? 0), 0)),
        despesas: roundMoney(linhas.reduce((acc, item) => acc + Number(item['despesas'] ?? 0), 0)),
        resultado: roundMoney(linhas.reduce((acc, item) => acc + Number(item['resultado'] ?? 0), 0)),
      },
    };
  }

  private porConta(filtro: RelatorioFiltro): RelatorioResultado {
    const movimentos = this.filtrarMovimentos(filtro);
    const linhas = movimentos.map((item) => ({
      conta: this.nomeConta(item.contaFinanceiraId) || 'Não informada',
      data: formatDateBr(item.data),
      natureza: item.natureza,
      descricao: item.descricao,
      valor: item.tipo === 'Entrada' ? item.valor : -item.valor,
    }));
    return {
      titulo: 'Movimentações por conta financeira',
      colunas: [
        { field: 'conta', header: 'Conta' },
        { field: 'data', header: 'Data' },
        { field: 'natureza', header: 'Natureza' },
        { field: 'descricao', header: 'Descrição' },
        { field: 'valor', header: 'Valor', tipo: 'moeda' },
      ],
      linhas,
      totais: { valor: roundMoney(linhas.reduce((acc, item) => acc + Number(item['valor'] ?? 0), 0)) },
      subtotais: this.contas.saldos().map((conta) => ({ grupo: conta.nome, totais: { saldoAtual: conta.saldoAtual } })),
    };
  }

  private filtrarTitulos(lista: Titulo[], filtro: RelatorioFiltro, tipo: 'receber' | 'pagar'): Titulo[] {
    return lista.filter((item) => {
      if (item.dataVencimento < filtro.inicio || item.dataVencimento > filtro.fim) {
        return false;
      }
      if (tipo === 'receber' && filtro.clienteId && item.pessoaId !== filtro.clienteId) {
        return false;
      }
      if (tipo === 'pagar' && filtro.fornecedorId && item.pessoaId !== filtro.fornecedorId) {
        return false;
      }
      if (filtro.status && this.status.status(item) !== filtro.status) {
        return false;
      }
      if (filtro.categoriaId && item.categoriaId !== filtro.categoriaId) {
        return false;
      }
      if (filtro.centroCustoId && item.centroCustoId !== filtro.centroCustoId) {
        return false;
      }
      if (filtro.formaId && item.formaId !== filtro.formaId) {
        return false;
      }
      return true;
    });
  }

  private filtrarMovimentos(filtro: RelatorioFiltro) {
    return this.store
      .snapshot()
      .movimentacoes.filter((item) => item.data >= filtro.inicio && item.data <= filtro.fim)
      .filter((item) => !filtro.contaFinanceiraId || item.contaFinanceiraId === filtro.contaFinanceiraId)
      .filter((item) => !filtro.categoriaId || item.categoriaId === filtro.categoriaId)
      .sort((a, b) => a.data.localeCompare(b.data));
  }

  private linhaVencido(item: Titulo, tipo: string): RelatorioLinha {
    return {
      tipo,
      documento: item.numeroDocumento,
      pessoa: this.nomePessoa(item),
      vencimento: formatDateBr(item.dataVencimento),
      saldo: item.saldoAberto,
    };
  }

  private nomePessoa(titulo: Titulo): string {
    if (titulo.tipo === 'receber') {
      return this.cadastro.cliente(titulo.pessoaId)?.nome ?? 'Cliente';
    }
    return this.cadastro.fornecedor(titulo.pessoaId)?.nome ?? 'Fornecedor';
  }

  private nomeCategoria(id: string): string {
    return this.cadastro.categorias().find((item) => item.id === id)?.nome ?? '';
  }

  private nomeConta(id: string): string {
    return this.cadastro.contaFinanceira(id)?.nome ?? '';
  }
}

function moedaTipo(): 'moeda' {
  return 'moeda';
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
