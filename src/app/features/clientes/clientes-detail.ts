import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { CreditoService } from '../../core/services/credito.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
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
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.cliente = this.cadastro.cliente(id);
    if (!this.cliente) {
      this.feedback.erro('Cliente não encontrado.');
      this.router.navigateByUrl('/clientes');
      return;
    }
    this.credito = this.creditoService.calcular(this.cliente);
    this.titulos = this.creditoService.titulosCliente(id).map((item) => ({ ...item, statusAtual: this.status.status(item) }));
  }

  get pendentes() {
    return this.titulos.filter((item) => item.statusAtual === 'Pendente' || item.statusAtual === 'Parcialmente recebido');
  }

  get vencidos() {
    return this.titulos.filter((item) => item.statusAtual === 'Vencido');
  }
}
