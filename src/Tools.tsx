import { useState, type ReactNode } from 'react'
import {
  ArrowLeftRight, ArrowUpRight, Binary, ChartColumn, ChevronDown, Grid2x2,
  Move3d, Ruler, SquareFunction, TriangleAlert,
} from 'lucide-react'
import type { Angle, ToolId, ToolsProps } from './types'
import {
  bases, convert, dms, finite, fit, gaussian, logic, logicOps, matrixOperation, matrixOps, models, numbers,
  numberValue, polynomial, radix, solve, stats, units, vectorOperation, vectorOps,
  type Root,
} from './toolMath'
import './tools.css'

type Use = Pick<ToolsProps, 'onUse'>
type TextField = { label: string; value: string; onChange: (v: string) => void }
const tabs = [
  ['units', 'Birim', Ruler], ['equations', 'Denklem', SquareFunction],
  ['stats', 'İstatistik', ChartColumn], ['matrix', 'Matris', Grid2x2],
  ['vector', 'Vektör', Move3d], ['base', 'Taban', Binary],
] as const
const sub = '₁₂₃₄'
const xyz = ['x', 'y', 'z', 'w']
const show = (n: number) => String(Number(finite(n).toPrecision(12))).replace('.', ',')
const formatBase = (n: number, base: number) => n.toString(base).toUpperCase()

function Choice({ label, value, onChange, items }: TextField & { items: string[] }) {
  return <label>
    {label}
    <span className="ct-select">
      <select value={value} onChange={e => onChange(e.target.value)}>
        {items.map(o => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown size={16} aria-hidden />
    </span>
  </label>
}

function Field({ label, value, onChange, hex = false }: TextField & { hex?: boolean }) {
  return <label>
    {label}
    <input autoComplete="off" spellCheck={false} maxLength={48} inputMode={hex ? 'text' : 'decimal'}
      value={value} onChange={e => onChange(e.target.value)} />
  </label>
}

function Outcome({ children }: { children: () => ReactNode }) {
  // Validate inside the callback so blank fields never produce a plausible result.
  try {
    const result = children()
    return <div className="ct-result" aria-live="polite">{result}</div>
  } catch (error) {
    return <div className="ct-error" role="status">
      <TriangleAlert size={18} />{error instanceof Error ? error.message : 'Girdileri kontrol edin.'}
    </div>
  }
}

function UseButton({ onUse, raw, label, full }: Use & { raw: string; label: string; full?: boolean }) {
  const title = label + ' değerini hesaba aktar'
  return <button type="button" className={full ? 'ct-transfer' : 'ct-insert'}
    aria-label={full ? 'Hesaba aktar' : title} title={title} onClick={() => onUse(raw)}>
    {full && 'Hesaba aktar'}<ArrowUpRight size={17} />
  </button>
}

function single(onUse: Use['onUse'], label: string, value: number, unit?: string) {
  const text = show(value)
  return <div className="ct-single">
    <div><span>{label}</span><strong>{text}{unit && <small> {unit}</small>}</strong></div>
    <UseButton onUse={onUse} raw={String(value)} label={text} full />
  </div>
}

function row(onUse: Use['onUse'], label: string, value: number | Root | undefined) {
  let text = '—', raw = ''
  if (Array.isArray(value)) {
    const [re, im] = value
    const imaginary = (Math.abs(im) === 1 ? '' : show(Math.abs(im))) + 'i'
    text = im === 0 ? show(re) : (re ? show(re) + (im < 0 ? ' − ' : ' + ') : im < 0 ? '−' : '') + imaginary
    raw = im === 0 ? String(re) : '(' + re + (im > 0 ? '+' : '') + im + '*i)'
  } else if (value !== undefined) {
    text = show(value)
    raw = String(value)
  }
  return <div key={label} className="ct-row">
    <span>{label}</span><strong>{text}</strong>
    {raw && <UseButton onUse={onUse} raw={raw} label={label} />}
  </div>
}

function Units({ onUse }: Use) {
  const [group, setGroup] = useState('Hız')
  const [value, setValue] = useState('36')
  const [from, setFrom] = useState('km/sa')
  const [to, setTo] = useState('m/sn')
  const items = Object.keys(units[group])
  function changeGroup(next: string) {
    const [first, second] = Object.keys(units[next])
    setGroup(next)
    setFrom(first)
    setTo(second)
  }
  function swap() {
    try {
      setValue(String(convert(numberValue(value), group, from, to)).replace('.', ','))
    } catch { /* Leave an incomplete input untouched. */ }
    setFrom(to)
    setTo(from)
  }
  return <>
    <div className="ct-fields">
      <Choice label="Büyüklük" value={group} onChange={changeGroup} items={Object.keys(units)} />
      <Field label="Değer" value={value} onChange={setValue} />
    </div>
    <div className="ct-fields ct-conversion">
      <Choice label="Kaynak birim" value={from} onChange={setFrom} items={items} />
      <button type="button" onClick={swap} title="Birimleri ters çevir" aria-label="Birimleri ters çevir"><ArrowLeftRight size={18} /></button>
      <Choice label="Hedef birim" value={to} onChange={setTo} items={items} />
    </div>
    <Outcome>{() => <>
      {single(onUse, 'Dönüşüm sonucu', convert(numberValue(value), group, from, to), to)}
      {group === 'Açı' && <div className="ct-formula">{dms(convert(numberValue(value), group, from, '°'))}</div>}
    </>}</Outcome>
  </>
}

function Grid({ name, data, setData, rows, cols, labels }: {
  name: string; data: string[][]; setData: (a: string[][]) => void; rows: number; cols: number; labels?: string[]
}) {
  return <div className="ct-grid">
    <div className="ct-grid-name">{name}</div>
    <div style={{ gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))' }}>
      {labels?.map(label => <span key={label}>{label}</span>)}
      {data.slice(0, rows).map((r, i) => r.slice(0, cols).map((value, j) =>
        <input key={i + '-' + j} aria-label={name + ' ' + (i + 1) + ', ' + (labels?.[j] ?? (j + 1))}
          value={value} inputMode="decimal" maxLength={32} autoComplete="off"
          onChange={e => {
            const next = data.map(line => line.slice())
            next[i][j] = e.target.value
            setData(next)
          }} />
      ))}
    </div>
  </div>
}

const table = (a: number[][]) => a.map(r => r.map(String))
const read = (a: string[][], n: number) => a.slice(0, n).map(r => r.slice(0, n).map(numberValue))
function Equations({ onUse }: Use) {
  const kinds = ['İkinci derece', 'Üçüncü derece', 'Doğrusal sistem']
  const [kind, setKind] = useState(kinds[0])
  const [square, setSquare] = useState([['1', '-5', '6']])
  const [cube, setCube] = useState([['1', '-6', '11', '-6']])
  const [size, setSize] = useState('2')
  const [a, setA] = useState(table([[2, 1, 0, 1], [1, -1, 2, 0], [0, 2, 3, 0], [1, 0, 0, 2]]))
  const [b, setB] = useState(table([[5], [1], [2], [0]]))
  const n = +size, system = kind === kinds[2], cubic = kind === kinds[1]
  return <>
    <div className="ct-fields">
      <Choice label="Denklem türü" items={kinds} value={kind} onChange={setKind} />
      {system ? <Choice label="Bilinmeyen sayısı" items={['2', '3', '4']} value={size} onChange={setSize} />
        : <div className="ct-formula">{cubic ? 'ax³ + bx² + cx + d = 0' : 'ax² + bx + c = 0'}</div>}
    </div>
    {system ? <div className="ct-system">
      <Grid name="Katsayılar" rows={n} cols={n} data={a} setData={setA} labels={xyz.slice(0, n)} />
      <Grid name="Sabit" rows={n} cols={1} data={b} setData={setB} labels={['=']} />
    </div> : <Grid name="Katsayılar" rows={1} cols={cubic ? 4 : 3} labels={cubic ? ['a', 'b', 'c', 'd'] : ['a', 'b', 'c']}
      data={cubic ? cube : square} setData={cubic ? setCube : setSquare} />}
    <Outcome>{() => system
      ? solve(read(a, n), b.slice(0, n).map(r => numberValue(r[0]))).map((v, i) => row(onUse, xyz[i], v))
      : polynomial((cubic ? cube : square)[0].map(numberValue)).map((v, i) => row(onUse, 'x' + sub[i], v))
    }</Outcome>
  </>
}

function Statistics({ onUse }: Use) {
  const items = ['Tek değişken', 'Regresyon', 'Normal dağılım']
  const [kind, setKind] = useState(items[0])
  const [model, setModel] = useState('Doğrusal')
  const [predictAt, setPredictAt] = useState('10')
  const [a, setA] = useState('2; 4; 6; 8')
  const [b, setB] = useState('3; 5; 8; 9')
  const [normal, setNormal] = useState([['1,96', '0', '1']])
  const regression = kind === items[1], distribution = kind === items[2]
  return <>
    <div className="ct-fields">
      <Choice label="Analiz" value={kind} onChange={setKind} items={items} />
      {regression && <Choice label="Model" value={model} onChange={setModel} items={Object.keys(models)} />}
    </div>
    {distribution ? <Grid name="Dağılım" data={normal} setData={setNormal} rows={1} cols={3} labels={['x', 'μ', 'σ']} /> : <>
      <div className="ct-fields">
        <label>X değerleri<textarea rows={2} value={a} maxLength={16000} onChange={e => setA(e.target.value)} /></label>
        {regression && <label>Y değerleri<textarea rows={2} value={b} maxLength={16000} onChange={e => setB(e.target.value)} /></label>}
      </div>
      <p>Sayıları boşluk, satır sonu veya noktalı virgülle ayırın.</p>
      {regression && <div className="ct-fields">
        <Field label="Tahmin için x" value={predictAt} onChange={setPredictAt} />
        <div className="ct-formula">ŷ = {models[model]}</div>
      </div>}
    </>}
    <Outcome>{() => {
      if (distribution) {
        const [x, m, s] = normal[0].map(numberValue)
        const g = gaussian(x, m, s)
        return <>{row(onUse, 'P(X ≤ x)', g.lower)}{row(onUse, 'P(X > x)', g.upper)}{row(onUse, 'Yoğunluk f(x)', g.density)}</>
      }
      if (regression) {
        const r = fit(model, numbers(a), numbers(b))
        return <>
          {row(onUse, 'a', r.a)}{row(onUse, 'b', r.b)}
          {r.c !== undefined ? row(onUse, 'c', r.c) :
            row(onUse, model === 'Doğrusal' ? 'Korelasyon r' : 'Dönüştürülmüş r', r.r)}
          {model === 'Doğrusal' && row(onUse, 'Belirlilik R²', r.r === undefined ? undefined : r.r ** 2)}
          {predictAt.trim() && row(onUse, 'Tahmin ŷ', r.predict(numberValue(predictAt)))}
        </>
      }
      const s = stats(numbers(a))
      return <div className="ct-stats">
        {row(onUse, 'Ortalama', s.mean)}{row(onUse, 'Medyan', s.median)}
        {row(onUse, 'En küçük', s.min)}{row(onUse, 'En büyük', s.max)}
        {row(onUse, 'Anakütle σ', s.population)}{row(onUse, 'Örneklem s', s.n > 1 ? s.sample : undefined)}
        {row(onUse, 'Varyans σ²', s.variance)}{row(onUse, 'Adet n', s.n)}
        {row(onUse, 'Toplam Σx', s.sum)}{row(onUse, 'Σx²', s.squares)}
      </div>
    }}</Outcome>
  </>
}

function Algebra({ vector, angle, onAngle, onUse }: Omit<ToolsProps, 'initial'> & { vector: boolean }) {
  const ops = vector ? vectorOps : matrixOps
  const [op, setOp] = useState(ops[0])
  const [full, setFull] = useState(false)
  const [size, setSize] = useState(vector ? '3' : '2')
  const [a, setA] = useState(table([[1, 2, 3, 1], [3, 4, 0, 1], [0, 1, 2, 2], [2, 0, 1, 4]]))
  const [b, setB] = useState(table([[2, 1, 0, 0], [0, 3, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1]]))
  const n = +size, needsB = op.includes(' B') || op === 'Açı'
  const fields = { cols: n, rows: vector ? 1 : n, labels: vector ? xyz.slice(0, n) : undefined }
  return <>
    <div className="ct-fields">
      <Choice label="İşlem" items={ops} value={op} onChange={setOp} />
      <Choice label={vector ? 'Boyut' : 'Satır ve sütun sayısı'} items={vector ? ['2', '3'] : ['2', '3', '4']} value={size} onChange={setSize} />
      {op === 'Açı' && <Choice label="Açı birimi" items={['DEG', 'RAD', 'GRAD']} value={angle} onChange={v => onAngle(v as Angle)} />}
    </div>
    <div className="ct-arrays">
      <Grid name="A" data={a} setData={setA} {...fields} />
      {needsB && <Grid name="B" data={b} setData={setB} {...fields} />}
    </div>
    {vector && n === 2 && op === 'A × B' && <p>Düzlemdeki vektörler için z bileşeni sıfır alınır.</p>}
    <Outcome>{() => {
      const get = (a: string[][]) => a[0].slice(0, n).map(numberValue)
      const result = vector ? vectorOperation(op, get(a), needsB ? get(b) : [], angle)
        : matrixOperation(op, read(a, n), needsB ? read(b, n) : [])
      if (typeof result === 'number') return single(onUse, op, result, op === 'Açı' ? angle : '')
      const rows = vector ? [result as number[]] : result as number[][]
      const compact = (v: number) => show(Number(v.toPrecision(3)))
      const canShorten = rows.flat().some(v => compact(v) !== show(v))
      return <div className={'ct-array ct-n' + rows[0].length + (full ? ' ct-full' : '')}>
        <span>{op} · Bir değeri hesaba aktarmak için seçin.</span>
        {canShorten && <button type="button" className="ct-precision" onClick={() => setFull(!full)}>
          {full ? '3 basamak göster' : '12 basamak göster'}
        </button>}
        <div style={{ gridTemplateColumns: 'repeat(' + rows[0].length + ', minmax(max-content, 1fr))' }}>
          {rows.map((r, i) => r.map((v, j) => <button type="button" key={i + '-' + j}
            onClick={() => onUse(String(v))} title={show(v) + ' değerini hesaba aktar'}>
            <span className="ct-long">{show(v)}</span><span className="ct-short">{compact(v)}</span>
          </button>))}
        </div>
      </div>
    }}</Outcome>
  </>
}

function Base({ onUse }: Use) {
  const [base, setBase] = useState<keyof typeof bases>('DEC')
  const [op, setOp] = useState(logicOps[0])
  const [a, setA] = useState('255')
  const [b, setB] = useState('15')
  const needsB = op !== 'Dönüştür' && op !== 'NOT'
  function switchBase(name: string) {
    const next = name as keyof typeof bases
    const change = (s: string) => {
      try { return formatBase(radix(s, bases[base]), bases[next]) } catch { return s }
    }
    setA(change(a))
    setB(change(b))
    setBase(next)
  }
  return <>
    <div className="ct-fields">
      <Choice label="Giriş tabanı" items={Object.keys(bases)} value={base} onChange={switchBase} />
      <Choice label="İşlem" items={logicOps} value={op} onChange={setOp} />
    </div>
    <div className="ct-fields">
      <Field label="A" value={a} onChange={setA} hex={base === 'HEX'} />
      {needsB && <Field label="B" value={b} onChange={setB} hex={base === 'HEX'} />}
    </div>
    <p>İşaretsiz 32 bit · 0 ile 4.294.967.295 arası tam sayılar</p>
    <Outcome>{() => {
      const result = logic(op, radix(a, bases[base]), needsB ? radix(b, bases[base]) : 0)
      return Object.entries(bases).map(([name, radix]) => <div key={name} className="ct-row">
        <span>{name}</span><strong>{formatBase(result, radix)}</strong>
        {name === 'DEC' && <UseButton label={name} onUse={onUse} raw={String(result)} />}
      </div>)
    }}</Outcome>
  </>
}

export default function Tools({ initial, ...props }: ToolsProps) {
  const [active, setActive] = useState<ToolId>(initial)
  return <section className="cp-tools">
    <div className="ct-tabs" role="group" aria-label="Mühendislik araçları">
      {tabs.map(([id, label, Icon]) => <button type="button" key={id} aria-pressed={active === id}
        onClick={() => setActive(id)}><Icon size={18} />{label}</button>)}
    </div>
    {/* Retain in-progress entries when comparing tools. */}
    <div hidden={active !== 'units'}><Units {...props} /></div>
    <div hidden={active !== 'equations'}><Equations {...props} /></div>
    <div hidden={active !== 'stats'}><Statistics {...props} /></div>
    <div hidden={active !== 'matrix'}><Algebra {...props} vector={false} /></div>
    <div hidden={active !== 'vector'}><Algebra {...props} vector /></div>
    <div hidden={active !== 'base'}><Base {...props} /></div>
  </section>
}
