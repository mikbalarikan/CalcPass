import * as math from 'mathjs'
import type { Angle, Options, Result } from './types'
import { differentiate, integrate } from './engineNumeric'
import { notation } from './notation'

type Value = number | math.Complex
type Evaluate = (x: number) => Value
const imaginary = math.complex(0, 1)

// Several math.js overloads separate real and complex arguments.
function unary(fn: { (a: number): unknown; (a: math.Complex): unknown }, a: Value) {
  return checked(typeof a === 'number' ? fn(a) : fn(a))
}

function checked(n: unknown): Value {
  if (typeof n === 'number' && Number.isFinite(n)) return n === 0 ? 0 : n
  if (math.isComplex(n) && Number.isFinite(n.re) && Number.isFinite(n.im)) return n.im === 0 ? n.re : n
  throw Error('Tanımsız sonuç veya sayı aralığı aşıldı.')
}

function real(n: Value): number {
  if (typeof n !== 'number') throw Error('Bu işlem için gerçel sayı girin.')
  return n
}

function integer(n: Value): number {
  if (!Number.isSafeInteger(n)) throw Error('Bu işlem için geçerli bir tam sayı girin.')
  return real(n)
}

function divide(a: Value, b: Value) {
  if (b === 0) throw Error('Sıfıra bölünemez.')
  return checked(math.divide(a, b))
}

function exponential(a: Value) {
  if (typeof a === 'number') return checked(Math.exp(a))
  // Keep exact quarter turns on the axes without rounding unrelated small
  // components. In particular, Euler's identity must not leave a stray 1e-16i.
  const q = a.im / (Math.PI / 2)
  if (!Number.isSafeInteger(q)) return checked(math.exp(a))
  const r = Math.exp(a.re)
  return checked([r, math.complex(0,r), -r, math.complex(0,-r)][((q % 4) + 4) % 4])
}

function power(a: Value, b: Value) {
  if (a === 0 && b === 0) throw Error('0⁰ tanımsızdır.')
  if (typeof a === 'number' && typeof b === 'number' && (a >= 0 || Number.isInteger(b))) return checked(a ** b)
  if (a === Math.E) return exponential(b)
  if (b === 0.5) return unary(math.sqrt, a)
  if (typeof b === 'number' && Number.isSafeInteger(b)) {
    let base = b < 0 ? divide(1,a) : a
    let y: Value = 1
    for (let k = Math.abs(b); k > 0; k = Math.floor(k / 2)) {
      if (k % 2) y = checked(math.multiply(y,base))
      if (k > 1) base = checked(math.multiply(base,base))
    }
    return y
  }
  return checked(math.pow(a, b))
}

function factorial(n: Value) {
  let k = integer(n)
  if (k < 0 || k > 170) throw Error('Faktöriyel için 0 ile 170 arasında bir tam sayı girin.')
  let result = 1
  for (; k > 1; --k) result *= k
  return result
}

function choices(n: number, r: number, combinations: boolean) {
  if (n < r || r < 0) throw Error('0 ≤ r ≤ n olmalı.')
  const k = combinations ? Math.min(r, n - r) : r
  if (k > 1024) throw Error('Sonuç sayı aralığını aşıyor.')
  let count = 1n
  for (let j = 1; j <= k; j++) {
    count *= BigInt(n - j + 1)
    if (combinations) count /= BigInt(j)
    if (!Number.isFinite(Number(count))) throw Error('Sonuç sayı aralığını aşıyor.')
  }
  return Number(count)
}

function functions(angle: Angle) {
  const quarter = { DEG: 90, RAD: Math.PI / 2, GRAD: 100 }[angle]
  const factor = Math.PI / 2 / quarter
  const radians = (v: Value) => checked(math.multiply(v, factor))
  const fromRad = (v: unknown) => divide(checked(v), factor)
  function trig(fn: 'sin' | 'cos' | 'tan', v: Value) {
    if (typeof v !== 'number') return unary({ sin: math.sin, cos: math.cos, tan: math.tan }[fn], radians(v))
    const q = v / quarter
    if (Number.isSafeInteger(q)) {
      const i = ((q % 4) + 4) % 4
      if (fn === 'tan' && i % 2) throw Error('Bu açıda tanjant tanımsız.')
      if (fn === 'tan') return 0
      return (fn === 'sin' ? [0, 1, 0, -1] : [1, 0, -1, 0])[i]
    }
    return Math[fn]((angle === 'RAD' ? v : v % (quarter * 4)) * factor)
  }

  type Action = (a: Value, b: Value, c: Value) => unknown
  type Entry = [number, Action, number?]
  const table: Record<string, Entry> = {
    sin: [1, a => trig('sin', a)], cos: [1, a => trig('cos', a)], tan: [1, a => trig('tan', a)],
    sec: [1, a => divide(1, trig('cos', a))], csc: [1, a => divide(1, trig('sin', a))],
    cot: [1, a => divide(trig('cos', a), trig('sin', a))],
    asin: [1, a => fromRad(unary(math.asin,a))], acos: [1, a => fromRad(unary(math.acos,a))],
    atan: [1, a => fromRad(math.atan(a))],
    atan2: [2, (a,b) => {
      if (a === 0 && b === 0) throw Error('Orijinde açı tanımsız.')
      return fromRad(Math.atan2(real(a), real(b)))
    }],
    asec: [1, a => fromRad(unary(math.acos,divide(1,a)))], acsc: [1, a => fromRad(unary(math.asin,divide(1,a)))],
    acot: [1, a => fromRad(Math.atan2(1, real(a)))],
    sinh: [1, a => unary(math.sinh,a)], cosh: [1, a => unary(math.cosh,a)], tanh: [1, a => unary(math.tanh,a)],
    asinh: [1, a => math.asinh(a)], acosh: [1, a => unary(math.acosh,a)], atanh: [1, a => unary(math.atanh,a)],
    log: [1, (a,b) => {
      if (b === undefined) return math.log10(a)
      if (real(b) <= 0 || b === 1) throw Error('Logaritma tabanı pozitif ve 1’den farklı olmalı.')
      return divide(checked(math.log(a)), Math.log(real(b)))
    }, 2],
    log10: [1, a => math.log10(a)], ln: [1, a => math.log(a)], exp: [1, exponential],
    sqrt: [1, a => unary(math.sqrt,a)], cbrt: [1, a => typeof a === 'number' ? Math.cbrt(a) : power(a, 1/3)],
    nthroot: [2, (a,b) => {
      if (b === 0) throw Error('Kök derecesi sıfır olamaz.')
      const n = real(b)
      if (typeof a === 'number' && a < 0 && Math.abs(n % 2) === 1) return -((-a) ** (1 / n))
      return power(a, 1 / n)
    }],
    abs: [1, a => math.abs(a)], sign: [1, a => Math.sign(real(a))],
    hypot: [2, (a,b) => Math.hypot(real(a), real(b))],
    floor: [1, a => Math.floor(real(a))], ceil: [1, a => Math.ceil(real(a))],
    round: [1, (a,b) => {
      if (b === undefined) return Math.round(real(a))
      const d = integer(b)
      if (d < 0 || d > 15) throw Error('Basamak sayısı 0 ile 15 arasında olmalı.')
      return Number(real(a).toFixed(d))
    }, 2],
    mod: [2, (a,b) => {
      if (b === 0) throw Error('Modül sıfır olamaz.')
      return math.mod(real(a), real(b))
    }],
    gcd: [2, (a,b) => math.gcd(integer(a), integer(b))],
    lcm: [2, (a,b) => integer(math.lcm(integer(a), integer(b)))],
    fact: [1, factorial],
    ncr: [2, (a,b) => choices(integer(a), integer(b), true)],
    npr: [2, (a,b) => choices(integer(a), integer(b), false)],
    rand: [0, () => Math.random()],
    randint: [2, (a,b) => {
      const low = integer(a), range = integer(b) - low + 1
      if (range < 1 || !Number.isSafeInteger(range)) throw Error('Geçerli bir alt ve üst sınır girin.')
      return low + Math.floor(Math.random() * range)
    }],
    re: [1, a => typeof a === 'number' ? a : a.re], im: [1, a => typeof a === 'number' ? 0 : a.im],
    conj: [1, a => math.conj(a)],
    arg: [1, a => {
      if (a === 0) throw Error('Sıfırın açısı tanımsız.')
      return fromRad(math.arg(a))
    }],
    polar: [2, (a,b) => math.complex(real(a) * real(trig('cos', real(b))), real(a) * real(trig('sin', real(b))))],
    deg: [3, (a,b,c) => {
      if (real(b) < 0 || real(b) >= 60 || real(c) < 0 || real(c) >= 60) throw Error('Dakika ve saniye 0 ile 60 arasında olmalı.')
      return (real(a) < 0 ? -1 : 1) * (Math.abs(integer(a)) + integer(b) / 60 + real(c) / 3600)
    }]
  }
  return table
}

function syntax(expression: string): math.MathNode {
  if (!expression.trim()) throw Error('Bir ifade girin.')
  if (expression.length > 512) throw Error('İfade çok uzun. En fazla 512 karakter girin.')
  const input = expression.replace(/[−–]/g,'-').replace(/[×·⋅]/g,'*').replace(/÷/g,'/')
    .replace(/(sin|cos|tan|sec|csc|cot)⁻¹/gi,'a$1').replace(/⁻¹/g,'^(-1)')
    .replace(/[Σ∑]/g,'sum').replace(/∏/g,'prod').replace(/∫/g,'integral')
    .replace(/²/g,'^2').replace(/³/g,'^3').replace(/,/g,'.').replace(/;/g,',')
    .replace(/([√∛])\s*(?:(?=\()|(-?(?:\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+|[a-zA-Z]+|π)))/g,
      (_, root, arg) => (root === '√' ? 'sqrt' : 'cbrt') + (arg ? '(' + arg + ')' : ''))
    .replace(/π/g, ' pi ').replace(/\b0x\b/gi,'0*x')
  if (/[^a-zA-Z0-9()^!+*/.,% \t-]/.test(input)) throw Error('Geçersiz karakter. Parametreleri noktalı virgülle ayırın.')
  if (/\.\d*\./.test(input)) throw Error('Ondalık için virgül, parametreler için noktalı virgül kullanın.')
  try {
    // Reserve the parser's postfix transpose token for percentages. Its native
    // % is ambiguous before + or - (it can mean a remainder). We only walk the
    // syntax tree below, never call node.evaluate(), compile() or user code.
    return math.parse(input.replace(/%/g, "'"))
  } catch {
    throw Error('Yazımı, parantezleri ve parametre ayraçlarını kontrol edin.')
  }
}

function readMemory(s: string) {
  if (s.length > 100) throw Error('Bellek değeri geçersiz.')
  if (Number.isFinite(Number(s))) return Number(s)
  if (/^[\d.Ee+i-]+$/.test(s)) {
    try { return checked(math.complex(s)) } catch { /* report below */ }
  }
  throw Error('Bellek değeri geçersiz.')
}

function compile(tree: math.MathNode, angle: Angle, options?: Options): Evaluate {
  const actions = functions(angle)
  let nodes = 0
  function symbol(name: string, variable: boolean): Evaluate {
    switch (name) {
      case 'pi': return () => Math.PI
      case 'e': return () => Math.E
      case 'i': return () => imaginary
      case 'x':
        if (variable) return x => x
        if (!options?.variables?.X) throw Error('STO ile x’e değer verin veya Grafik aracını açın.')
        return () => readMemory(options.variables!.X)
      case 'a': case 'b': case 'c': case 'd': case 'f': case 'y': case 'z': {
        const key = name.toUpperCase()
        const saved = options?.variables?.[key]
        if (!saved) throw Error(options ? 'STO ile ' + key + ' için bir değer kaydedin.' : 'Bu araçta yalnız x değişkeni kullanılabilir.')
        const value = readMemory(saved)
        return () => value
      }
      case 'm': case 'ans': {
        if (!options) throw Error('Bu işlemde Ans veya M kullanılamaz.')
        const value = readMemory(name === 'm' ? options.memory : options.ans)
        return () => value
      }
      default: throw Error('Bilinmeyen simge: ' + name)
    }
  }

  function walk(n: math.MathNode, depth: number, variable: boolean, numerical: boolean): Evaluate {
    if (++nodes > 256 || depth > 48) throw Error('İfade çok karmaşık. Daha küçük adımlara ayırın.')
    const child = (arg: math.MathNode) => walk(arg, depth+1, variable, numerical)
    if (math.isConstantNode(n)) {
      const value = checked(n.value)
      return () => value
    }
    if (math.isParenthesisNode(n)) return child(n.content)
    if (math.isSymbolNode(n)) return symbol(n.name.toLowerCase(), variable)
    if (math.isOperatorNode(n)) {
      const [a,b] = n.args.map(child)
      const rhs = n.args[1]
      const relative = math.isOperatorNode(rhs) && String(rhs.fn) === 'ctranspose'
      switch (String(n.fn)) {
        case 'unaryPlus': return a
        case 'unaryMinus': return x => checked(math.unaryMinus(a(x)))
        case 'add': case 'subtract': return x => {
          const left = a(x)
          const right = relative ? checked(math.multiply(left,b(x))) : b(x)
          return checked(n.fn === 'add' ? math.add(left,right) : math.subtract(left,right))
        }
        case 'multiply': return x => checked(math.multiply(a(x),b(x)))
        case 'divide': return x => divide(a(x),b(x))
        case 'pow': return x => power(a(x),b(x))
        case 'factorial': return x => factorial(a(x))
        case 'ctranspose': return x => divide(a(x),100)
        default: throw Error('Desteklenmeyen işlem.')
      }
    }
    if (!math.isFunctionNode(n) || !math.isSymbolNode(n.fn)) throw Error('Desteklenmeyen ifade.')
    const fn = n.fn.name.toLowerCase()
    const args = n.args
    if (['pi','i','x','ans','e','m','a','b','c','d','f','y','z'].includes(fn) && args.length === 1) {
      const a = symbol(fn,variable), b = child(args[0])
      return x => checked(math.multiply(a(x),b(x)))
    }
    if (['diff','integral','sum','prod'].includes(fn)) {
      if (!options || numerical) throw Error('İç içe veya grafikte sayısal analiz kullanılamaz.')
      if (args.length !== (fn === 'diff' ? 2 : 3)) throw Error(fn + ' için parametre sayısını kontrol edin.')
      const formula = walk(args[0],depth+1,true,true)
      const [lo,hi] = args.slice(1).map(arg => walk(arg, depth+1, false, true))
      const f = (x: number) => real(formula(x))
      return x => {
        if (fn === 'diff') return checked(differentiate(f, real(lo(x))))
        if (fn === 'integral') return checked(integrate(f, real(lo(x)), real(hi(x))))
        const a = integer(lo(x)), b = integer(hi(x))
        if (b < a || b-a >= 10000) throw Error('Alt sınır üst sınırı aşmamalı. En fazla 10.000 terim seçin.')
        let result: Value = fn === 'sum' ? 0 : 1
        for (let i = a; i <= b; i++) {
          const term = formula(i)
          result = checked(fn === 'sum' ? math.add(result,term) : math.multiply(result,term))
        }
        return result
      }
    }
    if (!Object.hasOwn(actions,fn)) throw Error('Bilinmeyen işlev: ' + fn)
    if (fn.startsWith('rand') && (!options || numerical)) throw Error('Burada rastgele sayı kullanılamaz.')
    const [min, operation, max=min] = actions[fn]
    if (args.length < min || args.length > max) throw Error(fn + ' için parametre sayısını kontrol edin.')
    const [a,b,c] = args.map(child)
    return x => checked(operation(a?.(x),b?.(x),c?.(x)))
  }
  return walk(tree,0,!options,false)
}

/** Parse once for graphs, tables and root finding. Undefined points throw. */
export function compileReal(expression: string, angle: Angle): (x: number) => number {
  const fn = compile(syntax(expression), angle)
  return x => real(fn(real(checked(x))))
}

function fraction(value: number) {
  // Offer a small rational only if it reproduces the value to floating-point
  // precision. Never turn a rounded display such as sqrt(5) into a fraction.
  if (Number.isInteger(value)) return
  let p0 = 0, q0 = 1, p = 1, q = 0, x = Math.abs(value)
  for (let i = 0; i < 32; i++) {
    const a = Math.floor(x)
    ;[p0,p] = [p, a*p+p0]
    ;[q0,q] = [q, a*q+q0]
    if (q > 100000 || !Number.isSafeInteger(p)) return
    if (Math.abs(Math.abs(value) - p/q) <= 8 * Number.EPSILON * Math.abs(value)) {
      return q === 1 ? undefined : String(Math.sign(value) * p) + '/' + q
    }
    x = 1 / (x-a)
  }
}

function formatNumber(n: number, options: Options) {
  const digits = Math.max(1, Math.min(16, Math.trunc(options.digits) || 1))
  const [mantissa, exp] = n.toExponential(digits-1).split('e')
  switch (options.mode) {
    case 'fix': {
      const fixed = n.toFixed(Math.max(0, Math.min(16, options.digits)))
      return Number(fixed) === 0 ? fixed.replace('-', '') : fixed
    }
    case 'sci': return mantissa + 'e' + exp
    case 'eng': {
      const exponent = Math.floor(Number(exp) / 3) * 3
      const shift = Number(exp) - exponent
      return (Number(mantissa) * 10**shift).toFixed(Math.max(0,digits-shift-1)) + 'e' + exponent
    }
    default:
      if (Number(exp) >= digits || Number(exp) < -6) return Number(mantissa) + 'e' + exp
      return String(Number(n.toPrecision(digits)))
  }
}

export function calculate(expression: string, options: Options): Result {
  const tree = syntax(expression)
  const value = compile(tree, options.angle, options)(0)
  const formula = notation(tree)
  const fmt = (v: number) => formatNumber(v,options).replace('.',',')
  if (typeof value === 'number') {
    return { display: fmt(value), raw: String(value), real: value, fraction: fraction(value), formula }
  }
  const { re, im } = value
  const a = re === 0 ? '' : fmt(re)
  const sign = im < 0 ? (a ? ' − ' : '−') : (a ? ' + ' : '')
  const b = Math.abs(im) === 1 ? '' : fmt(Math.abs(im))
  return { raw: String(re) + (im > 0 ? '+' : '') + im + 'i', display: a + sign + b + 'i', formula }
}
