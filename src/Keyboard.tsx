import { ArrowLeft, ArrowRight, Delete, Undo2, Redo2, BookOpen } from 'lucide-react'
import type { ReactNode } from 'react'

type Key = [string, ReactNode?, string?, string?]
const scientific: Key[] = [
  ['shift', <>2<sup>nd</sup></>, 'İkinci işlevler', 'shift'], ['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['log(', 'log'], ['ln(', 'ln'],
  ['^2', 'x²', 'Kare'], ['^', <>x<sup>y</sup></>, 'Üs'], ['√(', '√', 'Karekök'], ['/', <span className="frac-key">ᵃ⁄<sub>b</sub></span>, 'Kesir'], ['('], [')'],
  ['π'], ['e'], ['!', 'x!', 'Faktöriyel'], ['%', '%', 'Yüzde'], ['integral(', '∫', 'Belirli integral'], ['catalog', <><BookOpen size={16}/> f(x)</>, 'Fonksiyonlar', 'catalog'],
]
const secondary: Key[] = [
  scientific[0], ['asin(', 'sin⁻¹'], ['acos(', 'cos⁻¹'], ['atan(', 'tan⁻¹'], ['10^(', <>10<sup>x</sup></>], ['exp(', <>e<sup>x</sup></>],
  ['^3', 'x³'], ['nthRoot(', 'ⁿ√'], ['cbrt(', '∛'], ['^(-1)', 'x⁻¹'], ['abs(', '|x|'], [';', ';', 'Parametre ayırıcı'],
  ['i'], ['rand()', 'Ran#'], ['nPr(', 'nPr'], ['nCr(', 'nCr'], ['diff(', 'd/dx'], ['sum(', 'Σ'],
]
const numbers: Key[] = [
  ['7'],['8'],['9'],['⌫', <Delete size={23}/>, 'Geri sil', 'delete'],['AC','AC','Tümünü temizle','clear'],
  ['4'],['5'],['6'],['×',undefined,'Çarp','op'],['÷',undefined,'Böl','op'],
  ['1'],['2'],['3'],['+',undefined,'Topla','op'],['−',undefined,'Çıkar','op'],
  ['0'],[',',undefined,'Ondalık virgül'],['×10^',<>×10<sup>x</sup></>,'Onun kuvveti','small'],['Ans','Ans','Son sonuç','small'],['=', '=', 'Hesapla', 'equals'],
]
const memory: Key[] = [
  ['MC',undefined,'Belleği temizle'],['MR',undefined,'Belleği getir'],['M+',undefined,'Belleğe ekle'],['M−',undefined,'Bellekten çıkar'],
  ['STO',undefined,'Değişkenler'], ['undo',<Undo2/>, 'Geri al'], ['redo',<Redo2/>, 'Yinele'], ['prev',<ArrowLeft/>, 'Sola git'],['next',<ArrowRight/>, 'Sağa git'],
]
export default function Keyboard({ shift, press, canUndo, canRedo }: {
  shift: boolean; press: (code: string) => void; canUndo: boolean; canRedo: boolean
}) {
  function key([code, label, hint, style]: Key) {
    const disabled = (code === 'undo' && !canUndo) || (code === 'redo' && !canRedo)
    return <button key={code} type="button" data-code={code} title={hint || code}
      aria-label={hint || code} aria-pressed={code === 'shift' ? shift : undefined}
      disabled={disabled} className={style}
      onMouseDown={e => e.preventDefault()} onClick={() => press(code)}><span>{label ?? code}</span></button>
  }
  return <>
    <div className="memory-bar">{memory.map(key)}</div>
    <div className="keypad sci">{(shift ? secondary : scientific).map(key)}</div>
    <div className="keypad nums">{numbers.map(key)}</div>
  </>
}
