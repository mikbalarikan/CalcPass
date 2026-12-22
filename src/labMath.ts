import { compileReal } from './engine'
import type { Angle } from './types'

type GraphInput = { view: 'graph'; min: number; max: number; step: number }
type SequenceInput = { view: 'solve' | 'iteration'; start: number }
export type LabRequest = { angle: Angle; expression: string } & (GraphInput | SequenceInput)
export type Point = { x: number; y: number | null; cut?: boolean }
export type Graph = GraphInput & { samples: Point[]; table: Point[]; bottom: number; top: number }
type Row = { x: number; delta: number | null; residual: number | null }
type Status = 'converged' | 'limit' | 'cycle' | 'domain' | 'flat' | 'stalled'
export type Sequence = SequenceInput & { rows: Row[]; status: Status; residualLabel: string }
export type LabResult = Graph | Sequence

type RealFunction = (x: number) => number
const SAMPLE_COUNT = 640
const MAX_STEPS = 50
const TOLERANCE = 1e-11

function evaluate(f: RealFunction, x: number): number | null {
  if (!Number.isFinite(x)) return null
  try {
    const y = f(x)
    return Number.isFinite(y) ? y : null
  } catch {
    return null
  }
}

// Suppress the spike near a pole without squeezing a constant function flat.
function verticalRange(samples: Point[]) {
  const ys = samples.flatMap(p => p.y === null ? [] : [p.y]).sort((a, b) => a - b)
  if (!ys.length) throw Error('Bu aralıkta gerçel değer bulunamadı.')
  const low = ys[Math.floor(ys.length * 0.08)]
  const high = ys[Math.floor(ys.length * 0.92)]
  const spread = high - low
  const min = spread > 0 ? Math.max(ys[0], low - 1.4 * spread) : ys[0]
  const max = spread > 0 ? Math.min(ys.at(-1)!, high + 1.4 * spread) : ys.at(-1)!
  const pad = max === min
    ? Math.max(1, Math.abs(max) * 0.25)
    : Math.max((max - min) * 0.12, Math.abs(max) * 1e-12)
  const bottom = min - pad
  const top = max + pad
  if (!Number.isFinite(top - bottom) || top - bottom < 1e-300) {
    throw Error('Grafik ölçeği dışında. Daha küçük bir x aralığı deneyin.')
  }
  return { bottom, top }
}

function plot(f: RealFunction, { min, max, step }: GraphInput): Graph {
  const span = max - min
  if (!Number.isFinite(span) || span < 1e-300 || span <= Math.max(Math.abs(max), Math.abs(min)) * 2e-12) {
    throw Error('Aralık geçersiz. Bitiş değeri başlangıçtan büyük olmalı.')
  }
  if (!Number.isFinite(step) || step <= 0) throw Error('Tablo adımı sıfırdan büyük olmalı.')
  const intervals = Math.floor(span / step + 1e-10)
  if (intervals > 249) throw Error('Tablo en çok 250 satır olabilir. Adımı büyütün.')
  const point = (x: number): Point => ({ x, y: evaluate(f, x) })
  const table = Array.from({ length: intervals + 1 }, (_, i) => {
    const x = min + i * step
    if (i && Math.abs(x - max) < span * 1e-12) return point(max)
    // Avoid introducing a spurious finite value at x = −0.3 + 3 × 0.1.
    return point(Math.abs(x) <= Number.EPSILON * Math.abs(min) * 2 ? 0 : Number(x.toPrecision(15)))
  })
  const samples = Array.from({ length: SAMPLE_COUNT + 1 }, (_, i) =>
    point(i === SAMPLE_COUNT ? max : min + span * (i / SAMPLE_COUNT)))
  const { bottom, top } = verticalRange(samples)
  // The midpoint catches poles lying between samples, even for a shifted reciprocal.
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i]
    if (a.y === null || b.y === null) continue
    const jump = Math.abs(b.y - a.y)
    if (jump < (top - bottom) / 80) continue
    const middle = evaluate(f, a.x + (b.x - a.x) / 2)
    if (middle === null || Math.abs(middle - (a.y / 2 + b.y / 2)) > jump * 0.36) b.cut = true
  }
  return { view: 'graph', min, max, step, samples, table, bottom, top }
}

function derivative(f: RealFunction, x: number, y: number) {
  const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(x))
  const a = evaluate(f, x - h), b = evaluate(f, x + h)
  if (a !== null && b !== null) return (b - a) / (2 * h)
  if (a !== null) return (y - a) / h
  if (b !== null) return (b - y) / h
  return NaN
}

function sequence(f: RealFunction, { view, start }: SequenceInput, expression: string): Sequence {
  if (!Number.isFinite(start)) throw Error('Başlangıç değeri geçersiz.')
  const sqrt5 = view === 'iteration' && /^\((x\+5\/x|5\/x\+x)\)\/2$/.test(expression.replace(/\s/g, ''))
  const residualLabel = view === 'solve' ? '|f(x)|' : sqrt5 ? '|x² − 5|' : '|g(x) − x|'
  const rows: Row[] = []
  const done = (status: Status): Sequence => ({ view, start, rows, status, residualLabel })
  let x = start
  for (let n = 0; n <= MAX_STEPS; n++) {
    const y = evaluate(f, x)
    const delta = n ? Math.abs(x - rows[n - 1].x) : null
    const raw = y === null ? NaN : view === 'solve' ? y : sqrt5 ? x * x - 5 : y - x
    const residual = Number.isFinite(raw) ? Math.abs(raw) : null
    rows.push({ x, delta: Number.isFinite(delta) ? delta : null, residual })
    if (y === null || residual === null) return done('domain')
    const tolerance = TOLERANCE * Math.max(1, Math.abs(x))
    if (residual === 0 || (residual <= TOLERANCE && delta !== null && delta <= tolerance)) {
      return done('converged')
    }
    if (n && x === rows[n - 1].x) return done('stalled')
    if (rows.slice(0, n).some(row => row.x === x)) return done('cycle')
    if (n === MAX_STEPS) return done('limit')
    if (view === 'solve') {
      const slope = derivative(f, x, y)
      if (!Number.isFinite(slope) || slope === 0) return done('flat')
      x -= y / slope
    } else x = y
    if (!Number.isFinite(x)) return done('domain')
  }
  return done('limit')
}

export function runLab(request: LabRequest): LabResult {
  if (!request.expression.trim()) throw Error('x cinsinden bir ifade yazın.')
  const f = compileReal(request.expression, request.angle)
  return request.view === 'graph' ? plot(f, request) : sequence(f, request, request.expression)
}
