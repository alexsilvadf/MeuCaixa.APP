# Documentação funcional — DEM-004

## Identificação

- Demanda: DEM-004
- Nome: MeuCaixa — sistema de gestão financeira e fluxo de caixa
- Projeto: MeuCaixa / MeuCaixa.APP
- Caminho: `C:\Projetos\MeuCaixa\MeuCaixa.APP`
- Data da documentação: 2026-12-24
- Revisão: atualização após a segunda correção (subtotais e condições de pagamento)
- Fonte principal: código em `src/`
- Requisitos de origem: `caso de uso.txt` e `comunicacao/DEM-004/demanda.md`
- Relatório de implementação: `comunicacao/DEM-004/entrega-desenvolvedor.md`
- Verificação do Gerente: conferências em `http://localhost:4203/`, inclusive a segunda correção

Esta documentação descreve o comportamento implementado. Itens pedidos e ausentes ou diferentes no código estão na seção de divergências.

## Resumo funcional

### Objetivo

Permitir que uma pequena ou média empresa simule a rotina financeira: autenticar usuários, cadastrar clientes e fornecedores, lançar contas a receber e a pagar, liquidar títulos, acompanhar crédito, caixa, dashboard e relatórios.

### Problema tratado nesta etapa

Validar regras, navegação e experiência com dados mocados, sem Back-end, banco de dados ou integrações externas. As alterações permanecem no navegador após recarregar a página.

### Comportamento implementado

A aplicação é um Front-end Angular em português do Brasil. Valores aparecem em real (R$) e datas em DD/MM/AAAA. O login abre o dashboard. O menu lateral dá acesso aos módulos. Os dados iniciais são carregados automaticamente e gravados em `localStorage`. O Administrador pode restaurar a massa original da demonstração.

Não há API, banco relacional nem chamada HTTP em execução.

## Atores

| Ator | Como o código o reconhece | O que pode fazer |
|---|---|---|
| Visitante | Sem sessão | Acessar somente `/login` |
| Administrador | Sessão com perfil cujo nome é `Administrador` | Todas as rotas autenticadas, inclusive Usuários, Perfis e Restaurar demonstração. O perfil semente `perfil-admin` tem permissão `*` |
| Operador | Sessão com perfil `Operador` da carga inicial | Dashboard, contas a receber, contas a pagar, clientes, fornecedores, fluxo de caixa, contas financeiras, relatórios e cadastros auxiliares |
| Administrador autorizador | Credencial de um usuário ativo com perfil `Administrador`, informada no modal de crédito | Liberar venda a prazo acima do crédito disponível |

Usuários inativos e perfis inativos não autenticam.

Credenciais da carga inicial, também exibidas na tela de login:

- Administrador: `admin` ou `admin@meucaixa.local` / `admin123` (Ana Administradora)
- Operador: `operador` ou `operador@meucaixa.local` / `operador123` (Carlos Operador)

## Contexto de utilização

1. O usuário entra com e-mail ou nome de usuário e senha.
2. Consulta o dashboard do mês corrente.
3. Mantém cadastros e lança títulos.
4. Recebe ou paga, no total ou em parte, escolhendo a conta financeira.
5. Acompanha crédito do cliente, fluxo de caixa e relatórios.
6. Recarrega a página e encontra as alterações.
7. O Administrador restaura a demonstração quando quiser voltar à massa original.

## Módulos e fluxos

### 1. Autenticação e controle de acesso

**Tela:** `/login`

Campos e ações:

- E-mail ou usuário (obrigatório)
- Senha (obrigatória), com opção de visualizar
- Manter conectado (marcado por padrão)
- Entrar
- Quadro com as credenciais de demonstração

**Fluxo principal**

1. Visitante informa identificador e senha.
2. O sistema localiza usuário ativo cujo `usuario` ou `email` coincide com o identificador, sem diferenciar maiúsculas.
3. A senha é comparada exatamente como digitada.
4. O perfil precisa existir e estar Ativo.
5. A sessão é gravada e o sistema abre `/dashboard`.

**Fluxos alternativos e erros**

- Campo vazio: “Informe o usuário ou e-mail e a senha.”
- Usuário inexistente, inativo ou senha incorreta: “Usuário ou senha inválidos.”
- Perfil ausente ou inativo: “Perfil de acesso inativo.”
- Usuário já autenticado que abre `/login` é enviado ao dashboard.
- Rota autenticada sem sessão redireciona para `/login`.
- Rota sem permissão ou rota administrativa acessada por não administrador redireciona para `/dashboard`.
- Sair encerra a sessão e volta ao login.

**Sessão**

- Sempre gravada em `sessionStorage` (`meucaixa.session`).
- Com “Manter conectado”, também gravada em `localStorage` (`meucaixa.remember`).
- Sem essa opção, a chave de `localStorage` é removida.
- Recarregar a página restaura a sessão se a chave correspondente ainda existir.

### 2. Layout e navegação

Após o login, a aplicação mostra:

- Menu lateral com ícone e nome de cada funcionalidade
- Cabeçalho com nome e perfil do usuário logado
- Botão Sair
- Botão Restaurar demonstração, visível somente para Administrador
- Em largura até 960 px, o menu recolhe e abre por botão

Itens do menu: Dashboard, Contas a receber, Contas a pagar, Clientes, Fornecedores, Fluxo de caixa, Contas financeiras, Relatórios, Categorias, Centros de custo, Formas de pagamento, Formas de recebimento, Tipos de documento, Condições de pagamento, Usuários e Perfis de acesso.

Usuários e Perfis só aparecem para Administrador. Os demais itens seguem as permissões da sessão.

### 3. Dashboard financeiro

**Rota:** `/dashboard` (página inicial após o login)

O período padrão é o mês corrente. Dois seletores de data atualizam indicadores e gráficos.

**Indicadores calculados**

| Indicador na tela | Cálculo no código |
|---|---|
| Saldo disponível em caixa | Soma do saldo atual das contas financeiras Ativas |
| Contas a receber do dia | Soma do saldo em aberto dos títulos a receber em aberto com vencimento hoje |
| Contas a pagar do dia | Soma do saldo em aberto dos títulos a pagar em aberto com vencimento hoje |
| Vencidas a receber | Soma do saldo dos títulos a receber com status Vencido |
| Vencidas a pagar | Soma do saldo dos títulos a pagar com status Vencido |
| Recebimentos do período | Entradas realizadas com data no período selecionado |
| Pagamentos do período | Saídas realizadas com data no período selecionado |
| Saldo projetado do período | Saldo disponível + títulos a receber em aberto com vencimento no período − títulos a pagar em aberto com vencimento no período |

Títulos cancelados não entram nos saldos em aberto, porque o cancelamento zera `saldoAberto` e `isAberto` os exclui.

**Gráficos**

- Receitas x despesas por mês: movimentações realizadas do período, agrupadas por mês
- Evolução do fluxo de caixa: saldo ao fim de cada mês do período, reconstruído a partir do saldo atual e das movimentações realizadas
- Contas a receber por situação: quantidade de títulos por status
- Contas a pagar por situação: quantidade de títulos por status

Os gráficos de distribuição usam a base inteira, sem o filtro de período.

**Listagens rápidas**

- Receber com vencimento hoje
- Pagar com vencimento hoje
- Próximos vencimentos (até 8 títulos em aberto com vencimento a partir de hoje)
- Últimos recebimentos (até 6 entradas realizadas de origem Recebimento)
- Últimos pagamentos (até 6 saídas realizadas de origem Pagamento)

Há links para o título correspondente quando existe `tituloId`.

### 4. Contas a receber

**Rotas:** `/contas-receber`, `/contas-receber/novo`, `/contas-receber/:id`, `/contas-receber/:id/editar`

A listagem permite buscar por documento, descrição ou cliente, filtrar por status e por cliente, ordenar colunas e paginar (10, 20 ou 50 linhas). Linhas vencidas usam fundo vermelho claro; recebidas usam fundo verde claro. O status aparece em etiqueta colorida.

Ações da lista: novo lançamento, abrir detalhe, editar, duplicar e excluir.

**Campos do título**

Cliente, descrição, número do documento, tipo de documento, data de emissão, data de vencimento, valor original, desconto, juros, multa, forma de recebimento, categoria, centro de custo, observações e, somente no cadastro novo, condição de pagamento/parcelamento.

O valor total não é um campo editável. O serviço calcula `valor original − desconto + juros + multa`.

**Condição de pagamento no cadastro novo**

- Sem condição, ou condição com uma parcela e intervalo 0 (À vista): o vencimento permanece o informado no formulário.
- Condição com uma parcela e intervalo maior que zero (15 dias, 30 dias): o vencimento gravado é a data de vencimento informada mais o intervalo. A conferência do Gerente cadastrou `NF-GER-30D` com emissão e vencimento em 24/12/2026 e condição **30 dias**; o detalhe mostrou vencimento **23/01/2027**.
- Condição com duas ou mais parcelas: gera um título por parcela. A primeira parcela vence na data informada; as seguintes avançam o intervalo a cada parcela.
- A edição de título existente não reaplica a condição nem desloca o vencimento por essa regra.
- O parcelamento manual do detalhe continua exigindo ao menos 2 parcelas.

**Detalhe**

Mostra dados do título, status, saldo, parcelas, histórico de ações e histórico de recebimentos. Ações: receber total, receber parcial, gerar parcelas, duplicar, cancelar e excluir. Recebimento e pagamento abrem modal.

No modal de liquidação: data, valor, desconto, juros, multa, conta financeira, forma de recebimento e observações. Receber total preenche o valor com o saldo em aberto. Receber parcial sugere metade do saldo.

**Status**

Pendente, Parcialmente recebido, Recebido, Vencido e Cancelado. O status não é gravado: é calculado na consulta, nesta ordem:

1. Cancelado, se `cancelado` for verdadeiro
2. Recebido, se o saldo em aberto for menor ou igual a zero
3. Vencido, se a data de vencimento for anterior à data atual
4. Parcialmente recebido, se houver liquidação e ainda houver saldo
5. Pendente, nos demais casos

Um título parcialmente recebido e já vencido aparece como Vencido.

**Recebimento parcial**

O saldo em aberto diminui e o título permanece em aberto. Recebimento que zera o saldo marca o título como Recebido. Cada liquidação gera movimentação realizada de entrada e atualiza a previsão pelo saldo restante.

A conferência do Gerente registrou o recebimento parcial de NF-1005: saldo reduzido para R$ 640,00 e status Parcialmente recebido; a recarga manteve o resultado; Restaurar demonstração devolveu NF-1005 a Pendente com saldo R$ 1.280,00.

### 5. Contas a pagar

**Rotas:** `/contas-pagar`, `/contas-pagar/novo`, `/contas-pagar/:id`, `/contas-pagar/:id/editar`

O módulo reutiliza as mesmas telas de título, com fornecedor no lugar do cliente e forma de pagamento no lugar da forma de recebimento.

Status: Pendente, Parcialmente pago, Pago, Vencido e Cancelado. A regra de cálculo é a mesma das contas a receber, com os rótulos de pagamento.

Pagamento total ou parcial exige conta financeira e forma de pagamento, gera saída realizada e atualiza o saldo da conta.

A consulta por fornecedor ocorre no filtro da lista e no detalhe do fornecedor.

### 6. Cadastro de clientes

**Rotas:** `/clientes`, `/clientes/novo`, `/clientes/:id`, `/clientes/:id/editar`

**Campos:** nome ou razão social, CPF/CNPJ, tipo de pessoa, telefone, WhatsApp, e-mail, CEP, endereço, número, complemento, bairro, cidade, estado, observações, situação Ativo/Inativo, limite de crédito e prazo padrão em dias.

A lista mostra limite, crédito utilizado, crédito disponível, situação do crédito e situação cadastral, com busca por nome, documento ou cidade, ordenação e paginação.

O detalhe mostra limite, utilizado, disponível, situação do crédito, prazo padrão, títulos pendentes, títulos vencidos e histórico financeiro. Há atalho “Nova venda a prazo”, que abre o cadastro de conta a receber.

**Crédito calculado**

- Utilizado: soma do saldo em aberto dos títulos a receber não cancelados do cliente
- Disponível: limite − utilizado
- Situação:
  - Inadimplente, se existir título a receber com status Vencido
  - Bloqueado, se o disponível for menor ou igual a zero
  - Atenção, se o utilizado for pelo menos 80% do limite
  - Regular, nos demais casos

Cliente novo sem títulos em aberto fica com utilizado zero e disponível igual ao limite. A conferência do Gerente registrou o cliente “Cliente Verificacao Gerente” com limite e crédito disponível de R$ 5.000,00. Formulário vazio recusou o salvamento.

**Venda a prazo**

O cadastro de conta a receber valida o crédito do cliente. Se o valor total ultrapassar o disponível, a tela alerta e abre o modal de autorização administrativa. Com credencial de Administrador válida, o título é gravado com `autorizacaoCredito`. Sem autorização, o serviço recusa a gravação.

Cliente inativo não pode receber venda a prazo. A duplicação de título a receber também valida o crédito e não oferece o modal de autorização.

O prazo padrão é cadastrado e exibido. O formulário de título não preenche o vencimento a partir desse prazo.

### 7. Cadastro de fornecedores

**Rotas:** `/fornecedores`, `/fornecedores/novo`, `/fornecedores/:id`, `/fornecedores/:id/editar`

**Campos:** nome/razão social, CPF/CNPJ, telefone, e-mail, endereço, cidade, estado, observações e situação.

A lista tem busca, ordenação por nome e paginação. O detalhe mostra dados cadastrais, títulos vinculados e histórico de pagamentos, com link para o título.

### 8. Fluxo de caixa

**Rota:** `/fluxo-caixa`

Visões: diário, semanal, mensal e período personalizado. A visão mensal é o padrão.

**Indicadores**

- Saldo inicial
- Entradas realizadas
- Saídas realizadas
- Saldo final
- Recebimentos previstos
- Pagamentos previstos
- Saldo projetado

Saldo inicial = soma dos saldos iniciais de todas as contas financeiras + entradas realizadas anteriores ao período − saídas realizadas anteriores ao período.

Saldo final = saldo inicial + entradas realizadas do período − saídas realizadas do período. Somente movimentações realizadas entram nesse saldo.

Recebimentos e pagamentos previstos = saldo em aberto dos títulos em aberto com vencimento no período.

Saldo projetado = saldo final + recebimentos previstos − pagamentos previstos.

A tabela lista as movimentações do período, com natureza Realizado ou Previsto. Linhas realizadas usam fundo verde claro. Quando há título vinculado, a descrição abre o título a receber ou a pagar. Movimentações de ajuste da carga inicial não têm título e não geram link.

Ao consultar, o sistema cria movimentações previstas faltantes para títulos em aberto.

### 9. Contas financeiras

**Rota:** `/contas-financeiras`

Cadastro em modal: nome, banco, agência, número, tipo, saldo inicial e situação. A lista mostra também o saldo atual, calculado como saldo inicial + entradas realizadas − saídas realizadas da conta.

No recebimento e no pagamento, somente contas Ativas aparecem para seleção.

Não é possível excluir conta com movimentação vinculada, nem gravar saldo inicial negativo.

### 10. Cadastros auxiliares

**Rota:** `/cadastros/:tipo`

Tipos: `categorias`, `centrosCusto`, `formasPagamento`, `formasRecebimento`, `tiposDocumento`, `condicoesPagamento`.

Cada tela lista, filtra, pagina, inclui, edita e exclui em modal. Categorias têm tipo Receita, Despesa ou Ambos. Centros de custo têm código. Condições de pagamento têm quantidade de parcelas e intervalo em dias.

Os formulários de título usam apenas registros Ativos desses cadastros, além de clientes ou fornecedores Ativos.

A exclusão de cadastro auxiliar remove o registro sem verificar se algum título ainda o referencia.

### 11. Usuários e perfis

**Rotas:** `/usuarios` e `/perfis`, protegidas para Administrador.

Usuários: nome, usuário, e-mail, senha, perfil e situação. Na edição, senha em branco mantém a senha atual. Login e e-mail não podem repetir. O usuário `usr-admin` não pode ser excluído.

Perfis: nome, descrição, situação e permissões em texto separado por vírgula. Não é possível excluir perfil vinculado a usuário.

As permissões gravadas no perfil passam a valer no próximo login. A sessão já aberta continua com a lista copiada no momento da autenticação.

### 12. Relatórios financeiros

**Rota:** `/relatorios`

Relatórios disponíveis:

1. Contas a receber
2. Contas a pagar
3. Títulos vencidos
4. Títulos recebidos
5. Títulos pagos
6. Fluxo de caixa
7. Extrato financeiro
8. Posição de crédito dos clientes
9. Inadimplência por cliente
10. Receitas e despesas por categoria
11. Movimentações por conta financeira

A tela oferece período inicial e final (padrão: 60 dias antes até 60 dias depois da data atual), cliente, fornecedor, status, categoria, centro de custo, conta financeira e forma. O botão Filtrar gera o resultado.

A tabela pagina e ordena. Totais aparecem abaixo. Subtotais aparecem quando o relatório os produz (inadimplência e movimentações por conta), em português e em real. A conferência do Gerente em `http://localhost:4203/relatorios`, no relatório Inadimplência por cliente, viu `Mercado Bom Preço Ltda: Saldo: R$ 3.200,00`. A tela não exibe mais JSON. Excel, PDF e impressão exportam linhas e totais; os subtotais da tela não entram nesses arquivos.

Exportação: Excel, PDF e impressão. O nome do arquivo deriva do título do relatório, em minúsculas e com hífens. A conferência do Gerente registrou o download de `contas-a-receber.xlsx` e `contas-a-receber.pdf`.

Os filtros da tela não se aplicam por igual a todos os relatórios. O detalhe está na documentação técnica e nas divergências.

## Regras de negócio identificadas no código

| Nº | Regra | Como o código aplica |
|---|---|---|
| 1 | Todo lançamento financeiro possui identificação única | Títulos, liquidações, históricos e movimentações recebem `id` por `crypto.randomUUID()`. A carga inicial usa ids fixos (`cr-01`, `cp-01`, `mov-01` etc.) |
| 2 | Um título pode ser parcelado | No cadastro novo, a condição de pagamento com 2 ou mais parcelas gera vários títulos. Condição com uma parcela e intervalo maior que zero desloca o vencimento. No detalhe, “Gerar parcelas” substitui um título em aberto e sem liquidação por N parcelas |
| 3 | Recebimento ou pagamento parcial atualiza o saldo em aberto | `saldoAberto = valorTotal ajustado − liquidações − valor atual` |
| 4 | Títulos vencidos são identificados pela data atual | Status Vencido quando há saldo, o título não está cancelado e `dataVencimento` é anterior a hoje |
| 5 | Títulos cancelados não compõem valores pendentes | Cancelar marca `cancelado`, zera o saldo e remove a previsão |
| 6 | Saldo de caixa considera só o realizado | Saldo da conta e saldo final do fluxo usam movimentações `Realizado` |
| 7 | Fluxo projetado considera o previsto | Saldo projetado soma recebimentos previstos e subtrai pagamentos previstos do período |
| 8 | Crédito disponível acompanha títulos em aberto | Utilizado = soma dos saldos em aberto do cliente; disponível = limite − utilizado |
| 9 | Recebimento não pode superar o saldo devedor | Recusa com “O valor informado é superior ao saldo devedor do título.” |
| 10 | Pagamento não pode superar o saldo devedor | Mesma validação da liquidação |
| 11 | Valores negativos são recusados | Formulários e serviços recusam valor original, desconto, juros, multa, liquidação, limite, prazo e saldo inicial negativos |
| 12 | Título liquidado não pode ser excluído | “Não é permitido excluir títulos liquidados.” Liquidado também não pode ser editado nem cancelado |
| 13 | Movimentações possuem histórico | Títulos guardam histórico de cadastro, edição, liquidação, cancelamento, duplicação e parcelas. Movimentações geradas pela liquidação também recebem item de histórico |
| 14 | Formulários validam dados inconsistentes | Reactive Forms nos cadastros principais e validação complementar nos serviços |

Regras adicionais encontradas no código, além da lista do caso de uso:

- Valor original do título deve ser maior que zero.
- Valor da liquidação deve ser maior que zero.
- Valor total do título não pode ficar negativo nem menor que o já liquidado.
- Título cancelado não pode ser editado nem liquidado.
- Só título em aberto e sem liquidação pode ser parcelado pelo detalhe.
- Parcelamento pelo detalhe exige ao menos 2 parcelas e intervalo de pelo menos 1 dia.
- No cadastro novo, condição com uma parcela e `intervaloDias > 0` soma o intervalo à data de vencimento informada.
- A edição de título não regenera parcelas nem aplica de novo o intervalo da condição.
- Na geração de parcelas, desconto, juros e multa do título original não são rateados: cada parcela nasce com esses campos zerados e com `valorOriginal` igual à fração do valor total.
- A última parcela absorve a diferença de arredondamento.
- Cliente ou fornecedor com título vinculado não pode ser excluído.
- Conta financeira com movimentação não pode ser excluída.
- Duplicar título a receber revalida o crédito e não abre autorização administrativa.
- Liquidação exige conta financeira e forma.
- Selects de lançamento listam apenas cadastros Ativos.

## Validações e mensagens

### Login

- “Informe o usuário ou e-mail e a senha.”
- “Usuário ou senha inválidos.”
- “Perfil de acesso inativo.”

### Títulos

- “Preencha os campos obrigatórios.”
- “Selecione o cliente ou fornecedor.”
- “Informe a descrição.”
- “Informe o número do documento.”
- “Preencha tipo de documento, forma, categoria e centro de custo.”
- “Informe as datas de emissão e vencimento.”
- “Não são permitidos valores negativos.”
- “O valor original deve ser maior que zero.”
- “O valor total não pode ser negativo.”
- “Títulos liquidados não podem ser editados.”
- “Títulos cancelados não podem ser editados.”
- “O valor total não pode ser menor que o valor já liquidado.”
- “Título não encontrado.”
- “Somente títulos em aberto e sem liquidação podem ser parcelados.”
- “Informe ao menos 2 parcelas.”
- “O intervalo entre parcelas deve ser de pelo menos 1 dia.”
- “Títulos liquidados não podem ser cancelados.”
- “Não é permitido excluir títulos liquidados.”
- “Título cancelado não pode ser liquidado.”
- “Este título já está liquidado.”
- “Selecione a conta financeira.”
- “Selecione a forma de recebimento.” / “Selecione a forma de pagamento.”
- “Informe um valor maior que zero.”
- “O valor informado é superior ao saldo devedor do título.”
- “Preencha os dados da liquidação.”
- “A venda ultrapassa o crédito disponível de R$ …”
- “Cliente inativo não pode receber venda a prazo.”
- “Autorização administrativa inválida.”

### Cadastros

- “Preencha os campos obrigatórios.”
- “Informe o nome ou razão social.”
- “Informe o CPF/CNPJ.”
- “Limite de crédito e prazo não podem ser negativos.”
- “Não é possível excluir cliente com títulos vinculados.”
- “Não é possível excluir fornecedor com títulos vinculados.”
- “Informe o nome da conta.”
- “O saldo inicial não pode ser negativo.”
- “Não é possível excluir conta com movimentações.”
- “Informe o nome do cadastro.”
- “Parcelas deve ser maior que zero e o intervalo não pode ser negativo.”
- “Preencha nome, usuário e e-mail.”
- “Informe a senha do novo usuário.”
- “Já existe usuário com este login ou e-mail.”
- “O usuário administrador padrão não pode ser excluído.”
- “Informe o nome do perfil.”
- “Não é possível excluir perfil vinculado a usuários.”

E-mail de cliente, fornecedor e usuário, quando informado no formulário de cliente/fornecedor ou obrigatório no de usuário, usa a validação de e-mail do Angular. CPF/CNPJ é obrigatório, sem validação de dígitos ou máscara.

### Confirmações

Exclusão de título, cliente, fornecedor, conta, cadastro auxiliar, usuário e perfil pede confirmação. Cancelamento de título também pede confirmação. Restaurar demonstração pede: “Restaurar os dados originais da demonstração? As alterações atuais serão perdidas.”

### Feedback

Operações concluídas usam aviso de sucesso. Falhas usam aviso de erro com a mensagem do serviço. Relatórios exportados informam “Arquivo Excel gerado.” e “Arquivo PDF gerado.”

## Persistência na visão do usuário

- Na primeira abertura, ou se o armazenamento estiver inválido ou com versão diferente, a massa original é gravada.
- Cadastros, títulos, liquidações e movimentações permanecem após atualizar a página.
- Dashboard e relatórios leem a mesma base persistida.
- Restaurar demonstração recria a massa original a partir da data atual do sistema e recarrega a página.

A conferência do Gerente confirmou a persistência do recebimento parcial de NF-1005 e a restauração da demonstração.

## Massa de dados da demonstração

A carga inicial contém:

- 2 usuários e 2 perfis
- 15 clientes, sendo Hotel Vista Alegre (`cli-15`) Inativo
- 10 fornecedores
- 5 contas financeiras: Caixa, Banco do Brasil, Caixa Econômica, Nubank e Itaú Reserva
- 10 categorias e 5 centros de custo
- 5 formas de pagamento, 5 formas de recebimento, 6 tipos de documento e 5 condições de pagamento
- 20 contas a receber e 10 contas a pagar
- 15 movimentações financeiras

Situações presentes na carga, relativas à data atual do sistema:

- A receber vencidos: NF-1001, NF-1002, NF-1003, NF-1004
- A receber com vencimento hoje: NF-1005 e NF-1006
- A receber futuros: NF-1007 a NF-1013 e as parcelas NF-1018-1 e NF-1018-2
- Parcialmente recebido no prazo: NF-1014
- Parcial com vencimento anterior: NF-1015 (status calculado Vencido)
- Recebidos: NF-1016 e NF-1017
- Cancelado: NF-1020
- A pagar vencidos: ENE-221 e FRE-55
- A pagar com vencimento hoje: ALG-12
- A pagar parcial: NF-F-340
- Pagos: HON-12 e LIM-07
- Cancelado: MAN-03
- Movimentações de ajuste: aporte de caixa, tarifa bancária e transferência entre Banco do Brasil e Itaú Reserva

Clientes com título vencido em aberto ficam Inadimplentes no cálculo de crédito. Boutique Elegance (`cli-13`) tem limite de R$ 3.000,00 e título NF-1013 de R$ 2.760,00, o que coloca o crédito em Atenção pela regra dos 80%.

## Rastreabilidade dos fluxos de validação

| Fluxo pedido | O que o código permite | Evidência registrada |
|---|---|---|
| 1. Cadastro de cliente, limite e crédito disponível | Implementado nas telas de cliente | Gerente: formulário vazio recusado; cliente salvo com limite e disponível de R$ 5.000,00 |
| 2. Venda a prazo, título, limite e crédito utilizado | Implementado no cadastro de conta a receber, com validação e autorização administrativa | Sem registro de teste do Gerente neste fluxo |
| 3. Recebimento parcial e final | Implementado no detalhe do título | Gerente: recebimento parcial de NF-1005. Recebimento final de NF-1005 não está no registro do Gerente |
| 4. Conta a pagar, pagamento parcial e final, saldo da conta | Implementado | Desenvolvedor registrou pagamento parcial de NF-F-331 na entrega inicial. Sem registro do Gerente |
| 5. Dashboard após títulos, pagamentos e recebimentos | Indicadores leem a base persistida a cada abertura ou troca de período | Gerente: dashboard com indicadores e gráficos após login admin |
| 6. Relatórios filtrados e exportação | Implementado, com aplicação desigual dos filtros | Gerente: relatório de contas a receber e download de Excel e PDF; subtotais de inadimplência em português e real |

## Divergências, limitações e itens parciais

Classificação em relação ao caso de uso e à demanda.

### Implementado com observação

- Os 11 relatórios existem. Os filtros da tela são dinâmicos, mas cada relatório aplica só parte deles.
- Tabelas principais têm paginação. Ordenação está nas listas de títulos, clientes, contas financeiras, cadastros auxiliares, relatórios e na coluna Data do fluxo de caixa. Fornecedores ordenam só por nome. Usuários, perfis e várias tabelas de detalhe paginam sem ordenação explícita.
- A autorização administrativa de crédito existe no cadastro e na edição de conta a receber. A duplicação acima do limite é recusada sem o modal.
- O prazo padrão do cliente é persistido e exibido. Não altera automaticamente o vencimento do título. O deslocamento de vencimento vem da condição de pagamento, não do prazo do cliente.
- A condição “15 dias” e “30 dias” tem uma parcela e desloca o vencimento pelo intervalo no cadastro novo. Condições com duas ou mais parcelas geram títulos múltiplos.
- O formulário compartilhado de contas a pagar inclui desconto, juros e multa. O caso de uso de pagar não lista esses três campos no cadastro; a liquidação de pagar também os aceita.
- Subtotais de inadimplência e de movimentações por conta aparecem formatados na tela. Excel, PDF e impressão continuam sem esses subtotais.
- O caso de uso pede “Total de recebimentos do mês” e “Total de pagamentos do mês”. A tela mostra “Recebimentos do período” e “Pagamentos do período”, coerente com o seletor de período.

### Parcial

- Filtros de relatório: contas a receber usam período de vencimento, cliente, status, categoria, centro de custo e forma; não usam fornecedor nem conta financeira. Contas a pagar usam fornecedor no lugar de cliente. Relatórios de movimentação aplicam período, conta e categoria; não aplicam cliente, fornecedor, status, centro de custo nem forma. Posição de crédito aplica só cliente. Inadimplência aplica cliente e período de vencimento.
- Extrato financeiro inicia o saldo em zero quando nenhuma conta é selecionada. Com conta selecionada, parte do saldo inicial da conta e das movimentações anteriores.
- Restaurar demonstração existe só para Administrador. O caso de uso pede a opção, sem restringir o perfil.
- Tratamento centralizado de erros: há `FeedbackService` para avisos e confirmações. Não há tratador global de exceções. O interceptor HTTP existe no código e não está registrado na aplicação.
- Estrutura: existem `core`, `shared`, `features`, `data` e `layout`. Não há pastas `shared/directives` nem `core/services` na sugestão original; os serviços ficaram em `core/services`. Não há classes de repositório por entidade; há um único `DataStoreService`.
- Preparação para API: componentes consomem serviços, e os serviços consomem `DataStoreService`. A troca por HTTP exigiria alterar essa camada. Não há clientes HTTP nem contratos REST.
- Botões de editar, liquidar, cancelar e excluir permanecem visíveis no detalhe mesmo quando a regra impede a operação. A recusa ocorre ao executar a ação.
- CPF/CNPJ não tem validação de formato. Não há máscara.
- Exclusão de cadastro auxiliar não verifica uso em títulos.
- Senhas da demonstração ficam em texto na base local.

### Não identificado como tela própria

- Não há módulo separado de “venda a prazo”. A venda a prazo é o cadastro de conta a receber.

### Fora do código, conforme o escopo desta etapa

- Back-end ASP.NET Core 10, banco de dados e integrações externas.

## Testes registrados

Não há suíte de testes automatizados no projeto (`skipTests: true` no `angular.json`). Esta documentação não reexecutou a aplicação.

### Gerente, após a correção da licença, em `http://localhost:4203/`

- `ng build` concluído sem erro, com avisos de CommonJS do jsPDF
- Login sem aviso de licença PrimeUI
- Login inválido com “Usuário ou senha inválidos.”
- Login admin abriu dashboard com indicadores e gráficos
- Login operador ocultou Usuários, Perfis e Restaurar demonstração
- Formulário de cliente vazio recusou o salvamento
- Cliente “Cliente Verificacao Gerente” salvo com limite e crédito disponível de R$ 5.000,00
- Recebimento parcial de NF-1005: saldo R$ 640,00, status Parcialmente recebido
- Recarga manteve o recebimento parcial
- Restaurar demonstração devolveu NF-1005 a Pendente com saldo R$ 1.280,00
- Relatório de contas a receber, com download de `contas-a-receber.xlsx` e `contas-a-receber.pdf`

### Gerente, após a segunda correção, em `http://localhost:4203/`

- Em `/relatorios`, Inadimplência por cliente mostrou `Mercado Bom Preço Ltda: Saldo: R$ 3.200,00`. Não há mais JSON na tela.
- Cadastro de `NF-GER-30D` com emissão e vencimento informados em 24/12/2026 e condição **30 dias**: o detalhe mostrou vencimento **23/01/2027**.
- Depois dessa conferência, o Gerente restaurou a demonstração.

### Desenvolvedor

Entrega inicial: login inválido, login admin, dashboard, cadastro de cliente com crédito, recebimento parcial NF-1005, pagamento parcial NF-F-331, relatório de contas a receber, fluxo de caixa mensal e persistência após recarregar.

Correção da licença: login sem aviso, login inválido, dashboard admin com valores, lista de contas a receber, clientes com crédito, relatório de contas a receber com totais e botões, fluxo mensal, sair, login operador e sessão após recarregar.

O desenvolvedor declarou que, na correção da licença, não reexecutou cadastro de cliente, recebimento parcial, pagamento parcial, autorização administrativa, download efetivo, restauração e os 11 relatórios um a um. Desses itens, o Gerente reexecutou cadastro de cliente, recebimento parcial, restauração e download de Excel/PDF do relatório de contas a receber.

Segunda correção, desenvolvedor em `http://localhost:4204/`: subtotais de inadimplência e de movimentações por conta em português e real; `NF-TESTE-30D` com condição 30 dias e vencimento 23/01/2027; edição de NF-1005 manteve 24/12/2026. O desenvolvedor não reexecutou o parcelamento manual nem o cadastro com duas ou mais parcelas.

## Pendências para o Gerente

- Confirmar se as divergências parciais de filtros, ordenação, prazo padrão e restauração restrita ao Administrador são aceitáveis para encerrar a demanda.
- Autorização administrativa de crédito, pagamento parcial/final, venda a prazo e os demais relatórios não têm evidência de teste do Gerente.
- A ausência de erros no console não foi reavaliada por este analista.
- A exportação de subtotais para Excel, PDF e impressão não foi pedida de novo nesta correção e permanece fora do código de exportação.
