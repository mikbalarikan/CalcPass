import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowUpRight, ChartSpline, ChevronLeft, ChevronRight, ChevronsRight,
  CircleAlert, CircleCheck, Crosshair, Minus, Plus, Repeat2, RotateCcw,
} from 'lucide-react'
import { askLab } from './client'
import type { Graph, LabResult, Point, Sequence } from './labMath'
import type { Angle, LabProps, LabView } from './types'
import './lab.css'

const tabs = [
  ['graph', 'Grafik', ChartSpline],
  ['iteration', 'İterasyon', Repeat2],
  ['solve', 'Kök bul', Crosshair],
] as const
const sqrt5 = '(x+5/x)/2'
const range = { min: '-4', max: '4', step: '1' }
const presets = [
  ['x² − 5', 'x^2-5'], ['sin(x)', 'sin(x)'], ['1 / x', '1/x'],
]
const iterations = [
  ['√5', sqrt5], ['5 / x', '5/x'], ['√2', '(x+2/x)/2'],
]

function decimal(s: string) {
  return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(s.trim())
    ? Number(s.replace(',', '.')) : NaN
}

function fmt(v: number | null, digits = 12) {
  if (v === null) return '—'
  const rounded = Number(v.toPrecision(digits))
  if (rounded === 0) return '0'
  return (Math.abs(rounded) >= 10 ** digits || Math.abs(rounded) < 0.0001
    ? rounded.toExponential(Math.min(digits - 1, 5)).replace(/\.?0+e/, 'e')
    : String(rounded)).replace('.', ',')
}

function ticks(from: number, to: number, target: number) {
  const unit = (to - from) / target
  const exponent = 10 ** Math.floor(Math.log10(unit))
  const factor = [1, 2, 2.5, 5, 10].find(f => f * exponent >= unit) ?? 10
  const step = factor * exponent
  const first = Math.ceil(from / step)
  const result: number[] = []
  for (let i = 0; i < target + 1; i++) {
    const value = (first + i) * step
    if (value > to) break
    if (Number.isFinite(value)) result.push(value)
  }
  return result
}

type Use = { onUse: LabProps['onUse'] }
const W = 520, H = 312, left = 61, right = W - 32, top = 24, bottom = H - 36

function Plot({ graph, zoom, onUse }: Use & { graph: Graph; zoom: (scale: number) => void }) {
  const { min, max, samples, table } = graph
  const [cursor, setCursor] = useState<Point>(samples[Math.floor(samples.length / 2)])
  const clip = useId()
  const idx = (x: number) => Math.round((x - min) / (max - min) * (samples.length - 1))
  const px = (x: number) => left + (x - min) / (max - min) * (right - left)
  const py = (y: number) => top + (graph.top - y) / (graph.top - graph.bottom) * (bottom - top)
  const path: string[] = []
  let linked = false
  for (const { x, y, cut } of samples) {
    if (y === null) {
      linked = false
      continue
    }
    const sy = Math.min(1e5, Math.max(-1e5, py(y)))
    path.push((linked && !cut ? 'L' : 'M') + px(x).toFixed(2) + ' ' + sy.toFixed(2))
    linked = true
  }
  const xTicks = ticks(min, max, 6)
  const yTicks = ticks(graph.bottom, graph.top, 6)
  const hoverX = px(cursor.x)
  const hoverY = cursor.y === null ? null : py(cursor.y)
  const trace = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width * W - left) / (right - left)
    setCursor(samples[Math.round(Math.max(0, Math.min(1, x)) * (samples.length - 1))])
  }
  const move = (event: React.KeyboardEvent) => {
    const i = idx(cursor.x)
    const step = event.shiftKey ? 20 : 1
    const last = samples.length - 1
    const next = ({
      ArrowLeft: i - step, ArrowDown: i - step, ArrowRight: i + step, ArrowUp: i + step,
      Home: 0, End: last,
    } as Record<string, number>)[event.key]
    if (next === undefined) return
    event.preventDefault()
    setCursor(samples[Math.max(0, Math.min(last, next))])
  }
  return <div className="lab-graph">
    <div className="lab-scope">
      <div className="lab-readout">
        <div className="lab-readings">
          <span>x <b>{fmt(cursor.x, 8)}</b></span>
          <span>f(x) <b>{fmt(cursor.y, 9)}</b></span>
        </div>
        <div className="lab-zoom">
          <button onClick={() => zoom(0.5)} aria-label="Yakınlaştır" title="Yakınlaştır"><Plus /></button>
          <button onClick={() => zoom(2)} aria-label="Uzaklaştır" title="Uzaklaştır"><Minus /></button>
          <button onClick={() => zoom(0)} aria-label="İlk aralığa dön" title="İlk aralığa dön"><RotateCcw /></button>
        </div>
      </div>
      <svg className="lab-plot" role="slider" tabIndex={0} aria-label="Grafik üzerinde x değerini seç"
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={cursor.x}
        aria-valuetext={'x = ' + fmt(cursor.x) + ', f(x) = ' + fmt(cursor.y)}
        viewBox={'0 0 ' + W + ' ' + H} onPointerMove={trace} onPointerDown={trace} onKeyDown={move}>
        <defs><clipPath id={clip}><rect x={left} y={top} width={right - left} height={bottom - top} /></clipPath></defs>
        {xTicks.map(x => <g key={x} transform={'translate(' + px(x) + ' 0)'}>
          <line y1={top} y2={bottom} className={x === 0 ? 'lab-axis' : 'lab-grid'} />
          <text y={bottom + 24} textAnchor="middle">{fmt(x, 4)}</text>
        </g>)}
        {yTicks.map(y => <g key={y} transform={'translate(0 ' + py(y) + ')'}>
          <line x1={left} x2={right} className={y === 0 ? 'lab-axis' : 'lab-grid'} />
          <text x={left - 10} y={5} textAnchor="end">{fmt(y, 4)}</text>
        </g>)}
        <g clipPath={'url(#' + clip + ')'}>
          <path d={path.join('')} fill="none" stroke="var(--lime)" strokeWidth={3} strokeLinejoin="round" />
          <line x1={hoverX} x2={hoverX} y1={top} y2={bottom} className="lab-guide" />
          {hoverY !== null && <>
            <line y1={hoverY} y2={hoverY} x1={left} x2={right} className="lab-guide" />
            <circle cx={hoverX} cy={hoverY} r="10" fill="var(--lime)" opacity=".19" />
            <circle cx={hoverX} cy={hoverY} r="5.5" fill="var(--lime)" stroke="#0b1520" strokeWidth="2" />
          </>}
        </g>
      </svg>
    </div>
    <div className="lab-values">
      <div className="lab-table">
        <table aria-label="Değer tablosu"><thead><tr><th>x</th><th>f(x)</th></tr></thead>
          <tbody>{table.map((p, i) => <tr key={i} className={p.x === cursor.x ? 'lab-selected' : ''}>
            <td colSpan={2}><button onClick={() => setCursor(p)}>
              <span>{fmt(p.x, 7)}</span><span>{fmt(p.y, 10)}</span>
            </button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <button className="lab-action" disabled={cursor.y === null}
        onClick={() => cursor.y !== null && onUse(String(cursor.y))}>f(x) değerini aktar <ArrowUpRight /></button>
    </div>
  </div>
}

const statusText: Record<Sequence['status'], string> = {
  converged: 'Yakınsadı',
  cycle: 'Döngü oluştu. Başka bir ifade veya başlangıç deneyin.',
  limit: '50 adımda yakınsama sağlanamadı.',
  flat: 'Türev sıfır veya tanımsız. Başka bir başlangıç deneyin.',
  domain: 'Bu adımda gerçel bir değer hesaplanamadı.',
  stalled: 'İlerleme durdu. Başka bir başlangıç deneyin.',
}

function Steps({ result, onUse }: Use & { result: Sequence }) {
  const { rows, view, status, residualLabel } = result
  const last = rows.length - 1
  const [step, setStep] = useState(view === 'solve' ? last : 0)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = 0 }, [step])
  const { x, residual } = rows[step]
  const finished = step === last
  const failed = finished && status !== 'converged'
  return <div className="lab-sequence">
    <div className="lab-method">
      <span>{view === 'solve' ? 'Newton yöntemi' : 'Sabit nokta yöntemi'}</span>
      <span>{view === 'solve' ? 'xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ)' : 'xₙ₊₁ = g(xₙ)'}</span>
    </div>
    <div className="lab-current" role="status">
      <div><small>{finished && !failed && view === 'solve' && 'Kök · '}x<sub>{step}</sub></small>
        <strong>{fmt(x, 15)}</strong></div>
      <div><small>{residualLabel}</small><b>{fmt(residual, 7)}</b></div>
    </div>
    <div className="lab-track">
      <span className={failed ? 'lab-error' : finished ? 'lab-ok' : ''}>
        {finished && (failed ? <CircleAlert /> : <CircleCheck />)}
        {finished ? statusText[status] : step + '. adım'}
      </span>
      <div>
        <button onClick={() => setStep(0)} disabled={!step} aria-label="Başa dön" title="Başa dön"><RotateCcw /></button>
        <button onClick={() => setStep(step - 1)} disabled={!step} aria-label="Önceki adım" title="Önceki adım"><ChevronLeft /></button>
        <button onClick={() => setStep(step + 1)} disabled={finished} className="lab-action">Sonraki adım <ChevronRight /></button>
        <button onClick={() => setStep(last)} disabled={finished} aria-label="Tüm adımlar" title="Tüm adımlar"><ChevronsRight /></button>
      </div>
    </div>
    <div className="lab-table" ref={scroller}>
      <table aria-label="İterasyon adımları"><thead><tr><th>n</th><th>xₙ</th><th>|Δx|</th><th>{residualLabel}</th></tr></thead>
        <tbody>{rows.slice(0, step + 1).reverse().map((row, i) => <tr key={step - i} className={!i ? 'lab-selected' : ''}>
          <td>{step - i}</td><td>{fmt(row.x, 14)}</td><td>{fmt(row.delta, 6)}</td><td>{fmt(row.residual, 6)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className="lab-transfer">
      <small>{view === 'solve' ? 'Başlangıç değerine göre farklı kökler bulunabilir.' : 'Her adım tam sayısal duyarlıkla hesaplanır.'}</small>
      <button onClick={() => onUse(String(x))} disabled={failed}>Hesaba aktar <ArrowUpRight /></button>
    </div>
  </div>
}

export default function Lab({ initial, expression, angle, onAngle, onUse }: LabProps) {
  const [view, setView] = useState(initial)
  const [formula, setFormula] = useState((initial !== 'iteration' && expression) || 'x^2-5')
  const [iteration, setIteration] = useState((initial === 'iteration' && expression) || sqrt5)
  const [start, setStart] = useState('2,5')
  const [bounds, setBounds] = useState(range)
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<LabResult>()
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const isGraph = view === 'graph'
  const isIteration = view === 'iteration'
  const expr = isIteration ? iteration : formula
  const setExpr = isIteration ? setIteration : setFormula

  useEffect(() => {
    let outdated = false
    setBusy(true)
    setError('')
    const timer = window.setTimeout(async () => {
      try {
        const common = { expression: expr, angle }
        const output = await askLab(view === 'graph'
          ? { ...common, view, min: decimal(bounds.min), max: decimal(bounds.max), step: decimal(bounds.step) }
          : { ...common, view, start: decimal(start) })
        if (!outdated) {
          setResult(output)
          setRevision(r => r + 1)
        }
      } catch (e) {
        if (!outdated) {
          setError(e instanceof Error ? e.message : 'Hesap tamamlanamadı.')
          setResult(undefined)
        }
      } finally {
        if (!outdated) setBusy(false)
      }
    }, 180)
    return () => { outdated = true; clearTimeout(timer) }
  }, [expr, view, start, bounds, angle, version])

  function preset(value: string) {
    setExpr(value)
    setStart('2,5')
    if (isGraph) {
      const limit = angle === 'DEG' ? 360 : angle === 'GRAD' ? 400 : 6
      setBounds(value === 'sin(x)'
        ? { min: String(-limit), max: String(limit), step: fmt(limit / 6) } : range)
    }
    setVersion(v => v + 1)
  }

  function zoom(scale: number) {
    if (!scale || result?.view !== 'graph') return setBounds(range)
    const mid = (result.min + result.max) / 2
    const half = (result.max - result.min) * scale / 2
    setBounds({ min: fmt(mid - half), max: fmt(mid + half), step: fmt(result.step * scale) })
  }

  return <section className="lab" aria-label="Matematik laboratuvarı">
    <nav aria-label="Matematik araçları">
      {tabs.map(([key, name, Icon]) => <button key={key} aria-pressed={key === view}
        onClick={() => setView(key)}><Icon />{name}</button>)}
    </nav>
    <form onSubmit={e => { e.preventDefault(); setVersion(v => v + 1) }}>
      <div className="lab-input">
        <label><span>{isIteration ? 'g(x)' : 'f(x)'} =</span>
          <input value={expr} maxLength={256} autoComplete="off" spellCheck={false}
            aria-label={isIteration ? 'İterasyon fonksiyonu' : 'Fonksiyon'}
            onChange={e => setExpr(e.target.value)} placeholder={isIteration ? sqrt5 : 'x^2-5'} /></label>
        <select value={angle} aria-label="Açı birimi" onChange={e => onAngle(e.target.value as Angle)}>
          {['DEG', 'RAD', 'GRAD'].map(a => <option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="lab-presets"><span>Örnekler</span>
        {(isIteration ? iterations : presets).map(([label, value]) =>
          <button type="button" key={label} onClick={() => preset(value)}>{label}</button>)}
      </div>
      <div className="lab-parameters">
        {isGraph ? (['min', 'max', 'step'] as const).map((key, i) =>
          <label key={key}>{['İlk x', 'Son x', 'Adım'][i]}
            <input value={bounds[key]} inputMode="decimal" maxLength={30}
              onChange={e => setBounds({ ...bounds, [key]: e.target.value })} />
          </label>) :
          <label>Başlangıç (x₀)
            <input value={start} inputMode="decimal" maxLength={30} onChange={e => setStart(e.target.value)} />
          </label>}
        <button type="submit" className="lab-action">{isGraph ? 'Çiz' : isIteration ? 'Başlat' : 'Çöz'}</button>
      </div>
    </form>
    {error ? <p className="lab-error" role="alert"><CircleAlert />{error}</p> :
      <div aria-busy={busy} inert={busy} className="lab-output">
        {result?.view === view ? result.view === 'graph'
          ? <Plot key={revision} graph={result} zoom={zoom} onUse={onUse} />
          : <Steps key={revision} result={result} onUse={onUse} />
          : <span role="status">Hesaplanıyor…</span>}
      </div>}
  </section>
}
