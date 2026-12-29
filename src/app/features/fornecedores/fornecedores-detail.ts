import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CadastroService } from '../../core/services/cadastro.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { TituloService } from '../../core/services/titulo.service';
import { TituloStatusService } from '../../core/services/titulo-status.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { StatusTag } from '../../shared/components/status-tag';
import { Fornecedor, Titulo } from '../../shared/models/models';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';

@Component({
  selector: 'app-fornecedores-detail',
  imports: [RouterLink, Button, TableModule, PageHeader, StatusTag, MoedaPipe, DataBrPipe],
  templateUrl: './fornecedores-detail.html',
})
export class FornecedoresDetailPage implements OnInit {
  fornecedor?: Fornecedor;
  titulos: Array<Titulo & { statusAtual: string }> = [];
  pagamentos: Array<{ data: string; valor: number; documento: string; tituloId: string }> = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cadastro: CadastroService,
    private readonly titulosService: TituloService,
    private readonly status: TituloStatusService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    try {
      this.fornecedor = await this.cadastro.fornecedor(id);
      const titulos = await this.titulosService.porPessoa('pagar', id);
      this.titulos = titulos.map((item) => ({ ...item, statusAtual: item.status || this.status.status(item) }));
      this.pagamentos = this.titulos.flatMap((titulo) =>
        titulo.liquidacoes.map((item) => ({
          data: item.data,
          valor: item.valor,
          documento: titulo.numeroDocumento,
          tituloId: titulo.id,
        })),
      );
    } catch (error) {
      this.feedback.erro(mensagemErro(error, 'Fornecedor não encontrado.'));
      this.router.navigateByUrl('/fornecedores');
    }
  }
}
