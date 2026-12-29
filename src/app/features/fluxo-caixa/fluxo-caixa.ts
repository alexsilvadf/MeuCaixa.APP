import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatePicker } from 'primeng/datepicker';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { FluxoCaixaService, FluxoResumo } from '../../core/services/fluxo-caixa.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { mensagemErro } from '../../core/api/api-error';
import { PageHeader } from '../../shared/components/page-header';
import { VisaoFluxo } from '../../shared/models/models';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { MoedaPipe } from '../../shared/pipes/moeda.pipe';
import { parseIsoDate, todayIso } from '../../shared/utils/format';

@Component({
  selector: 'app-fluxo-caixa',
  imports: [FormsModule, RouterLink, DatePicker, Select, TableModule, PageHeader, MoedaPipe, DataBrPipe],
  templateUrl: './fluxo-caixa.html',
})
export class FluxoCaixaPage implements OnInit {
  visao: VisaoFluxo = 'mensal';
  referencia = parseIsoDate(todayIso());
  inicio = parseIsoDate(todayIso());
  fim = parseIsoDate(todayIso());
  resumo: FluxoResumo | null = null;
  visoes = [
    { label: 'Diário', value: 'diario' },
    { label: 'Semanal', value: 'semanal' },
    { label: 'Mensal', value: 'mensal' },
    { label: 'Período personalizado', value: 'periodo' },
  ];

  constructor(
    private readonly fluxo: FluxoCaixaService,
    private readonly feedback: FeedbackService,
  ) {}

  ngOnInit(): void {
    void this.atualizar();
  }

  async atualizar(): Promise<void> {
    try {
      this.resumo = await this.fluxo.consultar(this.visao, this.toIso(this.referencia), this.toIso(this.inicio), this.toIso(this.fim));
    } catch (error) {
      this.feedback.erro(mensagemErro(error));
    }
  }

  rotaTitulo(item: { tituloId: string; origem: string }): string[] | null {
    if (!item.tituloId) {
      return null;
    }
    return item.origem === 'Pagamento' ? ['/contas-pagar', item.tituloId] : ['/contas-receber', item.tituloId];
  }

  private toIso(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
}
