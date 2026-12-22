import { createElement, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { FormulaNode } from './notation'

const safe = new Set(['mrow', 'mn', 'mi', 'mo', 'msup', 'msub', 'msqrt', 'mroot', 'mfrac', 'msubsup', 'munderover'])
function render(node: FormulaNode, key = 0): ReactNode {
  if (typeof node === 'string') return node
  const [tag, ...children] = node
  return safe.has(tag) ? createElement(tag, { key }, children.map(render)) : null
}

/** Prefer a full-height textbook formula. If either side needs more room,
 *  move it above the result, then fall back to scrolling plain text. */
export default function Natural({ formula, output }: { formula: FormulaNode; output: string }) {
  const ref = useRef<HTMLLabelElement>(null)
  useLayoutEffect(() => {
    const label = ref.current!
    const lcd = label.parentElement!
    const field = lcd.querySelector('input')!
    const answer = lcd.querySelector('output')!
    const math = label.firstElementChild as HTMLElement
    const layout = () => {
      const width = field.clientWidth
      const top = field.offsetTop
      const height = answer.offsetTop + answer.offsetHeight - top
      const space = width - answer.offsetWidth - 18
      const size = (w: number, h: number) => Math.min(1, w / Math.max(1, math.offsetWidth), (h - 3) / Math.max(1, math.offsetHeight))
      const side = size(space, height) >= .69
      const scale = side ? size(space, height) : size(width, field.clientHeight)
      label.dataset.visible = String(scale >= .56 && math.offsetWidth > 0)
      Object.assign(label.style, {
        top: top + 'px', left: field.offsetLeft + 'px',
        width: (side ? space : width) + 'px', height: (side ? height : field.clientHeight) + 'px',
        justifyContent: side ? 'flex-start' : 'flex-end',
      })
      math.style.transformOrigin = side ? 'left center' : 'right center'
      math.style.transform = 'scale(' + scale + ')'
    }
    layout()
    const observer = new ResizeObserver(layout)
    for (const element of [lcd, field, answer, math]) observer.observe(element)
    return () => observer.disconnect()
  }, [formula, output])
  return <label ref={ref} aria-hidden="true" className="natural" htmlFor="formula">
    <span>{createElement('math', { display: 'block' }, render(formula))}</span>
  </label>
}
