import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronRight, X, Search } from 'lucide-react'
import type { Page } from './Side'
import { constants, groups } from './catalog'
import { Mascot } from './Brand'
import type { Options, Mode, LabView, ToolId } from './types'
import Lab from './Lab'
import Tools from './Tools'
import notices from './notices.txt?raw'

type Props = {
  page: Page
  close: () => void
  open: (p: Page) => void
  options: Options
  change: (o: Partial<Options>) => void
  useValue: (s: string) => void
  useExample: (s: string) => void
  expr: string
  raw?: string
}
const titles = { settings: 'Ayarlar', shortcuts: 'Klavye ve kullanım', licenses: 'Lisanslar ve bildirimler', variables: 'Değişkenler',
  constants: 'Bilimsel sabitler', catalog: 'Fonksiyonlar' }
const modes = { auto: 'Otomatik', fix: 'Sabit (FIX)', sci: 'Bilimsel (SCI)', eng: 'Mühendislik (ENG)' }
const bindings = [
  ['Enter veya =', 'Hesapla, tekrar basınca güncel Ans ile yinele'], ['Esc', 'Ekranı temizle veya pencereyi kapat'],
  ['↑ / ↓', 'Geçmişte gezin'], ['← / →', 'İşlem içinde ilerle'], ['Ctrl Z / Ctrl Y', 'Geri al veya yinele'],
  ['* / ^', 'Çarpma, bölme ve üs alma'], [', veya .', 'Ondalık işareti'], [';', 'Fonksiyon parametrelerini ayır'],
  ['Ans / M', 'Son sonuç veya bağımsız bellek'], ['?', 'Klavye kısayolları'],
]
function Library({ onSelect }: { onSelect: (s: string) => void }) {
  const [filter, setFilter] = useState('')
  return <div className="library">
    <label className="search"><Search size={18}/><input placeholder="İşlev veya formül ara" aria-label="Fonksiyon ara" value={filter} onChange={e => setFilter(e.target.value)}/></label>
    <p>Örneği seçip sayıları değiştirin. Parametreleri noktalı virgülle ayırın.</p>
    {Object.entries(groups).map(([title, entries]) => {
      const matches = entries.filter(row => [title, ...row].join(' ').toLocaleLowerCase('tr').includes(filter.toLocaleLowerCase('tr')))
      return !matches.length ? null : <section key={title}><h3>{title}</h3><div className="formulas">
        {matches.map(([name, value]) => <button key={name} onClick={() => onSelect(value)}>
          <small>{name}</small><span>{value}</span><ArrowUpRight size={16}/></button>)}
      </div></section>
    })}
    <p className="no-match">Eşleşen işlev bulunamadı.</p>
  </div>
}

export default function Panels({ page, close, open, options, change, useValue, useExample, expr, raw }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  const lab = ['graph', 'solve', 'iteration'].includes(page)
  const title = titles[page as keyof typeof titles] ?? (lab ? 'Matematik laboratuvarı' : 'Mühendislik araçları')
  const panelProps = { angle: options.angle, onUse: useExample, onAngle: (angle: Options['angle']) => change({ angle }) }
  return <dialog ref={dialog} className={'dialog ' + page} aria-labelledby="panel-title"
    onCancel={close} onClick={e => { if (e.target === dialog.current) close() }}>
    <div className="dialog-body">
      <header><h2 id="panel-title">{title}</h2><button className="icon" aria-label="Kapat" onClick={close}><X size={21}/></button></header>
      {page === 'catalog' ? <Library onSelect={useExample}/> :
       page === 'variables' ? <section className="registers">
        <p>Kaydedilecek değer <strong>{(raw || options.ans).replaceAll('.', ',')}</strong></p>
        <p>Bir değişkene değer kaydedin. Adına dokunarak işleminize ekleyin.</p>
        {'ABCDFXYZ'.split('').map(name => {
          const value = options.variables?.[name]
          return <div key={name}>
            <button disabled={!value} onClick={() => useValue(name)} aria-label={name + ' ekle'}>
              <b>{name}</b><span>{value?.replaceAll('.', ',') ?? 'Boş'}</span></button>
            <button onClick={() => change({ variables: { ...options.variables, [name]: raw || options.ans } })}
              aria-label={name + ' kaydet'}>Kaydet</button>
            <button disabled={!value} aria-label={name + ' sil'} onClick={() => {
              const copy = { ...options.variables }; delete copy[name]; change({ variables: copy })
            }}><X size={16}/></button>
          </div>
        })}
       </section> :
       page === 'constants' ? <div className="constants-list">
        <label className="search"><Search size={18}/><input placeholder="Ad veya sembol ara" aria-label="Sabit ara" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <p>Sayısal değeri eklemek için sabite dokunun. Fiziksel sabitler NIST CODATA 2022 verilerine göre yuvarlanmıştır.</p>
        {constants.filter(row => row.join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))).map(([symbol, name, value, unit]) => <button key={name} onClick={() => useValue(value)}>
          <b>{symbol}</b><span>{name}<small>{value} {unit}</small></span><ChevronRight size={17}/></button>)}
        <p className="no-match">Eşleşen sabit bulunamadı.</p>
      </div> :
       page === 'licenses' ? <pre>{notices}</pre> :
       page === 'settings' ? <section className="preferences">
        <label>Sayı biçimi<select value={options.mode} onChange={e => {
          const mode = e.target.value as Mode
          change({ mode, digits: mode === 'fix' ? 2 : mode === 'auto' ? 12 : 6 })
        }}>{Object.entries(modes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>{options.mode === 'fix' ? 'Ondalık basamak' : 'Anlamlı basamak'}
          <select value={options.digits} onChange={e => change({ digits: Number(e.target.value) })}>
            {Array.from({ length: 16 }, (_, i) => i).filter(i => options.mode === 'fix' || i > 0).map(i => <option key={i}>{i}</option>)}
          </select>
        </label>
        <p>Gösterim hassasiyeti değişir. Ans ve bellek, yuvarlanmamış değeri kullanır.</p>
        <button onClick={() => open('shortcuts')}>Klavye ve kullanım <ChevronRight size={18}/></button>
        <button onClick={() => open('licenses')}>Açık kaynak lisansları <ChevronRight size={18}/></button>
        <div className="about"><Mascot index={3}/><span><b>CalcPass 1.0</b><small>İşlemleriniz bu cihazda kalır.</small></span></div>
      </section> :
       page === 'shortcuts' ? <section className="shortcuts-panel">
        {bindings.map(([key, label]) => <div key={key}><kbd>{key}</kbd><span>{label}</span></div>)}
        <p>2ⁿᵈ ile ters fonksiyonları, f(x) ile işlem örneklerini açın. Kesir tuşu bölme çizgisi ekler. Pay veya payda birden fazla terim içeriyorsa parantez kullanın.</p>
        <button className="sample" onClick={() => useExample('(5/2,5+2,5)/2')}>√5 dersinin ilk işlemini aç <ArrowUpRight size={17}/></button>
      </section> :
       lab ? <Lab initial={page as LabView} {...panelProps} expression={page !== 'iteration' && /\bx\b/i.test(expr) ? expr : undefined}/> :
       <Tools initial={page as ToolId} {...panelProps}/>}
    </div>
  </dialog>
}
