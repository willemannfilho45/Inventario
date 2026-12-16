import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatarReais } from '../lib/format'
import { useItens, useListas, useRelatorioAtivo } from '../lib/hooks'
import { analisarLinhas, CAMPOS, detectarCabecalho, lerXlsx, mapaAutomatico, type Campo, type Celula, type Mapa } from '../lib/importar'
import { criarInventario, gravarImportacao } from '../lib/repo'
import { Aviso, Confirmar, Selo, Titulo } from '../components/Comuns'

const letra = (i: number) => {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

export default function Importar() {
  const itensExistentes = useItens().length
  const relatorio = useRelatorioAtivo()
  const { setores, categorias } = useListas()
  const [abas, setAbas] = useState<{ nome: string; linhas: Celula[][] }[] | null>(null)
  const [nomeArq, setNomeArq] = useState('')
  const [aba, setAba] = useState(0)
  const [cab, setCab] = useState(0)
  const [mapa, setMapa] = useState<Mapa | null>(null)
  const [anos, setAnos] = useState<Record<number, number>>({})
  const [catPadrao, setCatPadrao] = useState('')
  const [marcadas, setMarcadas] = useState<Record<number, boolean>>({})
  const [verTodas, setVerTodas] = useState(false)
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const [resultado, setResultado] = useState<{ criados: number; linhasArquivo: number } | null>(null)

  const linhas = abas?.[aba]?.linhas ?? []

  function prepararAba(ls: Celula[][]) {
    const c = detectarCabecalho(ls)
    setCab(c)
    const auto = mapaAutomatico(ls[c] ?? [])
    setMapa(auto.mapa)
    setAnos(auto.anos)
    setMarcadas({})
  }

  async function abrir(arq: File | undefined) {
    if (!arq) return
    setErro(null)
    setResultado(null)
    setLendo(true)
    try {
      const lidas = await lerXlsx(await arq.arrayBuffer())
      if (!lidas.length) throw new Error('O arquivo não tem nenhuma aba.')
      const maior = lidas.reduce((m, a, i) => (a.linhas.length > lidas[m].linhas.length ? i : m), 0)
      setAbas(lidas)
      setNomeArq(arq.name)
      setAba(maior)
      prepararAba(lidas[maior].linhas)
    } catch (e) {
      setErro(`Não foi possível ler o arquivo. Confira se é uma planilha .xlsx. (${e instanceof Error ? e.message : e})`)
    } finally {
      setLendo(false)
    }
  }

  const analise = useMemo(
    () => (mapa ? analisarLinhas(linhas, cab, mapa, anos, setores, categorias) : []),
    [linhas, cab, mapa, anos, setores, categorias],
  )
  const final = analise.map((l) => ({ ...l, importar: marcadas[l.linha] ?? l.importar }))
  const aImportar = final.filter((l) => l.importar)
  const comProblema = final.filter((l) => l.problemas.length)
  const naoImportadas = final.filter((l) => !l.importar)
  const linhasDados = analise.filter((l) => !l.vazia).length
  const vaziasMeio = analise.length - linhasDados
  const vaziasNoFim = Math.max(0, linhas.length - (cab + 1) - analise.length)
  const cabecalho = linhas[cab] ?? []
  const colunas = cabecalho.map((c, i) => ({ i, nome: `${letra(i)}: ${c ?? '(sem título)'}` }))
  const semDescricao = mapa?.descricao === -1

  async function gravar() {
    setConfirmar(false)
    setLendo(true)
    try {
      for (const a of new Set(Object.values(anos))) await criarInventario(a)
      const criados = await gravarImportacao(aImportar, catPadrao || null, relatorio!.id)
      setResultado({ criados, linhasArquivo: linhasDados })
      setAbas(null)
    } catch (e) {
      setErro(`Erro ao gravar: ${e instanceof Error ? e.message : e}`)
    } finally {
      setLendo(false)
    }
  }

  if (resultado) {
    return (
      <div className="space-y-4">
        <Titulo voltar>Importar planilha</Titulo>
        <Aviso tipo="ok">
          <p className="text-lg font-bold">{resultado.criados} itens importados.</p>
          <p>Linhas com dados no arquivo: {resultado.linhasArquivo}. Não importadas: {resultado.linhasArquivo - resultado.criados}.</p>
        </Aviso>
        <Link to="/itens" className="btn-primario w-full">Ver itens</Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Titulo voltar>Importar planilha</Titulo>

      {relatorio && (
        <Aviso>Os itens serão importados para o relatório <b>{relatorio.nome}</b>. Para importar em outro, troque de relatório na aba Relatórios.</Aviso>
      )}
      {!abas && (
        <>
          <p className="text-base text-slate-700">
            Escolha o arquivo <b>.xlsx</b> com as colunas QUANT, DESCRIÇÃO, ANO, SETOR, PRÇ PLANILHA LEO, VALOR UNIT, VALOR TOTAL, 2023, 2026, OBSERVAÇÕES e Origem.
            Antes de gravar você verá uma prévia.
          </p>
          <label className="btn-primario w-full cursor-pointer">
            {lendo ? 'Lendo…' : 'Escolher arquivo .xlsx'}
            <input type="file" className="hidden" data-testid="input-xlsx"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => { void abrir(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </>
      )}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      {abas && mapa && (
        <>
          <div className="cartao space-y-3">
            <p className="text-base">Arquivo: <b>{nomeArq}</b></p>
            {abas.length > 1 && (
              <label className="block">
                <span className="rotulo">Aba da planilha</span>
                <select className="campo" value={aba} onChange={(e) => { const n = +e.target.value; setAba(n); prepararAba(abas[n].linhas) }}>
                  {abas.map((a, i) => <option key={i} value={i}>{a.nome} ({a.linhas.length} linhas)</option>)}
                </select>
              </label>
            )}
            <label className="block">
              <span className="rotulo">Linha do cabeçalho</span>
              <select className="campo" value={cab} onChange={(e) => {
                const c = +e.target.value
                setCab(c)
                const auto = mapaAutomatico(linhas[c] ?? [])
                setMapa(auto.mapa)
                setAnos(auto.anos)
              }}>
                {linhas.slice(0, 15).map((l, i) => (
                  <option key={i} value={i}>Linha {i + 1}: {l.filter(Boolean).slice(0, 4).join(' | ') || '(vazia)'}</option>
                ))}
              </select>
            </label>
          </div>

          <section className="cartao">
            <h2 className="text-xl font-bold">1. Correspondência das colunas</h2>
            <p className="mb-3 text-base text-slate-600">Confira de qual coluna vem cada informação. Corrija se precisar.</p>
            <div className="space-y-3">
              {CAMPOS.map((c) => (
                <label key={c.campo} className="block">
                  <span className="rotulo">{c.rotulo}</span>
                  <select className={`campo ${mapa[c.campo] === -1 ? 'border-amber-400' : ''}`} value={mapa[c.campo]}
                    onChange={(e) => setMapa({ ...mapa, [c.campo as Campo]: +e.target.value })}>
                    <option value={-1}>— não usar —</option>
                    {colunas.map((col) => <option key={col.i} value={col.i}>{col.nome}</option>)}
                  </select>
                </label>
              ))}
              <div>
                <span className="rotulo">Colunas de conferência por ano ("Ok" = conferido)</span>
                {colunas.filter((col) => !Object.values(mapa).includes(col.i)).map((col) => (
                  <label key={col.i} className="flex h-12 items-center gap-3 text-base">
                    <input type="checkbox" className="size-6 accent-marca" checked={col.i in anos} onChange={(e) => {
                      const n = { ...anos }
                      if (e.target.checked) {
                        const a = Number(String(cabecalho[col.i] ?? '').match(/(19|20)\d{2}/)?.[0])
                        const ano = a || Number(prompt('Qual ano de inventário esta coluna representa?', String(new Date().getFullYear())))
                        if (!ano || ano < 1900 || ano > 2100) return
                        n[col.i] = ano
                      } else delete n[col.i]
                      setAnos(n)
                    }} />
                    <span>{col.nome}{col.i in anos && <b className="text-marca"> → inventário {anos[col.i]}</b>}</span>
                  </label>
                ))}
              </div>
              {mapa.categoria === -1 && (
                <label className="block">
                  <span className="rotulo">Categoria para os itens importados</span>
                  <select className="campo" value={catPadrao} onChange={(e) => setCatPadrao(e.target.value)}>
                    <option value="">Deixar sem categoria (preencher depois)</option>
                    {categorias.filter((c) => c.ativo).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </label>
              )}
            </div>
            {semDescricao && <div className="mt-3"><Aviso tipo="erro">Escolha a coluna da Descrição.</Aviso></div>}
          </section>

          <section className="cartao" data-testid="previa">
            <h2 className="text-xl font-bold">2. Prévia</h2>
            <ul className="mt-2 space-y-1 text-lg">
              <li>Linhas com dados no arquivo: <b data-testid="linhas-arquivo">{linhasDados}</b></li>
              <li className="text-emerald-800">Serão importadas: <b data-testid="a-importar">{aImportar.length}</b></li>
              <li className="text-amber-800">Linhas com aviso ou problema: <b>{comProblema.length}</b></li>
              <li className="text-red-800">Não serão importadas: <b>{naoImportadas.length}</b></li>
              {vaziasMeio > 0 && <li className="text-base text-slate-600">{vaziasMeio} linha(s) vazia(s) no meio da planilha (listadas abaixo, não serão importadas).</li>}
              {vaziasNoFim > 0 && <li className="text-base text-slate-600">{vaziasNoFim} linha(s) vazia(s) no fim do arquivo foram desconsideradas.</li>}
            </ul>
            {itensExistentes > 0 && (
              <div className="mt-3"><Aviso tipo="alerta">Já existem {itensExistentes} itens no relatório {relatorio?.nome}. A importação vai <b>adicionar</b> novos itens, sem apagar nem substituir os atuais.</Aviso></div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className={`chip justify-center ${!verTodas ? 'border-marca bg-marca text-white' : 'border-slate-300'}`} onClick={() => setVerTodas(false)}>
                Com problema ({comProblema.length})
              </button>
              <button className={`chip justify-center ${verTodas ? 'border-marca bg-marca text-white' : 'border-slate-300'}`} onClick={() => setVerTodas(true)}>
                Todas ({final.length})
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {(verTodas ? final : comProblema).map((l) => (
                <li key={l.linha} className={`rounded-xl p-3 ring-1 ${l.importar ? 'bg-white ring-slate-200' : 'bg-red-50 ring-red-200'}`}>
                  <label className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 size-6 shrink-0 accent-marca" checked={l.importar} disabled={l.vazia}
                      onChange={(e) => setMarcadas({ ...marcadas, [l.linha]: e.target.checked })} aria-label={`Importar linha ${l.linha}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-500">Linha {l.linha}</span>
                      <span className="block font-semibold">{l.vazia ? '(linha vazia)' : l.dados.descricao}</span>
                      {!l.vazia && (
                        <span className="block text-sm text-slate-600">
                          Qtd {l.dados.quantidade} · {l.dados.setor ?? 'sem setor'} · unit. {formatarReais(l.dados.valor_mercado)}
                          {l.dados.conferencias.length > 0 && ` · ${l.dados.conferencias.map((c) => `${c.ano}: ${c.situacao === 'conferido' ? 'Ok' : 'Não encontrado'}`).join(', ')}`}
                        </span>
                      )}
                      {l.problemas.map((p, i) => (
                        <span key={i} className={`mt-1 block text-sm ${p.nivel === 'erro' ? 'text-red-700' : 'text-amber-800'}`}>
                          <Selo cor={p.nivel === 'erro' ? 'vermelho' : 'amarelo'}>{p.nivel === 'erro' ? 'Problema' : 'Aviso'}</Selo> {p.texto}
                        </span>
                      ))}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <div className="space-y-3">
            <button className="btn-primario w-full" disabled={!aImportar.length || semDescricao || lendo} onClick={() => setConfirmar(true)}>
              Importar {aImportar.length} itens
            </button>
            <button className="btn-secundario w-full" onClick={() => setAbas(null)}>Escolher outro arquivo</button>
          </div>
        </>
      )}

      <Confirmar aberto={confirmar} titulo={`Importar ${aImportar.length} itens?`} confirmar="Importar"
        texto={naoImportadas.length ? `${naoImportadas.length} linha(s) não serão importadas, conforme a prévia.` : 'Todas as linhas com dados serão importadas.'}
        aoCancelar={() => setConfirmar(false)} aoConfirmar={gravar} />
    </div>
  )
}
