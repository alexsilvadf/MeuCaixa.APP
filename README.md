# MeuCaixa

Front-end Angular de gestão financeira. Os dados de negócio são persistidos pela API `MeuCaixa.API`. O `localStorage` guarda apenas a sessão e o token do usuário autenticado.

## Pré-requisitos

- Node.js e npm
- .NET 10
- PostgreSQL
- API em `C:\Projetos\MeuCaixa\MeuCaixa.API`

## Executar

1. Suba a API (porta padrão `5088`):

```bash
cd C:\Projetos\MeuCaixa\MeuCaixa.API\Intranet\Api\MeuCaixa.Service
dotnet run
```

2. Suba o Front-end:

```bash
npm install
npm start
```

Acesse `http://localhost:4200`. Se a porta 4200 estiver ocupada, use outra porta livre, por exemplo `ng serve --port 4203`. Nesse caso, a API precisa aceitar a origem correspondente no CORS.

A URL base da API é configurável em `public/config.json` e em `src/environments/environment.ts`. O padrão é `http://localhost:5088`.

## Credenciais de demonstração

- Administrador: `admin` / `admin123`
- Operador: `operador` / `operador123`

Venda a prazo acima do crédito do cliente exige autorização de Administrador. Com sessão de Operador, o modal pede a credencial administrativa; a API confere essa credencial antes de gravar o título.

O arquivo `caso de uso.txt` descreve o escopo funcional desta etapa.
