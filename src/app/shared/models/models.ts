export type SituacaoCadastro = 'Ativo' | 'Inativo';
export type TipoPessoa = 'Fisica' | 'Juridica';
export type TipoTitulo = 'receber' | 'pagar';
export type StatusReceber =
  | 'Pendente'
  | 'Parcialmente recebido'
  | 'Recebido'
  | 'Vencido'
  | 'Cancelado';
export type StatusPagar =
  | 'Pendente'
  | 'Parcialmente pago'
  | 'Pago'
  | 'Vencido'
  | 'Cancelado';
export type StatusTitulo = StatusReceber | StatusPagar;
export type SituacaoCredito = 'Regular' | 'Atenção' | 'Bloqueado' | 'Inadimplente';
export type TipoMovimentacao = 'Entrada' | 'Saida';
export type NaturezaMovimentacao = 'Realizado' | 'Previsto';
export type TipoCategoria = 'Receita' | 'Despesa' | 'Ambos';
export type VisaoFluxo = 'diario' | 'semanal' | 'mensal' | 'periodo';

export interface HistoricoItem {
  id: string;
  dataHora: string;
  acao: string;
  descricao: string;
  usuario: string;
  valor?: number;
}

export interface Liquidacao {
  id: string;
  data: string;
  valor: number;
  desconto: number;
  juros: number;
  multa: number;
  contaFinanceiraId: string;
  formaId: string;
  observacoes: string;
  usuario: string;
}

export interface Perfil {
  id: string;
  nome: string;
  descricao: string;
  permissoes: string[];
  situacao: SituacaoCadastro;
}

export interface Usuario {
  id: string;
  nome: string;
  usuario: string;
  email: string;
  senha: string;
  perfilId: string;
  situacao: SituacaoCadastro;
}

export interface Cliente {
  id: string;
  nome: string;
  cpfCnpj: string;
  tipoPessoa: TipoPessoa;
  telefone: string;
  whatsapp: string;
  email: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  observacoes: string;
  situacao: SituacaoCadastro;
  limiteCredito: number;
  prazoPadraoDias: number;
}

export interface Fornecedor {
  id: string;
  nome: string;
  cpfCnpj: string;
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  estado: string;
  observacoes: string;
  situacao: SituacaoCadastro;
}

export interface ContaFinanceira {
  id: string;
  nome: string;
  banco: string;
  agencia: string;
  numero: string;
  tipo: string;
  saldoInicial: number;
  situacao: SituacaoCadastro;
  saldoAtual?: number;
}

export interface Categoria {
  id: string;
  nome: string;
  tipo: TipoCategoria;
  situacao: SituacaoCadastro;
}

export interface CentroCusto {
  id: string;
  codigo: string;
  nome: string;
  situacao: SituacaoCadastro;
}

export interface FormaFinanceira {
  id: string;
  nome: string;
  situacao: SituacaoCadastro;
}

export interface TipoDocumento {
  id: string;
  nome: string;
  situacao: SituacaoCadastro;
}

export interface CondicaoPagamento {
  id: string;
  nome: string;
  parcelas: number;
  intervaloDias: number;
  situacao: SituacaoCadastro;
}

export interface Titulo {
  id: string;
  tipo: TipoTitulo;
  pessoaId: string;
  descricao: string;
  numeroDocumento: string;
  tipoDocumentoId: string;
  dataEmissao: string;
  dataVencimento: string;
  valorOriginal: number;
  desconto: number;
  juros: number;
  multa: number;
  valorTotal: number;
  saldoAberto: number;
  formaId: string;
  categoriaId: string;
  centroCustoId: string;
  observacoes: string;
  cancelado: boolean;
  parcelaNumero: number;
  parcelaTotal: number;
  grupoParcelasId: string;
  liquidacoes: Liquidacao[];
  historico: HistoricoItem[];
  autorizacaoCredito: boolean;
  status?: string;
}

export interface Movimentacao {
  id: string;
  data: string;
  tipo: TipoMovimentacao;
  natureza: NaturezaMovimentacao;
  valor: number;
  descricao: string;
  origem: string;
  tituloId: string;
  contaFinanceiraId: string;
  categoriaId: string;
  historico: HistoricoItem[];
}

export interface AppDatabase {
  version: number;
  usuarios: Usuario[];
  perfis: Perfil[];
  clientes: Cliente[];
  fornecedores: Fornecedor[];
  contasFinanceiras: ContaFinanceira[];
  categorias: Categoria[];
  centrosCusto: CentroCusto[];
  formasPagamento: FormaFinanceira[];
  formasRecebimento: FormaFinanceira[];
  tiposDocumento: TipoDocumento[];
  condicoesPagamento: CondicaoPagamento[];
  titulosReceber: Titulo[];
  titulosPagar: Titulo[];
  movimentacoes: Movimentacao[];
}

export interface SessaoUsuario {
  token: string;
  usuarioId: string;
  nome: string;
  usuario: string;
  email: string;
  perfilId: string;
  perfilNome: string;
  permissoes: string[];
  manterConectado: boolean;
}

export interface CreditoCliente {
  limite: number;
  utilizado: number;
  disponivel: number;
  prazoPadraoDias: number;
  situacao: SituacaoCredito;
}

export interface TituloFormValue {
  pessoaId: string;
  descricao: string;
  numeroDocumento: string;
  tipoDocumentoId: string;
  dataEmissao: Date | string;
  dataVencimento: Date | string;
  valorOriginal: number;
  desconto: number;
  juros: number;
  multa: number;
  formaId: string;
  categoriaId: string;
  centroCustoId: string;
  observacoes: string;
  condicaoPagamentoId?: string;
  autorizacaoCredito?: boolean;
  autorizacaoUsuario?: string;
  autorizacaoSenha?: string;
}

export interface LiquidacaoFormValue {
  data: Date | string;
  valor: number;
  desconto: number;
  juros: number;
  multa: number;
  contaFinanceiraId: string;
  formaId: string;
  observacoes: string;
}

export interface PeriodoFiltro {
  inicio: string;
  fim: string;
}

export interface RelatorioFiltro {
  inicio: string;
  fim: string;
  clienteId: string;
  fornecedorId: string;
  status: string;
  categoriaId: string;
  centroCustoId: string;
  contaFinanceiraId: string;
  formaId: string;
}

export interface RelatorioColuna {
  field: string;
  header: string;
  tipo?: 'texto' | 'moeda' | 'data' | 'status';
}

export interface RelatorioLinha {
  [key: string]: string | number | null;
}

export interface RelatorioResultado {
  titulo: string;
  colunas: RelatorioColuna[];
  linhas: RelatorioLinha[];
  totais: Record<string, number>;
  subtotais?: { grupo: string; totais: Record<string, number> }[];
}

export type CadastroAuxiliarTipo =
  | 'categorias'
  | 'centrosCusto'
  | 'formasPagamento'
  | 'formasRecebimento'
  | 'tiposDocumento'
  | 'condicoesPagamento';
