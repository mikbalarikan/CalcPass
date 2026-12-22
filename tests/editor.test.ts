import test from 'node:test'
import assert from 'node:assert/strict'
import { closeGroups, insert, restore } from '../src/editor'

test('Geçmişte örtük çarpma ve saklanan değerler', () => {
  const entry = { ans:'3', memory:'-2', variables:{ B:'5', X:'7' } }
  assert.equal(restore({ ...entry, expr:'2Ans+2m+3B' }), '2(3)+2(-2)+3(5)')
  assert.equal(restore({ ...entry, expr:'sum(x;1;B)' }), 'sum(x;1;(5))')
})

test('Girişi düzeltme ve seçim', () => {
  assert.deepEqual(insert('12', 1, 1, '+', false), { text: '1+2', cursor: 2 })
  assert.equal(insert('26', 0, 2, 'sin(', false).text, 'sin(26)')
  assert.equal(insert('512', 1, 3, '⌫', false).text, '5')
  assert.equal(closeGroups('sqrt(5+sin(3'), 'sqrt(5+sin(3))')
  assert.equal(closeGroups(')('), ')(')
})
test('Sonuçtan devam ya da yeni işlem', () => {
  assert.equal(insert('3+2', 3, 3, '^2', true).text, 'Ans^2')
  assert.equal(insert('3+2', 3, 3, '7', true).text, '7')
  assert.equal(insert('2', 1, 1, 'π', false).text, '2×π')
  assert.equal(insert('2', 1, 1, 'e', false).text, '2×e')
  assert.equal(insert('e', 1, 1, '2', false).text, 'e×2')
})
