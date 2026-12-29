# Diagramas — DEM-006

## Identificação

- Demanda: DEM-006
- Nome: Integração do Front-end com o Back-end
- Projeto: MeuCaixa / MeuCaixa.APP e MeuCaixa.API
- Data: 2026-12-28
- Fonte: código em `src/` do Front-end e serviços da API (`TituloService`, `AutenticacaoService`)

Os diagramas descrevem a integração entregue. Login, chamada autenticada, liquidação persistida e autorização de crédito estão nos itens 2, 3, 4 e 8.

## 1. Arquitetura da integração

```mermaid
flowchart TB
  subgraph browser [Navegador]
    Login[LoginPage]
    Pages[Telas autenticadas]
    Header[Header]
  end

  subgraph front [Front-end Angular]
    Guards[authGuard / guestGuard / adminGuard / permissionGuard]
    Auth[AuthService]
    Token[TokenStorageService]
    Interceptor[apiReadyInterceptor]
    Client[ApiClient]
    Config[ApiConfigService]
    Cadastro[CadastroService]
    Titulo[TituloService]
    Credito[CreditoService]
    Dash[DashboardService]
    Fluxo[FluxoCaixaService]
    Rel[RelatorioService]
    Export[ExportService]
  end

  subgraph api [MeuCaixa.API]
    Jwt[JWT Bearer]
    Ctrl[Controllers]
    Svc[Serviços da DEM-005]
  end

  DB[(LocalDB MeuCaixa)]
  Sess[(sessionStorage / localStorage de sessão)]
  Cfg[config.json / environment.ts]

  Login --> Auth
  Pages --> Cadastro
  Pages --> Titulo
  Pages --> Credito
  Pages --> Dash
  Pages --> Fluxo
  Pages --> Rel
  Rel --> Export
  Header --> Auth
  Header --> Cadastro
  Guards --> Auth
  Auth --> Client
  Auth --> Token
  Token --> Sess
  Cadastro --> Client
  Titulo --> Client
  Credito --> Client
  Dash --> Client
  Fluxo --> Client
  Rel --> Client
  Client --> Interceptor
  Client --> Config
  Config --> Cfg
  Interceptor --> Jwt
  Jwt --> Ctrl
  Ctrl --> Svc
  Svc --> DB
```

`DataStoreService` não entra neste fluxo: a classe está vazia e as telas não leem `meucaixa.db.v1`.

## 2. Login

```mermaid
sequenceDiagram
  actor U as Usuário
  participant L as LoginPage
  participant A as AuthService
  participant C as ApiClient
  participant I as apiReadyInterceptor
  participant API as AutenticacaoController
  participant T as TokenStorageService
  participant R as Router

  U->>L: Informa identificador, senha e manter conectado
  L->>L: Valida campos obrigatórios
  alt Formulário inválido
    L-->>U: Informe o usuário ou e-mail e a senha.
  else Formulário válido
    L->>A: login()
    A->>C: POST /api/Autenticacao/autenticar
    C->>I: HTTP sem Bearer
    I->>API: POST anônimo
    alt Usuário ou senha inválidos
      API-->>C: 401 JsonResponse
      C-->>A: Erro com a mensagem da API
      A-->>L: ok falso
      L-->>U: Mensagem no login
    else Perfil inativo
      API-->>C: 401 Perfil de acesso inativo.
      C-->>A: Erro
      L-->>U: Mensagem no login
    else Sucesso
      API-->>C: 200 JsonResponse com token
      C-->>A: data
      A->>T: save(sessão com token)
      T->>T: sessionStorage meucaixa.session
      opt Manter conectado
        T->>T: localStorage meucaixa.remember
      end
      A-->>L: ok
      L->>R: /dashboard
    end
  end
```

A conferência do Gerente registrou login inválido com `Usuário ou senha inválidos.` e login `admin` / `admin123` abrindo o dashboard como Ana Administradora.

## 3. Chamada autenticada

```mermaid
sequenceDiagram
  participant Tela as Tela autenticada
  participant S as Serviço de domínio
  participant C as ApiClient
  participant I as apiReadyInterceptor
  participant St as TokenStorageService
  participant API as API MeuCaixa
  participant R as Router

  Tela->>S: consultar ou gravar
  S->>C: get/post/put/delete
  C->>I: HttpClient
  I->>St: token()
  alt Há token e a URL não é o login
    I->>I: Authorization Bearer
  end
  I->>API: requisição
  alt HTTP 401
    API-->>I: 401
    I->>St: clear()
    I->>R: /login
    I-->>C: erro
    C-->>Tela: mensagem de erro
  else HTTP 200 e codeResponse 1
    API-->>C: JsonResponse data
    C-->>S: data
    S-->>Tela: resultado
  else Erro de negócio ou codeResponse diferente de 1
    API-->>C: 400/500 ou envelope de erro
    C-->>Tela: message da API
  end
```

Sem sessão, o `authGuard` envia a rota interna ao login antes da tela chamar a API. A conferência do Gerente abriu `/dashboard` sem sessão e chegou ao login.

## 4. Liquidação persistida na API

```mermaid
sequenceDiagram
  actor U as Usuário
  participant D as TituloDetail
  participant TS as TituloService
  participant C as ApiClient
  participant API as ContasReceber ou ContasPagar
  participant DB as Banco MeuCaixa

  U->>D: Receber ou pagar total/parcial
  D->>D: Valida modal
  alt Formulário inválido
    D-->>U: Preencha os dados da liquidação.
  else Formulário válido
    D->>TS: liquidar(tipo, id, formulário)
    TS->>C: POST /api/ContasReceber/id/liquidar ou ContasPagar
    C->>API: Bearer + corpo da liquidação
    API->>API: Recusa cancelado, liquidado, valor acima do saldo
    API->>DB: Grava liquidação, saldo, histórico, movimentação e previsão
    DB-->>API: persistido
    API-->>C: 200 título com status calculado
    C-->>D: Titulo
    D-->>U: Recebimento registrado. ou Pagamento registrado.
    D->>TS: obter()
    TS->>API: GET do título
    API->>DB: lê saldo atual
    DB-->>D: detalhe atualizado
  end
  U->>D: Recarrega a página
  D->>API: GET do título
  API->>DB: lê o mesmo registro
  DB-->>U: saldo persistido
```

Recebimento parcial mantém saldo em aberto. A conferência do Gerente registrou NF-1005 com saldo R$ 640,00 após liquidação parcial, persistência no reload e `saldoAberto=640.00` na API.

## 5. Sessão, guarda e 401

```mermaid
flowchart TD
  A[Abrir rota interna] --> B{Sessão com token?}
  B -->|Não| C[/login]
  B -->|Sim| D[Tela autenticada]
  D --> E[Chamada HTTP com Bearer]
  E --> F{HTTP 401?}
  F -->|Não| G[Atualiza a tela]
  F -->|Sim| H[Limpa meucaixa.session e meucaixa.remember]
  H --> C
  D --> I[Sair]
  I --> H
```

## 6. Restaurar demonstração

```mermaid
sequenceDiagram
  actor U as Administrador
  participant H as Header
  participant C as CadastroService
  participant API as DemonstracaoController
  participant DB as Banco MeuCaixa

  U->>H: Restaurar demonstração
  H->>U: Confirma perda das alterações atuais
  U->>H: Confirmar
  H->>C: restaurarDemonstracao()
  C->>API: POST /api/Demonstracao/restaurar
  API->>DB: Recria a carga original
  DB-->>API: massa restaurada
  API-->>H: 200
  H-->>U: Dados da demonstração restaurados.
  H->>H: window.location.reload()
```

O botão só aparece quando `auth.isAdmin()` é verdadeiro. A API também exige Administrador.

## 7. Persistência depois da integração

```mermaid
flowchart LR
  Tela[Telas] --> Svc[Serviços HTTP]
  Svc --> API[MeuCaixa.API]
  API --> DB[(LocalDB MeuCaixa)]
  Login[Login] --> Tok[TokenStorageService]
  Tok --> SS[(meucaixa.session)]
  Tok --> LS[(meucaixa.remember)]
  Old[meucaixa.db.v1] -.->|deixou de ser fonte| Tela
```

A sessão pode permanecer no navegador. Os dados de negócio ficam no banco da API.

## 8. Autorização de crédito com sessão de Operador

```mermaid
sequenceDiagram
  actor O as Operador
  participant F as TituloForm
  participant A as AuthService
  participant TS as TituloService
  participant API as API MeuCaixa
  participant Auth as AutenticacaoService
  participant Tit as TituloService da API

  O->>F: Salva venda a prazo acima do disponível
  F->>API: Valida crédito do cliente
  API-->>F: Não permitido
  F-->>O: Modal Autorização administrativa
  O->>F: Informa usuário e senha de administrador
  F->>A: validarAdministrador()
  A->>Auth: POST /api/Autenticacao/autenticar
  alt Credencial inválida ou não administrador
    Auth-->>A: recusa ou perfil diferente
    A-->>F: falso
    F-->>O: Autorização administrativa inválida.
  else Credencial de Administrador
    Auth-->>A: perfil Administrador
    A-->>F: verdadeiro
    F->>TS: salvar com autorizacaoCredito, autorizacaoUsuario e autorizacaoSenha
    TS->>API: POST ou PUT com Bearer da sessão atual
    API->>Tit: Salvar
    Tit->>Tit: GarantirAutorizacaoAdministrativa
    alt Sessão já é Administrador
      Tit->>Tit: autoriza
    else Sem autorizacaoUsuario e sem autorizacaoSenha
      Tit-->>F: A autorização de crédito acima do limite é restrita ao Administrador.
    else Credencial não comprovada
      Tit->>Auth: ValidarAdministrador
      Auth-->>Tit: falso
      Tit-->>F: Autorização administrativa inválida.
    else Credencial comprovada
      Tit->>Auth: ValidarAdministrador
      Auth-->>Tit: verdadeiro
      Tit->>Tit: Grava título e histórico da sessão atual
      Tit-->>F: título gravado
      F-->>O: Título cadastrado. Sessão de Operador permanece
    end
  end
```

A conferência do Gerente, com sessão `operador` / `operador123`, registrou o modal com disponível R$ 560,00, recusa de `admin` / `senha-errada`, gravação de `NF-GER-DEM006` com `admin` / `admin123`, histórico Carlos Operador, sessão ainda de Operador e persistência após reload.
