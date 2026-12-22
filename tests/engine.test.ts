import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, compileReal } from '../src/engine'
import type { Options } from '../src/types'

const opts: Options = { angle:'DEG', ans:'0', memory:'0', digits:12, mode:'auto' }
const calc = (s:string, o:Partial<Options>={}) => calculate(s, {...opts, ...o})
const close = (actual:number | undefined, expected:number, tolerance=1e-12) => {
  assert.ok(actual !== undefined && Math.abs(actual-expected)<=tolerance*Math.max(1, Math.abs(expected)), `${actual} ≉ ${expected}`)
}

test('Turkish input, precedence, percent and natural notation', () => {
  for(const [s,v] of Object.entries({
    '1,5 × (2.5 − 0,5) ÷ 2':1.5, '-2^2':-4, '(-2)²':4, '2^3^2':512, '2^-3':0.125,
    '2π+π(2)':4*Math.PI, '3√5':3*Math.sqrt(5), '∛(-8)':-2, '2(1+3)':8, '3!+4!':30,
    '200+10%':220, '200−10%':180, '200×10%':20, '12%+1':1.12, '10%':0.1,
    '3e-4 + 2E-5':0.00032, 'M+Ans':9
  })) close(calc(s, {ans:'4',memory:'5'}).real, v)
  assert.equal(calc('0,1+0,2').display,'0,3')
  assert.equal(calc('1/3+1/6').fraction, '1/2')
  assert.equal(calc('sqrt(5)').fraction, undefined)
  assert.equal(calc('pi').fraction, undefined)
})

test('Ans keeps full precision through the five square root iteration',()=>{
  let ans = calc('2,5').raw
  for(const expected of [2.25, 2.236111111111111, 2.236067977915804, Math.sqrt(5)]) {
    const y = calc('(5/Ans+Ans)/2', {ans,mode:'fix',digits:2})
    close(y.real,expected)
    ans = y.raw
  }
})

test('direct and inverse angles, poles, hyperbolics',()=>{
  for(const [angle,right] of [['DEG',90],['RAD',Math.PI/2],['GRAD',100]] as const) {
    close(calc(`sin(${right})`,{angle}).real,1)
    close(calc('asin(0,5)',{angle}).real,right/3)
    close(calc('atan2(1;-1)',{angle}).real,1.5*right)
    close(calc('sinh(1)',{angle}).real, Math.sinh(1))
    close(calc('cosh(asinh(2))',{angle}).real, Math.sqrt(5))
    assert.throws(()=>calc(`tan(${right})`,{angle}))
  }
  assert.equal(calc('cos(90)').real,0)
  assert.equal(calc('sin(180)').real,0)
  close(calc('cot(45)+sec(60)+csc(30)').real,5)
  close(calc('asin(sin(45))').real,45)
  close(calc('sin⁻¹(0,5)').real,30)
  assert.throws(()=>calc('atan2(0;0)'))
  assert.throws(()=>calc('tan(π/2)',{angle:'RAD'}))
})

test('logarithms, probability, arithmetic and roots',()=>{
  for(const [s,v] of Object.entries({
    'log(100)+ln(e)':3,'log(8;2)':3,'log10(0,01)':-2,'nthRoot(-8;3)':-2, 'abs(-4)':4,
    'nCr(6;2)':15, 'nPr(6;2)':30,'gcd(48;18)':6,'lcm(5;6)':30,'mod(17;5)':2,
    'round(3,456;2)':3.46,'floor(3,4)+ceil(4,3)':8,'0!':1,'nCr(1e6;999999)':1e6,
    'deg(45;30;0)':45.5,'randint(-2;-2)':-2
  })) close(calc(s).real,v)
  assert.ok(calc('rand()').real!>=0 && calc('rand()').real!<1)
})

test('complex values round-trip through memory and angles',()=>{
  const z=calc('(3+2i)(4−2i)')
  assert.equal(z.real,undefined)
  assert.equal(calc('re(Ans)',{ans:z.raw}).real,16)
  assert.equal(calc('im(M)',{memory:z.raw}).real,2)
  assert.equal(calc('√(-4)').display,'2i')
  assert.equal(calc('i^2').real,-1)
  close(calc('abs(3+4i)').real,5)
  close(calc('arg(-1+i)').real,135)
  close(calc('im(conj(2i))').real,-2)
  close(calc('im(polar(2;90))').real,2)
  close(calc('re((1+i)^2)').real,0)
  assert.equal(calc('e^(iπ)+1').real,0)
  assert.equal(calc('exp(i*π)+1').real,0)
  assert.equal(calc('(1+i)^4').real,-4)
  assert.equal(calc('im(Ans)',{ans:calc('1+1e-18i').raw}).real,1e-18)
})

test('bounded numerical operators and invalid domains',()=>{
  close(calc('integral(x^2;0;3)').real,9)
  close(calc('integral(cos(44*x);0;360)').real,0,1e-8)
  close(calc('integral(sin(22*x)^2;0;360)').real,180,1e-8)
  close(calc('integral(sin(x);π;0)',{angle:'RAD'}).real,-2,1e-9)
  close(calc('diff(x^3;2)').real,12,1e-8)
  close(calc('diff(sin(x);0)').real,Math.PI/180,1e-8)
  close(calc('diff(ln(x);1e-5)').real,1e5,1e-8)
  close(calc('sum(x^2;1;5)').real,55)
  close(calc('prod(x;1;5)').real,120)
  assert.throws(()=>calc('integral(1/x;-1;1)'))
  assert.throws(()=>calc('diff(abs(x);0)'))
  assert.throws(()=>calc('sum(x;1;100000000)'))
  assert.throws(()=>calc('sum(sum(x;1;10);1;10)'))
  assert.throws(()=>calc('integral(rand();0;1)'))
})

test('compileReal restricts variables, domains and state',()=>{
  const f=compileReal('x(x+1) − 2sin(x)','DEG')
  close(f(30),929)
  close(f(0),0)
  assert.throws(()=>compileReal('sqrt(x)','DEG')(-1))
  assert.throws(()=>compileReal('1/x','DEG')(0))
  for(const s of ['rand()','randint(0;1)','Ans','M','foo(x)','sum(x;1;10)']) assert.throws(()=>compileReal(s,'DEG'))
})

test('invalid syntax, unsupported operations and unbounded expressions fail',()=>{
  for(const s of ['','1,2,3','sin()','log(2;1)','ln(0)','1/0','2^1e20','(-1)!','3,5!','171!',
    'nPr(2;3)','nCr(2000000;1000000)','gcd(1,5;2)','randint(3;2)','1e999','x+1','y','unknown(2)',
    'x=5','2;3','[1;2]','1:100000','foo.bar','1 and 1','2 inch','constructor(1)','random()',
    'import(1)','parse(2)','1+'.repeat(300)+'1','('.repeat(100)+'1'+')'.repeat(100)]) assert.throws(()=>calc(s),s)
})

test('output precision and engineering notation never alter raw value',()=>{
  assert.equal(calc('1/3',{mode:'fix',digits:3}).display,'0,333')
  assert.equal(calc('3',{mode:'fix',digits:2}).display,'3,00')
  assert.equal(calc('-1e-6',{mode:'fix',digits:2}).display,'0,00')
  assert.equal(calc('1/3',{mode:'fix',digits:3}).raw,String(1/3))
  assert.match(calc('12345',{mode:'sci',digits:3}).display,/^1,23e\+?4$/)
  assert.match(calc('12345',{mode:'eng',digits:3}).display,/^12,3e\+?3$/)
  assert.match(calc('0,000012345',{mode:'eng',digits:3}).display,/^12,3e-6$/)
})

test('STO değişkenleri ve sayısal analizde bağımsız değişken', () => {
  const variables = { A: '2', B: '-4', X: '3', Y: '4', Z: '0+2i' }
  assert.equal(calc('A×X^2+B×Y', { variables }).real, 2)
  assert.equal(calc('sum(x;1;5)+X', { variables }).real, 18)
  assert.equal(calc('im(Z)', { variables }).real, 2)
  assert.throws(() => calc('C+1', { variables }))
})

test('Katalogdaki her örnek ve sabit gerçek motorda çalışır', async () => {
  const { groups, constants } = await import('../src/catalog')
  for (const [, expr] of [...Object.values(groups).flat()]) assert.ok(calc(expr).display)
  assert.equal(constants.length, 40)
  for (const [, , expr] of constants) assert.ok(calc(expr).real! > 0)
})
