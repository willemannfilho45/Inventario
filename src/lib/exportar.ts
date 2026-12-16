import type { Inventario } from './types'
import type { Grupo, LinhaRelatorio, Relatorio } from './relatorio'
import { formatarNumero, formatarReais } from './format'

const MOEDA = '"R$" #,##0.00'
const marcaAno = (s: string | undefined) => (s === 'conferido' ? 'Ok' : s === 'nao_encontrado' ? 'Não encontrado' : '')

const limpar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\W+/g, '-').replace(/^-|-$/g, '').toLowerCase()

export function nomeArquivo(rel: Relatorio, setor: string, ext: string, nomeRelatorio?: string) {
  const partes: (string | number)[] = [nomeRelatorio ? limpar(nomeRelatorio) || 'inventario' : 'inventario', rel.inventario?.ano ?? 'geral']
  if (setor) partes.push(setor.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '-').toLowerCase())
  partes.push(new Date().toISOString().slice(0, 10))
  return `${partes.join('_')}.${ext}`
}

/** Colunas iguais às da planilha atual + CATEGORIA */
export async function gerarExcel(rel: Relatorio, inventarios: Inventario[], descricaoFiltros: string): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Inventário de Imobilizado'
  wb.created = new Date()
  const anos = inventarios.map((i) => i.ano).sort()

  const ws = wb.addWorksheet('Inventário', { views: [{ state: 'frozen', ySplit: 1 }] })
  const cabecalho = ['QUANT', 'DESCRIÇÃO', 'ANO', 'SETOR', 'PRÇ PLANILHA LEO', 'VALOR UNIT', 'VALOR TOTAL',
    ...anos.map(String), 'OBSERVAÇÕES', 'Origem', 'CATEGORIA']
  ws.addRow(cabecalho)
  const larguras = [8, 45, 8, 14, 18, 16, 18, ...anos.map(() => 10), 35, 24, 24]
  larguras.forEach((w, i) => (ws.getColumn(i + 1).width = w))
  for (const l of rel.linhas) {
    const i = l.item
    ws.addRow([
      i.quantidade, i.descricao, i.ano_compra ?? null, l.setor === '(sem setor)' ? null : l.setorDetalhe,
      i.valor_contabil, i.valor_mercado, l.totalMercado,
      ...anos.map((a) => marcaAno(l.porAno.get(a)) || null),
      i.observacoes, i.origem, l.categoria === '(sem categoria)' ? null : l.categoriaDetalhe,
    ])
  }
  const ultima = rel.linhas.length + 1
  const total = ws.addRow([
    { formula: `SUM(A2:A${ultima})`, result: rel.resumo.unidades }, 'TOTAL', null, null,
    { formula: `SUMPRODUCT(A2:A${ultima},E2:E${ultima})`, result: rel.resumo.contabil }, null,
    { formula: `SUM(G2:G${ultima})`, result: rel.resumo.mercado },
  ])
  total.font = { bold: true }
  ;[5, 6, 7].forEach((c) => (ws.getColumn(c).numFmt = MOEDA))
  estilizarCabecalho(ws.getRow(1))
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabecalho.length } }

  const r = wb.addWorksheet('Resumo')
  r.getColumn(1).width = 30
  ;[2, 3].forEach((c) => (r.getColumn(c).width = 12))
  ;[4, 5].forEach((c) => (r.getColumn(c).width = 22))
  r.addRow(['Relatório de inventário de imobilizado']).font = { bold: true, size: 14 }
  r.addRow([descricaoFiltros])
  r.addRow([`Gerado em ${new Date().toLocaleString('pt-BR')}`])
  r.addRow([])
  const grupos = (titulo: string, lista: Grupo[]) => {
    estilizarCabecalho(r.addRow([titulo, 'Itens', 'Unidades', 'Valor contábil', 'Valor de mercado']))
    for (const g of lista) r.addRow([g.nome, g.itens, g.unidades, g.contabil, g.mercado])
    const t = r.addRow(['Total', rel.resumo.itens, rel.resumo.unidades, rel.resumo.contabil, rel.resumo.mercado])
    t.font = { bold: true }
    r.addRow([])
  }
  grupos('Resumo geral', [])
  grupos('Por setor', rel.porSetor)
  grupos('Por categoria', rel.porCategoria)
  r.addRow([`Itens sem valor de mercado: ${rel.resumo.semValorMercado}`])
  r.addRow([`Itens sem valor contábil: ${rel.resumo.semValorContabil}`])
  ;[4, 5].forEach((c) => (r.getColumn(c).numFmt = MOEDA))

  const p = wb.addWorksheet('Pendências')
  p.columns = [{ width: 22 }, { width: 45 }, { width: 14 }, { width: 8 }]
  estilizarCabecalho(p.addRow(['Pendência', 'DESCRIÇÃO', 'SETOR', 'QUANT']))
  const add = (tipo: string, ls: LinhaRelatorio[]) => ls.forEach((l) => p.addRow([tipo, l.item.descricao, l.setorDetalhe, l.item.quantidade]))
  add('Sem foto', rel.pendencias.semFoto)
  add('Sem valor', rel.pendencias.semValor)
  rel.pendencias.naoConferidos.forEach((l) =>
    p.addRow([l.situacao === 'nao_encontrado' ? 'Não encontrado' : `Não conferido`, l.item.descricao, l.setorDetalhe, l.item.quantidade]))

  const buf = await wb.xlsx.writeBuffer()
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

function estilizarCabecalho(row: import('exceljs').Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  row.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }))
}

/** PDF com resumo, totais, lista completa com fotos e pendências */
export async function gerarPdf(
  rel: Relatorio, descricaoFiltros: string,
  imagem: (l: LinhaRelatorio) => Promise<string | null>,
  progresso?: (feito: number, total: number) => void,
): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const azul: [number, number, number] = [30, 58, 138]
  const margem = 12
  const R = (v: number | null) => formatarReais(v)

  doc.setFontSize(18).setTextColor(...azul).text('Relatório de inventário de imobilizado', margem, 18)
  doc.setFontSize(10).setTextColor(60).text(descricaoFiltros, margem, 25)
  doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margem, 30)

  const estilo = { headStyles: { fillColor: azul }, styles: { fontSize: 9, cellPadding: 1.6 }, margin: { left: margem, right: margem } }
  let y = 36
  const proximo = () => ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8)

  autoTable(doc, {
    ...estilo, startY: y, theme: 'grid',
    head: [['Resumo', '']],
    body: [
      ['Total de itens', formatarNumero(rel.resumo.itens)],
      ['Total de unidades', formatarNumero(rel.resumo.unidades)],
      ['Valor contábil total', R(rel.resumo.contabil)],
      ['Valor de mercado total', R(rel.resumo.mercado)],
      ['Itens sem valor de mercado', formatarNumero(rel.resumo.semValorMercado)],
    ],
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  })
  y = proximo()
  const tabelaGrupo = (titulo: string, gs: Grupo[]) => {
    autoTable(doc, {
      ...estilo, startY: y, theme: 'striped',
      head: [[titulo, 'Itens', 'Unidades', 'Valor contábil', 'Valor de mercado']],
      body: gs.map((g) => [g.nome, g.itens, g.unidades, R(g.contabil), R(g.mercado)]),
      foot: [['Total', rel.resumo.itens, rel.resumo.unidades, R(rel.resumo.contabil), R(rel.resumo.mercado)]],
      footStyles: { fillColor: [219, 234, 254], textColor: 20 },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    })
    y = proximo()
  }
  tabelaGrupo('Por setor', rel.porSetor)
  tabelaGrupo('Por categoria', rel.porCategoria)

  // Lista completa com fotos
  const imgs: (string | null)[] = []
  for (let i = 0; i < rel.linhas.length; i++) {
    imgs.push(await imagem(rel.linhas[i]).catch(() => null))
    progresso?.(i + 1, rel.linhas.length)
  }
  doc.addPage()
  doc.setFontSize(14).setTextColor(...azul).text(`Lista completa (${rel.linhas.length} itens)`, margem, 16)
  const anoInv = rel.inventario?.ano
  autoTable(doc, {
    ...estilo, startY: 20, theme: 'grid',
    head: [['Foto', 'Qtd', 'Descrição', 'Setor / Categoria', 'Contábil (un.)', 'Mercado (un.)', 'Total', anoInv ? `Situação ${anoInv}` : 'Situação']],
    body: rel.linhas.map((l) => [
      '', l.item.quantidade,
      [l.item.descricao, l.item.ano_compra ? `Ano: ${l.item.ano_compra}` : '', l.item.observacoes ? `Obs.: ${l.item.observacoes}` : '']
        .filter(Boolean).join('\n'),
      `${l.setorDetalhe}\n${l.categoriaDetalhe}`, R(l.item.valor_contabil), R(l.item.valor_mercado), R(l.totalMercado),
      l.situacao === 'conferido' ? 'Conferido' : l.situacao === 'nao_encontrado' ? 'Não encontrado' : 'Pendente',
    ]),
    columnStyles: {
      0: { cellWidth: 24, minCellHeight: 22 }, 1: { cellWidth: 10, halign: 'center' }, 2: { cellWidth: 52 },
      3: { cellWidth: 26 }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' },
    },
    styles: { fontSize: 8, cellPadding: 1.4, valign: 'middle' },
    didDrawCell: (c) => {
      if (c.section !== 'body' || c.column.index !== 0) return
      const src = imgs[c.row.index]
      if (src) {
        try { doc.addImage(src, 'JPEG', c.cell.x + 1, c.cell.y + 1, 22, 20, undefined, 'FAST') } catch { /* imagem inválida */ }
      } else {
        doc.setFontSize(7).setTextColor(150).text('sem foto', c.cell.x + 5, c.cell.y + c.cell.height / 2)
      }
    },
  })

  // Pendências
  doc.addPage()
  doc.setFontSize(14).setTextColor(...azul).text('Pendências', margem, 16)
  y = 20
  const pend = (titulo: string, ls: LinhaRelatorio[], extra?: (l: LinhaRelatorio) => string) => {
    autoTable(doc, {
      ...estilo, startY: y, theme: 'striped',
      head: [[`${titulo} (${ls.length})`, 'Setor', 'Qtd', ...(extra ? ['Situação'] : [])]],
      body: ls.length ? ls.map((l) => [l.item.descricao, l.setorDetalhe, l.item.quantidade, ...(extra ? [extra(l)] : [])]) : [['Nenhum', '', '']],
    })
    y = proximo()
  }
  pend('Sem foto', rel.pendencias.semFoto)
  pend('Sem valor de mercado', rel.pendencias.semValor)
  if (rel.inventario) pend(`Não conferidos em ${rel.inventario.ano}`, rel.pendencias.naoConferidos,
    (l) => (l.situacao === 'nao_encontrado' ? 'Não encontrado' : 'Pendente'))

  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFontSize(8).setTextColor(120).text(`Página ${i} de ${n}`, 210 - margem, 290, { align: 'right' })
  }
  return doc.output('blob')
}

export function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
