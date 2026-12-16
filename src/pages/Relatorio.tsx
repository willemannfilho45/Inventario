import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatarNumero, formatarReais } from '../lib/format'
import { obterImagemFoto, useConferencias, useFotosPorItem, useInventarioAtivo, useInventarios, useItens, useListas, useRelatorioAtivo } from '../lib/hooks'
import { montarRelatorio, type Grupo, type LinhaRelatorio } from '../lib/relatorio'
import { baixar, gerarExcel, gerarPdf, nomeArquivo } from '../lib/exportar'
import { blobParaDataUrl, reduzirImagem } from '../lib/image'
import { SITUACOES, type Situacao } from '../lib/types'
import { Aviso, FotoMini, Selo, Titulo } from '../components/Comuns'
import { Filtro, corSituacao, rotuloSituacao } from './Itens'

export default function Relatorio() {
  const itens = useItens()
  const { setores, categorias } = useListas()
  const inventarios = useInventarios()
  const conferencias = useConferencias()
  const fotos = useFotosPorItem()
  const ativo = useInventarioAtivo()
  const relatorioAtivo = useRelatorioAtivo()
  const [invId, setInvId] = useState<string | null>(null)
  const [setorId, setSetorId] = useState('')
  const [situacao, setSituacao] = useState<'' | Situacao>('')
  const [gerando, setGerando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [verLista, setVerLista] = useState(false)

  const inventarioId = invId ?? ativo?.id ?? null
  const rel = useMemo(
    () => montarRelatorio({ itens, setores, categorias, inventarios, conferencias, fotos, filtros: { inventarioId, setorId, situacao } }),
    [itens, setores, categorias, inventarios, conferencias, fotos, inventarioId, setorId, situacao],
  )
  const nomeSetor = setorId === 'nenhum' ? 'sem setor' : setores.find((s) => s.id === setorId)?.nome ?? ''
  const descricao = [
    relatorioAtivo ? `Relatório: ${relatorioAtivo.nome}` : '',
    rel.inventario ? `Inventário ${rel.inventario.ano}` : 'Todos os inventários',
    nomeSetor ? `Setor: ${nomeSetor}` : 'Todos os setores',
    situacao ? `Situação: ${rotuloSituacao(situacao)}` : '',
  ].filter(Boolean).join(' · ')

  async function exportar(tipo: 'pdf' | 'xlsx') {
    setErro(null)
    setGerando(tipo === 'pdf' ? 'Preparando PDF…' : 'Preparando Excel…')
    try {
      const blob = tipo === 'xlsx'
        ? await gerarExcel(rel, inventarios, descricao)
        : await gerarPdf(rel, descricao, async (l) => {
            const f = l.fotos[0]
            if (!f) return null
            const b = await obterImagemFoto(f)
            return b ? blobParaDataUrl(await reduzirImagem(b, 360, 0.7)) : null
          }, (feito, total) => setGerando(`Preparando fotos ${feito} de ${total}…`))
      baixar(blob, nomeArquivo(rel, nomeSetor, tipo, relatorioAtivo?.nome))
    } catch (e) {
      setErro(`Não foi possível gerar o arquivo: ${e instanceof Error ? e.message : e}`)
    } finally {
      setGerando(null)
    }
  }

  return (
    <div className="space-y-5">
      <Titulo voltar direita={<Link to="/relatorios" className="text-base font-medium text-marca underline">trocar</Link>}>
        {relatorioAtivo?.nome ?? 'Relatório'}
      </Titulo>

      <div className="cartao space-y-3">
        <label className="block">
          <span className="rotulo">Inventário (ano)</span>
          <select className="campo" value={inventarioId ?? ''} onChange={(e) => setInvId(e.target.value || '')}>
            <option value="">Sem ano (só cadastro)</option>
            {[...inventarios].reverse().map((i) => <option key={i.id} value={i.id}>{i.ano}</option>)}
          </select>
        </label>
        <Filtro rotulo="Setor" valor={setorId} aoMudar={setSetorId}
          opcoes={[...setores.map((s) => ({ v: s.id, r: s.nome })), { v: 'nenhum', r: '(sem setor)' }]} />
        {rel.inventario && (
          <Filtro rotulo="Situação" valor={situacao} aoMudar={(v) => setSituacao(v as Situacao | '')} todos="Todas"
            opcoes={SITUACOES.map((s) => ({ v: s.valor, r: s.rotulo }))} />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3" data-testid="resumo">
        <Numero rotulo="Itens" valor={formatarNumero(rel.resumo.itens)} />
        <Numero rotulo="Unidades" valor={formatarNumero(rel.resumo.unidades)} />
        <Numero rotulo="Valor contábil total" valor={formatarReais(rel.resumo.contabil)} />
        <Numero rotulo="Valor de mercado total" valor={formatarReais(rel.resumo.mercado)} />
      </div>
      {rel.resumo.semValorMercado > 0 && (
        <p className="text-base text-slate-600">{rel.resumo.semValorMercado} item(ns) sem valor de mercado não entram na soma.</p>
      )}

      <div className="space-y-3">
        <button className="btn-primario w-full" disabled={!!gerando || !rel.linhas.length} onClick={() => exportar('pdf')}>Exportar PDF (com fotos)</button>
        <button className="btn-secundario w-full" disabled={!!gerando || !rel.linhas.length} onClick={() => exportar('xlsx')}>Exportar Excel (.xlsx)</button>
        {gerando && <Aviso>{gerando}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      <TabelaGrupo titulo="Por setor" grupos={rel.porSetor} total={rel.resumo} />
      <TabelaGrupo titulo="Por categoria" grupos={rel.porCategoria} total={rel.resumo} />

      <section className="cartao">
        <h2 className="mb-2 text-xl font-bold">Pendências</h2>
        <Pendencia titulo="Sem foto" linhas={rel.pendencias.semFoto} />
        <Pendencia titulo="Sem valor" linhas={rel.pendencias.semValor} />
        {rel.inventario && <Pendencia titulo={`Não conferidos em ${rel.inventario.ano}`} linhas={rel.pendencias.naoConferidos} mostrarSituacao />}
      </section>

      <section>
        <button className="btn-secundario w-full" onClick={() => setVerLista(!verLista)}>
          {verLista ? 'Esconder lista completa' : `Ver lista completa com fotos (${rel.linhas.length})`}
        </button>
        {verLista && (
          <ul className="mt-3 space-y-2">
            {rel.linhas.map((l) => <LinhaItem key={l.item.id} l={l} mostrarSituacao={!!rel.inventario} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="cartao p-3">
      <p className="text-sm font-medium text-slate-600">{rotulo}</p>
      <p className="mt-0.5 text-xl font-bold text-marca break-words">{valor}</p>
    </div>
  )
}

function TabelaGrupo({ titulo, grupos, total }: { titulo: string; grupos: Grupo[]; total: Grupo }) {
  return (
    <section className="cartao overflow-x-auto p-0">
      <h2 className="px-4 pt-4 text-xl font-bold">{titulo}</h2>
      <table className="mt-2 w-full text-left text-base">
        <thead className="text-sm text-slate-600">
          <tr><th className="px-4 py-2">Nome</th><th className="px-2 py-2 text-right">Itens</th><th className="px-4 py-2 text-right">Valor de mercado</th></tr>
        </thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={g.nome} className="border-t border-slate-100">
              <td className="px-4 py-2">{g.nome}<span className="block text-sm text-slate-500">{g.unidades} un. · contábil {formatarReais(g.contabil)}</span></td>
              <td className="px-2 py-2 text-right">{g.itens}</td>
              <td className="px-4 py-2 text-right font-semibold whitespace-nowrap">{formatarReais(g.mercado)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
            <td className="px-4 py-2">Total</td><td className="px-2 py-2 text-right">{total.itens}</td>
            <td className="px-4 py-2 text-right whitespace-nowrap">{formatarReais(total.mercado)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}

function Pendencia({ titulo, linhas, mostrarSituacao }: { titulo: string; linhas: LinhaRelatorio[]; mostrarSituacao?: boolean }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="border-t border-slate-100 py-1">
      <button className="flex h-12 w-full items-center justify-between text-left text-lg" onClick={() => setAberto(!aberto)} disabled={!linhas.length}>
        <span>{titulo}</span>
        <span className="flex items-center gap-2">
          <Selo cor={linhas.length ? 'amarelo' : 'verde'}>{linhas.length}</Selo>
          {linhas.length > 0 && <span className="text-slate-400">{aberto ? '▲' : '▼'}</span>}
        </span>
      </button>
      {aberto && <ul className="space-y-2 pb-2">{linhas.map((l) => <LinhaItem key={l.item.id} l={l} mostrarSituacao={mostrarSituacao} />)}</ul>}
    </div>
  )
}

function LinhaItem({ l, mostrarSituacao }: { l: LinhaRelatorio; mostrarSituacao?: boolean }) {
  return (
    <li>
      <Link to={`/item/${l.item.id}`} className="flex items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-slate-200">
        <FotoMini foto={l.fotos[0]} classe="size-14" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{l.item.descricao}</p>
          <p className="text-sm text-slate-600">Qtd {l.item.quantidade} · {l.setorDetalhe} · {l.categoriaDetalhe} · {formatarReais(l.totalMercado)}</p>
        </div>
        {mostrarSituacao && <Selo cor={corSituacao(l.situacao)}>{rotuloSituacao(l.situacao)}</Selo>}
      </Link>
    </li>
  )
}
