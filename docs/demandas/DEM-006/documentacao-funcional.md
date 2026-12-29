# Documentação funcional — DEM-006

## Identificação

- Demanda: DEM-006
- Nome: Integração do Front-end com o Back-end
- Projeto: MeuCaixa / MeuCaixa.APP, consumindo MeuCaixa.API
- Caminho do Front-end: `C:\Projetos\MeuCaixa\MeuCaixa.APP`
- Caminho do Back-end: `C:\Projetos\MeuCaixa\MeuCaixa.API`
- Data da documentação: 2026-12-28
- Fonte principal: código em `src/` do Front-end e serviços da API (`TituloService`, `AutenticacaoService`, `ViewModels`)
- Requisitos de origem: `comunicacao/DEM-006/demanda.md`
- Relatório de implementação: `comunicacao/DEM-006/entrega-desenvolvedor.md`
- Verificação do Gerente: conferências registradas em `comunicacao/DEM-006/status.md` e na solicitação de atualização da documentação
- Demandas anteriores: DEM-004 (telas e regras de tela) e DEM-005 (API e banco)
- Atualização: documentação revista após a correção da autorização de crédito e do formulário de título

Esta documentação descreve o comportamento implementado. Itens pedidos e ausentes ou diferentes no código estão na seção de divergências.

## Resumo funcional

### Objetivo

Fazer o Front-end Angular operar contra a API MeuCaixa.API. Login, cadastros, títulos, crédito, dashboard, fluxo de caixa, relatórios e restauração da demonstração passam a usar o Back-end. A persistência de negócio deixa o `localStorage` e fica no banco da API.

### Problema tratado nesta etapa

Na DEM-004 o Front-end autenticava e gravava a massa em `localStorage` (`meucaixa.db.v1`). Na DEM-005 a API já persistia o mesmo domínio no LocalDB, sem consumo pelo Angular. Esta demanda liga as duas pontas.

### Comportamento implementado

A aplicação continua sendo o Front-end Angular em português do Brasil, com as mesmas rotas e telas da DEM-004. O login chama a API, recebe um token JWT e abre o dashboard. As telas autenticadas leem e gravam pela API. Recarregar a página consulta de novo o banco. O Administrador restaura a demonstração pela API. A sessão e o token permanecem no armazenamento do navegador.

O cabeçalho passou a exibir “Demonstração integrada à API”.

## Atores

| Ator | Como o código o reconhece | O que pode fazer |
|---|---|---|
| Visitante | Sem sessão com token | Acessar somente `/login` |
| Usuário autenticado | Sessão com `token` JWT | Rotas cuja permissão esteja na sessão |
| Administrador | Sessão com `perfilNome` igual a `Administrador` | Todas as rotas autenticadas, inclusive Usuários, Perfis e Restaurar demonstração |
| Operador | Perfil `Operador` da carga da API | Dashboard, contas a receber, contas a pagar, clientes, fornecedores, fluxo de caixa, contas financeiras, relatórios e cadastros auxiliares, conforme as permissões devolvidas no login |
| Administrador autorizador | Credencial conferida na tela por um novo login na API e, na gravação, por `autorizacaoUsuario` e `autorizacaoSenha` | Liberar venda a prazo acima do crédito. Com sessão de Operador, a API só grava se comprovar usuário e senha de Administrador ativo. A sessão do Operador permanece ativa |

Usuários inativos e perfis inativos não autenticam. A API recusa o login nesses casos.

Credenciais da carga inicial, também exibidas na tela de login:

- Administrador: `admin` ou `admin@meucaixa.local` / `admin123` (Ana Administradora)
- Operador: `operador` ou `operador@meucaixa.local` / `operador123` (Carlos Operador)

## Contexto de utilização

1. A API precisa estar no ar em `http://localhost:5088`, salvo URL diferente em `config.json`.
2. O usuário entra com e-mail ou nome de usuário e senha.
3. Consulta o dashboard do mês corrente, com dados da API.
4. Mantém cadastros e lança títulos. A gravação vai para o banco.
5. Recebe ou paga, no total ou em parte, escolhendo a conta financeira.
6. Acompanha crédito do cliente, fluxo de caixa e relatórios.
7. Recarrega a página e encontra as alterações, porque estão no banco.
8. O Administrador restaura a demonstração quando quiser voltar à massa original da API.
9. Sem sessão, as rotas internas voltam ao login.

## Módulos e fluxos

As telas, campos, filtros, status e regras de negócio de título, crédito, caixa e relatórios permanecem as da DEM-004, agora executadas pela API da DEM-005. Esta seção registra o que mudou na integração.

### 1. Autenticação e sessão

**Tela:** `/login`

Campos e ações:

- E-mail ou usuário (obrigatório)
- Senha (obrigatória), com opção de visualizar
- Manter conectado (marcado por padrão)
- Entrar
- Quadro com as credenciais de demonstração

**Fluxo principal**

1. Visitante informa identificador e senha.
2. A tela recusa o envio se algum dos dois campos estiver vazio: “Informe o usuário ou e-mail e a senha.”
3. O Front-end chama `POST /api/Autenticacao/autenticar` com `identificador`, `usuario`, `email`, `senha` e `manterConectado`.
4. A API localiza usuário ativo, confere a senha em hash e exige perfil ativo.
5. A resposta traz token, identificação, perfil, permissões e `manterConectado`.
6. O Front-end grava a sessão com o token e abre `/dashboard`.

**Fluxos alternativos e erros**

- Login inválido: a tela permanece em `/login` e mostra a mensagem da API. A conferência do Gerente registrou `Usuário ou senha inválidos.`
- Perfil ausente ou inativo: a API devolve `Perfil de acesso inativo.`
- Falha de conexão: “Não foi possível conectar à API.”, quando o corpo do erro não traz mensagem.
- Usuário já autenticado que abre `/login` é enviado ao dashboard.
- Rota autenticada sem sessão com token redireciona para `/login`. A conferência do Gerente abriu `/dashboard` sem sessão e chegou ao login.
- Rota sem permissão ou rota administrativa acessada por não administrador redireciona para `/dashboard`.
- Sair limpa token e sessão e volta ao login.
- Resposta HTTP 401 em chamada autenticada limpa a sessão e envia ao login, salvo se a tela já for `/login`.

**Sessão**

- Sempre gravada em `sessionStorage` (`meucaixa.session`), com o token.
- Com “Manter conectado”, também gravada em `localStorage` (`meucaixa.remember`).
- Sem essa opção, a chave de `localStorage` é removida.
- Recarregar a página restaura a sessão se a chave correspondente ainda existir e o objeto tiver `token`.
- Sessão sem `token` é tratada como ausente.
- A validade do JWT é a da API: 1 dia sem “Manter conectado” e 7 dias com a opção. O Front-end não lê a data de expiração do token; a recusa ocorre quando a API devolve 401.

### 2. Layout e navegação

Após o login, a aplicação mostra o mesmo menu da DEM-004, o nome e o perfil da sessão, Sair e, somente para Administrador, Restaurar demonstração.

O menu continua usando as permissões copiadas no login. Usuários e Perfis só aparecem para Administrador.

### 3. Telas que passaram a consumir a API

| Tela | O que a tela pede à API |
|---|---|
| Dashboard | `GET /api/Dashboard` com o período; também lista clientes e fornecedores para exibir nomes |
| Contas a receber / a pagar | Listar, obter, salvar, liquidar, cancelar, parcelar, duplicar e excluir em `/api/ContasReceber` ou `/api/ContasPagar` |
| Clientes | CRUD em `/api/Clientes`; crédito em `GET /api/Credito/{id}`; títulos em `GET /api/Clientes/{id}/titulos` |
| Fornecedores | CRUD em `/api/Fornecedores`; títulos a pagar em `GET /api/ContasPagar/pessoa/{id}` |
| Contas financeiras | CRUD em `/api/ContasFinanceiras`; o saldo atual vem no campo `saldoAtual` da API |
| Cadastros auxiliares | Listar, salvar e excluir em Categorias, CentrosCusto, FormasPagamento, FormasRecebimento, TiposDocumento e CondicoesPagamento |
| Usuários e perfis | CRUD em `/api/Usuarios` e `/api/Perfis` |
| Fluxo de caixa | `GET /api/FluxoCaixa` com visão, referência e datas |
| Relatórios | `GET /api/Relatorios/{id}` com os filtros da tela; Excel, PDF e impressão continuam no Front-end, sobre o resultado já carregado |
| Restaurar demonstração | `POST /api/Demonstracao/restaurar` |

Listas, formulários, detalhes, liquidação, cancelamento, parcelamento, duplicação, filtros e exportação continuam nas mesmas rotas. Busca, ordenação e paginação das listas seguem no Front-end, sobre os dados já devolvidos pela API.

O status do título, quando a API o envia no campo `status`, é o valor exibido. Se o campo vier vazio, a tela calcula o status com a mesma regra da DEM-004.

A conferência do Gerente registrou dashboard, clientes, contas a receber, contas a pagar, relatórios e fluxo de caixa com dados da API. O dashboard mostrou saldo disponível R$ 50.000,00 após a restauração.

### 4. Liquidação persistida

No detalhe do título, receber ou pagar continua abrindo o modal com data, valor, desconto, juros, multa, conta financeira, forma e observações.

1. A tela valida o formulário. Formulário incompleto: “Preencha os dados da liquidação.”
2. O Front-end chama `POST /api/ContasReceber/{id}/liquidar` ou `POST /api/ContasPagar/{id}/liquidar`.
3. A API aplica as regras de liquidação, grava no banco, atualiza saldo, histórico, movimentação realizada e previsão.
4. A tela informa “Recebimento registrado.” ou “Pagamento registrado.” e recarrega o detalhe pela API.
5. Recarregar a página consulta de novo o título no banco.

A conferência do Gerente registrou liquidação parcial de R$ 640,00 em NF-1005 (`cr-05`): saldo R$ 640,00, status Parcialmente recebido, persistência após recarregar e `saldoAberto=640.00` na API. Depois da restauração, NF-1005 voltou a R$ 1.280,00 Pendente.

### 5. Venda a prazo e autorização

No cadastro ou na edição de conta a receber, a tela consulta o cliente e o crédito na API. Se a validação não permitir a venda, abre o modal `Autorização administrativa` com a mensagem da validação.

A conferência do Gerente, com sessão `operador` / `operador123`, registrou venda de R$ 1.000,00 para Pedro Almeida: o modal abriu com “A venda ultrapassa o crédito disponível de R$ 560,00.”

**Fluxo do modal**

1. A tela pede usuário e senha de um administrador.
2. `AuthService.validarAdministrador` chama `POST /api/Autenticacao/autenticar` com `manterConectado: false` e não substitui a sessão atual.
3. Credencial inválida ou perfil que não seja Administrador: a tela mostra “Autorização administrativa inválida.” e não grava o título. A conferência do Gerente usou `admin` / `senha-errada`.
4. Com credencial de Administrador, a tela fecha o modal e reenvia o título com `autorizacaoCredito` verdadeiro, `autorizacaoUsuario` e `autorizacaoSenha`, usando o token da sessão atual.

**Gravação na API**

A API não aceita `autorizacaoCredito` só porque o campo veio verdadeiro.

Se a venda ultrapassa o crédito:

- sem `autorizacaoCredito`, recusa com a mensagem da validação de crédito;
- com `autorizacaoCredito` e sessão de Administrador, grava;
- com `autorizacaoCredito` e sessão que não é de Administrador:
  - sem `autorizacaoUsuario` e sem `autorizacaoSenha`: “A autorização de crédito acima do limite é restrita ao Administrador.”;
  - credencial que a API não comprova como Administrador ativo: “Autorização administrativa inválida.”;
  - credencial comprovada: grava o título.

O histórico registra o usuário da sessão atual. A conferência do Gerente registrou histórico Carlos Operador, sessão ainda de Operador, título `NF-GER-DEM006` (`7c01dba0-a8d3-4297-a812-acc4f4ebbd45`) e persistência após recarregar.

Cliente inativo: a validação devolve “Cliente inativo não pode receber venda a prazo.” Sem `autorizacaoCredito`, a API recusa com essa mensagem.

O mesmo componente atende contas a receber, contas a pagar e edição. O conteúdo do modal fica em `<div [formGroup]="form">`, para os campos `adminUsuario` e `adminSenha` terem um `formGroup` pai. A conferência do Gerente registrou `/contas-receber/novo` e `/contas-pagar/novo` renderizando.

### 6. Persistência na visão do usuário

- Os dados de negócio não são mais lidos nem gravados em `meucaixa.db.v1`.
- Cadastros, títulos, liquidações e movimentações permanecem após atualizar a página, porque estão no banco da API.
- Dashboard, fluxo e relatórios consultam a API a cada abertura ou troca de filtro.
- A sessão e o token podem permanecer no navegador.
- A conferência do Gerente registrou `localStorage` sem `meucaixa.db.v1` e sessão em `meucaixa.session` / `meucaixa.remember`.

Se a API estiver fora do ar, as telas autenticadas mostram erro. Não há massa local de reserva.

### 7. Restaurar demonstração

O botão continua visível somente para Administrador. A confirmação permanece: “Restaurar os dados originais da demonstração? As alterações atuais serão perdidas.”

1. O Front-end chama `POST /api/Demonstracao/restaurar`.
2. A API, restrita ao Administrador, recria a carga original no banco.
3. A tela informa “Dados da demonstração restaurados.” e recarrega a página.
4. A sessão permanece. Os dados voltam à massa da API.

A conferência do Gerente restaurou a demonstração ao final: NF-1005 voltou a R$ 1.280,00 Pendente.

### 8. Mensagens de erro

O login mostra a mensagem no `p-message` da própria tela. As demais telas usam o toast de erro já existente.

Origem das mensagens:

- Validação local de formulário, iguais às da DEM-004, por exemplo “Preencha os campos obrigatórios.”
- Mensagem do campo `message` do `JsonResponse` da API
- Array de erros de modelo, quando a API devolve HTTP 400 fora do envelope
- “Não foi possível conectar à API.” quando o status HTTP é 0
- “A API recusou a operação.” quando a resposta chega sem `codeResponse` igual a 1 e sem mensagem
- “Não foi possível concluir a operação.” como texto padrão das demais falhas

Mensagens de sucesso das telas continuam as da DEM-004, por exemplo “Título cadastrado.”, “Recebimento registrado.” e “Cliente salvo.”

## Regras de negócio identificadas no código

As regras de título, crédito, saldo, vencimento, cancelamento e caixa continuam na API, conforme a DEM-005. No Front-end, a integração acrescenta ou preserva o seguinte:

| Nº | Regra | Como o código aplica |
|---|---|---|
| 1 | Login exige API | `AuthService.login` chama `POST /api/Autenticacao/autenticar` e só grava sessão se a resposta trouxer sucesso |
| 2 | Sessão autenticada exige token | `TokenStorageService` só aceita sessão com `token`. `authGuard` exige sessão autenticada e token |
| 3 | Chamada autenticada envia o token | O interceptor inclui `Authorization: Bearer` quando há token e a URL não é a de login |
| 4 | 401 encerra a sessão | Em rota autenticada, HTTP 401 limpa token e sessão e redireciona ao login |
| 5 | Dados de negócio vêm da API | Serviços de cadastro, título, crédito, dashboard, fluxo, relatório e restauração chamam `ApiClient` |
| 6 | `localStorage` não guarda a massa | `DataStoreService` não lê nem grava `meucaixa.db.v1`. A chave de negócio deixou de ser usada |
| 7 | Restauração vai à API | `CadastroService.restaurarDemonstracao` chama `POST /api/Demonstracao/restaurar` |
| 8 | Erro da API aparece na tela | Login usa a mensagem devolvida. Demais telas enviam `mensagemErro` ao `FeedbackService` |
| 9 | Exportação usa o resultado já carregado | Excel, PDF e impressão continuam no Front-end, sem novo endpoint |
| 10 | Autorização de crédito acima do limite | A tela confere a credencial no modal e, ao autorizar, envia `autorizacaoCredito`, `autorizacaoUsuario` e `autorizacaoSenha`. A API aceita sessão de Administrador ou, com outra sessão, comprova usuário e senha de Administrador ativo. A sessão atual permanece |

Regras de tela que permaneceram no Front-end:

- Formulários continuam com `Validators.required`, `min` e `email`.
- Selects de lançamento listam apenas cadastros Ativos.
- Liquidação total preenche o valor com o saldo em aberto; parcial sugere metade do saldo.
- Restaurar demonstração e as rotas de usuários e perfis continuam restritas ao Administrador na interface.
- A pré-validação de crédito na tela ainda ocorre antes do envio do título a receber.
- O modal de autorização permanece no Front-end; a gravação acima do crédito depende da comprovação na API.

## Persistência e restauração

| Dado | Onde fica depois da DEM-006 |
|---|---|
| Cadastros, títulos, liquidações, movimentações | Banco `MeuCaixa` da API |
| Token e sessão | `sessionStorage` (`meucaixa.session`) e, com “Manter conectado”, `localStorage` (`meucaixa.remember`) |
| URL da API | `public/config.json`, com padrão `http://localhost:5088` |
| Massa `meucaixa.db.v1` | Deixou de ser fonte de dados |

A carga inicial e a restauração são responsabilidade da API. Na subida, se o banco ainda não tiver usuários, a API grava a demonstração.

## Rastreabilidade dos critérios de aceite

| Critério | Classificação | Evidência |
|---|---|---|
| 1. `ng build` conclui sem erro | Implementado | Gerente: build com êxito; avisos CommonJS já existentes de `canvg`/`jspdf` |
| 2. Login `admin` / `admin123` entra no sistema | Implementado | Gerente: entrou no dashboard como Ana Administradora |
| 3. Login inválido é recusado | Implementado | Gerente: permaneceu no login com `Usuário ou senha inválidos.` |
| 4. Dashboard, clientes, contas a receber e relatórios mostram dados da API | Implementado | Gerente: essas telas e também contas a pagar e fluxo carregaram dados da API; `localStorage` sem `meucaixa.db.v1` |
| 5. Alteração na tela persiste após recarregar | Implementado | Gerente: liquidação parcial de NF-1005; saldo R$ 640,00 após reload; API confirmou `saldoAberto=640.00`. Na conferência posterior, `NF-GER-DEM006` permaneceu após reload |
| 6. Sem token, rotas internas redirecionam ao login | Implementado | Gerente: `/dashboard` foi ao login |
| 7. `C:\Repositório\DAF.Api` permanece sem alteração | Conferido pelo Gerente | Arquivos mais recentes em 18/12/2026 |

## Divergências, limitações e itens parciais

Classificação em relação à demanda DEM-006.

### Implementado com observação

- O interceptor envia `Authorization: Bearer` e trata HTTP 401. A leitura do envelope `JsonResponse` (`codeResponse`, `data`, `message`) está em `ApiClient`, não no interceptor.
- A URL base é configurável em `public/config.json` e em `src/environments/environment.ts`, padrão `http://localhost:5088`. Não há `environment.prod.ts`.
- CORS da API continua aceitando `http://localhost:4200`, `https://localhost:4200` e `http://127.0.0.1:4200`. A conferência usou a porta 4200. O CORS não foi alterado nesta demanda.
- `DataStoreService` permanece no projeto como classe vazia. `src/app/data/mocks/seed.ts` e o tipo `AppDatabase` também permanecem, sem uso na execução das telas.
- A lista de clientes consulta `GET /api/Credito/{id}` uma vez por cliente, depois de `GET /api/Clientes`.
- O dashboard consulta a API de indicadores e, em paralelo, as listas de clientes e fornecedores para montar os nomes.
- `TituloStatusService` continua no Front-end como reserva quando o título não traz `status`.
- A tela de perfis ainda exibe o subtítulo “Permissões simuladas usadas no login e no menu.”
- O `README.md` do Front-end descreve persistência pela API, URL configurável e autorização de crédito com sessão de Operador. Ainda sugere porta alternativa; o CORS da API continua nas origens 4200.
- A flag `enviando` existe no login e não é usada no template para bloquear o botão Entrar.
- Na API, `Salvar` com `autorizacaoCredito` verdadeiro e validação de crédito não permitida chama apenas `GarantirAutorizacaoAdministrativa`. O Gerente não conferiu venda para cliente inativo.

### Parcial ou divergente

- **Tratamento de `JsonResponse` no interceptor.** O requisito 1 pede interceptor que envie Bearer e trate `JsonResponse`. O interceptor registrado cumpre o Bearer e o 401. O envelope é tratado no cliente HTTP.
- **Porta do Front-end diferente de 4200.** O requisito 10 pede CORS para a origem em que o Front-end realmente subir. O CORS da API continua nas três origens 4200. Com a porta 4200, a origem já estava liberada.

### Limitações desta etapa

- Sem a API no ar, o Front-end não autentica e não carrega dados de negócio.
- Não há proxy Angular. O navegador chama a URL absoluta da API.
- O Front-end não renova o JWT. Token expirado gera 401, limpa a sessão e volta ao login.
- Permissões de módulo continuam aplicadas no Front-end. A API, como na DEM-005, exige JWT nas rotas de negócio e Administrador em usuários, perfis e restauração.
- Exportação Excel, PDF e impressão permanece no Front-end.
- Regras de negócio de título, crédito e caixa não foram reescritas no Angular; a API é a fonte da gravação.
- Este analista não reexecutou o Front-end nem a API. A evidência de execução é a do Gerente.

### Fora do código, conforme o escopo

- Reescrita das regras já existentes na API.
- Troca de Angular ou PrimeNG.
- Publicação em produção.

## Testes registrados

Não há suíte de testes automatizados no Front-end (`skipTests: true` no `angular.json`). Esta documentação não reexecutou a aplicação.

### Gerente

- `ng build` com êxito.
- Front-end em `http://localhost:4200`, API em `http://localhost:5088`.
- Login inválido recusado; `admin` / `admin123` entrou no dashboard como Ana Administradora.
- Dashboard, clientes, contas a receber, contas a pagar, relatórios e fluxo carregaram dados da API.
- Liquidação parcial de NF-1005 persistiu após reload; API confirmou saldo 640.
- `localStorage` sem `meucaixa.db.v1`.
- Sem sessão, `/dashboard` foi ao login.
- Demonstração restaurada ao final da conferência.
- DAF.Api sem alteração.

Conferência posterior, com sessão `operador` / `operador123`:

- `/contas-receber/novo` renderizou.
- Venda de R$ 1.000,00 para Pedro Almeida abriu o modal; disponível R$ 560,00.
- `admin` / `senha-errada` mostrou “Autorização administrativa inválida.” e o título não foi gravado.
- `admin` / `admin123` gravou `NF-GER-DEM006` (`7c01dba0-a8d3-4297-a812-acc4f4ebbd45`).
- Histórico Carlos Operador; a sessão permaneceu Operador.
- Recarregar manteve o título.
- `/contas-pagar/novo` renderizou.
- `ng build` concluiu.
- Demonstração restaurada depois do teste.

### Desenvolvedor

Além dos itens depois conferidos pelo Gerente: login inválido com a mensagem da API; clientes com crédito vindo de `GET /api/Credito/{id}`; relatório de contas a receber gerado pela API; `/clientes` sem sessão redirecionou ao login. O desenvolvedor registrou a inclusão de `provideZoneChangeDetection({ eventCoalescing: true })` para a tela atualizar após as chamadas HTTP.

Na correção do formulário, o desenvolvedor também registrou edição do título autorizado e restauração após o teste `NF-DEM006-FORM-OK`.

Pagamento, parcelamento, duplicação e cancelamento estão no código e não têm evidência de teste do Gerente nesta demanda.

## Pendências para o Gerente

- Confirmar se o tratamento de `JsonResponse` em `ApiClient`, e não no interceptor, atende o requisito 1.
- Este analista não reexecutou login, liquidação, autorização de crédito nem restauração. A evidência é a conferência do Gerente.
