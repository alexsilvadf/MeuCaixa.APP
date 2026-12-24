# Diagramas — DEM-004

## Identificação

- Demanda: DEM-004
- Nome: MeuCaixa — sistema de gestão financeira e fluxo de caixa
- Projeto: MeuCaixa / MeuCaixa.APP
- Data: 2026-12-24
- Revisão: atualização após a segunda correção (subtotais e condições de pagamento)
- Fonte: código em `src/`

Os diagramas descrevem a aplicação entregue. Não há Back-end nem banco relacional nesta etapa.

## 1. Arquitetura do Front-end

```mermaid
flowchart TB
  subgraph ui [Interface]
    Login[LoginPage]
    Layout[MainLayout]
    Pages[Páginas de features]
    Shared[TituloList / TituloForm / TituloDetail]
  end

  subgraph core [Core]
    Guards[authGuard / guestGuard / adminGuard / permissionGuard]
    Auth[AuthService]
    Titulo[TituloService]
    Credito[CreditoService]
    Cadastro[CadastroService]
    Dash[DashboardService]
    Fluxo[FluxoCaixaService]
    Rel[RelatorioService]
    Exp[ExportService]
    Status[TituloStatusService]
    Saldo[ContaSaldoService]
    Feedback[FeedbackService]
  end

  subgraph data [Dados locais]
    Store[DataStoreService]
    Seed[createSeedDatabase]
    LS[(localStorage meucaixa.db.v1)]
    Sess[(sessionStorage / localStorage de sessão)]
  end

  Login --> Auth
  Layout --> Pages
  Pages --> Shared
  Pages --> Dash
  Pages --> Fluxo
  Pages --> Rel
  Pages --> Cadastro
  Shared --> Titulo
  Shared --> Credito
  Guards --> Auth
  Auth --> Store
  Auth --> Sess
  Titulo --> Store
  Titulo --> Credito
  Titulo --> Status
  Credito --> Store
  Cadastro --> Store
  Dash --> Store
  Dash --> Saldo
  Fluxo --> Store
  Rel --> Store
  Rel --> Exp
  Saldo --> Store
  Store --> LS
  Store --> Seed
```

O arquivo `api-ready.interceptor.ts` existe e não entra neste fluxo: não há `HttpClient` nem registro do interceptor.

## 2. Navegação e controle de acesso

```mermaid
flowchart TD
  A[Abrir aplicação] --> B{Sessão válida?}
  B -->|Não| C[/login]
  B -->|Sim| D[MainLayout]
  C --> E{Credencial válida e perfil ativo?}
  E -->|Não| C
  E -->|Sim| D
  D --> F{Rota pedida}
  F -->|login autenticado| G[/dashboard]
  F -->|usuarios ou perfis| H{Perfil Administrador?}
  H -->|Não| G
  H -->|Sim| I[Tela administrativa]
  F -->|demais rotas| J{Permissão da sessão?}
  J -->|Não| G
  J -->|Sim| K[Tela do módulo]
  D --> L[Sair]
  L --> C
```

## 3. Login

```mermaid
sequenceDiagram
  actor U as Usuário
  participant L as LoginPage
  participant A as AuthService
  participant S as DataStoreService
  participant R as Router

  U->>L: Informa identificador, senha e manter conectado
  L->>L: Valida campos obrigatórios
  alt Formulário inválido
    L-->>U: Informe o usuário ou e-mail e a senha.
  else Formulário válido
    L->>A: login()
    A->>S: snapshot()
    S-->>A: usuários e perfis
    alt Usuário ou senha inválidos
      A-->>L: Usuário ou senha inválidos.
      L-->>U: Mensagem de erro
    else Perfil inativo
      A-->>L: Perfil de acesso inativo.
    else Sucesso
      A->>A: Grava sessão
      A-->>L: ok
      L->>R: /dashboard
    end
  end
```

## 4. Cadastro de título e venda a prazo

```mermaid
flowchart TD
  A[Abrir novo título] --> B[Preencher formulário]
  B --> C{Formulário válido?}
  C -->|Não| D[Preencha os campos obrigatórios]
  C -->|Sim| E{Tipo receber?}
  E -->|Não| H[TituloService.salvar]
  E -->|Sim| F{Crédito permite?}
  F -->|Sim| H
  F -->|Não| G[Modal de autorização administrativa]
  G --> I{Credencial de Administrador?}
  I -->|Não| J[Autorização administrativa inválida]
  I -->|Sim| H
  H --> K{Condição no cadastro novo?}
  K -->|Sem condição ou À vista| L[Grava 1 título com o vencimento informado]
  K -->|1 parcela e intervalo maior que 0| P[Vencimento = data informada + intervalo]
  K -->|2 ou mais parcelas| M[Grava N parcelas: primeira no vencimento informado, demais a cada intervalo]
  L --> N[Abre o detalhe]
  P --> N
  M --> N
```

A edição de título existente não passa por esse deslocamento. O parcelamento manual do detalhe continua exigindo ao menos 2 parcelas.

## 5. Recebimento ou pagamento

```mermaid
flowchart TD
  A[Detalhe do título] --> B[Receber/Pagar total ou parcial]
  B --> C[Modal com valor, conta e forma]
  C --> D{Validação da tela}
  D -->|Falha| E[Preencha os dados da liquidação]
  D -->|Ok| F[TituloService.liquidar]
  F --> G{Título cancelado ou já liquidado?}
  G -->|Sim| H[Erro]
  G -->|Não| I{Valor maior que o saldo após desconto, juros e multa?}
  I -->|Sim| J[Valor superior ao saldo devedor]
  I -->|Não| K[Grava liquidação e histórico]
  K --> L[Atualiza saldo em aberto]
  L --> M[Gera movimentação realizada]
  M --> N[Atualiza ou remove previsão]
  N --> O[Recarrega o detalhe]
```

Recebimento parcial mantém saldo em aberto. Quando o saldo chega a zero, o status calculado passa a Recebido ou Pago.

## 6. Cálculo de status do título

```mermaid
flowchart TD
  A[Título] --> B{cancelado?}
  B -->|Sim| C[Cancelado]
  B -->|Não| D{saldoAberto <= 0?}
  D -->|Sim| E{tipo receber?}
  E -->|Sim| F[Recebido]
  E -->|Não| G[Pago]
  D -->|Não| H{vencimento anterior a hoje?}
  H -->|Sim| I[Vencido]
  H -->|Não| J{existe liquidação?}
  J -->|Sim| K{tipo receber?}
  K -->|Sim| L[Parcialmente recebido]
  K -->|Não| M[Parcialmente pago]
  J -->|Não| N[Pendente]
```

## 7. Crédito do cliente

```mermaid
flowchart TD
  A[Cliente] --> B[Somar saldo em aberto dos títulos a receber]
  B --> C[Utilizado]
  C --> D[Disponível = limite - utilizado]
  D --> E{Há título vencido em aberto?}
  E -->|Sim| F[Inadimplente]
  E -->|Não| G{Disponível <= 0?}
  G -->|Sim| H[Bloqueado]
  G -->|Não| I{Utilizado >= 80% do limite?}
  I -->|Sim| J[Atenção]
  I -->|Não| K[Regular]
```

## 8. Persistência e restauração

```mermaid
sequenceDiagram
  participant App as Aplicação
  participant Store as DataStoreService
  participant Seed as seed.ts
  participant LS as localStorage

  App->>Store: inicia
  Store->>LS: lê meucaixa.db.v1
  alt JSON válido e version = 1
    LS-->>Store: base gravada
  else Ausente ou inválido
    Store->>Seed: createSeedDatabase()
    Seed-->>Store: massa da data atual
    Store->>LS: grava semente
  end
  App->>Store: mutate()
  Store->>LS: persiste alteração
  App->>Store: restoreSeed()
  Store->>Seed: createSeedDatabase()
  Store->>LS: substitui a base
```

## 9. Fluxo de caixa

```mermaid
flowchart LR
  A[Visão e datas] --> B[periodoPorVisao]
  B --> C[garantirPrevistos]
  C --> D[Movimentações do período]
  D --> E[Saldo inicial]
  D --> F[Entradas e saídas realizadas]
  E --> G[Saldo final]
  F --> G
  D --> H[Previstos pelos títulos em aberto]
  G --> I[Saldo projetado]
  H --> I
  D --> J[Link para o título quando houver tituloId]
```

Saldo final usa somente natureza Realizado. Saldo projetado soma recebimentos previstos e subtrai pagamentos previstos do período.

## 10. Relatórios e exportação

```mermaid
flowchart TD
  A[Escolher relatório e filtros] --> B[RelatorioService.gerar]
  B --> C[Tabela paginada com totais]
  C --> S{Há subtotais?}
  S -->|Sim| T["Tela: grupo: Rótulo: valor formatado"]
  S -->|Não| D{Ação}
  T --> D
  D -->|Excel| E[ExportService.excel]
  D -->|PDF| F[ExportService.pdf]
  D -->|Imprimir| G[ExportService.imprimir]
  E --> H["arquivo.xlsx"]
  F --> I["arquivo.pdf"]
  G --> J[Janela de impressão]
```

O nome do arquivo vem do título do relatório. Contas a receber gera `contas-a-receber.xlsx` e `contas-a-receber.pdf`. Os subtotais formatados aparecem na tela. Excel, PDF e impressão levam linhas e totais, sem os subtotais.

## 11. Modelo da base local

```mermaid
erDiagram
  PERFIL ||--o{ USUARIO : possui
  CLIENTE ||--o{ TITULO_RECEBER : possui
  FORNECEDOR ||--o{ TITULO_PAGAR : possui
  TITULO_RECEBER ||--o{ LIQUIDACAO : recebe
  TITULO_PAGAR ||--o{ LIQUIDACAO : paga
  TITULO_RECEBER ||--o{ HISTORICO : registra
  TITULO_PAGAR ||--o{ HISTORICO : registra
  CONTA_FINANCEIRA ||--o{ LIQUIDACAO : movimenta
  CONTA_FINANCEIRA ||--o{ MOVIMENTACAO : concentra
  TITULO_RECEBER ||--o{ MOVIMENTACAO : origina
  TITULO_PAGAR ||--o{ MOVIMENTACAO : origina
  CATEGORIA ||--o{ TITULO_RECEBER : classifica
  CATEGORIA ||--o{ TITULO_PAGAR : classifica
  CENTRO_CUSTO ||--o{ TITULO_RECEBER : aloca
  CENTRO_CUSTO ||--o{ TITULO_PAGAR : aloca

  PERFIL {
    string id
    string nome
    string permissoes
  }
  USUARIO {
    string id
    string usuario
    string email
    string perfilId
  }
  CLIENTE {
    string id
    string nome
    number limiteCredito
    number prazoPadraoDias
  }
  TITULO_RECEBER {
    string id
    string pessoaId
    number valorTotal
    number saldoAberto
    boolean cancelado
  }
  MOVIMENTACAO {
    string id
    string natureza
    string tipo
    string tituloId
    string contaFinanceiraId
  }
```

A base real é um único objeto JSON `AppDatabase`. Os relacionamentos acima são lógicos, por identificador, sem banco relacional.

## 12. Camadas para API futura

```mermaid
flowchart LR
  UI[Componentes] --> SV[Serviços de regra]
  SV --> DS[DataStoreService]
  DS --> LS[(localStorage)]
  DS -. troca futura .-> HTTP[HTTP ASP.NET Core 10]
  INT[apiReadyInterceptor] -. ainda não registrado .-> HTTP
```

Hoje o caminho sólido é UI → serviços → `DataStoreService` → `localStorage`. O interceptor e a API futura estão apenas previstos.
