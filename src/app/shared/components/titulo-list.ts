import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloService } from '../../core/services/titulo.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { mensagemErro } from '../../core/api/api-error';
import { TipoTitulo, Titulo } from '../models/models';
import { DataBrPipe } from '../pipes/data-br.pipe';
import { MoedaPipe } from '../pipes/moeda.pipe';
import { PageHeader } from './page-header';
import { StatusTag } from './status-tag';

interface TituloView extends Titulo {
  pessoaNome: string;
  statusAtual: string;
}

@Component({
  selector: 'app-titulo-list',
  imports: [FormsModule, RouterLink, Button, InputText, Select, TableModule, PageHeader, StatusTag, MoedaPipe, DataBrPipe],
  templateUrl: './titulo-list.html',
})
export class TituloList implements OnInit {
  @Input({ required: true }) tipo: TipoTitulo = 'receber';

  busca = '';
  statusFiltro = '';
  pessoaFiltro = '';
  itens: TituloView[] = [];
  pessoas: { id: string; nome: string }[] = [];

  constructor(
    private readonly titulos: TituloService,
    private readonly status: TituloStatusService,
    private readonly cadastro: CadastroService,
    private readonly feedback: FeedbackService,
    private readonly router: Router,
  ) {}

  get tituloPagina(): string {
    return this.tipo === 'receber' ? 'Contas a receber' : 'Contas a pagar';
  }

  get rotaBase(): string {
    return this.tipo === 'receber' ? '/contas-receber' : '/contas-pagar';
  }

  get statusOpcoes(): { label: string; value: string }[] {
    const extras =
      this.tipo === 'receber'
        ? ['Parcialmente recebido', 'Recebido']
        : ['Parcialmente pago', 'Pago'];
    return ['', 'Pendente', ...extras, 'Vencido', 'Cancelado'].map((item) => ({
      label: item || 'Todos os status',
      value: item,
    }));
  }

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    try {
      const pessoas =
        this.tipo === 'receber' ? await this.cadastro.clientes() : await this.cadastro.fornecedores();
      this.pessoas = pessoas.map((item) => ({ id: item.id, nome: item.nome }));
      const titulos = await this.titulos.listar(this.tipo);
      this.itens = titulos.map((item) => ({
        ...item,
        pessoaNome: this.pessoas.find((pessoa) => pessoa.id === item.pessoaId)?.nome ?? '-',
        statusAtual: item.status || this.status.status(item),
      }));
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  get filtrados(): TituloView[] {
    const termo = this.busca.trim().toLowerCase();
    return this.itens.filter((item) => {
      const texto = `${item.numeroDocumento} ${item.descricao} ${item.pessoaNome}`.toLowerCase();
      return (
        (!termo || texto.includes(termo)) &&
        (!this.statusFiltro || item.statusAtual === this.statusFiltro) &&
        (!this.pessoaFiltro || item.pessoaId === this.pessoaFiltro)
      );
    });
  }

  novo(): void {
    this.router.navigate([this.rotaBase, 'novo']);
  }

  abrir(item: TituloView): void {
    this.router.navigate([this.rotaBase, item.id]);
  }

  async duplicar(item: TituloView): Promise<void> {
    try {
      const copia = await this.titulos.duplicar(this.tipo, item.id);
      this.feedback.sucesso('Lançamento duplicado.');
      this.router.navigate([this.rotaBase, copia.id]);
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  excluir(item: TituloView): void {
    this.feedback.confirmar(`Excluir o título ${item.numeroDocumento}?`, () => {
      void this.executarExclusao(item);
    });
  }

  private async executarExclusao(item: TituloView): Promise<void> {
    try {
      await this.titulos.excluir(this.tipo, item.id);
      this.feedback.sucesso('Título excluído.');
      await this.carregar();
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }
}
