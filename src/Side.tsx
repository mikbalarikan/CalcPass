import { useState } from 'react'
import { ArrowRight, History, LayoutGrid, Bookmark, Trash2, GraduationCap, Activity, Sigma, Ruler, ChartColumn, Grid3X3, MoveUpRight, Binary, Pi, BookmarkCheck, X } from 'lucide-react'
import { branded, Mascot } from './Brand'
import type { Angle, ToolId, LabView, Result } from './types'
import { pretty } from './editor'

export type Entry = { id: number; expr: string; result: Result; angle: Angle; ans: string; memory: string; variables?: Record<string, string> }
export type Page = ToolId | LabView | 'constants' | 'catalog' | 'settings' | 'shortcuts' | 'licenses' | 'variables'
type Props = {
  open: (page: Page) => void
  entries: Entry[]
  saved: Entry[]
  useEntry: (item: Entry, resultOnly: boolean) => void
  pin: (item: Entry) => void
  clear: () => void
  compact: boolean
}
const shortcuts = [
  ['graph','Grafik', Activity, '#afff38'], ['equations','Denklem', Sigma, '#83c6ff'],
  ['units','Birim çevir', Ruler, '#ffae68'], ['stats','İstatistik', ChartColumn, '#c196ff'],
  ['matrix','Matris', Grid3X3, '#80c9ff'], ['vector','Vektör', MoveUpRight, '#afff38'],
  ['base','Sayı tabanı', Binary, '#c196ff'], ['constants','Sabitler', Pi, '#ffae68'],
] as const
export default function Side({ open, entries, saved, useEntry, pin, clear, compact }: Props) {
  const [tab, setTab] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const items = tab === 1 ? entries : saved
  return <aside className={'sidebar' + (compact ? ' compact' : '')}>
    <section className="module">
      <div className="tabs">{(['Araçlar','Geçmiş','Kayıtlı'] as const).map((name, i) => {
        const Icon = [LayoutGrid, History, Bookmark][i]
        return <button key={name} aria-pressed={tab === i} onClick={() => { setTab(i); setConfirm(false) }}><Icon/>{name}</button>
      })}</div>
      {!tab ? <div className="shortcut-grid">
        {shortcuts.map(([action, name, Icon, color]) => <button key={action} onClick={() => open(action)}>
          <Icon color={color} strokeWidth={1.85} size={25}/><span>{name}</span>
        </button>)}
      </div> :
        <div className="timeline">
          {!items.length ? <div className="blank">
            <Mascot index={tab === 1 ? 2 : 1} />
            <strong>{tab === 1 ? 'Henüz işlem yok' : 'Kayıtlı işlem yok'}</strong>
            <p>{tab === 1 ? 'Eşittir tuşuyla tamamladığınız işlemler burada görünür.' : 'Geçmişteki yer imi simgesine dokunarak bir işlemi kaydedin.'}</p>
          </div> : <>
            {tab === 1 && <div className="erase">
              {confirm ? <><span>Geçmiş silinsin mi?</span><button onClick={() => { clear(); setConfirm(false) }}>Sil</button><button aria-label="Vazgeç" onClick={() => setConfirm(false)}><X size={16}/></button></> :
                <button onClick={() => setConfirm(true)}><Trash2 size={14}/> Geçmişi temizle</button>}
            </div>}
            {items.map(item => {
              const pinned = saved.some(v => v.id === item.id)
              return <article key={item.id}>
                <button className="reuse" title="İfadeyi düzenle" onClick={() => useEntry(item, false)}>{pretty(item.expr)}<small>{item.angle}</small></button>
                <button className="reuse-result" title="Sonucu kullan" onClick={() => useEntry(item, true)}>= {item.result.display}</button>
                <button className="pin" title={pinned ? 'Kaydı kaldır' : 'Kaydet'} onClick={() => pin(item)}>
                  {pinned ? <BookmarkCheck color="var(--lime)" size={19}/> : <Bookmark size={19}/>}
                </button>
              </article>
            })}
          </>}
        </div>}
    </section>
    <button className="lesson" onClick={() => open('iteration')}>
      <span className="lesson-label"><GraduationCap size={17}/> {branded ? 'KUMPAS’LA ÖĞREN' : 'SAYISAL YÖNTEMLER'}</span>
      <strong>Adım adım √5</strong>
      <span className="go">Örneği aç <ArrowRight size={17}/></span>
      <span className="target" aria-hidden="true"/><Mascot/>
    </button>
  </aside>
}
