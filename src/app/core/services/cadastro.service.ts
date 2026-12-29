import { Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client.service';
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

const AUXILIAR_ROTA: Record<CadastroAuxiliarTipo, string> = {
  categorias: '/api/Categorias',
  centrosCusto: '/api/CentrosCusto',
  formasPagamento: '/api/FormasPagamento',
  formasRecebimento: '/api/FormasRecebimento',
  tiposDocumento: '/api/TiposDocumento',
  condicoesPagamento: '/api/CondicoesPagamento',
};

@Injectable({ providedIn: 'root' })
export class CadastroService {
  constructor(private readonly api: ApiClient) {}

  clientes(): Promise<Cliente[]> {
    return this.api.get<Cliente[]>('/api/Clientes');
  }

  cliente(id: string): Promise<Cliente> {
    return this.api.get<Cliente>(`/api/Clientes/${id}`);
  }

  salvarCliente(cliente: Cliente): Promise<Cliente> {
    return cliente.id
      ? this.api.put<Cliente>(`/api/Clientes/${cliente.id}`, cliente)
      : this.api.post<Cliente>('/api/Clientes', cliente);
  }

  excluirCliente(id: string): Promise<boolean> {
    return this.api.delete<boolean>(`/api/Clientes/${id}`);
  }

  fornecedores(): Promise<Fornecedor[]> {
    return this.api.get<Fornecedor[]>('/api/Fornecedores');
  }

  fornecedor(id: string): Promise<Fornecedor> {
    return this.api.get<Fornecedor>(`/api/Fornecedores/${id}`);
  }

  salvarFornecedor(fornecedor: Fornecedor): Promise<Fornecedor> {
    return fornecedor.id
      ? this.api.put<Fornecedor>(`/api/Fornecedores/${fornecedor.id}`, fornecedor)
      : this.api.post<Fornecedor>('/api/Fornecedores', fornecedor);
  }

  excluirFornecedor(id: string): Promise<boolean> {
    return this.api.delete<boolean>(`/api/Fornecedores/${id}`);
  }

  contasFinanceiras(): Promise<ContaFinanceira[]> {
    return this.api.get<ContaFinanceira[]>('/api/ContasFinanceiras');
  }

  contaFinanceira(id: string): Promise<ContaFinanceira> {
    return this.api.get<ContaFinanceira>(`/api/ContasFinanceiras/${id}`);
  }

  salvarContaFinanceira(conta: ContaFinanceira): Promise<ContaFinanceira> {
    return conta.id
      ? this.api.put<ContaFinanceira>(`/api/ContasFinanceiras/${conta.id}`, conta)
      : this.api.post<ContaFinanceira>('/api/ContasFinanceiras', conta);
  }

  excluirContaFinanceira(id: string): Promise<boolean> {
    return this.api.delete<boolean>(`/api/ContasFinanceiras/${id}`);
  }

  categorias(): Promise<Categoria[]> {
    return this.api.get<Categoria[]>('/api/Categorias');
  }

  centrosCusto(): Promise<CentroCusto[]> {
    return this.api.get<CentroCusto[]>('/api/CentrosCusto');
  }

  formasPagamento(): Promise<FormaFinanceira[]> {
    return this.api.get<FormaFinanceira[]>('/api/FormasPagamento');
  }

  formasRecebimento(): Promise<FormaFinanceira[]> {
    return this.api.get<FormaFinanceira[]>('/api/FormasRecebimento');
  }

  tiposDocumento(): Promise<TipoDocumento[]> {
    return this.api.get<TipoDocumento[]>('/api/TiposDocumento');
  }

  condicoesPagamento(): Promise<CondicaoPagamento[]> {
    return this.api.get<CondicaoPagamento[]>('/api/CondicoesPagamento');
  }

  usuarios(): Promise<Usuario[]> {
    return this.api.get<Usuario[]>('/api/Usuarios');
  }

  usuario(id: string): Promise<Usuario> {
    return this.api.get<Usuario>(`/api/Usuarios/${id}`);
  }

  salvarUsuario(usuario: Usuario): Promise<Usuario> {
    return usuario.id
      ? this.api.put<Usuario>(`/api/Usuarios/${usuario.id}`, usuario)
      : this.api.post<Usuario>('/api/Usuarios', usuario);
  }

  excluirUsuario(id: string): Promise<boolean> {
    return this.api.delete<boolean>(`/api/Usuarios/${id}`);
  }

  perfis(): Promise<Perfil[]> {
    return this.api.get<Perfil[]>('/api/Perfis');
  }

  perfil(id: string): Promise<Perfil> {
    return this.api.get<Perfil>(`/api/Perfis/${id}`);
  }

  salvarPerfil(perfil: Perfil): Promise<Perfil> {
    return perfil.id ? this.api.put<Perfil>(`/api/Perfis/${perfil.id}`, perfil) : this.api.post<Perfil>('/api/Perfis', perfil);
  }

  excluirPerfil(id: string): Promise<boolean> {
    return this.api.delete<boolean>(`/api/Perfis/${id}`);
  }

  listarAuxiliar(tipo: CadastroAuxiliarTipo): Promise<Array<Record<string, unknown>>> {
    return this.api.get<Array<Record<string, unknown>>>(AUXILIAR_ROTA[tipo]);
  }

  salvarAuxiliar(tipo: CadastroAuxiliarTipo, registro: Record<string, unknown>): Promise<unknown> {
    const id = String(registro['id'] ?? '');
    return id ? this.api.put(`${AUXILIAR_ROTA[tipo]}/${id}`, registro) : this.api.post(AUXILIAR_ROTA[tipo], registro);
  }

  excluirAuxiliar(tipo: CadastroAuxiliarTipo, id: string): Promise<boolean> {
    return this.api.delete<boolean>(`${AUXILIAR_ROTA[tipo]}/${id}`);
  }

  restaurarDemonstracao(): Promise<boolean> {
    return this.api.post<boolean>('/api/Demonstracao/restaurar');
  }
}
