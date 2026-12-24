import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  permission?: string;
  admin?: boolean;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  @Input() open = false;
  @Output() navigate = new EventEmitter<void>();

  readonly items: MenuItem[] = [
    { label: 'Dashboard', icon: 'pi pi-home', route: '/dashboard', permission: 'dashboard' },
    { label: 'Contas a receber', icon: 'pi pi-arrow-down-left', route: '/contas-receber', permission: 'contas-receber' },
    { label: 'Contas a pagar', icon: 'pi pi-arrow-up-right', route: '/contas-pagar', permission: 'contas-pagar' },
    { label: 'Clientes', icon: 'pi pi-users', route: '/clientes', permission: 'clientes' },
    { label: 'Fornecedores', icon: 'pi pi-briefcase', route: '/fornecedores', permission: 'fornecedores' },
    { label: 'Fluxo de caixa', icon: 'pi pi-chart-line', route: '/fluxo-caixa', permission: 'fluxo-caixa' },
    { label: 'Contas financeiras', icon: 'pi pi-wallet', route: '/contas-financeiras', permission: 'contas-financeiras' },
    { label: 'Relatórios', icon: 'pi pi-file', route: '/relatorios', permission: 'relatorios' },
    { label: 'Categorias', icon: 'pi pi-tags', route: '/cadastros/categorias', permission: 'cadastros' },
    { label: 'Centros de custo', icon: 'pi pi-sitemap', route: '/cadastros/centrosCusto', permission: 'cadastros' },
    { label: 'Formas de pagamento', icon: 'pi pi-credit-card', route: '/cadastros/formasPagamento', permission: 'cadastros' },
    { label: 'Formas de recebimento', icon: 'pi pi-inbox', route: '/cadastros/formasRecebimento', permission: 'cadastros' },
    { label: 'Tipos de documento', icon: 'pi pi-id-card', route: '/cadastros/tiposDocumento', permission: 'cadastros' },
    { label: 'Condições de pagamento', icon: 'pi pi-calendar', route: '/cadastros/condicoesPagamento', permission: 'cadastros' },
    { label: 'Usuários', icon: 'pi pi-user', route: '/usuarios', admin: true },
    { label: 'Perfis de acesso', icon: 'pi pi-lock', route: '/perfis', admin: true },
  ];

  constructor(private readonly auth: AuthService) {}

  visivel(item: MenuItem): boolean {
    if (item.admin) {
      return this.auth.isAdmin();
    }
    return !item.permission || this.auth.hasPermission(item.permission);
  }
}
