import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Check, Copy, Keyboard as Keys, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, Settings2, SquareArrowOutUpRight, WifiOff } from 'lucide-react'
import { askCalc } from './client'
import { closeGroups, insert, literal, restore } from './editor'
import Natural from './Natural'
import type { Options, Result } from './types'
import Side, { type Entry, type Page } from './Side'
import Keyboard from './Keyboard'
import Panels from './Panels'
import { Logo } from './Brand'

const defaults: Options = { mode: 'auto', digits: 12, angle: 'DEG', ans: '0', memory: '0' }
type Model = { options: Options; entries: Entry[]; saved: Entry[] }
function load(): Model {
  try {
    const state = JSON.parse(localStorage.getItem('calcpass.1') ?? 'null')
    if (state?.options?.angle && Array.isArray(state.entries) && Array.isArray(state.saved)) return state
  } catch { /* Storage is optional in file:// and private browsing. */ }
  return { options: defaults, entries: [], saved: [] }
}

function App() {
  const [model, setModel] = useState<Model>(load)
  const { options, entries, saved } = model
  const [page, setPage] = useState<Page>()
  const [expr, setExpr] = useState('')
  const [final, setFinal] = useState<Entry>()
  const [editing, setEditing] = useState(false)
  const [preview, setPreview] = useState<Result>()
  const [fraction, setFraction] = useState(false)
  const [error, setError] = useState('')
  const [shift, setShift] = useState(false)
  const [mini, setMini] = useState(location.hash === '#mini')
  const [full, setFull] = useState(false)
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [undo, setUndo] = useState<string[]>([])
  const [redo, setRedo] = useState<string[]>([])
  const field = useRef<HTMLInputElement>(null)
  const generation = useRef(0)
  const timer = useRef<number>(0)
  const storageWarning = useRef(false)
  const synced = useRef<Model | null>(null)
  const cursorGoal = useRef<{ cursor: number; focus: boolean } | null>(null)
  const current = final?.result ?? preview
  const output = fraction && current?.fraction ? current.fraction : current?.display ?? (expr ? '' : '0')

  function toast(text: string) {
    setNotice(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { setNotice(''); setCopied(false) }, 2100)
  }
  useEffect(() => {
    if (synced.current === model) return
    try { localStorage.setItem('calcpass.1', JSON.stringify(model)) }
    catch {
      if (!storageWarning.current) toast('Geçmiş bu oturum boyunca saklanacak.')
      storageWarning.current = true
    }
  }, [model])
  useEffect(() => {
    const receive = (event: StorageEvent) => {
      if (event.key !== 'calcpass.1') return
      const latest = load()
      synced.current = latest
      setModel(latest)
    }
    window.addEventListener('storage', receive)
    return () => window.removeEventListener('storage', receive)
  }, [])
  useEffect(() => {
    const changed = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])

  // Draft results never update Ans or history. Skip volatile functions while typing.
  useEffect(() => {
    if (final || !expr.trim() || /rand/i.test(expr)) return
    let active = true
    const task = window.setTimeout(() => {
      askCalc(closeGroups(expr), options).then(r => { if (active) setPreview(r) })
        .catch(() => { if (active) setPreview(undefined) })
    }, 140)
    return () => { active = false; clearTimeout(task) }
  }, [expr, options, final])

  function change(part: Partial<Options>) {
    generation.current++
    const next = { ...options, ...part }
    setModel(m => ({ ...m, options: { ...m.options, ...part } }))
    setError('')
    if (final && (part.mode || part.digits !== undefined || part.angle)) {
      // Reformat the committed value without replaying Ans, M or random expressions.
      if (part.angle && part.angle !== options.angle && /(?:sin|cos|tan|cot|sec|csc|arg|polar)/i.test(final.expr)) {
        setExpr(restore(final)); setFinal(undefined); setPreview(undefined)
      } else {
        const stamp = generation.current
        askCalc('Ans', { ...next, ans: final.result.raw }).then(result => {
          if (stamp === generation.current) setFinal({ ...final, result: { ...result, formula: final.result.formula } })
        }).catch(e => toast(e.message))
      }
    }
  }
  function position(cursor: number, focus: boolean) {
    if (!field.current) return
    if (focus && !matchMedia('(pointer: coarse)').matches) field.current.focus({ preventScroll: true })
    field.current.setSelectionRange(cursor, cursor)
    if (cursor === field.current.value.length) field.current.scrollLeft = field.current.scrollWidth
  }
  function focusAt(cursor: number, focus = true) {
    position(cursor, focus)
    cursorGoal.current = { cursor, focus }
  }
  useLayoutEffect(() => {
    if (!cursorGoal.current) return
    position(cursorGoal.current.cursor, cursorGoal.current.focus)
    cursorGoal.current = null
  })
  function edit(text: string, cursor = text.length, record = true, manual = false) {
    if (text.length > 512) return toast('En fazla 512 karakter girebilirsiniz.')
    generation.current++
    if (record && text !== expr) { setUndo(u => [...u.slice(-49), expr]); setRedo([]) }
    setHistoryIndex(-1)
    setExpr(text); setFinal(undefined); setPreview(undefined); setError(''); setFraction(false)
    if (!manual) focusAt(cursor)
    else cursorGoal.current = null
  }
  function type(token: string) {
    const f = field.current
    const finished = !!final && !editing && f?.selectionStart === f?.selectionEnd
    const update = insert(expr, f?.selectionStart ?? expr.length, f?.selectionEnd ?? expr.length, token, finished && token !== '⌫')
    edit(update.text, update.cursor)
  }
  async function commit() {
    if (!expr.trim()) return
    const text = closeGroups(expr)
    const stamp = ++generation.current
    try {
      const result = await askCalc(text, options)
      if (stamp !== generation.current) return
      const entry: Entry = { id: Date.now(), expr: text, result, angle: options.angle, ans: options.ans, memory: options.memory, variables: options.variables }
      setFinal(entry); setEditing(false); setExpr(text); setError(''); setShift(false); setHistoryIndex(-1)
      const history = { ...entry, result: { ...result, formula: undefined } }
      setModel(m => ({ ...m, options: { ...m.options, ans: result.raw }, entries: [history, ...m.entries].slice(0,100) }))
      focusAt(text.length, false)
    } catch (e) {
      if (stamp === generation.current) {
        setError((e as Error).message); setFinal(undefined); setPreview(undefined)
      }
    }
  }

  async function memory(sign: string) {
    try {
      const value = final?.result ?? await askCalc(closeGroups(expr || '0'), options)
      const result = await askCalc('M' + sign + 'Ans', { ...options, ans: value.raw })
      change({ memory: result.raw })
      toast('Bellek  ' + result.display)
    } catch (e) { toast((e as Error).message) }
  }
  function press(code: string) {
    const pos = field.current?.selectionStart ?? expr.length
    setShift(false)
    switch (code) {
      case 'shift': setShift(!shift); break
      case 'catalog': setPage('catalog'); break
      case 'STO': setPage('variables'); break
      case 'AC': edit(''); break
      case '=': void commit(); break
      case 'MC': change({ memory: '0' }); toast('Bellek temizlendi'); break
      case 'MR': type('M'); break
      case 'M+': case 'M−': void memory(code.slice(1)); break
      case 'prev': case 'next':
        setEditing(true); focusAt(Math.max(0, pos + (code === 'prev' ? -1 : 1))); break
      case 'undo':
        if (undo.length) { setRedo(v => [...v, expr]); edit(undo.at(-1)!, undefined, false); setUndo(undo.slice(0, -1)) }
        break
      case 'redo':
        if (redo.length) { setUndo(v => [...v, expr]); edit(redo.at(-1)!, undefined, false); setRedo(redo.slice(0, -1)) }
        break
      default: type(code)
    }
  }
  function useEntry(item: Entry, resultOnly: boolean) {
    if (resultOnly) type(literal(item.result.raw))
    else {
      change({ angle: item.angle }); edit(restore(item))
    }
    if (matchMedia('(max-width: 850px)').matches) field.current?.scrollIntoView({ block: 'center' })
  }
  function pin(item: Entry) {
    const remove = saved.some(v => v.id === item.id)
    setModel(m => ({ ...m, saved: remove ? saved.filter(v => v.id !== item.id) : [item, ...saved] }))
    toast(remove ? 'Kayıt kaldırıldı' : 'İşlem kaydedildi')
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (page || e.defaultPrevented || e.isComposing || e.altKey) return
      if (e.ctrlKey || e.metaKey) {
        if (['z','y'].includes(e.key.toLowerCase())) {
          e.preventDefault()
          press(e.key === 'y' || e.shiftKey ? 'redo' : 'undo')
        }
        return
      }
      const target = e.target as HTMLElement
      if (target.matches('button') && (e.key === 'Enter' || e.key === ' ')) return
      const key = e.key
      if (key === 'Enter' || key === '=') press('=')
      else if (key === 'Escape') press('AC')
      else if (key === '?') setPage('shortcuts')
      else if (key === 'ArrowUp' || key === 'ArrowDown') {
        const index = Math.min(entries.length - 1, Math.max(-1, historyIndex + (key === 'ArrowUp' ? 1 : -1)))
        if (index >= 0) useEntry(entries[index], false)
        else if (historyIndex !== -1) edit('')
        setHistoryIndex(index)
      } else if (key === 'Backspace' && target !== field.current) press('⌫')
      else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        if (target === field.current) { setEditing(true); return }
        press(key === 'ArrowLeft' ? 'prev' : 'next')
      } else if (key.length === 1 && /^[0-9a-zA-Z().,;+*/^!%π√×÷−\-]$/.test(key) && (target !== field.current || (final && !editing))) {
        type(({ '*': '×', '/': '÷', '-': '−' } as Record<string,string>)[key] ?? key)
      } else return
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  async function copy() {
    if (!output) return
    try { await navigator.clipboard.writeText(output) }
    catch {
      const temp = document.createElement('textarea')
      temp.value = output; document.body.append(temp); temp.select()
      const ok = document.execCommand('copy')
      temp.remove()
      if (!ok) return toast('Kopyalamak için sonucu seçin.')
    }
    setCopied(true); toast('Sonuç kopyalandı')
  }
  function popOut() {
    const win = window.open(location.href.split('#')[0] + '#mini', 'calcpass-mini', 'popup,width=400,height=676,resizable=yes')
    if (!win) { setMini(true); toast('Pencere engellendi. Mini görünüm açıldı.') }
    else win.focus()
  }
  const extended = /(?:integral|diff|sum|prod|nCr|nPr|nthRoot|log|randint)\(/i.test(expr)
  return <div className={'shell' + (mini ? ' mini' : '')}>
    <header className="mast">
      <Logo/>
      <div className="actions">
        <button className="mini-toggle" title={mini ? 'Tam görünüm' : 'Araç panelini gizle'} onClick={() => setMini(!mini)}>
          {mini ? <PanelRightOpen/> : <PanelRightClose/>}<span>{mini ? 'Tam görünüm' : 'Mini mod'}</span>
        </button>
        <button className="icon popup-action" title="Ayrı küçük pencerede aç" aria-label="Ayrı küçük pencerede aç" onClick={popOut}><SquareArrowOutUpRight/></button>
        <i/>
        <button className="icon keys-action" title="Klavye ve kullanım" aria-label="Klavye ve kullanım" onClick={() => setPage('shortcuts')}><Keys/></button>
        <button className="icon" title="Ayarlar" aria-label="Ayarlar" onClick={() => setPage('settings')}><Settings2/></button>
        {document.fullscreenEnabled && <button className="icon full-action" title="Tam ekran" aria-label="Tam ekran" onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('Tam ekran kullanılamıyor'))}>{full ? <Minimize2/> : <Maximize2/>}</button>}
      </div>
    </header>
    <main>
      <section className="calculator" aria-label="Bilimsel hesap makinesi">
        <div className="lcd">
          <div className="indicators">
            <div className="angles">{(['DEG','RAD','GRAD'] as const).map((angle, i) =>
              <button key={angle} title={['Derece','Radyan','Grad'][i]} aria-pressed={angle === options.angle} onClick={() => change({ angle })}>{angle}</button>)}</div>
            {options.memory !== '0' && <button className="mem" title={'Bellek ' + options.memory} onClick={() => type('M')}>M</button>}
            {options.mode !== 'auto' && <small>{options.mode.toUpperCase()} {options.digits}</small>}
            <button className="sd" aria-label="Kesir ve ondalık" title="Kesir ve ondalık" aria-pressed={fraction}
              onClick={() => current?.fraction ? setFraction(!fraction) : toast('Bu sonuç için basit kesir yok.')}>S<ArrowLeftRight size={15}/>D</button>
            <button className="copy" title="Sonucu kopyala" aria-label="Sonucu kopyala" onClick={copy}>{copied ? <Check/> : <Copy/>}</button>
          </div>
          {!editing && final?.result.formula && <Natural formula={final.result.formula} output={output} />}
          <input id="formula" className="expression" ref={field} aria-label="İşlem" autoComplete="off" spellCheck={false} maxLength={512}
            autoCapitalize="off" value={expr} onClick={() => { if (final) setEditing(true) }}
            onChange={e => edit(e.target.value, e.target.selectionStart ?? 0, true, true)} />
          <div className="answer">
            {extended && !final && <div className="params">{['x',';',')'].map(t => <button key={t} onMouseDown={e => e.preventDefault()} onClick={() => type(t)}>{t}</button>)}</div>}
            {error ? <div className="error" role="alert">{error}</div> :
              <output aria-live={final ? 'polite' : 'off'} className={output.length > 23 ? 'long' : output.length > 12 ? 'medium' : ''}>
                {fraction && current?.fraction ? <span className="stack">{output.split('/').map((v,i) => <span key={i}>{v}</span>)}</span> : output}
              </output>}
          </div>
        </div>
        <Keyboard shift={shift} press={press} canUndo={!!undo.length} canRedo={!!redo.length}/>
      </section>
      {!mini && <Side open={setPage} entries={entries} saved={saved} useEntry={useEntry} pin={pin}
        clear={() => setModel(m => ({ ...m, entries: [] }))} compact={mini}/>}
    </main>
    {!mini && <footer><span><WifiOff size={14}/>Çevrimdışı çalışır</span><i/><button onClick={() => setPage('licenses')}>CalcPass v1.0 · Açık kaynak</button></footer>}
    {page && <Panels key={page} page={page} open={setPage} close={() => setPage(undefined)} options={options} change={change} expr={expr} raw={current?.raw}
      useExample={text => { setPage(undefined); edit(text) }} useValue={text => { setPage(undefined); type(/^[ABCDFXYZπe]$/.test(text) ? text : literal(text)) }} />}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}
export default App
