# Documentação técnica — DEM-006

## Identificação

- Demanda: DEM-006
- Nome: Integração do Front-end com o Back-end
- Projeto: MeuCaixa / MeuCaixa.APP e MeuCaixa.API
- Data da documentação: 2026-12-28
- Fonte principal: código em `src/`, `public/config.json`, `package.json`, `angular.json`, controllers da API e os serviços `TituloService`, `AutenticacaoService` e `ViewModels`

Não há alteração de schema, procedures nem views. A persistência de negócio passou a ser o banco `MeuCaixa` já criado na DEM-005. A API recebeu ajuste pontual de contrato na autorização de crédito: `TituloFormViewModel` passou a ter `AutorizacaoUsuario` e `AutorizacaoSenha`, e `TituloService.Salvar` passou a comprová-los quando a sessão não é de Administrador.

## Stack entregue

| Item | Versão no `package.json` |
|---|---|
| Angular | 21.2.28 |
| Angular CLI / `@angular/build` | 21.2.34 |
| `@angular/cdk` | 21.2.14 |
| PrimeNG | 21.1.10 |
| `@primeng/themes` | 21.0.4 (Aura) |
| TypeScript | ~5.9.3 |
| `zone.js` | ~0.15.1 |
| RxJS | ~7.8.0 |

A API permanece em `net10.0`, JWT Bearer, EF Core SQL Server e LocalDB, conforme a DEM-005.

Scripts do Front-end: `npm start` / `ng serve` (porta padrão 4200) e `ng build`.

## Organização da integração

```text
src/
├── environments/environment.ts
├── app/
│   ├── app.config.ts
│   ├── core/
│   │   ├── api/
│   │   │   ├── api-config.service.ts
│   │   │   ├── api-client.service.ts
│   │   │   └── api-error.ts
│   │   ├── auth/
│   │   │   ├── auth.service.ts
│   │   │   └── token-storage.service.ts
│   │   ├── guards/auth.guard.ts
│   │   ├── interceptors/api-ready.interceptor.ts
│   │   └── services/
│   └── data/
│       ├── mocks/seed.ts
│       └── repositories/data-store.service.ts
public/config.json
```

Arquivos criados nesta demanda, conforme o código presente:

- `src/environments/environment.ts`
- `public/config.json`
- `src/app/core/api/api-config.service.ts`
- `src/app/core/api/api-client.service.ts`
- `src/app/core/api/api-error.ts`
- `src/app/core/auth/token-storage.service.ts`

## Inicialização

- `src/main.ts` inicia `App` com `appConfig`.
- `app.config.ts` registra:
  - `provideZoneChangeDetection({ eventCoalescing: true })`
  - `provideHttpClient(withInterceptors([apiReadyInterceptor]))`
  - `provideAppInitializer(() => inject(ApiConfigService).load())`
- `ApiConfigService.load()` busca `config.json` com `fetch` e `cache: 'no-store'`.
- `angular.json` publica `public/` como assets, então `config.json` fica disponível na raiz da aplicação.

O desenvolvedor registrou que, sem `provideZoneChangeDetection`, o Angular 21 desta aplicação não atualizava a tela após as chamadas HTTP. O polyfill `zone.js` já estava em `angular.json`.

## URL da API

Ordem efetiva em `ApiConfigService`:

1. Valor inicial: `environment.apiUrl`, ou `http://localhost:5088` se o environment estiver vazio.
2. Na inicialização, se `config.json` existir, tiver `apiUrl` preenchido, esse valor substitui o anterior.
3. A barra final é removida.
4. Se `config.json` falhar, o serviço mantém o valor do environment.

Conteúdo atual:

- `src/environments/environment.ts`: `apiUrl: 'http://localhost:5088'`
- `public/config.json`: `"apiUrl": "http://localhost:5088"`

Não há `environment.prod.ts` nem substituição de arquivo por configuração de build. Não há proxy em `angular.json`.

## HttpClient, interceptor e ApiClient

### HttpClient

`provideHttpClient` está registrado com o interceptor funcional `apiReadyInterceptor`. Todas as chamadas de `ApiClient` passam por esse cliente.

### Interceptor `apiReadyInterceptor`

Arquivo: `src/app/core/interceptors/api-ready.interceptor.ts`.

1. Lê o token em `TokenStorageService`.
2. Se houver token e a URL não contiver `/api/Autenticacao/autenticar`, clona a requisição com `Authorization: Bearer {token}`.
3. Encaminha a requisição.
4. Em `HttpErrorResponse` com status 401 e URL que não seja a de login, limpa a sessão e, se a rota atual não começar com `/login`, navega para `/login`.
5. Relança o erro.

O interceptor não lê `codeResponse` nem desembrulha `data`. Esse tratamento está em `ApiClient`.

O login não envia Bearer. Um 401 de login inválido não limpa sessão por esse ramo, porque a URL de autenticação é excluída.

### ApiClient

Arquivo: `src/app/core/api/api-client.service.ts`.

Métodos: `get`, `post`, `put`, `delete`. Todos devolvem `Promise<T>` com o `data` do envelope.

Montagem da URL: `{apiUrl}{path}`, com barra inicial garantida.

Query: parâmetros `undefined`, `null` ou `''` são omitidos.

Tratamento da resposta:

- Espera `JsonResponse<T>` com `codeResponse`, `data` e `message`.
- Sucesso somente quando `codeResponse === 1`. Nesse caso devolve `data`.
- `codeResponse` diferente de 1 lança `Error` com `message` ou “A API recusou a operação.”
- `HttpErrorResponse` lança `Error` com a mensagem extraída do corpo, ou o texto padrão de `mensagemErro`.

### Envelope JsonResponse

A API serializa em camelCase:

| Campo | Uso |
|---|---|
| `codeResponse` | 1 sucesso, 2 erro, 3 erro desconhecido, 4 sessão expirada |
| `data` | carga útil |
| `message` | texto opcional |
| `interromperSeErro` | presente no tipo da API; o Front-end não o consulta |

`ApiControllerBase.OkData` devolve HTTP 200 com `codeResponse = 1`.

`ErrorHandlerMiddleware` devolve `JsonResponse` com `message` em HTTP 400, 401 de autenticação ou 500.

`InvalidModelStateResponseFactory` devolve HTTP 400 com um array de mensagens, fora do envelope. `mensagemDoCorpo` aceita esse array.

HTTP 401 do middleware JWT, quando o token falta ou é inválido, pode chegar sem o envelope. O interceptor trata o status 401. `mensagemErro` usa o corpo se houver `message`; senão usa o texto padrão.

### Extração de mensagem

`src/app/core/api/api-error.ts`:

- Corpo string: usa o texto.
- Array: junta os itens.
- Objeto: `message`, depois `errors`, depois `title`.
- Status 0: “Não foi possível conectar à API.”
- `Error.message`: usa a mensagem já lançada.
- Padrão: “Não foi possível concluir a operação.”

## Autenticação e sessão

### TokenStorageService

Chaves:

- `sessionStorage`: `meucaixa.session`
- `localStorage`: `meucaixa.remember`

`save` grava o JSON da sessão nas duas chaves quando `manterConectado` é verdadeiro; senão remove `meucaixa.remember`.

`read` usa `sessionStorage` e, na ausência, `localStorage`. Só aceita objeto com `token`. JSON inválido devolve nulo.

`clear` remove as duas chaves e zera o signal.

`token()` devolve `sessao.token` ou nulo.

### AuthService

`login`:

1. `POST /api/Autenticacao/autenticar` com identificador repetido em `identificador`, `usuario` e `email`.
2. Monta `SessaoUsuario` com o token e os dados da resposta.
3. Grava `manterConectado` a partir do formulário, não a partir do campo devolvido pela API.
4. Em falha, devolve `{ ok: false, mensagem }` com `mensagemErro` e fallback “Usuário ou senha inválidos.”

`logout` chama `storage.clear()`.

`autenticado` exige sessão e token.

`isAdmin` compara `perfilNome` com `Administrador`.

`hasPermission` aceita `*` ou a permissão pedida, a partir da lista gravada no login.

`validarAdministrador` chama de novo o endpoint de login com `manterConectado: false`. Não substitui a sessão atual. Devolve verdadeiro se `perfilNome` for `Administrador` ou se as permissões contiverem `*`. Falha de login devolve falso. O interceptor não envia Bearer nessa URL.

### Guards

- `authGuard`: exige `autenticado()` e `sessao.token`; senão `/login`
- `guestGuard`: se autenticado, `/dashboard`
- `adminGuard`: exige `isAdmin()`; senão `/dashboard`
- `permissionGuard`: exige `hasPermission`; senão `/dashboard`

As rotas em `app.routes.ts` permanecem as da DEM-004.

## Serviços e URLs

| Serviço | Destino |
|---|---|
| `AuthService` | `POST /api/Autenticacao/autenticar` |
| `CadastroService.clientes` / `cliente` / `salvarCliente` / `excluirCliente` | `GET/POST /api/Clientes`, `GET/PUT/DELETE /api/Clientes/{id}` |
| `CadastroService` fornecedores | `GET/POST /api/Fornecedores`, `GET/PUT/DELETE /api/Fornecedores/{id}` |
| `CadastroService` contas financeiras | `GET/POST /api/ContasFinanceiras`, `GET/PUT/DELETE /api/ContasFinanceiras/{id}` |
| `CadastroService` auxiliares | `GET/POST /api/{Categorias\|CentrosCusto\|FormasPagamento\|FormasRecebimento\|TiposDocumento\|CondicoesPagamento}`, `PUT/DELETE .../{id}` |
| `CadastroService` usuários e perfis | CRUD `/api/Usuarios` e `/api/Perfis` |
| `CadastroService.restaurarDemonstracao` | `POST /api/Demonstracao/restaurar` |
| `TituloService` | `/api/ContasReceber` ou `/api/ContasPagar`: listar, obter, `pessoa/{id}`, POST, PUT, DELETE, `liquidar`, `cancelar`, `parcelar`, `duplicar` |
| `CreditoService.calcular` | `GET /api/Credito/{id}` |
| `CreditoService.titulosCliente` | `GET /api/Clientes/{id}/titulos` |
| `ContaSaldoService` | lê `saldoAtual` de `GET /api/ContasFinanceiras` e `GET /api/ContasFinanceiras/{id}` |
| `DashboardService.consultar` | `GET /api/Dashboard?inicio=&fim=` |
| `FluxoCaixaService.consultar` | `GET /api/FluxoCaixa?visao=&referencia=&inicio=&fim=` |
| `RelatorioService.gerar` | `GET /api/Relatorios/{id}` com `inicio`, `fim`, `clienteId`, `fornecedorId`, `status`, `categoriaId`, `centroCustoId`, `contaFinanceiraId`, `formaId` |

`TituloService.salvar` converte datas com `toIsoDate` e envia `autorizacaoCredito`, `autorizacaoUsuario` e `autorizacaoSenha`. POST e PUT esperam `Titulo[]`, alinhado ao retorno `List<TituloViewModel>` da API. `liquidar` também converte a data para ISO.

`FluxoCaixaService.periodoPorVisao` permanece no Front-end para calcular o intervalo da visão. A consulta efetiva envia visão, referência, início e fim; a API recalcula o período.

`RelatorioService` não gera mais o relatório no navegador. A constante `RELATORIOS` continua definindo os 11 ids da tela.

`ExportService` permanece local: Excel, PDF e impressão sobre `RelatorioResultado` já devolvido pela API.

`FeedbackService` permanece o canal de toast e confirmação.

## Models alterados

Em `src/app/shared/models/models.ts`:

- `SessaoUsuario` passou a ter `token: string`
- `Titulo` passou a ter `status?: string`
- `TituloFormValue` passou a ter `autorizacaoCredito`, `autorizacaoUsuario` e `autorizacaoSenha`
- `ContaFinanceira` passou a ter `saldoAtual?: number`
- `AppDatabase` permanece no arquivo e não é mais a fonte das telas

## localStorage e massa local

O que deixou de usar `localStorage`:

- Carga, leitura, mutação e restauração da base `meucaixa.db.v1`
- `DataStoreService`, que agora é uma classe vazia, sem leitura nem gravação
- Serviços de cadastro, título, crédito, saldo, dashboard, fluxo e relatório, que não montam mais snapshot local

O que permanece no armazenamento do navegador:

- Sessão com token em `meucaixa.session`
- Sessão com token em `meucaixa.remember`, quando “Manter conectado” está marcado

`src/app/data/mocks/seed.ts` continua no repositório com `createSeedDatabase`. Nenhum arquivo em `src/app` importa essa função. A carga efetiva é a da API.

A conferência do Gerente registrou `localStorage` sem `meucaixa.db.v1`.

## Telas

As páginas passaram a métodos `async` e `Promise`. Falhas chamam `mensagemErro` e `FeedbackService.erro`.

Particularidades:

- `LoginPage` grava a mensagem no campo `erro` da própria tela.
- `DashboardPage` troca signals por propriedades simples; o HTML lê `receberHoje`, `pagarHoje`, `proximos`, `ultimosRecebimentos` e `ultimosPagamentos` sem chamada de função.
- `ClientesListPage` busca o crédito de cada cliente após a lista.
- `TituloForm` pré-valida crédito na API antes de salvar conta a receber. Se a validação não permitir, abre o modal. `autorizar()` chama `validarAdministrador`; se falhar, mostra “Autorização administrativa inválida.” e não chama `salvar`. Se passar, fecha o modal e chama `salvar(true)`, que envia `autorizacaoCredito`, `autorizacaoUsuario` e `autorizacaoSenha`.
- Em `titulo-form.html`, o `p-dialog` fica fora do `<form>` principal. O conteúdo do modal está em `<div [formGroup]="form">`, para `adminUsuario` e `adminSenha` terem `formGroup` pai. O mesmo componente atende `/contas-receber/novo`, `/contas-pagar/novo` e edição.
- `TituloList` e `TituloDetail` preferem `item.status` e recorrem a `TituloStatusService` se o campo vier vazio.
- `Header.restaurar` chama a API, mostra sucesso e executa `window.location.reload()`.
- `Header.html` exibe “Demonstração integrada à API”.
- `usuarios.html` exibe “Acesso e persistência pela API.”

Filtros de lista, paginação PrimeNG e exportação continuam no cliente.

## Back-end consumido

A API não foi reescrita. Houve ajuste pontual de contrato da autorização de crédito, segundo o desenvolvedor. Arquivos da API envolvidos nesse ajuste:

- `Intranet/Api/MeuCaixa.Application/Interface/IServices.cs`
- `Intranet/Api/MeuCaixa.Application/Services/AutenticacaoService.cs`
- `Intranet/Api/MeuCaixa.Application/Services/TituloService.cs`
- `Intranet/Api/MeuCaixa.Core/ViewModels/ViewModels.cs`

Contratos usados pelo Front-end:

- Login anônimo: `POST /api/Autenticacao/autenticar`
- Demais rotas: JWT obrigatório
- JSON camelCase
- CORS: `http://localhost:4200`, `https://localhost:4200`, `http://127.0.0.1:4200`
- URL: `http://localhost:5088`
- Banco: LocalDB `MeuCaixa`

A API escuta no perfil `MeuCaixa.Service` de `launchSettings.json`.

### Autorização de crédito na API

`TituloFormViewModel` tem `AutorizacaoCredito`, `AutorizacaoUsuario` e `AutorizacaoSenha`.

Em `TituloService.Salvar`, para título a receber:

1. `CreditoService.ValidarVendaPrazo` calcula se a venda cabe no disponível.
2. Se não permitido e `AutorizacaoCredito` for falso, lança a mensagem da validação.
3. Se não permitido e `AutorizacaoCredito` for verdadeiro, chama `GarantirAutorizacaoAdministrativa`.

`GarantirAutorizacaoAdministrativa`:

1. Se `_usuario.IsAdministrador`, retorna. `IsAdministrador` é verdadeiro quando o perfil do token é `Administrador` ou as permissões contêm `*`.
2. Se `AutorizacaoUsuario` e `AutorizacaoSenha` estiverem ambos vazios, lança “A autorização de crédito acima do limite é restrita ao Administrador.” Se só um dos dois vier preenchido, a comprovação segue para `ValidarAdministrador`.
3. Chama `AutenticacaoService.ValidarAdministrador`. Esse método localiza usuário ativo por login ou e-mail, confere a senha em hash, exige perfil ativo e aceita perfil `Administrador` ou permissão `*`. Não gera token e não troca a sessão da requisição.
4. Se a comprovação falhar, lança “Autorização administrativa inválida.”

O histórico do título usa `_usuario.Nome` da sessão atual.

`IAutenticacaoService` passou a declarar `ValidarAdministrador(string? identificador, string? senha)`.

## Como subir a API e o Front-end

A API precisa estar no ar antes do login.

```powershell
sqllocaldb start MSSQLLocalDB
cd C:\Projetos\MeuCaixa\MeuCaixa.API
dotnet run --project Intranet\Api\MeuCaixa.Service\MeuCaixa.Service.csproj --launch-profile MeuCaixa.Service
```

- API: `http://localhost:5088`
- Swagger: `http://localhost:5088/swagger`

```powershell
cd C:\Projetos\MeuCaixa\MeuCaixa.APP
npm start
```

- Front-end: `http://localhost:4200`
- Login: `admin` / `admin123` ou `operador` / `operador123`

Se a URL da API mudar, ajustar `public/config.json` ou `src/environments/environment.ts`. Se o Front-end subir em porta diferente de 4200, a origem precisa estar no CORS da API. O código atual da API libera somente as três origens 4200.

O `README.md` do Front-end descreve persistência pela API e autorização de crédito. Ainda sugere porta alternativa; essa orientação não acompanha o CORS atual, que libera somente as três origens 4200.

## Decisões técnicas observadas

- Camada HTTP única em `ApiClient`, com serviços de domínio passando a devolver `Promise`
- Interceptor funcional para Bearer e 401
- URL configurável em runtime por `config.json`
- Sessão com token no armazenamento já usado na DEM-004
- Regras de negócio de gravação na API; validações de formulário mantidas na tela
- Autorização de crédito: a tela confere o modal; a API comprova `autorizacaoUsuario` e `autorizacaoSenha` quando a sessão não é de Administrador; a sessão atual não é substituída
- Formulário de título: `p-dialog` fora do `<form>`; conteúdo do modal com `[formGroup]="form"`
- Exportação de relatório mantida no Front-end
- Angular 21.2.28 e PrimeNG 21.1.10 preservados
- `provideZoneChangeDetection` para atualizar a tela após HTTP

## Rastreabilidade técnica

| Requisito | Implementação | Arquivos |
|---|---|---|
| HttpClient e interceptor Bearer | `provideHttpClient` e `apiReadyInterceptor` | `app.config.ts`, `api-ready.interceptor.ts` |
| Login JWT e sessão | Login na API, token na sessão | `auth.service.ts`, `token-storage.service.ts`, `login.ts` |
| Logout | Limpa token e sessão | `auth.service.ts`, `header.ts` |
| Cadastros, títulos, crédito | Serviços HTTP | `cadastro.service.ts`, `titulo.service.ts`, `credito.service.ts` |
| Dashboard, fluxo, relatórios | GET da API | `dashboard.service.ts`, `fluxo-caixa.service.ts`, `relatorio.service.ts` |
| Restauração | `POST /api/Demonstracao/restaurar` | `cadastro.service.ts`, `header.ts` |
| Mensagens de erro | Envelope e toast/login | `api-error.ts`, `api-client.service.ts`, telas |
| Sem `localStorage` de negócio | `DataStoreService` vazio | `data-store.service.ts` |
| URL configurável | `config.json` e environment | `api-config.service.ts`, `public/config.json`, `environment.ts` |
| Envelope JsonResponse | `codeResponse === 1` | `api-client.service.ts` |
| Autorização de crédito com sessão de Operador | Modal no Front-end; comprovação de `autorizacaoUsuario` e `autorizacaoSenha` na API | `titulo-form.ts`, `titulo-form.html`, `titulo.service.ts`, `auth.service.ts`, `TituloService.cs`, `AutenticacaoService.cs`, `ViewModels.cs` |
| Formulário de título renderiza | Conteúdo do modal em `<div [formGroup]="form">` | `titulo-form.html` |

## Limitações técnicas

- Sem testes automatizados no Front-end
- Sem proxy; CORS depende da origem 4200
- Sem `environment.prod.ts`
- Interceptor não interpreta `codeResponse`
- `ApiClient` converte toda falha em `Error` com mensagem
- Front-end não valida expiração do JWT localmente
- `seed.ts`, `AppDatabase` e `DataStoreService` vazio permanecem no código
- Lista de clientes faz uma chamada de crédito por item
- README ainda sugere porta alternativa, fora do CORS atual
- Esta documentação não reexecutou `ng build`; o Gerente registrou build com êxito e avisos CommonJS já existentes
