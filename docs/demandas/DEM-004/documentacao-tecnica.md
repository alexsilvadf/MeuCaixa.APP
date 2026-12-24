# Documentação técnica — DEM-004

## Identificação

- Demanda: DEM-004
- Nome: MeuCaixa — sistema de gestão financeira e fluxo de caixa
- Projeto: MeuCaixa / MeuCaixa.APP
- Data da documentação: 2026-12-24
- Revisão: atualização após a segunda correção (subtotais e condições de pagamento)
- Fonte principal: código em `src/`, `package.json` e `angular.json`

Não há Back-end, banco relacional, procedures, views nem endpoints HTTP em execução.

## Stack entregue

| Item | Versão no `package.json` |
|---|---|
| Angular | 21.2.28 |
| Angular CLI / `@angular/build` | 21.2.34 |
| `@angular/cdk` | 21.2.14 |
| PrimeNG | 21.1.10 |
| `@primeng/themes` | 21.0.4 (Aura) |
| `primeicons` | 7.0.0 |
| TypeScript | ~5.9.3 |
| `zone.js` | ~0.15.1 |
| Chart.js | ^4.6.4 |
| `xlsx` | ^0.18.5 |
| `jspdf` | ^4.2.1 |
| `jspdf-autotable` | ^5.0.9 |

A aplicação usa componentes standalone, lazy loading por `loadComponent`, Reactive Forms, SCSS e locale `pt-BR`. O tema PrimeNG é Aura, importado de `@primeng/themes/aura`. O polyfill `zone.js` está em `angular.json`.

Scripts: `npm start` / `ng serve` (porta padrão 4200) e `ng build`.

## Organização

```text
src/app/
├── app.ts
├── app.config.ts
├── app.routes.ts
├── core/
│   ├── auth/auth.service.ts
│   ├── guards/auth.guard.ts
│   ├── interceptors/api-ready.interceptor.ts
│   └── services/
├── shared/
│   ├── components/
│   ├── pipes/
│   ├── models/models.ts
│   └── utils/format.ts
├── features/
│   ├── login/
│   ├── dashboard/
│   ├── contas-receber/
│   ├── contas-pagar/
│   ├── clientes/
│   ├── fornecedores/
│   ├── fluxo-caixa/
│   ├── contas-financeiras/
│   ├── relatorios/
│   ├── cadastros/
│   └── usuarios/
├── data/
│   ├── mocks/seed.ts
│   └── repositories/data-store.service.ts
└── layout/
    ├── sidebar/
    ├── header/
    └── main-layout/
```

Não existem pastas `shared/directives`. Os serviços de regra de negócio estão em `core/services`, e não em `features`.

## Inicialização

- `src/main.ts` inicia `App` com `appConfig`.
- `App` renderiza apenas `router-outlet`.
- `app.config.ts` registra roteador com `withComponentInputBinding`, animações, PrimeNG, `LOCALE_ID` `pt-BR`, `MessageService` e `ConfirmationService`.
- Não há `provideHttpClient`. O interceptor `apiReadyInterceptor` não é registrado.
- `index.html` define `lang="pt-BR"` e viewport responsivo.

## Rotas

Arquivo: `src/app/app.routes.ts`.

| Rota | Guarda | Componente |
|---|---|---|
| `/login` | `guestGuard` | `LoginPage` |
| `/` | `authGuard` | `MainLayout`; redireciona para `dashboard` |
| `/dashboard` | `permissionGuard('dashboard')` | `DashboardPage` |
| `/contas-receber` | `permissionGuard('contas-receber')` | `ContasReceberListPage` |
| `/contas-receber/novo` | `permissionGuard('contas-receber')` | `ContasReceberFormPage` |
| `/contas-receber/:id` | `permissionGuard('contas-receber')` | `ContasReceberDetailPage` |
| `/contas-receber/:id/editar` | `permissionGuard('contas-receber')` | `ContasReceberFormPage` |
| `/contas-pagar` e equivalentes | `permissionGuard('contas-pagar')` | páginas `ContasPagar*` |
| `/clientes` e equivalentes | `permissionGuard('clientes')` | páginas `Clientes*` |
| `/fornecedores` e equivalentes | `permissionGuard('fornecedores')` | páginas `Fornecedores*` |
| `/fluxo-caixa` | `permissionGuard('fluxo-caixa')` | `FluxoCaixaPage` |
| `/contas-financeiras` | `permissionGuard('contas-financeiras')` | `ContasFinanceirasPage` |
| `/relatorios` | `permissionGuard('relatorios')` | `RelatoriosPage` |
| `/cadastros/:tipo` | `permissionGuard('cadastros')` | `CadastrosPage` |
| `/usuarios` | `adminGuard` | `UsuariosPage` |
| `/perfis` | `adminGuard` | `PerfisPage` |
| `**` | — | redireciona para `dashboard` |

As páginas de contas a receber e a pagar são invólucros que passam `tipo="receber"` ou `tipo="pagar"` para `TituloList`, `TituloForm` e `TituloDetail`.

## Guards e autenticação

`AuthService`:

- Lê a sessão de `sessionStorage` (`meucaixa.session`) ou, na ausência, de `localStorage` (`meucaixa.remember`).
- `login` busca usuário ativo por usuário ou e-mail e compara a senha em texto.
- Copia para a sessão: ids, nome, perfil, permissões e `manterConectado`.
- `hasPermission` aceita `*` ou a permissão pedida.
- `isAdmin` é verdadeiro somente quando `perfilNome === 'Administrador'`.
- `validarAdministrador` confere credencial de usuário ativo com perfil de nome `Administrador`. Não exige que o autorizador seja o usuário logado.
- `logout` limpa as duas chaves.

Guards em `auth.guard.ts`:

- `authGuard`: exige sessão; senão `/login`
- `guestGuard`: se já autenticado, `/dashboard`
- `adminGuard`: exige `isAdmin()`; senão `/dashboard`
- `permissionGuard(permission)`: exige `hasPermission`; senão `/dashboard`

Permissões da carga inicial:

- Administrador: `['*']`
- Operador: `dashboard`, `contas-receber`, `contas-pagar`, `clientes`, `fornecedores`, `fluxo-caixa`, `contas-financeiras`, `relatorios`, `cadastros`

O menu usa a mesma regra: item `admin` só para Administrador; demais itens pela permissão.

## Layout

- `MainLayout`: toast, diálogo de confirmação, sidebar, header e `router-outlet`. Controla `menuAberto`.
- `Sidebar`: lista fixa de itens, `routerLinkActive`, fecha ao navegar.
- `Header`: nome e perfil, Sair, Restaurar demonstração se `auth.isAdmin()`.
- Estilos globais em `src/styles.scss`: cards, grids, formulários, destaque de linha vencida/paga e breakpoints 1100 px e 760 px.
- Sidebar e header: breakpoint 960 px para menu recolhido.

## Models

Arquivo: `src/app/shared/models/models.ts`.

Principais tipos: `Usuario`, `Perfil`, `SessaoUsuario`, `Cliente`, `Fornecedor`, `ContaFinanceira`, `Categoria`, `CentroCusto`, `FormaFinanceira`, `TipoDocumento`, `CondicaoPagamento`, `Titulo`, `Liquidacao`, `HistoricoItem`, `Movimentacao`, `AppDatabase`, `CreditoCliente`, `TituloFormValue`, `LiquidacaoFormValue`, `RelatorioFiltro`, `RelatorioResultado`.

`Titulo` unifica receber e pagar pelo campo `tipo`. Status não é persistido.

`AppDatabase` agrega todas as coleções e o campo `version`.

Datas de negócio são strings ISO `AAAA-MM-DD`. Histórico usa `dataHora` ISO completo.

## Persistência local

`DataStoreService`:

- Chave: `meucaixa.db.v1`
- Na construção, lê o `localStorage`. Aceita o JSON se `version === SEED_VERSION` (1) e `clientes` for array.
- JSON inválido ou versão diferente: recria a semente e grava.
- `snapshot()` devolve clone profundo.
- `mutate()` altera a base em memória e persiste.
- `restoreSeed()` recria `createSeedDatabase()` e persiste.

Não há IndexedDB, API nem sincronização entre abas além do próprio `localStorage`.

Sessão e base usam chaves distintas. Restaurar a demonstração não encerra a sessão; o cabeçalho recarrega a página depois de restaurar.

## Mocks

`src/app/data/mocks/seed.ts` — `createSeedDatabase(reference = new Date())`.

A data de referência define “hoje”. Vencimentos e liquidações são deslocamentos em dias sobre essa data. Por isso a massa acompanha o dia da primeira carga ou da restauração.

Quantidades: 2 usuários, 2 perfis, 15 clientes, 10 fornecedores, 5 contas, 10 categorias, 5 centros de custo, 5 formas de pagamento, 5 formas de recebimento, 6 tipos de documento, 5 condições, 20 títulos a receber, 10 títulos a pagar, 15 movimentações.

As 15 movimentações da semente incluem 7 liquidações, 4 ajustes e 4 previsões. Títulos em aberto sem previsão recebem previsão depois, em `FluxoCaixaService.garantirPrevistos()`, ou no cadastro/edição/liquidação por `TituloService.sincronizarPrevisto()`.

Componentes não leem `seed.ts`. Leem serviços, que leem `DataStoreService`.

## Serviços

| Serviço | Responsabilidade |
|---|---|
| `DataStoreService` | Carga, clone, mutação, persistência e restauração |
| `AuthService` | Login, logout, sessão, permissão e autorização de administrador |
| `CadastroService` | CRUD de clientes, fornecedores, contas, auxiliares, usuários e perfis; restauração |
| `TituloService` | Listagem, gravação, parcelas, duplicação, cancelamento, exclusão e liquidação |
| `TituloStatusService` | Status calculado, título aberto/liquidado, valor total e valor liquidado |
| `CreditoService` | Crédito do cliente e validação de venda a prazo |
| `ContaSaldoService` | Saldo atual por conta e saldo disponível total das contas ativas |
| `DashboardService` | Indicadores, séries dos gráficos e listagens rápidas |
| `FluxoCaixaService` | Período por visão, resumo do fluxo e previsões faltantes |
| `RelatorioService` | Geração dos 11 relatórios |
| `ExportService` | Excel, PDF e impressão |
| `FeedbackService` | Toast e confirmação PrimeNG |

Pipes: `moeda` e `dataBr`. Utilitários de data, moeda, identificador e clone em `shared/utils/format.ts`. Semana começa na segunda-feira.

## Regras técnicas dos títulos

`TituloService.salvar`:

1. Valida campos obrigatórios e valores.
2. Calcula `valorTotal`.
3. Em receber, chama `CreditoService.validarVendaPrazo`. Sem permissão e sem `autorizacaoCredito`, lança erro.
4. Na edição, impede título liquidado ou cancelado e impede total menor que o já liquidado.
5. No cadastro novo, lê a condição de pagamento. Sem condição, gera 1 título. Com condição, usa `parcelas` e `intervaloDias`.
6. Cada título novo recebe histórico de cadastro e movimentação prevista.
7. Na edição (`id` informado), atualiza o título existente e não reaplica a condição de pagamento.

`gerarParcelasInterno` calcula o vencimento assim:

- `parcelas === 1`: `dataVencimento informada + intervaloDias`
- `parcelas > 1`: `dataVencimento informada + (i - 1) * intervaloDias`

À vista usa `intervaloDias = 0` e mantém a data informada. A condição **30 dias** (`parcelas: 1`, `intervaloDias: 30`) com vencimento informado 24/12/2026 grava 23/01/2027.

`gerarParcelas` no detalhe exclui o título original sem a validação de liquidado (a liquidação já foi impedida antes), recria N títulos e força `autorizacaoCredito: true`. Esse caminho exige `quantidade >= 2`, então o deslocamento de parcela única não entra no parcelamento manual.

`duplicar` cria título novo, documento com sufixo `-C`, emissão hoje, sem liquidações, saldo igual ao valor total. Em receber, valida crédito sem aceitar autorização.

`liquidar`:

1. Recusa cancelado, já liquidado, conta ou forma ausente, valores negativos e valor ≤ 0.
2. Soma desconto, juros e multa da liquidação aos do título e recalcula o total.
3. Recusa valor maior que o saldo após o ajuste.
4. Grava a liquidação, atualiza saldo, histórico, movimentação realizada e previsão.

`cancelar` impede liquidado, zera saldo, marca cancelado e remove previstos.

`excluir` impede liquidado, remove o título e as movimentações com o mesmo `tituloId`.

Identificadores novos usam `crypto.randomUUID()`.

## Crédito

`CreditoService.calcular` considera títulos a receber em aberto do cliente, inclusive vencidos.

`validarVendaPrazo`:

- Cliente inexistente ou inativo: recusa
- Na edição, devolve ao disponível o saldo em aberto do próprio título
- Recusa quando o valor é maior que o disponível ajustado

A situação Atenção (80%) e Bloqueado (disponível ≤ 0) é cálculo de tela e relatório. A venda a prazo é bloqueada pela comparação valor × disponível, não pelo rótulo da situação. Cliente Inadimplente ainda pode ter disponível positivo; a recusa ocorre só se o valor ultrapassar esse disponível, salvo autorização.

## Saldos e dashboard

Saldo atual da conta = `saldoInicial` + entradas realizadas − saídas realizadas daquela conta. Contas inativas entram nesse cálculo individual. O saldo disponível do dashboard soma só contas Ativas.

Saldo projetado do dashboard = saldo disponível + receber em aberto com vencimento no período − pagar em aberto com vencimento no período. Não usa o saldo final do fluxo de caixa.

Recebimentos e pagamentos do dashboard somam movimentações realizadas no período, inclusive ajustes, porque o filtro é natureza Realizado e tipo Entrada/Saída, sem filtrar origem.

Os gráficos de rosca contam títulos por status, não somam valores.

A série de evolução do fluxo no dashboard reconstrói o saldo mês a mês de trás para frente a partir do saldo disponível atual.

## Fluxo de caixa

`periodoPorVisao`:

- diário: a data de referência
- semanal: segunda a domingo da referência
- mensal: primeiro ao último dia do mês
- período: início e fim informados

Saldo inicial do fluxo soma `saldoInicial` de todas as contas, inclusive inativas, e aplica o realizado anterior ao período.

Ao consultar, `garantirPrevistos` grava previsões faltantes. Essa consulta pode alterar `localStorage`.

## Relatórios

`RELATORIOS` em `relatorio.service.ts` define os 11 ids.

Aplicação de filtros:

| Relatório | Filtros efetivos |
|---|---|
| Contas a receber | vencimento no período, cliente, status, categoria, centro de custo, forma |
| Contas a pagar | vencimento no período, fornecedor, status, categoria, centro de custo, forma |
| Títulos vencidos | mesmos filtros de títulos, depois status Vencido; junta receber e pagar |
| Títulos recebidos / pagos | títulos liquidados; linhas pelas liquidações no período; conta e forma da liquidação |
| Fluxo de caixa | data da movimentação no período, conta, categoria |
| Extrato financeiro | movimentações realizadas no período, conta, categoria |
| Posição de crédito | cliente |
| Inadimplência | cliente e vencimento no período, só receber vencido |
| Receitas e despesas por categoria | movimentações realizadas no período, conta, categoria |
| Movimentações por conta | data no período, conta, categoria; inclui previsto e realizado |

Contas a receber e a pagar não filtram por conta financeira. Relatórios de movimento não filtram cliente, fornecedor, status, centro de custo nem forma.

`ExportService.arquivo` gera nomes como `contas-a-receber.xlsx` e `contas-a-receber.pdf`. Excel usa `xlsx`. PDF usa `jsPDF` em paisagem com `jspdf-autotable`. Impressão abre janela com tabela HTML e chama `window.print()`. Totais exportados acompanham o resultado. Subtotais não entram no Excel, no PDF nem na impressão.

A tela de relatórios formata subtotais com `formatarSubtotal`. Cada grupo aparece como `grupo: Rótulo: valor`, com moeda quando o campo é monetário. Exemplos conferidos: `Mercado Bom Preço Ltda: Saldo: R$ 3.200,00` e, no teste do desenvolvedor, `Caixa: Saldo atual: R$ 3.450,00`. `JsonPipe` não é mais usado nessa tela.

## Formulários e componentes compartilhados

- `PageHeader`: título, subtítulo e ações projetadas
- `StatusTag`: severidade PrimeNG conforme o texto do status
- `TituloList`, `TituloForm`, `TituloDetail`: operação compartilhada de receber e pagar
- Cadastros de cliente e fornecedor: páginas próprias de lista, formulário e detalhe
- Contas financeiras, cadastros auxiliares, usuários e perfis: lista + modal

Validação de tela: `Validators.required`, `min`, `email`. Validação de regra: serviços, com erro capturado pela página e enviado ao `FeedbackService`.

## Permissões na interface

- Rotas administrativas: `adminGuard`
- Restaurar demonstração: `auth.isAdmin()`
- Menu: `Sidebar.visivel`
- Operador da semente acessa cadastros auxiliares e contas financeiras
- A sessão guarda a lista de permissões do login; alterar o perfil depois não atualiza a sessão corrente

`isAdmin` depende do nome do perfil, não da permissão `*`. Um perfil novo chamado `Administrador` seria tratado como administrador pelo cabeçalho e pelo `adminGuard`, mesmo sem `*`. As rotas com `permissionGuard` continuam olhando a lista de permissões.

## Preparação para API futura

O que existe:

- Componentes não acessam `localStorage` diretamente, salvo a leitura de sessão no `AuthService` e o `localStorage` da base no `DataStoreService`
- Regras de título, crédito, saldo, dashboard, fluxo e relatório estão em serviços
- Models TypeScript descrevem o banco local
- `apiReadyInterceptor` encaminha a requisição sem alteração e documenta o uso futuro com ASP.NET Core 10

O que não existe:

- `HttpClient`, `provideHttpClient` e registro do interceptor
- Interfaces de repositório por agregado
- Variável de URL da API
- Contratos REST, DTOs de transporte ou tratamento HTTP de 401/403/500
- Separação entre modelo de persistência local e modelo de API

A troca da fonte de dados exige alterar `DataStoreService` ou substituí-lo, e revisar serviços que hoje leem o snapshot completo da base.

## Interceptor e erros

`apiReadyInterceptor` está em `core/interceptors/api-ready.interceptor.ts` e não participa do bootstrap.

Erros de regra chegam às telas como `Error` e viram toast. Não há `ErrorHandler` customizado. `provideBrowserGlobalErrorListeners()` é o padrão do Angular.

## Internacionalização e apresentação

- PrimeNG traduzido em `app.config.ts` (dias, meses, Hoje, Limpar, formato `dd/mm/yy`)
- Datas de tela: pipe `dataBr`
- Moeda: pipe `moeda` com `pt-BR` / `BRL`
- Inputs numéricos de dinheiro: `p-inputnumber` com `currency="BRL"` e `locale="pt-BR"`

## Arquivos de configuração relevantes

- `package.json`, `package-lock.json`, `angular.json`
- `src/index.html`, `src/main.ts`, `src/styles.scss`
- `README.md` com execução e credenciais
- `caso de uso.txt` preservado na raiz do projeto

## Dependências de exportação

A geração de PDF usa `jspdf` e `jspdf-autotable`. O desenvolvedor registrou avisos de CommonJS de `canvg`/`html2canvas` no `ng build`. Esta documentação não reexecutou o build.

## Decisões técnicas observadas

- Front-end único, standalone, sem NgModules de feature
- Persistência integral da base em uma chave de `localStorage`
- Status derivado, para acompanhar a data atual sem regravar títulos
- Contas a receber e a pagar compartilham o mesmo modelo e as mesmas telas
- Combinação Angular 21.2.28 + PrimeNG 21.1.10 após a correção da licença PrimeUI
- Senha em texto na base local, adequada só à demonstração

## Rastreabilidade técnica

| Requisito | Implementação | Arquivos |
|---|---|---|
| Login e perfis | Sessão local, guards, menu | `auth.service.ts`, `auth.guard.ts`, `login.ts`, `sidebar.ts` |
| Dashboard | Indicadores e gráficos | `dashboard.service.ts`, `dashboard.ts` |
| Contas a receber/pagar | CRUD, liquidação, parcelas e prazo da condição | `titulo.service.ts`, `titulo-*.ts` |
| Crédito | Cálculo e bloqueio | `credito.service.ts`, `titulo-form.ts`, `clientes-*.ts` |
| Fluxo de caixa | Realizado e previsto | `fluxo-caixa.service.ts`, `fluxo-caixa.ts` |
| Relatórios e exportação | 11 relatórios, subtotais formatados, Excel, PDF, impressão | `relatorio.service.ts`, `export.service.ts`, `relatorios.ts`, `relatorios.html` |
| Persistência | `localStorage` | `data-store.service.ts`, `seed.ts` |
| Restaurar demonstração | Recria semente | `header.ts`, `cadastro.service.ts` |
| Preparação para API | Camada de dados e interceptor inativo | `data-store.service.ts`, `api-ready.interceptor.ts` |

## Limitações técnicas

- Sem testes automatizados
- Interceptor não registrado
- Snapshot completo da base a cada leitura
- `garantirPrevistos` grava durante a consulta do fluxo
- Relatórios e dashboard acoplados ao formato local de `AppDatabase`
- `npm audit` e vulnerabilidades de dependências foram registrados pelo desenvolvedor; esta documentação não reavaliou o audit
