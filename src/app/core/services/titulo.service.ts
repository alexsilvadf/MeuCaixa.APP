import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import {
  HistoricoItem,
  LiquidacaoFormValue,
  TipoTitulo,
  Titulo,
  TituloFormValue,
} from '../../shared/models/models';
import { addDaysIso, newId, nowIso, roundMoney, toIsoDate, todayIso } from '../../shared/utils/format';
import { AuthService } from '../auth/auth.service';
import { CadastroService } from './cadastro.service';
import { CreditoService } from './credito.service';
import { TituloStatusService } from './titulo-status.service';

@Injectable({ providedIn: 'root' })
export class TituloService {
  constructor(
    private readonly store: DataStoreService,
    private readonly status: TituloStatusService,
    private readonly credito: CreditoService,
    private readonly cadastro: CadastroService,
    private readonly auth: AuthService,
  ) {}

  listar(tipo: TipoTitulo): Titulo[] {
    const db = this.store.snapshot();
    return tipo === 'receber' ? db.titulosReceber : db.titulosPagar;
  }

  obter(tipo: TipoTitulo, id: string): Titulo | undefined {
    return this.listar(tipo).find((item) => item.id === id);
  }

  porPessoa(tipo: TipoTitulo, pessoaId: string): Titulo[] {
    return this.listar(tipo).filter((item) => item.pessoaId === pessoaId);
  }

  salvar(tipo: TipoTitulo, form: TituloFormValue, id?: string): Titulo[] {
    this.validarFormulario(form);
    const valorTotal = this.status.valorTotal(form.valorOriginal, form.desconto, form.juros, form.multa);
    if (valorTotal < 0) {
      throw new Error('O valor total não pode ser negativo.');
    }

    if (tipo === 'receber') {
      const validacao = this.credito.validarVendaPrazo(form.pessoaId, valorTotal, id);
      if (!validacao.permitido && !form.autorizacaoCredito) {
        throw new Error(validacao.mensagem);
      }
    }

    if (id) {
      const atual = this.obter(tipo, id);
      if (!atual) {
        throw new Error('Título não encontrado.');
      }
      if (this.status.isLiquidado(atual)) {
        throw new Error('Títulos liquidados não podem ser editados.');
      }
      if (atual.cancelado) {
        throw new Error('Títulos cancelados não podem ser editados.');
      }
      const liquidado = this.status.liquidado(atual);
      if (valorTotal < liquidado) {
        throw new Error('O valor total não pode ser menor que o valor já liquidado.');
      }
      const atualizado: Titulo = {
        ...atual,
        pessoaId: form.pessoaId,
        descricao: form.descricao.trim(),
        numeroDocumento: form.numeroDocumento.trim(),
        tipoDocumentoId: form.tipoDocumentoId,
        dataEmissao: toIsoDate(form.dataEmissao),
        dataVencimento: toIsoDate(form.dataVencimento),
        valorOriginal: roundMoney(form.valorOriginal),
        desconto: roundMoney(form.desconto),
        juros: roundMoney(form.juros),
        multa: roundMoney(form.multa),
        valorTotal,
        saldoAberto: roundMoney(valorTotal - liquidado),
        formaId: form.formaId,
        categoriaId: form.categoriaId,
        centroCustoId: form.centroCustoId,
        observacoes: form.observacoes ?? '',
        autorizacaoCredito: !!form.autorizacaoCredito,
        historico: [...atual.historico, this.historico('Edição', 'Título atualizado.')],
      };
      this.persistir(tipo, atualizado);
      this.sincronizarPrevisto(atualizado);
      return [atualizado];
    }

    const condicao = form.condicaoPagamentoId
      ? this.cadastro.condicoesPagamento().find((item) => item.id === form.condicaoPagamentoId)
      : undefined;
    const parcelas = Math.max(condicao?.parcelas ?? 1, 1);
    const intervalo = condicao?.intervaloDias ?? 0;
    return this.gerarParcelasInterno(tipo, form, valorTotal, parcelas, intervalo);
  }

  gerarParcelas(tipo: TipoTitulo, id: string, quantidade: number, intervaloDias: number): Titulo[] {
    const atual = this.obter(tipo, id);
    if (!atual) {
      throw new Error('Título não encontrado.');
    }
    if (atual.liquidacoes.length > 0 || atual.cancelado) {
      throw new Error('Somente títulos em aberto e sem liquidação podem ser parcelados.');
    }
    if (quantidade < 2) {
      throw new Error('Informe ao menos 2 parcelas.');
    }
    if (intervaloDias < 1) {
      throw new Error('O intervalo entre parcelas deve ser de pelo menos 1 dia.');
    }

    this.excluir(tipo, id, false);
    const form: TituloFormValue = {
      pessoaId: atual.pessoaId,
      descricao: atual.descricao,
      numeroDocumento: atual.numeroDocumento,
      tipoDocumentoId: atual.tipoDocumentoId,
      dataEmissao: atual.dataEmissao,
      dataVencimento: atual.dataVencimento,
      valorOriginal: atual.valorOriginal,
      desconto: atual.desconto,
      juros: atual.juros,
      multa: atual.multa,
      formaId: atual.formaId,
      categoriaId: atual.categoriaId,
      centroCustoId: atual.centroCustoId,
      observacoes: atual.observacoes,
      autorizacaoCredito: true,
    };
    return this.gerarParcelasInterno(tipo, form, atual.valorTotal, quantidade, intervaloDias, atual.grupoParcelasId || atual.id);
  }

  duplicar(tipo: TipoTitulo, id: string): Titulo {
    const atual = this.obter(tipo, id);
    if (!atual) {
      throw new Error('Título não encontrado.');
    }
    const copia: Titulo = {
      ...atual,
      id: newId(),
      numeroDocumento: `${atual.numeroDocumento}-C`,
      dataEmissao: todayIso(),
      cancelado: false,
      liquidacoes: [],
      saldoAberto: atual.valorTotal,
      parcelaNumero: 1,
      parcelaTotal: 1,
      grupoParcelasId: '',
      historico: [this.historico('Duplicação', `Título duplicado a partir de ${atual.numeroDocumento}.`)],
      autorizacaoCredito: false,
    };
    copia.grupoParcelasId = copia.id;
    if (tipo === 'receber') {
      const validacao = this.credito.validarVendaPrazo(copia.pessoaId, copia.valorTotal);
      if (!validacao.permitido) {
        throw new Error(validacao.mensagem);
      }
    }
    this.inserir(tipo, copia);
    this.sincronizarPrevisto(copia);
    return copia;
  }

  cancelar(tipo: TipoTitulo, id: string): void {
    const atual = this.obter(tipo, id);
    if (!atual) {
      throw new Error('Título não encontrado.');
    }
    if (this.status.isLiquidado(atual)) {
      throw new Error('Títulos liquidados não podem ser cancelados.');
    }
    const atualizado: Titulo = {
      ...atual,
      cancelado: true,
      saldoAberto: 0,
      historico: [...atual.historico, this.historico('Cancelamento', 'Título cancelado.')],
    };
    this.persistir(tipo, atualizado);
    this.removerPrevistos(atual.id);
  }

  excluir(tipo: TipoTitulo, id: string, validarLiquidado = true): void {
    const atual = this.obter(tipo, id);
    if (!atual) {
      throw new Error('Título não encontrado.');
    }
    if (validarLiquidado && this.status.isLiquidado(atual)) {
      throw new Error('Não é permitido excluir títulos liquidados.');
    }
    this.store.mutate((db) => {
      if (tipo === 'receber') {
        db.titulosReceber = db.titulosReceber.filter((item) => item.id !== id);
      } else {
        db.titulosPagar = db.titulosPagar.filter((item) => item.id !== id);
      }
      db.movimentacoes = db.movimentacoes.filter((item) => item.tituloId !== id);
    });
  }

  liquidar(tipo: TipoTitulo, id: string, form: LiquidacaoFormValue): Titulo {
    const atual = this.obter(tipo, id);
    if (!atual) {
      throw new Error('Título não encontrado.');
    }
    if (atual.cancelado) {
      throw new Error('Título cancelado não pode ser liquidado.');
    }
    if (atual.saldoAberto <= 0) {
      throw new Error('Este título já está liquidado.');
    }
    if (!form.contaFinanceiraId) {
      throw new Error('Selecione a conta financeira.');
    }
    if (!form.formaId) {
      throw new Error(tipo === 'receber' ? 'Selecione a forma de recebimento.' : 'Selecione a forma de pagamento.');
    }

    const desconto = roundMoney(form.desconto || 0);
    const juros = roundMoney(form.juros || 0);
    const multa = roundMoney(form.multa || 0);
    const valor = roundMoney(form.valor || 0);
    if (valor < 0 || desconto < 0 || juros < 0 || multa < 0) {
      throw new Error('Não são permitidos valores negativos.');
    }

    const novoTotal = this.status.valorTotal(atual.valorOriginal, atual.desconto + desconto, atual.juros + juros, atual.multa + multa);
    const liquidadoAtual = this.status.liquidado(atual);
    const saldoAposAjuste = roundMoney(novoTotal - liquidadoAtual);
    if (valor <= 0) {
      throw new Error('Informe um valor maior que zero.');
    }
    if (valor > saldoAposAjuste) {
      throw new Error('O valor informado é superior ao saldo devedor do título.');
    }

    const liquidacao = {
      id: newId(),
      data: toIsoDate(form.data) || todayIso(),
      valor,
      desconto,
      juros,
      multa,
      contaFinanceiraId: form.contaFinanceiraId,
      formaId: form.formaId,
      observacoes: form.observacoes ?? '',
      usuario: this.auth.nomeAtual(),
    };

    const saldoAberto = roundMoney(saldoAposAjuste - valor);
    const acao = saldoAberto <= 0
      ? tipo === 'receber'
        ? 'Recebimento total'
        : 'Pagamento total'
      : tipo === 'receber'
        ? 'Recebimento parcial'
        : 'Pagamento parcial';

    const atualizado: Titulo = {
      ...atual,
      desconto: roundMoney(atual.desconto + desconto),
      juros: roundMoney(atual.juros + juros),
      multa: roundMoney(atual.multa + multa),
      valorTotal: novoTotal,
      saldoAberto,
      liquidacoes: [...atual.liquidacoes, liquidacao],
      historico: [
        ...atual.historico,
        this.historico(acao, `${acao} de ${valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`, valor),
      ],
    };

    this.persistir(tipo, atualizado);
    this.registrarMovimentacaoRealizada(atualizado, liquidacao.data, valor, form.contaFinanceiraId);
    this.sincronizarPrevisto(atualizado);
    return atualizado;
  }

  private gerarParcelasInterno(
    tipo: TipoTitulo,
    form: TituloFormValue,
    valorTotal: number,
    parcelas: number,
    intervaloDias: number,
    grupoId?: string,
  ): Titulo[] {
    const grupo = grupoId || newId();
    const valorParcelaBase = roundMoney(valorTotal / parcelas);
    const gerados: Titulo[] = [];
    let acumulado = 0;

    for (let i = 1; i <= parcelas; i++) {
      const valorParcela = i === parcelas ? roundMoney(valorTotal - acumulado) : valorParcelaBase;
      acumulado = roundMoney(acumulado + valorParcela);
      const deslocamentoDias = parcelas === 1 ? intervaloDias : (i - 1) * intervaloDias;
      const vencimento = addDaysIso(toIsoDate(form.dataVencimento), deslocamentoDias);
      const titulo: Titulo = {
        id: newId(),
        tipo,
        pessoaId: form.pessoaId,
        descricao: parcelas > 1 ? `${form.descricao.trim()} (${i}/${parcelas})` : form.descricao.trim(),
        numeroDocumento: parcelas > 1 ? `${form.numeroDocumento.trim()}-${i}` : form.numeroDocumento.trim(),
        tipoDocumentoId: form.tipoDocumentoId,
        dataEmissao: toIsoDate(form.dataEmissao),
        dataVencimento: vencimento,
        valorOriginal: valorParcela,
        desconto: 0,
        juros: 0,
        multa: 0,
        valorTotal: valorParcela,
        saldoAberto: valorParcela,
        formaId: form.formaId,
        categoriaId: form.categoriaId,
        centroCustoId: form.centroCustoId,
        observacoes: form.observacoes ?? '',
        cancelado: false,
        parcelaNumero: i,
        parcelaTotal: parcelas,
        grupoParcelasId: grupo,
        liquidacoes: [],
        historico: [this.historico('Cadastro', parcelas > 1 ? `Parcela ${i}/${parcelas} gerada.` : 'Título cadastrado.')],
        autorizacaoCredito: !!form.autorizacaoCredito,
      };
      this.inserir(tipo, titulo);
      this.sincronizarPrevisto(titulo);
      gerados.push(titulo);
    }
    return gerados;
  }

  private validarFormulario(form: TituloFormValue): void {
    if (!form.pessoaId) {
      throw new Error('Selecione o cliente ou fornecedor.');
    }
    if (!form.descricao?.trim()) {
      throw new Error('Informe a descrição.');
    }
    if (!form.numeroDocumento?.trim()) {
      throw new Error('Informe o número do documento.');
    }
    if (!form.tipoDocumentoId || !form.formaId || !form.categoriaId || !form.centroCustoId) {
      throw new Error('Preencha tipo de documento, forma, categoria e centro de custo.');
    }
    if (!toIsoDate(form.dataEmissao) || !toIsoDate(form.dataVencimento)) {
      throw new Error('Informe as datas de emissão e vencimento.');
    }
    if (form.valorOriginal < 0 || form.desconto < 0 || form.juros < 0 || form.multa < 0) {
      throw new Error('Não são permitidos valores negativos.');
    }
    if (form.valorOriginal <= 0) {
      throw new Error('O valor original deve ser maior que zero.');
    }
  }

  private persistir(tipo: TipoTitulo, titulo: Titulo): void {
    this.store.mutate((db) => {
      const lista = tipo === 'receber' ? db.titulosReceber : db.titulosPagar;
      const index = lista.findIndex((item) => item.id === titulo.id);
      if (index >= 0) {
        lista[index] = titulo;
      }
    });
  }

  private inserir(tipo: TipoTitulo, titulo: Titulo): void {
    this.store.mutate((db) => {
      if (tipo === 'receber') {
        db.titulosReceber.push(titulo);
      } else {
        db.titulosPagar.push(titulo);
      }
    });
  }

  private registrarMovimentacaoRealizada(titulo: Titulo, data: string, valor: number, contaFinanceiraId: string): void {
    this.store.mutate((db) => {
      db.movimentacoes.push({
        id: newId(),
        data,
        tipo: titulo.tipo === 'receber' ? 'Entrada' : 'Saida',
        natureza: 'Realizado',
        valor,
        descricao: `${titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento'} ${titulo.numeroDocumento}`,
        origem: titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento',
        tituloId: titulo.id,
        contaFinanceiraId,
        categoriaId: titulo.categoriaId,
        historico: [this.historico('Movimentação', 'Movimentação realizada gerada pela liquidação.', valor)],
      });
    });
  }

  private sincronizarPrevisto(titulo: Titulo): void {
    this.removerPrevistos(titulo.id);
    if (!this.status.isAberto(titulo)) {
      return;
    }
    this.store.mutate((db) => {
      db.movimentacoes.push({
        id: newId(),
        data: titulo.dataVencimento,
        tipo: titulo.tipo === 'receber' ? 'Entrada' : 'Saida',
        natureza: 'Previsto',
        valor: titulo.saldoAberto,
        descricao: `${titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento'} previsto ${titulo.numeroDocumento}`,
        origem: titulo.tipo === 'receber' ? 'Recebimento' : 'Pagamento',
        tituloId: titulo.id,
        contaFinanceiraId: '',
        categoriaId: titulo.categoriaId,
        historico: [this.historico('Previsão', 'Movimentação prevista atualizada pelo saldo em aberto.', titulo.saldoAberto)],
      });
    });
  }

  private removerPrevistos(tituloId: string): void {
    this.store.mutate((db) => {
      db.movimentacoes = db.movimentacoes.filter(
        (item) => !(item.tituloId === tituloId && item.natureza === 'Previsto'),
      );
    });
  }

  private historico(acao: string, descricao: string, valor?: number): HistoricoItem {
    return {
      id: newId(),
      dataHora: nowIso(),
      acao,
      descricao,
      usuario: this.auth.nomeAtual(),
      valor,
    };
  }
}
