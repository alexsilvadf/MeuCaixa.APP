import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, permissionGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        canActivate: [permissionGuard('dashboard')],
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
      },
      {
        path: 'contas-receber',
        canActivate: [permissionGuard('contas-receber')],
        loadComponent: () => import('./features/contas-receber/contas-receber-list').then((m) => m.ContasReceberListPage),
      },
      {
        path: 'contas-receber/novo',
        canActivate: [permissionGuard('contas-receber')],
        loadComponent: () => import('./features/contas-receber/contas-receber-form').then((m) => m.ContasReceberFormPage),
      },
      {
        path: 'contas-receber/:id',
        canActivate: [permissionGuard('contas-receber')],
        loadComponent: () => import('./features/contas-receber/contas-receber-detail').then((m) => m.ContasReceberDetailPage),
      },
      {
        path: 'contas-receber/:id/editar',
        canActivate: [permissionGuard('contas-receber')],
        loadComponent: () => import('./features/contas-receber/contas-receber-form').then((m) => m.ContasReceberFormPage),
      },
      {
        path: 'contas-pagar',
        canActivate: [permissionGuard('contas-pagar')],
        loadComponent: () => import('./features/contas-pagar/contas-pagar-list').then((m) => m.ContasPagarListPage),
      },
      {
        path: 'contas-pagar/novo',
        canActivate: [permissionGuard('contas-pagar')],
        loadComponent: () => import('./features/contas-pagar/contas-pagar-form').then((m) => m.ContasPagarFormPage),
      },
      {
        path: 'contas-pagar/:id',
        canActivate: [permissionGuard('contas-pagar')],
        loadComponent: () => import('./features/contas-pagar/contas-pagar-detail').then((m) => m.ContasPagarDetailPage),
      },
      {
        path: 'contas-pagar/:id/editar',
        canActivate: [permissionGuard('contas-pagar')],
        loadComponent: () => import('./features/contas-pagar/contas-pagar-form').then((m) => m.ContasPagarFormPage),
      },
      {
        path: 'clientes',
        canActivate: [permissionGuard('clientes')],
        loadComponent: () => import('./features/clientes/clientes-list').then((m) => m.ClientesListPage),
      },
      {
        path: 'clientes/novo',
        canActivate: [permissionGuard('clientes')],
        loadComponent: () => import('./features/clientes/clientes-form').then((m) => m.ClientesFormPage),
      },
      {
        path: 'clientes/:id',
        canActivate: [permissionGuard('clientes')],
        loadComponent: () => import('./features/clientes/clientes-detail').then((m) => m.ClientesDetailPage),
      },
      {
        path: 'clientes/:id/editar',
        canActivate: [permissionGuard('clientes')],
        loadComponent: () => import('./features/clientes/clientes-form').then((m) => m.ClientesFormPage),
      },
      {
        path: 'fornecedores',
        canActivate: [permissionGuard('fornecedores')],
        loadComponent: () => import('./features/fornecedores/fornecedores-list').then((m) => m.FornecedoresListPage),
      },
      {
        path: 'fornecedores/novo',
        canActivate: [permissionGuard('fornecedores')],
        loadComponent: () => import('./features/fornecedores/fornecedores-form').then((m) => m.FornecedoresFormPage),
      },
      {
        path: 'fornecedores/:id',
        canActivate: [permissionGuard('fornecedores')],
        loadComponent: () => import('./features/fornecedores/fornecedores-detail').then((m) => m.FornecedoresDetailPage),
      },
      {
        path: 'fornecedores/:id/editar',
        canActivate: [permissionGuard('fornecedores')],
        loadComponent: () => import('./features/fornecedores/fornecedores-form').then((m) => m.FornecedoresFormPage),
      },
      {
        path: 'fluxo-caixa',
        canActivate: [permissionGuard('fluxo-caixa')],
        loadComponent: () => import('./features/fluxo-caixa/fluxo-caixa').then((m) => m.FluxoCaixaPage),
      },
      {
        path: 'contas-financeiras',
        canActivate: [permissionGuard('contas-financeiras')],
        loadComponent: () => import('./features/contas-financeiras/contas-financeiras').then((m) => m.ContasFinanceirasPage),
      },
      {
        path: 'relatorios',
        canActivate: [permissionGuard('relatorios')],
        loadComponent: () => import('./features/relatorios/relatorios').then((m) => m.RelatoriosPage),
      },
      {
        path: 'cadastros/:tipo',
        canActivate: [permissionGuard('cadastros')],
        loadComponent: () => import('./features/cadastros/cadastros').then((m) => m.CadastrosPage),
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/usuarios/usuarios').then((m) => m.UsuariosPage),
      },
      {
        path: 'perfis',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/usuarios/perfis').then((m) => m.PerfisPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
