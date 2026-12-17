import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { agora, ehOutros, formatarReais, novoId, valorTotal } from '../lib/format'
import { reduzirImagem } from '../lib/image'
import { useInventarioAtivo, useInventarios, useListas, useRelatorioAtivo, useRelatorios } from '../lib/hooks'
import { excluirItem, salvarItem } from '../lib/repo'
import { SITUACOES, type Foto, type FotoRascunho, type Situacao } from '../lib/types'
import { Aviso, CampoReais, Confirmar, FotoGrande, FotoMini, Selo, Titulo } from '../components/Comuns'
import { IconeCamera, IconeGaleria, IconeX } from '../components/Icones'
import { usePermissoes } from '../lib/perfil'

interface Form {
  quantidade: string
  descricao: string
  ano_compra: string
  categoria_id: string
  categoria_outro: string
  setor_id: string
  setor_outro: string
  valor_contabil: number | null
  valor_mercado: number | null
  observacoes: string
  situacao: Situacao
}

const formVazio = (setor = ''): Form => ({
  quantidade: '1', descricao: '', ano_compra: '', categoria_id: '', categoria_outro: '', setor_id: setor, setor_outro: '',
  valor_contabil: null, valor_mercado: null, observacoes: '', situacao: 'conferido',
})

const ANO_MAX = new Date().getFullYear() + 1

export default function Ficha() {
  const { id } = useParams()
  const editando = !!id
  const chaveRascunho = id ?? 'novo'
  const nav = useNavigate()
  const { setores, categorias } = useListas()
  const inventarios = useInventarios()
  const invAtivo = useInventarioAtivo()
  const relAtivo = useRelatorioAtivo()
  const relatorios = useRelatorios()
  const { podeConferir, podeEditarTudo } = usePermissoes()
  /** auditor: só olha */
  const leitura = !podeConferir
  /** conferente: descrição e valores de item já salvo ficam travados */
  const travado = editando && !podeEditarTudo

  const [form, setForm] = useState<Form>(formVazio())
  const [fotosNovas, setFotosNovas] = useState<FotoRascunho[]>([])
  const [removidas, setRemovidas] = useState<string[]>([])
  const [carregado, setCarregado] = useState(false)
  const [recuperado, setRecuperado] = useState(false)
  const [erros, setErros] = useState<Partial<Record<keyof Form, string>>>({})
  const [processando, setProcessando] = useState(0)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState<string | null>(null)
  const [confirmaExcluir, setConfirmaExcluir] = useState(false)
  const [fotoAberta, setFotoAberta] = useState<Foto | null>(null)
  const descricaoRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)

  const item = useLiveQuery(() => (id ? db.itens.get(id) : undefined), [id])
  const fotosSalvas = useLiveQuery(
    () => (id ? db.fotos.where('item_id').equals(id).filter((f) => !f.excluido_em).sortBy('ordem') : Promise.resolve([] as Foto[])),
    [id], [] as Foto[],
  )
  const conferencias = useLiveQuery(() => (id ? db.conferencias.where('item_id').equals(id).toArray() : []), [id], [])

  // ---- carregar item / rascunho ----
  const sujo = useRef(false)
  useEffect(() => {
    let vivo = true
    sujo.current = false
    setCarregado(false)
    ;(async () => {
      const r = await db.rascunhos.get(chaveRascunho)
      let base = formVazio()
      let fotos: FotoRascunho[] = []
      let rem: string[] = []
      let rec = false
      if (id) {
        const it = await db.itens.get(id)
        if (!it) return vivo && setCarregado(true)
        base = {
          quantidade: String(it.quantidade), descricao: it.descricao, ano_compra: it.ano_compra ? String(it.ano_compra) : '',
          categoria_id: it.categoria_id ?? '', categoria_outro: it.categoria_outro ?? '', setor_id: it.setor_id ?? '', setor_outro: it.setor_outro ?? '', valor_contabil: it.valor_contabil,
          valor_mercado: it.valor_mercado, observacoes: it.observacoes ?? '', situacao: 'pendente',
        }
        if (r && r.atualizado_em > it.atualizado_em) {
          base = { ...base, ...(r.dados.form as Form) }
          fotos = r.fotos
          rem = (r.dados.removidas as string[]) ?? []
          rec = true
        } else if (r) await db.rascunhos.delete(chaveRascunho)
      } else if (r) {
        base = { ...base, ...(r.dados.form as Form) }
        fotos = r.fotos
        rec = true
      }
      // nunca apaga o que a pessoa já começou a digitar enquanto carregava
      if (vivo && !sujo.current) {
        setForm(base)
        setFotosNovas(fotos)
        setRemovidas(rem)
        setRecuperado(rec)
        situacaoCarregada.current = rec
      }
      if (vivo) setCarregado(true)
    })()
    return () => { vivo = false }
  }, [chaveRascunho, id])

  // situação do item no inventário em andamento (só ao abrir uma ficha existente)
  const situacaoCarregada = useRef(false)
  const situacaoTocada = useRef(false)
  useEffect(() => {
    situacaoCarregada.current = false
    situacaoTocada.current = false
  }, [id, invAtivo?.id])
  useEffect(() => {
    if (!id || !invAtivo || !carregado || situacaoCarregada.current) return
    situacaoCarregada.current = true
    void db.conferencias.get([invAtivo.id, id]).then((c) => {
      if (!situacaoTocada.current) setForm((f) => ({ ...f, situacao: c?.situacao ?? 'pendente' }))
    })
  }, [id, invAtivo, carregado])

  // ---- rascunho automático ----
  useEffect(() => {
    if (!carregado || !sujo.current) return
    const t = setTimeout(() => {
      void db.rascunhos.put({ chave: chaveRascunho, dados: { form, removidas }, fotos: fotosNovas, atualizado_em: agora() })
    }, 300)
    return () => clearTimeout(t)
  }, [form, fotosNovas, removidas, carregado, chaveRascunho])

  function mudar<K extends keyof Form>(k: K, v: Form[K]) {
    sujo.current = true
    if (k === 'situacao') situacaoTocada.current = true
    setForm((f) => ({ ...f, [k]: v }))
    if (erros[k]) setErros((e) => ({ ...e, [k]: undefined }))
  }

  const outrosSelecionado = ehOutros(categorias.find((c) => c.id === form.categoria_id)?.nome)
  const setorOutrosSelecionado = ehOutros(setores.find((s) => s.id === form.setor_id)?.nome)
  const qtd = Math.trunc(Number(form.quantidade)) || 0
  const total = valorTotal(qtd, form.valor_mercado)
  const anosConferido = useMemo(
    () => conferencias.filter((c) => c.situacao === 'conferido')
      .map((c) => inventarios.find((i) => i.id === c.inventario_id)?.ano).filter(Boolean).sort() as number[],
    [conferencias, inventarios],
  )
  const qtdFotos = fotosSalvas.filter((f) => !removidas.includes(f.id)).length + fotosNovas.length

  async function adicionarFotos(lista: FileList | null) {
    if (!lista?.length) return
    const arquivos = Array.from(lista)
    setProcessando((n) => n + arquivos.length)
    for (const arq of arquivos) {
      try {
        const blob = await reduzirImagem(arq, 1600)
        const miniatura = await reduzirImagem(blob, 320, 0.75)
        sujo.current = true
        setFotosNovas((f) => [...f, { id: novoId(), blob, miniatura }])
      } catch {
        setMensagem('Não foi possível ler uma das fotos.')
      } finally {
        setProcessando((n) => n - 1)
      }
    }
  }

  function validar() {
    const e: typeof erros = {}
    if (outrosSelecionado && !form.categoria_outro.trim()) e.categoria_outro = 'Escreva qual é a categoria.'
    if (setorOutrosSelecionado && !form.setor_outro.trim()) e.setor_outro = 'Escreva qual é o setor.'
    if (!Number.isInteger(Number(form.quantidade)) || Number(form.quantidade) < 1) e.quantidade = 'Informe uma quantidade de 1 ou mais.'
    if (!form.descricao.trim()) e.descricao = 'Escreva a descrição do item.'
    if (form.ano_compra && (!/^\d{4}$/.test(form.ano_compra) || +form.ano_compra < 1900 || +form.ano_compra > ANO_MAX))
      e.ano_compra = `Use 4 dígitos, entre 1900 e ${ANO_MAX}.`
    setErros(e)
    const primeiro = Object.keys(e)[0]
    if (primeiro) document.getElementById(`campo-${primeiro}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return !primeiro
  }

  async function salvar(outro: boolean) {
    if (leitura || !validar() || salvando) return
    setSalvando(true)
    try {
      // conferente: descrição e valores continuam como estão salvos
      const fixos = travado && item ? { descricao: item.descricao, valor_contabil: item.valor_contabil, valor_mercado: item.valor_mercado } : null
      await salvarItem({
        id,
        dados: {
          quantidade: qtd, descricao: fixos?.descricao ?? form.descricao, ano_compra: form.ano_compra ? Number(form.ano_compra) : null,
          categoria_id: form.categoria_id || null,
          categoria_outro: outrosSelecionado ? form.categoria_outro.trim() || null : null,
          setor_id: form.setor_id || null,
          setor_outro: setorOutrosSelecionado ? form.setor_outro.trim() || null : null,
          valor_contabil: fixos ? fixos.valor_contabil : form.valor_contabil, valor_mercado: fixos ? fixos.valor_mercado : form.valor_mercado,
          observacoes: form.observacoes,
        },
        fotosNovas, fotosRemovidas: removidas, inventarioId: invAtivo?.id, situacao: form.situacao, relatorioId: relAtivo?.id ?? localStorage.getItem('relatorioAtivo') ?? undefined,
      })
      await db.rascunhos.delete(chaveRascunho)
      sujo.current = false
      if (outro) {
        setForm({ ...formVazio(form.setor_id), setor_outro: setorOutrosSelecionado ? form.setor_outro : '' })
        setFotosNovas([])
        setRemovidas([])
        setRecuperado(false)
        setMensagem(`Item salvo${qtdFotos ? '' : ' (sem foto)'}. Pode cadastrar o próximo.`)
        window.scrollTo({ top: 0 })
        setTimeout(() => descricaoRef.current?.focus(), 50)
        if (editando) nav('/item/novo', { replace: true })
      } else {
        if (editando) nav(-1)
        else nav('/itens', { replace: true })
      }
    } finally {
      setSalvando(false)
    }
  }

  async function descartarRascunho() {
    await db.rascunhos.delete(chaveRascunho)
    sujo.current = false
    setRecuperado(false)
    setFotosNovas([])
    setRemovidas([])
    if (!id) setForm(formVazio())
    else nav(0)
  }

  useEffect(() => {
    if (!mensagem) return
    const t = setTimeout(() => setMensagem(null), 4000)
    return () => clearTimeout(t)
  }, [mensagem])

  if (editando && carregado && !item) {
    return (
      <div>
        <Titulo voltar>Item</Titulo>
        <Aviso tipo="alerta">Este item não foi encontrado. Ele pode ter sido excluído.</Aviso>
      </div>
    )
  }
  if (item?.excluido_em) {
    return (<div><Titulo voltar>Item excluído</Titulo><Aviso tipo="alerta">Este item foi excluído.</Aviso></div>)
  }

  const opcoesSetor = setores.filter((o) => o.ativo || o.id === form.setor_id)
  const opcoesCat = categorias.filter((o) => o.ativo || o.id === form.categoria_id)
  const erroCampo = (k: keyof Form) => erros[k] && <p className="mt-1 text-base font-medium text-red-700">{erros[k]}</p>

  return (
    <div className="pb-4">
      <Titulo voltar>{editando ? 'Ficha do item' : 'Novo item'}</Titulo>
      <p className="-mt-3 mb-4 text-base text-slate-600">
        Relatório: <b>{(editando ? relatorios.find((r) => r.id === item?.relatorio_id)?.nome : null) ?? relAtivo?.nome ?? '—'}</b>
      </p>

      {mensagem && (
        <div role="status" className="sticky top-16 z-10 mb-3 rounded-xl bg-emerald-600 p-3 text-base font-semibold text-white shadow-lg">
          ✓ {mensagem}
        </div>
      )}
      {leitura && (
        <div className="mb-4"><Aviso tipo="info">Você tem acesso de <b>auditor</b>: pode ver a ficha, mas não alterar.</Aviso></div>
      )}
      {recuperado && !leitura && (
        <div className="mb-4">
          <Aviso tipo="info">
            Recuperamos o rascunho que não foi salvo.{' '}
            <button className="font-semibold underline" onClick={descartarRascunho}>Descartar rascunho</button>
          </Aviso>
        </div>
      )}

      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void salvar(false) }} noValidate>
        <fieldset disabled={leitura} className="contents">
        {/* Quantidade */}
        <div id="campo-quantidade">
          <label className="rotulo" htmlFor="quantidade">Quantidade *</label>
          <div className="flex items-stretch gap-3">
            <button type="button" aria-label="Diminuir" className="btn-secundario w-16 px-0 text-3xl"
              onClick={() => mudar('quantidade', String(Math.max(1, qtd - 1)))}>−</button>
            <input id="quantidade" className="campo flex-1 text-center text-2xl font-bold" inputMode="numeric"
              value={form.quantidade} onChange={(e) => mudar('quantidade', e.target.value.replace(/\D/g, '').slice(0, 6))}
              onBlur={() => { if (!form.quantidade || qtd < 1) mudar('quantidade', '1') }} />
            <button type="button" aria-label="Aumentar" className="btn-secundario w-16 px-0 text-3xl"
              onClick={() => mudar('quantidade', String(qtd + 1))}>+</button>
          </div>
          {erroCampo('quantidade')}
        </div>

        {/* Descrição */}
        <div id="campo-descricao">
          <label className="rotulo" htmlFor="descricao">Descrição *</label>
          <input id="descricao" ref={descricaoRef} className="campo" placeholder="Ex.: Bancada de ferramentas elétricas"
            value={form.descricao} onChange={(e) => mudar('descricao', e.target.value)} autoCapitalize="sentences" enterKeyHint="next"
            disabled={travado} />
          {travado && !leitura && <p className="mt-1 text-sm text-slate-600">🔒 Só o administrador altera a descrição e os valores de um item já salvo.</p>}
          {erroCampo('descricao')}
        </div>

        {/* Ano */}
        <div id="campo-ano_compra">
          <label className="rotulo" htmlFor="ano">Ano da compra <span className="font-normal text-slate-500">(opcional)</span></label>
          <input id="ano" className="campo" inputMode="numeric" placeholder="Ex.: 2019" maxLength={4}
            value={form.ano_compra} onChange={(e) => mudar('ano_compra', e.target.value.replace(/\D/g, '').slice(0, 4))} />
          {erroCampo('ano_compra')}
        </div>

        {/* Categoria / Setor */}
        <div>
          <label className="rotulo" htmlFor="categoria">Categoria</label>
          <select id="categoria" className="campo" value={form.categoria_id} onChange={(e) => mudar('categoria_id', e.target.value)}>
            <option value="">Escolha…</option>
            {opcoesCat.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </div>
        {outrosSelecionado && (
          <div id="campo-categoria_outro">
            <label className="rotulo" htmlFor="categoria_outro">Qual categoria? *</label>
            <input id="categoria_outro" className="campo" placeholder="Ex.: Ferramentas, Decoração, Iluminação"
              autoCapitalize="sentences" value={form.categoria_outro} onChange={(e) => mudar('categoria_outro', e.target.value)} />
            {erroCampo('categoria_outro')}
          </div>
        )}
        <div>
          <label className="rotulo" htmlFor="setor">Setor</label>
          <select id="setor" className="campo" value={form.setor_id} onChange={(e) => mudar('setor_id', e.target.value)}>
            <option value="">Escolha…</option>
            {opcoesSetor.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
          {setorOutrosSelecionado && (
            <div id="campo-setor_outro" className="mt-3">
              <label className="rotulo" htmlFor="setor_outro">Qual setor? *</label>
              <input id="setor_outro" className="campo" placeholder="Ex.: Garagem, Pátio, Cozinha"
                autoCapitalize="sentences" value={form.setor_outro} onChange={(e) => mudar('setor_outro', e.target.value)} />
              {erroCampo('setor_outro')}
            </div>
          )}
          {podeEditarTudo && <Link to="/mais#listas" className="mt-1 inline-block text-sm font-medium text-marca underline">Editar listas de categorias e setores</Link>}
        </div>

        {/* Valores */}
        <div>
          <label className="rotulo" htmlFor="vc">Valor contábil (unitário) <span className="font-normal text-slate-500">(opcional)</span></label>
          <CampoReais id="vc" valor={form.valor_contabil} aoMudar={(v) => mudar('valor_contabil', v)} desativado={travado} />
        </div>
        <div>
          <label className="rotulo" htmlFor="vm">Valor de mercado / estimado (unitário) <span className="font-normal text-slate-500">(opcional)</span></label>
          <CampoReais id="vm" valor={form.valor_mercado} aoMudar={(v) => mudar('valor_mercado', v)} desativado={travado} />
        </div>
        <div>
          <span className="rotulo">Valor total</span>
          <div className="flex h-14 items-center justify-between rounded-xl bg-marca-clara px-4" data-testid="valor-total">
            <span className={`text-xl font-bold ${total === null ? 'text-slate-500' : 'text-marca'}`}>{formatarReais(total)}</span>
            <span className="text-sm text-slate-600">{qtd} × valor de mercado</span>
          </div>
        </div>

        {/* Observações */}
        <div>
          <label className="rotulo" htmlFor="obs">Observações <span className="font-normal text-slate-500">(opcional)</span></label>
          <textarea id="obs" rows={3} className="campo h-auto py-3" placeholder="Ex.: Equipamento sem funcionar"
            value={form.observacoes} onChange={(e) => mudar('observacoes', e.target.value)} />
        </div>
        </fieldset>

        {/* Fotos */}
        <div>
          <span className="rotulo">Fotos {qtdFotos === 0 && <Selo cor="amarelo">sem foto</Selo>}</span>
          {!leitura && <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-primario" onClick={() => cameraRef.current?.click()}><IconeCamera />Tirar foto</button>
            <button type="button" className="btn-secundario" onClick={() => galeriaRef.current?.click()}><IconeGaleria />Galeria</button>
          </div>}
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" data-testid="input-camera"
            onChange={(e) => { void adicionarFotos(e.target.files); e.target.value = '' }} />
          <input ref={galeriaRef} type="file" accept="image/*" multiple className="hidden" data-testid="input-galeria"
            onChange={(e) => { void adicionarFotos(e.target.files); e.target.value = '' }} />
          {processando > 0 && <p className="mt-2 text-base text-slate-600">Preparando foto…</p>}
          {qtdFotos > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {fotosSalvas.filter((f) => !removidas.includes(f.id)).map((f) => (
                <div key={f.id} className="relative">
                  <button type="button" className="block w-full" onClick={() => setFotoAberta(f)} aria-label="Ver foto">
                    <FotoMini foto={f} classe="aspect-square w-full" />
                  </button>
                  {!leitura && <BotaoRemover aoClicar={() => { sujo.current = true; setRemovidas((r) => [...r, f.id]) }} />}
                </div>
              ))}
              {fotosNovas.map((f) => (
                <div key={f.id} className="relative">
                  <FotoMini foto={{ id: f.id, miniatura: f.miniatura, blob: f.blob } as Foto} classe="aspect-square w-full" />
                  <BotaoRemover aoClicar={() => { sujo.current = true; setFotosNovas((l) => l.filter((x) => x.id !== f.id)) }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Situação no inventário */}
        {invAtivo && (
          <fieldset disabled={leitura}>
            <span className="rotulo">Situação no inventário {invAtivo.ano}</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {SITUACOES.map((s) => {
                const ativo = form.situacao === s.valor
                const cor = s.valor === 'conferido' ? 'bg-emerald-600 border-emerald-600' : s.valor === 'nao_encontrado' ? 'bg-red-600 border-red-600' : 'bg-amber-500 border-amber-500'
                return (
                  <button key={s.valor} type="button" role="radio" aria-checked={ativo} onClick={() => mudar('situacao', s.valor)}
                    className={`h-14 rounded-xl border-2 px-1 text-base font-semibold leading-tight ${ativo ? `${cor} text-white` : 'border-slate-300 bg-white text-slate-700'}`}>
                    {s.rotulo}
                  </button>
                )
              })}
            </div>
            {editando && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-base text-slate-700">
                Conferido em:{' '}
                {anosConferido.length ? anosConferido.map((a) => <Selo key={a} cor="verde">✓ {a}</Selo>) : <span className="text-slate-500">nenhum ano ainda</span>}
              </p>
            )}
          </fieldset>
        )}

        {item?.origem && <p className="text-base text-slate-600">Origem: <b>{item.origem}</b></p>}

        {/* Ações */}
        {leitura ? (
          <button type="button" className="btn-secundario w-full" onClick={() => nav(-1)}>Voltar</button>
        ) : <div className="space-y-3 pt-2">
          <button type="submit" className="btn-primario w-full" disabled={salvando || processando > 0}>
            {editando ? 'Salvar alterações' : 'Salvar'}
          </button>
          {!editando && (
            <button type="button" className="btn-secundario w-full" disabled={salvando || processando > 0} onClick={() => void salvar(true)}>
              Salvar e cadastrar outro
            </button>
          )}
          {editando && podeEditarTudo && (
            <button type="button" className="btn-perigo w-full" onClick={() => setConfirmaExcluir(true)}>Excluir item</button>
          )}
        </div>}
      </form>

      <Confirmar aberto={confirmaExcluir} titulo="Excluir este item?" perigo confirmar="Excluir"
        texto={<>O item <b>{form.descricao}</b> será removido da lista e dos relatórios.</>}
        aoCancelar={() => setConfirmaExcluir(false)}
        aoConfirmar={async () => {
          await excluirItem(id!)
          await db.rascunhos.delete(chaveRascunho)
          nav('/itens', { replace: true })
        }} />

      {fotoAberta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3" onClick={() => setFotoAberta(null)}>
          <button className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-white/20 text-white" aria-label="Fechar"><IconeX /></button>
          <FotoGrande foto={fotoAberta} />
        </div>
      )}
    </div>
  )
}

function BotaoRemover({ aoClicar }: { aoClicar: () => void }) {
  return (
    <button type="button" onClick={aoClicar} aria-label="Remover foto"
      className="absolute -right-1.5 -top-1.5 grid size-9 place-items-center rounded-full bg-red-600 text-white shadow ring-2 ring-white">
      <IconeX width={18} height={18} />
    </button>
  )
}
