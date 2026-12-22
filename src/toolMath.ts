import type { Angle } from './types'

export function finite(n: number): number {
  if (!Number.isFinite(n)) throw Error('Sonuç sayı aralığının dışında.')
  return n === 0 ? 0 : n
}

export function numberValue(input: string) {
  const text = input.trim().replace('−', '-').replace(',', '.')
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text))
    throw Error('Her alana geçerli bir sayı girin.')
  return finite(Number(text))
}

export function numbers(input: string) {
  const fields = input.trim().split(/[\s;]+/)
  if (fields.length > 1000) throw Error('Bir seri en fazla 1000 değer içerebilir.')
  return fields.map(numberValue)
}

// Each entry is the amount of the category's reference unit per displayed unit.
export const units: Record<string, Record<string, number>> = {
  Hız: { 'km/sa': 1 / 3.6, 'm/sn': 1, 'mil/sa': .44704, knot: 1852 / 3600, 'ft/sn': .3048, 'cm/sn': .01 },
  Uzunluk: { m: 1, mm: 1e-3, cm: .01, km: 1e3, 'μm': 1e-6, nm: 1e-9, in: .0254, ft: .3048, yd: .9144, mil: 1609.344, 'deniz mili': 1852 },
  Alan: { 'm²': 1, 'mm²': 1e-6, 'cm²': 1e-4, 'km²': 1e6, ha: 1e4, dekar: 1e3, 'in²': .0254 ** 2, 'ft²': .3048 ** 2 },
  Hacim: { L: 1, mL: .001, 'm³': 1000, 'cm³': .001, 'mm³': 1e-6, 'ft³': .3048 ** 3 * 1000, 'gal (ABD)': 3.785411784, 'gal (İng.)': 4.54609 },
  Kütle: { kg: 1, g: .001, mg: 1e-6, ton: 1e3, lb: .45359237, oz: .45359237 / 16 },
  Sıcaklık: { '°C': 1, '°F': 5 / 9, K: 1 },
  Zaman: { sn: 1, ms: .001, 'μs': 1e-6, dk: 60, sa: 3600, gün: 86400, hafta: 604800 },
  Açı: { '°': 1, rad: 180 / Math.PI, grad: .9, tur: 360, '′': 1 / 60, '″': 1 / 3600 },
  Basınç: { bar: 1e5, Pa: 1, kPa: 1e3, MPa: 1e6, atm: 101325, psi: .45359237 * 9.80665 / .0254 ** 2, Torr: 101325 / 760 },
  Kuvvet: { N: 1, kN: 1000, kgf: 9.80665, lbf: .45359237 * 9.80665, dyn: 1e-5 },
  Tork: { 'N·m': 1, 'N·mm': .001, 'kgf·cm': .0980665, 'lbf·ft': .45359237 * 9.80665 * .3048 },
  Enerji: { J: 1, kJ: 1e3, Wh: 3600, kWh: 3.6e6, cal: 4.184, kcal: 4184, eV: 1.602176634e-19 },
  Güç: { kW: 1000, W: 1, MW: 1e6, 'hp (mekanik)': 550 * .45359237 * 9.80665 * .3048, 'PS (metrik)': 75 * 9.80665 },
  Frekans: { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9, 'dev/dk': 1 / 60, 'rad/sn': 1 / (2 * Math.PI) },
  Yoğunluk: { 'kg/m³': 1, 'g/cm³': 1e3, 'kg/L': 1e3, 'lb/ft³': .45359237 / .3048 ** 3 },
}

export function convert(value: number, group: string, from: string, to: string) {
  const factors = units[group]
  const offset = (u: string) => u === '°F' ? 32 : u === 'K' ? 273.15 : 0
  if (from === to) return finite(value)
  const ratio = factors[from] / factors[to]
  return finite((value - offset(from)) * ratio + offset(to))
}

export function dms(degrees: number) {
  const ticks = Math.round(Math.abs(degrees) * 3_600_000)
  if (!Number.isSafeInteger(ticks)) return '—'
  const d = Math.floor(ticks / 3_600_000)
  const m = Math.floor(ticks / 60_000) % 60
  const s = String((ticks % 60_000) / 1000).replace('.', ',')
  return (degrees < 0 && ticks > 0 ? '−' : '') + d + '° ' + m + '′ ' + s + '″'
}

export type Root = [number, number]

function quadratic(a: number, b: number, c: number): Root[] {
  const delta = finite(b * b - 4 * a * c)
  const center = finite(-b / (2 * a))
  if (Math.abs(delta) <= 8 * Number.EPSILON * Math.max(b * b, Math.abs(4 * a * c))) return [[center, 0]]
  if (delta < 0) {
    const im = Math.sqrt(-delta) / (2 * Math.abs(a))
    return [[center, im], [center, -im]]
  }
  // Use Vieta for the smaller root to avoid subtracting almost equal numbers.
  const q = -.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(delta))
  return [[finite(q / a), 0], [finite(c / q), 0]]
}

function cubic(a: number, b: number, c: number, d: number): Root[] {
  if (!d) {
    const rest = quadratic(a, b, c)
    return c ? [[0, 0], ...rest] : rest
  }
  // Scaling x makes the monic coefficients at most 1 in magnitude, so
  // [-2, 2] contains every real root. Split at stationary points to avoid
  // losing close real roots in a subtraction of two large discriminant terms.
  const scale = finite(Math.max(Math.abs(b / a), Math.sqrt(Math.abs(c / a)), Math.cbrt(Math.abs(d / a))))
  const B = b / a / scale, C = c / a / scale / scale, D = d / a / scale / scale / scale
  if (!D) throw Error('Katsayılar arasındaki büyüklük farkı çok fazla.')
  const f = (x: number) => ((x + B) * x + C) * x + D
  const stationary = quadratic(3, 2 * B, C).filter(([, im]) => !im).map(([x]) => x).sort((x, y) => x - y)
  for (const t of stationary) {
    const terms = Math.abs(t ** 3) + Math.abs(B * t * t) + Math.abs(C * t) + Math.abs(D)
    if (Math.abs(f(t)) <= 8 * Number.EPSILON * terms) {
      if (stationary.length === 1) return [[t * scale, 0]]
      return [[t * scale, 0], [-D / t / t * scale, 0]]
    }
  }
  let lo = -2, hi = 2
  if (stationary.length === 2) {
    const [u, v] = stationary
    if (f(u) > 0 && (f(v) >= 0 || Math.abs(u) > Math.abs(v))) hi = u
    else lo = v
  }
  let root = 0
  for (let i = 0; i < 1080; i++) {
    root = (lo + hi) / 2
    const value = f(root)
    if (value === 0 || root === lo || root === hi) break
    if (value > 0) hi = root
    else lo = root
  }
  // Deflate (x-r)(x²+px+q) from the better-conditioned end.
  const large = Math.abs(root) > .5
  const q = large ? -D / root : C + (B + root) * root
  const p = large ? (q - C) / root : B + root
  const roots: Root[] = [[root, 0], ...quadratic(1, p, q)]
  return roots.map(([re, im]) => [re * scale, im * scale])
}

export function polynomial([a, b, c, d]: number[]): Root[] {
  if (!a) throw Error('En yüksek dereceli terimin katsayısı sıfır olamaz.')
  const roots = d === undefined ? quadratic(a, b, c) : cubic(a, b, c, d)
  return roots.sort(([r, i], [s, j]) => Math.abs(i) - Math.abs(j) || r - s || j - i)
}

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
const dot = (a: number[], b: number[]) => sum(a.map((v, i) => v * b[i]))
const transpose = (a: number[][]) => a[0].map((_, j) => a.map(row => row[j]))

// A single row reduction handles determinant, solution and inverse.
function reduce(a: number[][], rhs: number[][]) {
  const rows = a.map((row, i) => [...row, ...rhs[i]])
  const scales = a.map(row => Math.max(...row.map(Math.abs)))
  const n = a.length
  let determinant = 1
  for (let j = 0; j < n; j++) {
    const score = (i: number) => scales[i] ? Math.abs(rows[i][j]) / scales[i] : 0
    let k = j
    for (let i = j + 1; i < n; i++) if (score(i) > score(k)) k = i
    if (score(k) <= n * Number.EPSILON) return { determinant: 0, solution: null }
    if (k !== j) {
      ;[rows[j], rows[k]] = [rows[k], rows[j]]
      ;[scales[j], scales[k]] = [scales[k], scales[j]]
      determinant *= -1
    }
    const pivot = rows[j][j]
    determinant *= pivot
    rows[j] = rows[j].map(v => v / pivot)
    for (let i = 0; i < n; i++) {
      if (i !== j) {
        const coefficient = rows[i][j]
        rows[i] = rows[i].map((v, col) => v - coefficient * rows[j][col])
      }
    }
  }
  return { determinant, solution: rows.map(row => row.slice(n).map(finite)) }
}

export function solve(a: number[][], b: number[]) {
  const { solution } = reduce(a, b.map(v => [v]))
  if (!solution) throw Error('Sistemin tek bir çözümü yok.')
  return solution.flat()
}

export const matrixOps = ['det A', 'A⁻¹', 'Aᵀ', 'A²', 'A³', 'İz', 'A + B', 'A − B', 'A × B']
export function matrixOperation(op: string, a: number[][], b: number[][] = []): number | number[][] {
  const product = (b: number[][]) => a.map(row => transpose(b).map(col => dot(row, col)))
  switch (op) {
    case 'det A': return reduce(a, a.map(() => [])).determinant
    case 'A⁻¹': {
      const { solution } = reduce(a, a.map((row, i) => row.map((_, j) => Number(i === j))))
      if (!solution) throw Error('Tekil matrisin tersi yok.')
      return solution
    }
    case 'Aᵀ': return transpose(a)
    case 'A²': return product(a)
    case 'A³': return product(product(a))
    case 'İz': return sum(a.map((row, i) => row[i]))
    case 'A × B': return product(b)
    default: return a.map((row, i) => row.map((v, j) => v + (op === 'A + B' ? 1 : -1) * b[i][j]))
  }
}

export const vectorOps = ['A · B', 'A × B', 'Açı', 'A + B', 'A − B', '|A|', 'Birim A']
export function vectorOperation(op: string, a: number[], b: number[], angle: Angle): number | number[] {
  const norm = Math.hypot(...a)
  switch (op) {
    case '|A|': return norm
    case 'Birim A':
      if (!norm) throw Error('Sıfır vektörünün yönü tanımsızdır.')
      return a.map(v => v / norm)
    case 'Açı': {
      const bn = Math.hypot(...b)
      if (!norm || !bn) throw Error('Sıfır vektörüyle açı tanımsızdır.')
      const u = a.map(v => v / norm), v = b.map(v => v / bn)
      const diff = Math.hypot(...u.map((x, i) => x - v[i]))
      const sum = Math.hypot(...u.map((x, i) => x + v[i]))
      return 2 * Math.atan2(diff, sum) * ({ DEG: 180 / Math.PI, GRAD: 200 / Math.PI, RAD: 1 })[angle]
    }
    case 'A · B': return dot(a, b)
    case 'A × B': {
      const [x, y, z = 0] = a, [u, v, w = 0] = b
      return [y * w - z * v, z * u - x * w, x * v - y * u]
    }
    default: return a.map((v, i) => v + (op === 'A + B' ? 1 : -1) * b[i])
  }
}

export function stats(x: number[]) {
  const sorted = [...x].sort((a, b) => a - b)
  const n = x.length
  const mean = sum(x) / n
  const errors = x.map(v => v - mean)
  const squares = dot(errors, errors)
  return {
    n, sum: sum(x), squares: dot(x, x), mean,
    sample: n > 1 ? Math.sqrt(squares / (n - 1)) : NaN,
    population: Math.sqrt(squares / n), variance: squares / n,
    min: sorted[0], max: sorted[n - 1],
    median: (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2,
  }
}

export function regression(x: number[], y: number[]) {
  if (x.length !== y.length) throw Error('X ve Y serilerindeki değer sayıları eşit olmalı.')
  const mx = sum(x) / x.length, my = sum(y) / y.length
  const dx = x.map(v => v - mx), dy = y.map(v => v - my)
  const xx = dot(dx, dx), yy = dot(dy, dy), xy = dot(dx, dy)
  if (!xx) throw Error('X serisine en az iki farklı değer girin.')
  const slope = xy / xx
  return { slope, intercept: my - slope * mx, r: yy ? xy / Math.sqrt(xx) / Math.sqrt(yy) : undefined }
}

export const models: Record<string, string> = {
  Doğrusal: 'a + bx', Parabolik: 'a + bx + cx²', Logaritmik: 'a + b ln(x)',
  'Doğal üstel': 'a eᵇˣ', Üstel: 'a bˣ', Kuvvet: 'a xᵇ', Ters: 'a + b/x',
}

export function fit(model: string, x: number[], y: number[]) {
  if (x.length !== y.length) throw Error('X ve Y serilerindeki değer sayıları eşit olmalı.')
  if (model === 'Parabolik') {
    if (new Set(x).size < 3) throw Error('Parabol için en az üç farklı X değeri girin.')
    const mean = sum(x) / x.length
    const scale = Math.max(...x.map(v => Math.abs(v - mean)))
    const t = x.map(v => (v - mean) / scale)
    const columns = [x.map(() => 1), t, t.map(v => v * v)]
    const [a, b, c] = solve(columns.map(i => columns.map(j => dot(i, j))), columns.map(i => dot(i, y)))
    const offset = mean / scale
    return {
      a: a - offset * (b - c * offset), b: (b - 2 * c * offset) / scale, c: c / (scale * scale),
      predict: (v: number) => {
        const u = (v - mean) / scale
        return a + u * (b + c * u)
      },
    }
  }
  const logY = ['Doğal üstel', 'Üstel', 'Kuvvet'].includes(model)
  const transform = (v: number) => {
    if (model === 'Logaritmik' || model === 'Kuvvet') {
      if (v <= 0) throw Error('Bu model için X değerleri pozitif olmalı.')
      return Math.log(v)
    }
    if (model === 'Ters') {
      if (v === 0) throw Error('Ters modelde X sıfır olamaz.')
      return 1 / v
    }
    return v
  }
  if (logY && y.some(v => v <= 0)) throw Error('Bu model için Y değerleri pozitif olmalı.')
  const { intercept, slope, r } = regression(x.map(transform), logY ? y.map(Math.log) : y)
  const inverse = (v: number) => logY ? Math.exp(v) : v
  return {
    a: inverse(intercept), b: model === 'Üstel' ? Math.exp(slope) : slope, r,
    predict: (v: number) => inverse(intercept + slope * transform(v)),
  }
}

export function gaussian(x: number, mean: number, sigma: number) {
  if (sigma <= 0) throw Error('Standart sapma pozitif olmalı.')
  const z = (x - mean) / sigma
  const t = Math.abs(z)
  const phi = Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI)
  let tail = 0
  if (t < 2) {
    let term = t, series = t
    for (let k = 1; k < 30; k++) {
      term *= t * t / (2 * k + 1)
      series += term
    }
    tail = .5 - phi * series
  } else {
    // Laplace continued fraction for the Mills ratio avoids cancellation in the tail.
    let fraction = 0
    for (let k = 120; k > 0; k--) fraction = k / (t + fraction)
    tail = phi / (t + fraction)
  }
  return { density: phi / sigma, lower: z < 0 ? tail : 1 - tail, upper: z < 0 ? 1 - tail : tail }
}

export const bases = { DEC: 10, BIN: 2, OCT: 8, HEX: 16 }
export const logicOps = ['Dönüştür', 'AND', 'OR', 'XOR', 'NOT', 'XNOR', 'NAND', 'NOR']
export function radix(input: string, base: number) {
  const text = input.trim().toUpperCase()
  if (!text || [...text].some(d => !'0123456789ABCDEF'.slice(0, base).includes(d)))
    throw Error('Seçilen tabana uygun bir sayı girin.')
  const n = parseInt(text, base)
  if (n > 0xffffffff) throw Error('Sayı 32 bit aralığını aşıyor.')
  return n
}

export function logic(op: string, a: number, b: number) {
  switch (op) {
    case 'AND': return (a & b) >>> 0
    case 'OR': return (a | b) >>> 0
    case 'XOR': return (a ^ b) >>> 0
    case 'NOT': return (~a) >>> 0
    case 'XNOR': return (~(a ^ b)) >>> 0
    case 'NAND': return (~(a & b)) >>> 0
    case 'NOR': return (~(a | b)) >>> 0
    default: return a
  }
}
