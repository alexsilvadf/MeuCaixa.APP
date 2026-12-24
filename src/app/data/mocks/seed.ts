import {
  AppDatabase,
  Categoria,
  CentroCusto,
  Cliente,
  CondicaoPagamento,
  ContaFinanceira,
  FormaFinanceira,
  Fornecedor,
  HistoricoItem,
  Liquidacao,
  Movimentacao,
  Perfil,
  TipoDocumento,
  Titulo,
  Usuario,
} from '../../shared/models/models';
import { addDaysIso, newId, roundMoney, todayIso } from '../../shared/utils/format';

const VERSION = 1;

function hist(acao: string, descricao: string, usuario = 'Sistema', valor?: number): HistoricoItem {
  return {
    id: newId(),
    dataHora: new Date().toISOString(),
    acao,
    descricao,
    usuario,
    valor,
  };
}

function tituloBase(
  tipo: 'receber' | 'pagar',
  partial: Partial<Titulo> & Pick<Titulo, 'id' | 'pessoaId' | 'descricao' | 'dataVencimento' | 'valorOriginal'>,
): Titulo {
  const valorOriginal = partial.valorOriginal;
  const desconto = partial.desconto ?? 0;
  const juros = partial.juros ?? 0;
  const multa = partial.multa ?? 0;
  const valorTotal = roundMoney(valorOriginal - desconto + juros + multa);
  const liquidacoes = partial.liquidacoes ?? [];
  const recebido = roundMoney(liquidacoes.reduce((acc, item) => acc + item.valor, 0));
  const cancelado = partial.cancelado ?? false;
  const saldoAberto = cancelado ? 0 : roundMoney(Math.max(valorTotal - recebido, 0));

  return {
    tipo,
    numeroDocumento: partial.numeroDocumento ?? partial.id.toUpperCase(),
    tipoDocumentoId: partial.tipoDocumentoId ?? 'td-nf',
    dataEmissao: partial.dataEmissao ?? addDaysIso(partial.dataVencimento, -15),
    desconto,
    juros,
    multa,
    formaId: partial.formaId ?? (tipo === 'receber' ? 'fr-boleto' : 'fp-boleto'),
    categoriaId: partial.categoriaId ?? (tipo === 'receber' ? 'cat-vendas' : 'cat-fornecedores'),
    centroCustoId: partial.centroCustoId ?? 'cc-adm',
    observacoes: partial.observacoes ?? '',
    cancelado,
    parcelaNumero: partial.parcelaNumero ?? 1,
    parcelaTotal: partial.parcelaTotal ?? 1,
    grupoParcelasId: partial.grupoParcelasId ?? partial.id,
    historico: partial.historico ?? [hist('Cadastro', 'Título incluído na carga inicial.')],
    autorizacaoCredito: partial.autorizacaoCredito ?? false,
    ...partial,
    valorOriginal,
    valorTotal,
    saldoAberto,
    liquidacoes,
  };
}

function liquidacao(
  data: string,
  valor: number,
  contaFinanceiraId: string,
  formaId: string,
  usuario = 'Administrador',
): Liquidacao {
  return {
    id: newId(),
    data,
    valor,
    desconto: 0,
    juros: 0,
    multa: 0,
    contaFinanceiraId,
    formaId,
    observacoes: '',
    usuario,
  };
}

export function createSeedDatabase(reference = new Date()): AppDatabase {
  const hoje = todayIso(reference);

  const perfis: Perfil[] = [
    {
      id: 'perfil-admin',
      nome: 'Administrador',
      descricao: 'Acesso total ao sistema, cadastros e autorizações.',
      permissoes: ['*'],
      situacao: 'Ativo',
    },
    {
      id: 'perfil-operador',
      nome: 'Operador',
      descricao: 'Opera títulos, cadastros financeiros e relatórios. Sem gestão de usuários.',
      permissoes: [
        'dashboard',
        'contas-receber',
        'contas-pagar',
        'clientes',
        'fornecedores',
        'fluxo-caixa',
        'contas-financeiras',
        'relatorios',
        'cadastros',
      ],
      situacao: 'Ativo',
    },
  ];

  const usuarios: Usuario[] = [
    {
      id: 'usr-admin',
      nome: 'Ana Administradora',
      usuario: 'admin',
      email: 'admin@meucaixa.local',
      senha: 'admin123',
      perfilId: 'perfil-admin',
      situacao: 'Ativo',
    },
    {
      id: 'usr-operador',
      nome: 'Carlos Operador',
      usuario: 'operador',
      email: 'operador@meucaixa.local',
      senha: 'operador123',
      perfilId: 'perfil-operador',
      situacao: 'Ativo',
    },
  ];

  const clientes: Cliente[] = [
    cliente('cli-01', 'Mercado Bom Preço Ltda', '12.345.678/0001-90', 'Juridica', 15000, 28, 'São Paulo', 'SP'),
    cliente('cli-02', 'Padaria Estrela do Sul', '23.456.789/0001-01', 'Juridica', 4000, 21, 'Campinas', 'SP'),
    cliente('cli-03', 'João da Silva', '123.456.789-00', 'Fisica', 2500, 15, 'Santos', 'SP'),
    cliente('cli-04', 'Clínica Vida Plena', '34.567.890/0001-12', 'Juridica', 8000, 30, 'Ribeirão Preto', 'SP'),
    cliente('cli-05', 'Auto Peças Horizonte', '45.678.901/0001-23', 'Juridica', 6000, 28, 'Sorocaba', 'SP'),
    cliente('cli-06', 'Maria Oliveira', '987.654.321-00', 'Fisica', 1800, 10, 'Guarulhos', 'SP'),
    cliente('cli-07', 'Construtora Alicerce', '56.789.012/0001-34', 'Juridica', 20000, 35, 'São Paulo', 'SP'),
    cliente('cli-08', 'Escola Saber Mais', '67.890.123/0001-45', 'Juridica', 5000, 20, 'Osasco', 'SP'),
    cliente('cli-09', 'Restaurante Sabor Caseiro', '78.901.234/0001-56', 'Juridica', 3500, 14, 'São Paulo', 'SP'),
    cliente('cli-10', 'Pedro Almeida', '321.654.987-00', 'Fisica', 1200, 7, 'Jundiaí', 'SP'),
    cliente('cli-11', 'Farmácia Central', '89.012.345/0001-67', 'Juridica', 7000, 21, 'São Paulo', 'SP'),
    cliente('cli-12', 'Transportes RápidoLog', '90.123.456/0001-78', 'Juridica', 9000, 28, 'Barueri', 'SP'),
    cliente('cli-13', 'Boutique Elegance', '11.222.333/0001-44', 'Juridica', 3000, 15, 'São Paulo', 'SP'),
    cliente('cli-14', 'Oficina Motor Forte', '22.333.444/0001-55', 'Juridica', 4500, 21, 'Santo André', 'SP'),
    cliente('cli-15', 'Hotel Vista Alegre', '33.444.555/0001-66', 'Juridica', 10000, 30, 'Campos do Jordão', 'SP', 'Inativo'),
  ];

  const fornecedores: Fornecedor[] = [
    fornecedor('for-01', 'Distribuidora Aliança', '10.111.222/0001-01', 'São Paulo', 'SP'),
    fornecedor('for-02', 'Energia Paulista S.A.', '10.222.333/0001-02', 'São Paulo', 'SP'),
    fornecedor('for-03', 'Papelaria Central', '10.333.444/0001-03', 'Campinas', 'SP'),
    fornecedor('for-04', 'Telecom Brasil', '10.444.555/0001-04', 'São Paulo', 'SP'),
    fornecedor('for-05', 'Limpeza Total Ltda', '10.555.666/0001-05', 'Guarulhos', 'SP'),
    fornecedor('for-06', 'Imobiliária Centro', '10.666.777/0001-06', 'São Paulo', 'SP'),
    fornecedor('for-07', 'Software House Tech', '10.777.888/0001-07', 'Barueri', 'SP'),
    fornecedor('for-08', 'Transportadora União', '10.888.999/0001-08', 'Santos', 'SP'),
    fornecedor('for-09', 'Manutenção Predial Sul', '10.999.000/0001-09', 'São Paulo', 'SP'),
    fornecedor('for-10', 'Contabilidade Precisa', '11.000.111/0001-10', 'São Paulo', 'SP'),
  ];

  const contasFinanceiras: ContaFinanceira[] = [
    { id: 'cta-caixa', nome: 'Caixa', banco: 'Caixa interno', agencia: '-', numero: '0001', tipo: 'Caixa', saldoInicial: 2500, situacao: 'Ativo' },
    { id: 'cta-bb', nome: 'Banco do Brasil', banco: 'Banco do Brasil', agencia: '1234-5', numero: '98765-4', tipo: 'Conta corrente', saldoInicial: 18500, situacao: 'Ativo' },
    { id: 'cta-cef', nome: 'Caixa Econômica', banco: 'Caixa Econômica Federal', agencia: '4321', numero: '11223-3', tipo: 'Conta corrente', saldoInicial: 9200, situacao: 'Ativo' },
    { id: 'cta-nu', nome: 'Nubank', banco: 'Nu Pagamentos', agencia: '0001', numero: '556677-8', tipo: 'Conta pagamento', saldoInicial: 4300, situacao: 'Ativo' },
    { id: 'cta-itau', nome: 'Itaú Reserva', banco: 'Itaú Unibanco', agencia: '3000', numero: '44556-7', tipo: 'Poupança', saldoInicial: 15000, situacao: 'Ativo' },
  ];

  const categorias: Categoria[] = [
    { id: 'cat-vendas', nome: 'Vendas de mercadorias', tipo: 'Receita', situacao: 'Ativo' },
    { id: 'cat-servicos', nome: 'Prestação de serviços', tipo: 'Receita', situacao: 'Ativo' },
    { id: 'cat-juros-rec', nome: 'Juros recebidos', tipo: 'Receita', situacao: 'Ativo' },
    { id: 'cat-fornecedores', nome: 'Fornecedores', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-folha', nome: 'Folha e encargos', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-aluguel', nome: 'Aluguel', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-energia', nome: 'Energia e utilidades', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-impostos', nome: 'Impostos e taxas', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-marketing', nome: 'Marketing', tipo: 'Despesa', situacao: 'Ativo' },
    { id: 'cat-outros', nome: 'Outros', tipo: 'Ambos', situacao: 'Ativo' },
  ];

  const centrosCusto: CentroCusto[] = [
    { id: 'cc-adm', codigo: 'ADM', nome: 'Administrativo', situacao: 'Ativo' },
    { id: 'cc-com', codigo: 'COM', nome: 'Comercial', situacao: 'Ativo' },
    { id: 'cc-ope', codigo: 'OPE', nome: 'Operações', situacao: 'Ativo' },
    { id: 'cc-fin', codigo: 'FIN', nome: 'Financeiro', situacao: 'Ativo' },
    { id: 'cc-mkt', codigo: 'MKT', nome: 'Marketing', situacao: 'Ativo' },
  ];

  const formasPagamento: FormaFinanceira[] = [
    { id: 'fp-dinheiro', nome: 'Dinheiro', situacao: 'Ativo' },
    { id: 'fp-pix', nome: 'PIX', situacao: 'Ativo' },
    { id: 'fp-ted', nome: 'TED', situacao: 'Ativo' },
    { id: 'fp-boleto', nome: 'Boleto', situacao: 'Ativo' },
    { id: 'fp-cartao', nome: 'Cartão corporativo', situacao: 'Ativo' },
  ];

  const formasRecebimento: FormaFinanceira[] = [
    { id: 'fr-dinheiro', nome: 'Dinheiro', situacao: 'Ativo' },
    { id: 'fr-pix', nome: 'PIX', situacao: 'Ativo' },
    { id: 'fr-ted', nome: 'TED', situacao: 'Ativo' },
    { id: 'fr-boleto', nome: 'Boleto', situacao: 'Ativo' },
    { id: 'fr-cartao', nome: 'Cartão', situacao: 'Ativo' },
  ];

  const tiposDocumento: TipoDocumento[] = [
    { id: 'td-nf', nome: 'Nota fiscal', situacao: 'Ativo' },
    { id: 'td-dup', nome: 'Duplicata', situacao: 'Ativo' },
    { id: 'td-bol', nome: 'Boleto', situacao: 'Ativo' },
    { id: 'td-rec', nome: 'Recibo', situacao: 'Ativo' },
    { id: 'td-fat', nome: 'Fatura', situacao: 'Ativo' },
    { id: 'td-con', nome: 'Contrato', situacao: 'Ativo' },
  ];

  const condicoesPagamento: CondicaoPagamento[] = [
    { id: 'cp-vista', nome: 'À vista', parcelas: 1, intervaloDias: 0, situacao: 'Ativo' },
    { id: 'cp-15', nome: '15 dias', parcelas: 1, intervaloDias: 15, situacao: 'Ativo' },
    { id: 'cp-30', nome: '30 dias', parcelas: 1, intervaloDias: 30, situacao: 'Ativo' },
    { id: 'cp-2x', nome: '2x 30/60', parcelas: 2, intervaloDias: 30, situacao: 'Ativo' },
    { id: 'cp-3x', nome: '3x 30/60/90', parcelas: 3, intervaloDias: 30, situacao: 'Ativo' },
  ];

  const recLiq1 = liquidacao(addDaysIso(hoje, -8), 1800, 'cta-bb', 'fr-pix');
  const recLiq2 = liquidacao(addDaysIso(hoje, -3), 950, 'cta-nu', 'fr-boleto');
  const recParcial = liquidacao(addDaysIso(hoje, -2), 600, 'cta-caixa', 'fr-dinheiro');
  const recParcial2 = liquidacao(addDaysIso(hoje, -1), 400, 'cta-cef', 'fr-ted');
  const pagLiq1 = liquidacao(addDaysIso(hoje, -6), 2200, 'cta-bb', 'fp-ted');
  const pagLiq2 = liquidacao(addDaysIso(hoje, -4), 780, 'cta-nu', 'fp-pix');
  const pagParcial = liquidacao(addDaysIso(hoje, -1), 500, 'cta-cef', 'fp-boleto');

  const titulosReceber: Titulo[] = [
    tituloBase('receber', { id: 'cr-01', pessoaId: 'cli-01', descricao: 'Venda de mercadorias - pedido 1001', dataVencimento: addDaysIso(hoje, -12), valorOriginal: 3200, numeroDocumento: 'NF-1001', categoriaId: 'cat-vendas', centroCustoId: 'cc-com' }),
    tituloBase('receber', { id: 'cr-02', pessoaId: 'cli-03', descricao: 'Serviço de instalação', dataVencimento: addDaysIso(hoje, -5), valorOriginal: 850, numeroDocumento: 'NF-1002', categoriaId: 'cat-servicos', centroCustoId: 'cc-ope' }),
    tituloBase('receber', { id: 'cr-03', pessoaId: 'cli-06', descricao: 'Venda a prazo - pedido 1003', dataVencimento: addDaysIso(hoje, -20), valorOriginal: 1100, numeroDocumento: 'NF-1003' }),
    tituloBase('receber', { id: 'cr-04', pessoaId: 'cli-10', descricao: 'Pedido 1004 em atraso', dataVencimento: addDaysIso(hoje, -2), valorOriginal: 640, numeroDocumento: 'NF-1004' }),
    tituloBase('receber', { id: 'cr-05', pessoaId: 'cli-02', descricao: 'Fornecimento semanal', dataVencimento: hoje, valorOriginal: 1280, numeroDocumento: 'NF-1005' }),
    tituloBase('receber', { id: 'cr-06', pessoaId: 'cli-04', descricao: 'Contrato mensal de manutenção', dataVencimento: hoje, valorOriginal: 2100, numeroDocumento: 'NF-1006', categoriaId: 'cat-servicos' }),
    tituloBase('receber', { id: 'cr-07', pessoaId: 'cli-05', descricao: 'Pedido 1007', dataVencimento: addDaysIso(hoje, 5), valorOriginal: 1750, numeroDocumento: 'NF-1007' }),
    tituloBase('receber', { id: 'cr-08', pessoaId: 'cli-07', descricao: 'Medição de obra - etapa 2', dataVencimento: addDaysIso(hoje, 8), valorOriginal: 5400, numeroDocumento: 'NF-1008', categoriaId: 'cat-servicos' }),
    tituloBase('receber', { id: 'cr-09', pessoaId: 'cli-08', descricao: 'Material didático', dataVencimento: addDaysIso(hoje, 12), valorOriginal: 980, numeroDocumento: 'NF-1009' }),
    tituloBase('receber', { id: 'cr-10', pessoaId: 'cli-09', descricao: 'Fornecimento quinzenal', dataVencimento: addDaysIso(hoje, 3), valorOriginal: 1420, numeroDocumento: 'NF-1010' }),
    tituloBase('receber', { id: 'cr-11', pessoaId: 'cli-11', descricao: 'Pedido 1011', dataVencimento: addDaysIso(hoje, 18), valorOriginal: 2360, numeroDocumento: 'NF-1011' }),
    tituloBase('receber', { id: 'cr-12', pessoaId: 'cli-12', descricao: 'Frete e armazenagem', dataVencimento: addDaysIso(hoje, 22), valorOriginal: 1890, numeroDocumento: 'NF-1012', categoriaId: 'cat-servicos' }),
    tituloBase('receber', { id: 'cr-13', pessoaId: 'cli-13', descricao: 'Coleção verão', dataVencimento: addDaysIso(hoje, 9), valorOriginal: 2760, numeroDocumento: 'NF-1013' }),
    tituloBase('receber', {
      id: 'cr-14',
      pessoaId: 'cli-01',
      descricao: 'Pedido 1014 recebido parcialmente',
      dataVencimento: addDaysIso(hoje, 6),
      valorOriginal: 2000,
      numeroDocumento: 'NF-1014',
      liquidacoes: [recParcial],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Recebimento parcial', 'Recebimento de R$ 600,00.', 'Administrador', 600)],
    }),
    tituloBase('receber', {
      id: 'cr-15',
      pessoaId: 'cli-14',
      descricao: 'Serviço de revisão recebido em parte',
      dataVencimento: addDaysIso(hoje, -1),
      valorOriginal: 1500,
      numeroDocumento: 'NF-1015',
      categoriaId: 'cat-servicos',
      liquidacoes: [recParcial2],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Recebimento parcial', 'Recebimento de R$ 400,00.', 'Administrador', 400)],
    }),
    tituloBase('receber', {
      id: 'cr-16',
      pessoaId: 'cli-02',
      descricao: 'Pedido 1016 liquidado',
      dataVencimento: addDaysIso(hoje, -8),
      valorOriginal: 1800,
      numeroDocumento: 'NF-1016',
      liquidacoes: [recLiq1],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Recebimento total', 'Título liquidado.', 'Administrador', 1800)],
    }),
    tituloBase('receber', {
      id: 'cr-17',
      pessoaId: 'cli-04',
      descricao: 'Mensalidade liquidada',
      dataVencimento: addDaysIso(hoje, -3),
      valorOriginal: 950,
      numeroDocumento: 'NF-1017',
      categoriaId: 'cat-servicos',
      liquidacoes: [recLiq2],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Recebimento total', 'Título liquidado.', 'Administrador', 950)],
    }),
    tituloBase('receber', { id: 'cr-18', pessoaId: 'cli-07', descricao: 'Parcela 1/2 da obra', dataVencimento: addDaysIso(hoje, 15), valorOriginal: 4000, numeroDocumento: 'NF-1018-1', parcelaNumero: 1, parcelaTotal: 2, grupoParcelasId: 'grp-cr-18' }),
    tituloBase('receber', { id: 'cr-19', pessoaId: 'cli-07', descricao: 'Parcela 2/2 da obra', dataVencimento: addDaysIso(hoje, 45), valorOriginal: 4000, numeroDocumento: 'NF-1018-2', parcelaNumero: 2, parcelaTotal: 2, grupoParcelasId: 'grp-cr-18' }),
    tituloBase('receber', { id: 'cr-20', pessoaId: 'cli-09', descricao: 'Pedido cancelado pelo cliente', dataVencimento: addDaysIso(hoje, 4), valorOriginal: 700, numeroDocumento: 'NF-1020', cancelado: true, historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Cancelamento', 'Título cancelado.')] }),
  ];

  const titulosPagar: Titulo[] = [
    tituloBase('pagar', { id: 'cp-01', pessoaId: 'for-02', descricao: 'Conta de energia', dataVencimento: addDaysIso(hoje, -7), valorOriginal: 860, numeroDocumento: 'ENE-221', categoriaId: 'cat-energia', centroCustoId: 'cc-adm' }),
    tituloBase('pagar', { id: 'cp-02', pessoaId: 'for-06', descricao: 'Aluguel da sede', dataVencimento: hoje, valorOriginal: 4500, numeroDocumento: 'ALG-12', categoriaId: 'cat-aluguel', centroCustoId: 'cc-adm' }),
    tituloBase('pagar', { id: 'cp-03', pessoaId: 'for-01', descricao: 'Compra de mercadorias', dataVencimento: addDaysIso(hoje, 4), valorOriginal: 3100, numeroDocumento: 'NF-F-331', categoriaId: 'cat-fornecedores', centroCustoId: 'cc-ope' }),
    tituloBase('pagar', { id: 'cp-04', pessoaId: 'for-04', descricao: 'Link de internet e telefonia', dataVencimento: addDaysIso(hoje, 10), valorOriginal: 420, numeroDocumento: 'TEL-88', categoriaId: 'cat-energia', centroCustoId: 'cc-adm' }),
    tituloBase('pagar', { id: 'cp-05', pessoaId: 'for-07', descricao: 'Licenças de software', dataVencimento: addDaysIso(hoje, 16), valorOriginal: 1290, numeroDocumento: 'SW-19', categoriaId: 'cat-outros', centroCustoId: 'cc-fin' }),
    tituloBase('pagar', {
      id: 'cp-06',
      pessoaId: 'for-03',
      descricao: 'Material de escritório parcial',
      dataVencimento: addDaysIso(hoje, 2),
      valorOriginal: 980,
      numeroDocumento: 'NF-F-340',
      categoriaId: 'cat-fornecedores',
      liquidacoes: [pagParcial],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Pagamento parcial', 'Pagamento de R$ 500,00.', 'Administrador', 500)],
    }),
    tituloBase('pagar', {
      id: 'cp-07',
      pessoaId: 'for-10',
      descricao: 'Honorários contábeis liquidados',
      dataVencimento: addDaysIso(hoje, -6),
      valorOriginal: 2200,
      numeroDocumento: 'HON-12',
      categoriaId: 'cat-outros',
      centroCustoId: 'cc-fin',
      liquidacoes: [pagLiq1],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Pagamento total', 'Título liquidado.', 'Administrador', 2200)],
    }),
    tituloBase('pagar', {
      id: 'cp-08',
      pessoaId: 'for-05',
      descricao: 'Serviço de limpeza liquidado',
      dataVencimento: addDaysIso(hoje, -4),
      valorOriginal: 780,
      numeroDocumento: 'LIM-07',
      categoriaId: 'cat-outros',
      liquidacoes: [pagLiq2],
      historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Pagamento total', 'Título liquidado.', 'Administrador', 780)],
    }),
    tituloBase('pagar', { id: 'cp-09', pessoaId: 'for-08', descricao: 'Fretes do mês', dataVencimento: addDaysIso(hoje, -3), valorOriginal: 1540, numeroDocumento: 'FRE-55', categoriaId: 'cat-fornecedores', centroCustoId: 'cc-ope' }),
    tituloBase('pagar', { id: 'cp-10', pessoaId: 'for-09', descricao: 'Manutenção predial cancelada', dataVencimento: addDaysIso(hoje, 7), valorOriginal: 600, numeroDocumento: 'MAN-03', cancelado: true, historico: [hist('Cadastro', 'Título incluído na carga inicial.'), hist('Cancelamento', 'Título cancelado.')] }),
  ];

  const movimentacoes: Movimentacao[] = [
    mov('mov-01', recLiq1.data, 'Entrada', 'Realizado', 1800, 'Recebimento NF-1016', 'Recebimento', 'cr-16', 'cta-bb', 'cat-vendas'),
    mov('mov-02', recLiq2.data, 'Entrada', 'Realizado', 950, 'Recebimento NF-1017', 'Recebimento', 'cr-17', 'cta-nu', 'cat-servicos'),
    mov('mov-03', recParcial.data, 'Entrada', 'Realizado', 600, 'Recebimento parcial NF-1014', 'Recebimento', 'cr-14', 'cta-caixa', 'cat-vendas'),
    mov('mov-04', recParcial2.data, 'Entrada', 'Realizado', 400, 'Recebimento parcial NF-1015', 'Recebimento', 'cr-15', 'cta-cef', 'cat-servicos'),
    mov('mov-05', pagLiq1.data, 'Saida', 'Realizado', 2200, 'Pagamento HON-12', 'Pagamento', 'cp-07', 'cta-bb', 'cat-outros'),
    mov('mov-06', pagLiq2.data, 'Saida', 'Realizado', 780, 'Pagamento LIM-07', 'Pagamento', 'cp-08', 'cta-nu', 'cat-outros'),
    mov('mov-07', pagParcial.data, 'Saida', 'Realizado', 500, 'Pagamento parcial NF-F-340', 'Pagamento', 'cp-06', 'cta-cef', 'cat-fornecedores'),
    mov('mov-08', addDaysIso(hoje, -10), 'Entrada', 'Realizado', 350, 'Aporte de troco no caixa', 'Ajuste', '', 'cta-caixa', 'cat-outros'),
    mov('mov-09', addDaysIso(hoje, -9), 'Saida', 'Realizado', 120, 'Tarifa bancária Banco do Brasil', 'Ajuste', '', 'cta-bb', 'cat-outros'),
    mov('mov-10', addDaysIso(hoje, -15), 'Entrada', 'Realizado', 5000, 'Transferência para reserva Itaú', 'Ajuste', '', 'cta-itau', 'cat-outros'),
    mov('mov-11', addDaysIso(hoje, -15), 'Saida', 'Realizado', 5000, 'Transferência enviada ao Itaú', 'Ajuste', '', 'cta-bb', 'cat-outros'),
    mov('mov-12', hoje, 'Entrada', 'Previsto', 1280, 'Recebimento previsto NF-1005', 'Recebimento', 'cr-05', 'cta-bb', 'cat-vendas'),
    mov('mov-13', hoje, 'Saida', 'Previsto', 4500, 'Pagamento previsto aluguel', 'Pagamento', 'cp-02', 'cta-bb', 'cat-aluguel'),
    mov('mov-14', addDaysIso(hoje, 5), 'Entrada', 'Previsto', 1750, 'Recebimento previsto NF-1007', 'Recebimento', 'cr-07', 'cta-bb', 'cat-vendas'),
    mov('mov-15', addDaysIso(hoje, 4), 'Saida', 'Previsto', 3100, 'Pagamento previsto NF-F-331', 'Pagamento', 'cp-03', 'cta-bb', 'cat-fornecedores'),
  ];

  return {
    version: VERSION,
    usuarios,
    perfis,
    clientes,
    fornecedores,
    contasFinanceiras,
    categorias,
    centrosCusto,
    formasPagamento,
    formasRecebimento,
    tiposDocumento,
    condicoesPagamento,
    titulosReceber,
    titulosPagar,
    movimentacoes,
  };
}

function cliente(
  id: string,
  nome: string,
  cpfCnpj: string,
  tipoPessoa: 'Fisica' | 'Juridica',
  limiteCredito: number,
  prazoPadraoDias: number,
  cidade: string,
  estado: string,
  situacao: 'Ativo' | 'Inativo' = 'Ativo',
): Cliente {
  return {
    id,
    nome,
    cpfCnpj,
    tipoPessoa,
    telefone: '(11) 3000-0000',
    whatsapp: '(11) 99000-0000',
    email: `${id}@cliente.demo`,
    cep: '01000-000',
    endereco: 'Rua das Flores',
    numero: '100',
    complemento: '',
    bairro: 'Centro',
    cidade,
    estado,
    observacoes: '',
    situacao,
    limiteCredito,
    prazoPadraoDias,
  };
}

function fornecedor(id: string, nome: string, cpfCnpj: string, cidade: string, estado: string): Fornecedor {
  return {
    id,
    nome,
    cpfCnpj,
    telefone: '(11) 4000-0000',
    email: `${id}@fornecedor.demo`,
    endereco: 'Av. Industrial, 500',
    cidade,
    estado,
    observacoes: '',
    situacao: 'Ativo',
  };
}

function mov(
  id: string,
  data: string,
  tipo: 'Entrada' | 'Saida',
  natureza: 'Realizado' | 'Previsto',
  valor: number,
  descricao: string,
  origem: string,
  tituloId: string,
  contaFinanceiraId: string,
  categoriaId: string,
): Movimentacao {
  return {
    id,
    data,
    tipo,
    natureza,
    valor,
    descricao,
    origem,
    tituloId,
    contaFinanceiraId,
    categoriaId,
    historico: [hist('Movimentação', descricao, 'Sistema', valor)],
  };
}

export const SEED_VERSION = VERSION;
