import { Injectable } from '@angular/core';
import { DataStoreService } from '../../data/repositories/data-store.service';
import {
  CadastroAuxiliarTipo,
  Categoria,
  CentroCusto,
  Cliente,
  CondicaoPagamento,
  ContaFinanceira,
  FormaFinanceira,
  Fornecedor,
  Perfil,
  TipoDocumento,
  Usuario,
} from '../../shared/models/models';
import { newId } from '../../shared/utils/format';

@Injectable({ providedIn: 'root' })
export class CadastroService {
  constructor(private readonly store: DataStoreService) {}

  clientes(): Cliente[] {
    return this.store.snapshot().clientes;
  }

  cliente(id: string): Cliente | undefined {
    return this.clientes().find((item) => item.id === id);
  }

  salvarCliente(cliente: Cliente): Cliente {
    this.validarNomeDocumento(cliente.nome, cliente.cpfCnpj);
    if (cliente.limiteCredito < 0 || cliente.prazoPadraoDias < 0) {
      throw new Error('Limite de crédito e prazo não podem ser negativos.');
    }
    const registro = { ...cliente, id: cliente.id || newId() };
    this.store.mutate((db) => {
      const index = db.clientes.findIndex((item) => item.id === registro.id);
      if (index >= 0) {
        db.clientes[index] = registro;
      } else {
        db.clientes.push(registro);
      }
    });
    return registro;
  }

  excluirCliente(id: string): void {
    const db = this.store.snapshot();
    if (db.titulosReceber.some((item) => item.pessoaId === id)) {
      throw new Error('Não é possível excluir cliente com títulos vinculados.');
    }
    this.store.mutate((state) => {
      state.clientes = state.clientes.filter((item) => item.id !== id);
    });
  }

  fornecedores(): Fornecedor[] {
    return this.store.snapshot().fornecedores;
  }

  fornecedor(id: string): Fornecedor | undefined {
    return this.fornecedores().find((item) => item.id === id);
  }

  salvarFornecedor(fornecedor: Fornecedor): Fornecedor {
    this.validarNomeDocumento(fornecedor.nome, fornecedor.cpfCnpj);
    const registro = { ...fornecedor, id: fornecedor.id || newId() };
    this.store.mutate((db) => {
      const index = db.fornecedores.findIndex((item) => item.id === registro.id);
      if (index >= 0) {
        db.fornecedores[index] = registro;
      } else {
        db.fornecedores.push(registro);
      }
    });
    return registro;
  }

  excluirFornecedor(id: string): void {
    const db = this.store.snapshot();
    if (db.titulosPagar.some((item) => item.pessoaId === id)) {
      throw new Error('Não é possível excluir fornecedor com títulos vinculados.');
    }
    this.store.mutate((state) => {
      state.fornecedores = state.fornecedores.filter((item) => item.id !== id);
    });
  }

  contasFinanceiras(): ContaFinanceira[] {
    return this.store.snapshot().contasFinanceiras;
  }

  contaFinanceira(id: string): ContaFinanceira | undefined {
    return this.contasFinanceiras().find((item) => item.id === id);
  }

  salvarContaFinanceira(conta: ContaFinanceira): ContaFinanceira {
    if (!conta.nome.trim()) {
      throw new Error('Informe o nome da conta.');
    }
    if (conta.saldoInicial < 0) {
      throw new Error('O saldo inicial não pode ser negativo.');
    }
    const registro = { ...conta, id: conta.id || newId() };
    this.store.mutate((db) => {
      const index = db.contasFinanceiras.findIndex((item) => item.id === registro.id);
      if (index >= 0) {
        db.contasFinanceiras[index] = registro;
      } else {
        db.contasFinanceiras.push(registro);
      }
    });
    return registro;
  }

  excluirContaFinanceira(id: string): void {
    const db = this.store.snapshot();
    if (db.movimentacoes.some((item) => item.contaFinanceiraId === id)) {
      throw new Error('Não é possível excluir conta com movimentações.');
    }
    this.store.mutate((state) => {
      state.contasFinanceiras = state.contasFinanceiras.filter((item) => item.id !== id);
    });
  }

  categorias(): Categoria[] {
    return this.store.snapshot().categorias;
  }

  centrosCusto(): CentroCusto[] {
    return this.store.snapshot().centrosCusto;
  }

  formasPagamento(): FormaFinanceira[] {
    return this.store.snapshot().formasPagamento;
  }

  formasRecebimento(): FormaFinanceira[] {
    return this.store.snapshot().formasRecebimento;
  }

  tiposDocumento(): TipoDocumento[] {
    return this.store.snapshot().tiposDocumento;
  }

  condicoesPagamento(): CondicaoPagamento[] {
    return this.store.snapshot().condicoesPagamento;
  }

  usuarios(): Usuario[] {
    return this.store.snapshot().usuarios;
  }

  usuario(id: string): Usuario | undefined {
    return this.usuarios().find((item) => item.id === id);
  }

  salvarUsuario(usuario: Usuario): Usuario {
    if (!usuario.nome.trim() || !usuario.usuario.trim() || !usuario.email.trim()) {
      throw new Error('Preencha nome, usuário e e-mail.');
    }
    if (!usuario.id && !usuario.senha) {
      throw new Error('Informe a senha do novo usuário.');
    }
    const db = this.store.snapshot();
    const duplicado = db.usuarios.find(
      (item) =>
        item.id !== usuario.id &&
        (item.usuario.toLowerCase() === usuario.usuario.toLowerCase() ||
          item.email.toLowerCase() === usuario.email.toLowerCase()),
    );
    if (duplicado) {
      throw new Error('Já existe usuário com este login ou e-mail.');
    }
    const atual = db.usuarios.find((item) => item.id === usuario.id);
    const registro: Usuario = {
      ...usuario,
      id: usuario.id || newId(),
      senha: usuario.senha || atual?.senha || '',
    };
    this.store.mutate((state) => {
      const index = state.usuarios.findIndex((item) => item.id === registro.id);
      if (index >= 0) {
        state.usuarios[index] = registro;
      } else {
        state.usuarios.push(registro);
      }
    });
    return registro;
  }

  excluirUsuario(id: string): void {
    if (id === 'usr-admin') {
      throw new Error('O usuário administrador padrão não pode ser excluído.');
    }
    this.store.mutate((db) => {
      db.usuarios = db.usuarios.filter((item) => item.id !== id);
    });
  }

  perfis(): Perfil[] {
    return this.store.snapshot().perfis;
  }

  perfil(id: string): Perfil | undefined {
    return this.perfis().find((item) => item.id === id);
  }

  salvarPerfil(perfil: Perfil): Perfil {
    if (!perfil.nome.trim()) {
      throw new Error('Informe o nome do perfil.');
    }
    const registro = { ...perfil, id: perfil.id || newId() };
    this.store.mutate((db) => {
      const index = db.perfis.findIndex((item) => item.id === registro.id);
      if (index >= 0) {
        db.perfis[index] = registro;
      } else {
        db.perfis.push(registro);
      }
    });
    return registro;
  }

  excluirPerfil(id: string): void {
    const db = this.store.snapshot();
    if (db.usuarios.some((item) => item.perfilId === id)) {
      throw new Error('Não é possível excluir perfil vinculado a usuários.');
    }
    this.store.mutate((state) => {
      state.perfis = state.perfis.filter((item) => item.id !== id);
    });
  }

  listarAuxiliar(tipo: CadastroAuxiliarTipo): Array<Record<string, unknown>> {
    return this.store.snapshot()[tipo] as unknown as Array<Record<string, unknown>>;
  }

  salvarAuxiliar(tipo: CadastroAuxiliarTipo, registro: Record<string, unknown>): void {
    const nome = String(registro['nome'] ?? '').trim();
    if (!nome) {
      throw new Error('Informe o nome do cadastro.');
    }
    if (tipo === 'condicoesPagamento') {
      const parcelas = Number(registro['parcelas'] ?? 0);
      const intervalo = Number(registro['intervaloDias'] ?? 0);
      if (parcelas < 1 || intervalo < 0) {
        throw new Error('Parcelas deve ser maior que zero e o intervalo não pode ser negativo.');
      }
    }
    const item = { ...registro, id: String(registro['id'] || newId()), nome };
    this.store.mutate((db) => {
      const lista = db[tipo] as unknown as Array<Record<string, unknown>>;
      const index = lista.findIndex((atual) => atual['id'] === item.id);
      if (index >= 0) {
        lista[index] = item;
      } else {
        lista.push(item);
      }
    });
  }

  excluirAuxiliar(tipo: CadastroAuxiliarTipo, id: string): void {
    this.store.mutate((db) => {
      const lista = db[tipo] as unknown as Array<{ id: string }>;
      db[tipo] = lista.filter((item) => item.id !== id) as never;
    });
  }

  restaurarDemonstracao(): void {
    this.store.restoreSeed();
  }

  private validarNomeDocumento(nome: string, documento: string): void {
    if (!nome.trim()) {
      throw new Error('Informe o nome ou razão social.');
    }
    if (!documento.trim()) {
      throw new Error('Informe o CPF/CNPJ.');
    }
  }
}
