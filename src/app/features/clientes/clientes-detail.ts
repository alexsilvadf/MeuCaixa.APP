import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { CreditoService } from '../../core/services/credito.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Cliente, CreditoCliente, Titulo } from '../../shared/models/models';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';

@Component({
  selector: 'app-clientes-detail',
  imports: [RouterLink, Button, TableModule, PageHeader, StatusTag, MoedaPipe, DataBrPipe],
  templateUrl: './clientes-detail.html',
})
export class ClientesDetailPage implements OnInit {
  cliente?: Cliente;
  credito?: CreditoCliente;
  titulos: Array<Titulo & { statusAtual: string }> = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cadastro: CadastroService,
    private readonly creditoService: CreditoService,
    private readonly status: TituloStatusService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    try {
      this.cliente = await this.cadastro.cliente(id);
      this.credito = await this.creditoService.calcular(id);
      const titulos = await this.creditoService.titulosCliente(id);
      this.titulos = titulos.map((item) => ({ ...item, statusAtual: item.status || this.status.status(item) }));
    } catch (error) {
      this.feedback.erro(mensagemErro(error, 'Cliente não encontrado.'));
      this.router.navigateByUrl('/clientes');
    }
  }

  get pendentes() {
    return this.titulos.filter((item) => item.statusAtual === 'Pendente' || item.statusAtual === 'Parcialmente recebido');
  }

  get vencidos() {
    return this.titulos.filter((item) => item.statusAtual === 'Vencido');
  }
}
