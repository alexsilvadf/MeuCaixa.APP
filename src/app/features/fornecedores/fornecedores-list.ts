import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Fornecedor } from '../../shared/models/models';

@Component({
  selector: 'app-fornecedores-list',
  imports: [FormsModule, RouterLink, Button, InputText, TableModule, PageHeader, StatusTag],
  templateUrl: './fornecedores-list.html',
})
export class FornecedoresListPage implements OnInit {
  busca = '';
  itens: Fornecedor[] = [];

  constructor(
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.itens = this.cadastro.fornecedores();
  }

  get filtrados(): Fornecedor[] {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => `${item.nome} ${item.cpfCnpj} ${item.cidade}`.toLowerCase().includes(termo));
  }

  novo(): void {
    this.router.navigateByUrl('/fornecedores/novo');
  }

  excluir(item: Fornecedor): void {
    this.feedback.confirmar(`Excluir o fornecedor ${item.nome}?`, () => {
      try {
        this.cadastro.excluirFornecedor(item.id);
        this.feedback.sucesso('Fornecedor excluído.');
        this.itens = this.cadastro.fornecedores();
      } catch (error) {
        this.feedback.erro((error as Error).message);
      }
    });
  }
}
