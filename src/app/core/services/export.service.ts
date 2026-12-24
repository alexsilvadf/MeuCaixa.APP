import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { RelatorioResultado } from '../../shared/models/models';
import { formatarCelula } from './relatorio.service';

@Injectable({ providedIn: 'root' })
export class ExportService {
  excel(relatorio: RelatorioResultado): void {
    const linhas = relatorio.linhas.map((linha) => {
      const registro: Record<string, string | number> = {};
      for (const coluna of relatorio.colunas) {
        registro[coluna.header] = formatarCelula(linha[coluna.field] ?? '', coluna.tipo);
      }
      return registro;
    });
    const totais: Record<string, string> = { [relatorio.colunas[0]?.header ?? 'Total']: 'Totais' };
    for (const coluna of relatorio.colunas) {
      if (relatorio.totais[coluna.field] !== undefined) {
        totais[coluna.header] = formatarCelula(relatorio.totais[coluna.field], coluna.tipo ?? 'moeda');
      }
    }
    const worksheet = XLSX.utils.json_to_sheet([...linhas, totais]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Relatorio');
    XLSX.writeFile(workbook, `${this.arquivo(relatorio.titulo)}.xlsx`);
  }

  pdf(relatorio: RelatorioResultado): void {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(relatorio.titulo, 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [relatorio.colunas.map((item) => item.header)],
      body: relatorio.linhas.map((linha) =>
        relatorio.colunas.map((coluna) => formatarCelula(linha[coluna.field] ?? '', coluna.tipo)),
      ),
      foot: [
        relatorio.colunas.map((coluna, index) =>
          index === 0
            ? 'Totais'
            : relatorio.totais[coluna.field] !== undefined
              ? formatarCelula(relatorio.totais[coluna.field], coluna.tipo ?? 'moeda')
              : '',
        ),
      ],
      styles: { fontSize: 8 },
    });
    doc.save(`${this.arquivo(relatorio.titulo)}.pdf`);
  }

  imprimir(relatorio: RelatorioResultado): void {
    const janela = window.open('', '_blank', 'width=1024,height=768');
    if (!janela) {
      throw new Error('Não foi possível abrir a janela de impressão.');
    }
    const cabecalho = relatorio.colunas.map((item) => `<th>${item.header}</th>`).join('');
    const corpo = relatorio.linhas
      .map(
        (linha) =>
          `<tr>${relatorio.colunas
            .map((coluna) => `<td>${formatarCelula(linha[coluna.field] ?? '', coluna.tipo)}</td>`)
            .join('')}</tr>`,
      )
      .join('');
    const totais = relatorio.colunas
      .map((coluna, index) =>
        index === 0
          ? '<td><strong>Totais</strong></td>'
          : `<td>${relatorio.totais[coluna.field] !== undefined ? formatarCelula(relatorio.totais[coluna.field], coluna.tipo ?? 'moeda') : ''}</td>`,
      )
      .join('');
    janela.document.write(`
      <html lang="pt-BR">
        <head>
          <title>${relatorio.titulo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ccc; padding: 6px; font-size: 12px; text-align: left; }
            h1 { font-size: 18px; }
          </style>
        </head>
        <body>
          <h1>${relatorio.titulo}</h1>
          <table>
            <thead><tr>${cabecalho}</tr></thead>
            <tbody>${corpo}</tbody>
            <tfoot><tr>${totais}</tr></tfoot>
          </table>
        </body>
      </html>
    `);
    janela.document.close();
    janela.focus();
    janela.print();
  }

  private arquivo(titulo: string): string {
    return titulo.toLowerCase().replace(/\s+/g, '-');
  }
}
