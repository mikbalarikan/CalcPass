import assert from 'node:assert/strict'
import test from 'node:test'
import {
  convert, polynomial, solve, numbers, stats, regression, fit, gaussian, matrixOperation, vectorOperation, logic, radix
} from '../src/toolMath'

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) <= 1e-11 * Math.max(1, Math.abs(expected)), String(actual))

test('unit conversions retain signs, dimensions and zero points', () => {
  near(convert(36, 'Hız', 'km/sa', 'm/sn'), 10)
  near(convert(-40, 'Sıcaklık', '°C', '°F'), -40)
  near(convert(273.15, 'Sıcaklık', 'K', '°F'), 32)
  near(convert(1, 'Alan', 'cm²', 'mm²'), 100)
  near(convert(1, 'Hacim', 'L', 'm³'), .001)
  near(convert(1, 'Uzunluk', 'in', 'mm'), 25.4)
})

test('polynomials include conjugates and handle repeated and ill-scaled roots', () => {
  assert.deepEqual(polynomial([1, 0, 1]), [[0, 1], [0, -1]])
  assert.deepEqual(polynomial([1, -4, 4]), [[2, 0]])
  const cubic = polynomial([1, -6, 11, -6])
  assert.equal(cubic.length, 3)
  cubic.forEach(([x, i], n) => { near(x, n + 1); near(i, 0) })
  const complex = polynomial([1, 0, 0, -8])
  assert.equal(complex.length, 3)
  near(complex[1][1], Math.sqrt(3))
  near(polynomial([1, -1e10, 1])[0][0], 1e-10)
  assert.equal(polynomial([1, -1e6, 2e6, -1e6]).length, 3)
  near(polynomial([1, 0, 1, 1e-20])[0][0] * 1e20, -1)
  assert.throws(() => polynomial([0, 1, 1]))
})

test('cubic root multiplicities on integer triples', () => {
  for (let i = -5; i <= 5; i++) for (let j = i; j <= 5; j++) for (let k = j; k <= 5; k++) {
    const expected = [...new Set([i, j, k])]
    const found = polynomial([1, -i-j-k, i*j+i*k+j*k, -i*j*k])
    assert.equal(found.length, expected.length)
    found.forEach(([r, im], n) => { near(r, expected[n]); near(im, 0) })
  }
})

test('linear systems use pivoting and reject nonunique solutions', () => {
  assert.deepEqual(solve([[0, 2], [2, 1]], [4, 8]), [3, 2])
  assert.throws(() => solve([[1, 2], [2, 4]], [1, 2]))
  assert.deepEqual(solve([[1, 0, 0], [0, 1, 0], [1, 1, 1]], [1, 2, 6]), [1, 2, 3])
})

test('matrix arithmetic and singular determinant', () => {
  const a = [[1, 2], [3, 4]]
  assert.deepEqual(matrixOperation('A × B', a, a), [[7, 10], [15, 22]])
  assert.deepEqual(matrixOperation('Aᵀ', a), [[1, 3], [2, 4]])
  assert.equal(matrixOperation('det A', [[1, 0], [0, 0]]), 0)
  assert.throws(() => matrixOperation('A⁻¹', [[1, 2], [2, 4]]))
  const inverse = matrixOperation('A⁻¹', a) as number[][]
  near(inverse[0][0], -2)
  near(inverse[1][0], 1.5)
})

test('vector products and angle modes', () => {
  const a = [1, 0, 0], b = [0, 1, 0]
  assert.deepEqual(vectorOperation('A × B', a, b, 'DEG'), [0, 0, 1])
  assert.equal(vectorOperation('A · B', a, b, 'DEG'), 0)
  assert.equal(vectorOperation('Açı', a, b, 'GRAD'), 100)
  assert.equal(vectorOperation('Açı', a, b, 'RAD'), Math.PI / 2)
  assert.equal(vectorOperation('Açı', [1, 1], [1, 1], 'DEG'), 0)
  assert.throws(() => vectorOperation('Açı', [0, 0], [1, 1], 'DEG'))
})

test('descriptive statistics, regression and normal tails', () => {
  const x = numbers('2  4; 6\n8')
  assert.deepEqual(numbers('1,5; -0.2; 1e3'), [1.5, -.2, 1000])
  assert.throws(() => numbers('1 + 2'))
  assert.throws(() => numbers('  '))
  const result = stats(x)
  near(result.mean, 5)
  near(result.sample, Math.sqrt(20 / 3))
  near(result.population, Math.sqrt(5))
  near(regression(x, [5, 9, 13, 17]).slope, 2)
  assert.throws(() => regression([1, 1], [2, 3]))
  near(gaussian(1.96, 0, 1).lower, 0.97500210485178)
  near(gaussian(0, 0, 2).density, 0.1994711402007)
  assert.throws(() => gaussian(0, 0, 0))
})

test('seven regression models, predictions and invalid domains', () => {
  const x = [1, 2, 3, 4, 5]
  const models: [string, (t: number) => number][] = [
    ['Doğrusal', t => 2 + 3 * t],
    ['Parabolik', t => 2 + 3 * t - .5 * t * t],
    ['Logaritmik', t => 2 + 3 * Math.log(t)],
    ['Doğal üstel', t => 2 * Math.exp(.3 * t)],
    ['Üstel', t => 2 * 3 ** t],
    ['Kuvvet', t => 2 * t ** 3],
    ['Ters', t => 2 + 3 / t],
  ]
  for (const [name, f] of models) {
    const result = fit(name, x, x.map(f))
    near(result.a, 2)
    near(result.predict(7), f(7))
  }
  assert.throws(() => fit('Logaritmik', [0, 1], [1, 2]))
  assert.throws(() => fit('Parabolik', [1, 1, 2], [1, 2, 3]))
  assert.throws(() => fit('Kuvvet', [1, 2], [-1, 2]))
})

test('base logic accepts only valid unsigned 32-bit numerals', () => {
  assert.equal(radix('ff', 16), 255)
  assert.equal(logic('NOT', 0, 0), 4294967295)
  assert.equal(logic('XOR', 255, 240), 15)
  assert.throws(() => radix('100000000', 16))
  assert.throws(() => radix('102', 2))
})

test('Derece, dakika ve saniye gösteriminde yuvarlama ve işaret', async () => {
  const { dms } = await import('../src/toolMath')
  assert.equal(dms(12.99999999999), '13° 0′ 0″')
  assert.equal(dms(-.125), '−0° 7′ 30″')
})
