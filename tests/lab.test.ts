import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { runLab } from '../src/labMath'
import type { Angle } from '../src/types'

function graph(expression: string, angle: Angle = 'DEG', min = -4, max = 4, step = 1) {
  const result = runLab({ view: 'graph', expression, angle, min, max, step })
  assert.equal(result.view, 'graph')
  return result
}

function sequence(expression: string, start: number, view: 'iteration' | 'solve' = 'iteration') {
  const result = runLab({ view, expression, angle: 'RAD', start })
  assert.notEqual(result.view, 'graph')
  if (result.view === 'graph') throw Error('Beklenmeyen sonuç')
  return result
}

test('√5 dersindeki değerleri yuvarlamadan saklar ve kalanı verir', () => {
  const { rows, status } = sequence('(x+5/x)/2', 2.5)
  assert.equal(status, 'converged')
  assert.deepEqual(rows.slice(0, 3).map(r => r.x), [2.5, 2.25, 2.236111111111111])
  assert.equal(rows[1].residual, 0.0625)
  assert.ok(Math.abs(rows.at(-1)!.x - Math.sqrt(5)) < 1e-13)
})

test('Sabit nokta yönteminde döngü, başlangıç noktası ve sınır', () => {
  assert.equal(sequence('5/x', 2.5).status, 'cycle')
  assert.equal(sequence('x', -2).status, 'converged')
  assert.equal(sequence('1/x', 0).status, 'domain')
  assert.equal(sequence('x+1', 0).status, 'limit')
  assert.throws(() => sequence('x', NaN), /başlangıç/i)
})

test('Newton yönteminde iki kök, tam çözüm, sıfır türev ve asimptot', () => {
  for (const sign of [1, -1]) {
    const result = sequence('x^2-5', sign * 2.5, 'solve')
    assert.equal(result.status, 'converged')
    assert.ok(Math.abs(result.rows.at(-1)!.x - sign * Math.sqrt(5)) < 1e-12)
  }
  assert.equal(sequence('x^2', 0, 'solve').rows.length, 1)
  assert.equal(sequence('x^2+1', 0, 'solve').status, 'flat')
  assert.notEqual(sequence('1/x', 2, 'solve').status, 'converged')
})

test('Grafikte 1/x ve tan asimptotlarını keser', () => {
  const shifted = graph('1/(x-0,13)')
  assert.ok(shifted.samples.some((p, i, all) => i > 0 && p.x > 0.13 && all[i - 1].x < 0.13 && p.cut))
  const tangent = graph('tan(x)', 'DEG', 85, 94, 1)
  assert.equal(tangent.table[5].y, null)
  assert.ok(tangent.samples.some(p => p.cut || p.y === null))
  assert.equal(graph('1/x').table[4].y, null)
})

test('Grafikte geçersiz noktalar, açı ve sabit işlevler', () => {
  assert.equal(graph('sqrt(x)').table[0].y, null)
  assert.equal(graph('ln(x)').table[4].y, null)
  assert.equal(graph('5').table[1].y, 5)
  assert.ok(Math.abs(graph('sin(x)', 'RAD', 0, Math.PI, Math.PI / 2).table[1].y! - 1) < 1e-12)
  assert.throws(() => graph('sqrt(x)', 'DEG', -3, -1), /gerçel/)
})

test('Tablo kesirli adımları ve aralık sınırlarını denetler', () => {
  assert.equal(graph('x', 'DEG', 0, 0.3, 0.1).table.length, 4)
  assert.equal(graph('1/x', 'DEG', -0.3, 0.3, 0.1).table[3].y, null)
  assert.throws(() => graph('x', 'DEG', 0, 2, 0), /adım/i)
  assert.throws(() => graph('x', 'DEG', 1, -1, 1), /aralık/i)
  assert.throws(() => graph('x', 'DEG', 1, 3, 1e-20), /satır/)
})
