import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'mathjs'
import { notation } from '../src/notation'

const render = (s: string) => notation(parse(s))

test('İç içe kesirler ve Türkçe ondalık gösterim', () => {
  assert.deepEqual(render('(5/2.5+2.5)/2'), [
    'mfrac', ['mrow', ['mfrac', ['mn','5'], ['mn','2,5']], ['mo','+'], ['mn','2,5']], ['mn','2'],
  ])
  assert.deepEqual(render('(5/Ans+Ans)/2'), [
    'mfrac', ['mrow', ['mfrac', ['mn','5'], ['mi','Ans']], ['mo','+'], ['mi','Ans']], ['mn','2'],
  ])
})

test('Kök, üs, sanal birim, sabit ve yüzde', () => {
  assert.deepEqual(render('sqrt(5)'), ['msqrt', ['mn','5']])
  assert.deepEqual(render('nthRoot(32,5)'), ['mroot', ['mn','32'], ['mn','5']])
  assert.deepEqual(render('2i'), ['mrow', ['mn','2'], ['mi','i']])
  assert.deepEqual(render('pi^2'), ['msup', ['mi','π'], ['mn','2']])
  assert.deepEqual(render("10'"), ['mrow', ['mn','10'], ['mo','%']])
  assert.notDeepEqual(render('(-2)^2'), render('-2^2'))
  assert.notDeepEqual(render('(2+3)*5'), render('2+3*5'))
})

test('Analiz gösterimi ve işçi iletisinin serileştirilebilmesi', () => {
  for (const [s, tag] of [['diff(x^2,2)', 'msub'], ['integral(x^2,0,1)', 'msubsup'],
    ['sum(x,1,3)', 'munderover'], ['prod(x,1,3)', 'munderover']]) {
    const tree = render(s)
    assert.deepEqual(JSON.parse(JSON.stringify(tree)), tree)
    assert.ok(JSON.stringify(tree).includes('"' + tag + '"'))
  }
  assert.throws(() => render('a=3'))
})
