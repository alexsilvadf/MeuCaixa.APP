import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { CreditoService } from '../../core/services/credito.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Cliente, CreditoCliente } from '../../shared/models/models';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';

interface ClienteView extends Cliente {
  credito: CreditoCliente;
}

@Component({
  selector: 'app-clientes-list',
  imports: [FormsModule, RouterLink, Button, InputText, TableModule, PageHeader, StatusTag, MoedaPipe],
  templateUrl: './clientes-list.html',
})
export class ClientesListPage implements OnInit {
  busca = '';
  itens: ClienteView[] = [];

  constructor(
    private readonly cadastro: CadastroService,
    private readonly credito: CreditoService,
    private readonly feedback: FeedbackService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    try {
      const clientes = await this.cadastro.clientes();
      this.itens = await Promise.all(
        clientes.map(async (item) => ({ ...item, credito: await this.credito.calcular(item.id) })),
      );
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  get filtrados(): ClienteView[] {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => `${item.nome} ${item.cpfCnpj} ${item.cidade}`.toLowerCase().includes(termo));
  }

  novo(): void {
    this.router.navigateByUrl('/clientes/novo');
  }

  excluir(item: ClienteView): void {
    this.feedback.confirmar(`Excluir o cliente ${item.nome}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: ClienteView): Promise<void> {
    try {
      await this.cadastro.excluirCliente(item.id);
      this.feedback.sucesso('Cliente excluído.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
