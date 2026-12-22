type RealFunction = (x: number) => number

// Nonuniform panels reduce aliasing when a periodic input happens to match
// the initial sampling grid. Each is then independently refined.
export function integrate(f: RealFunction, a: number, b: number): number {
  if (a === b) return 0
  let remaining = 98_304
  const sample = (x: number) => {
    if (--remaining < 0) throw Error('İntegral yakınsamadı. Aralığı daraltın.')
    return f(x)
  }
  function panel(l: number, r: number, fl: number, fm: number, fr: number, tol: number, depth: number): number {
    const mid = l + (r - l) / 2
    const yl = sample((l + mid) / 2), yr = sample((mid + r) / 2)
    const coarse = (r - l) / 6 * (fl + 4 * fm + fr)
    const fine = (r - l) / 12 * (fl + 4 * yl + 2 * fm + 4 * yr + fr)
    if (Math.abs(fine - coarse) <= 15 * (tol + 1e-11 * Math.abs(fine))) {
      return fine + (fine - coarse) / 15
    }
    if (!depth || mid === l || mid === r) throw Error('İntegral yakınsamadı. Süreksizlikleri kontrol edin.')
    return panel(l, mid, fl, yl, fm, tol / 2, depth - 1)
      + panel(mid, r, fm, yr, fr, tol / 2, depth - 1)
  }
  let sum = 0, l = a, fl = sample(l)
  const panels = 11
  for (let k = 1; k <= panels; k++) {
    const u = k / panels
    const r = k === panels ? b : a + (b - a) * (u + .04 * Math.sin(2 * Math.PI * u))
    const fr = sample(r)
    sum += panel(l, r, fl, sample((l + r) / 2), fr, 1e-11 / panels, 20)
    l = r
    fl = fr
  }
  return sum
}

export function differentiate(f: RealFunction, x: number): number {
  const y = f(x)
  let h = (Math.abs(x) || 1) * 1e-3
  let prev = NaN
  for (let k = 0; k < 20; k++, h /= 2) {
    if (x + h === x || x - h === x) break
    let l, r, ll, rr
    try {
      l = f(x - h)
      r = f(x + h)
      ll = f(x - 2 * h)
      rr = f(x + 2 * h)
    } catch {
      // A wide stencil may reach past the function's domain near a boundary.
      prev = NaN
      continue
    }
    const d = (8 * (r - l) - (rr - ll)) / (12 * h)
    // Opposite one-sided estimates also need to agree, e.g. reject |x| at 0.
    const gap = ((4 * (r - y) - (rr - y)) + (4 * (l - y) - (ll - y))) / (2 * h)
    const scale = Math.max(1, Math.abs(d))
    if (Math.abs(d - prev) < 1e-8 * scale && Math.abs(gap) < 1e-6 * scale) return d
    prev = d
  }
  throw Error('Türev hesaplanamadı. Noktayı kontrol edin.')
}
