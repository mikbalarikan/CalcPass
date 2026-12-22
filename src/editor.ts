type Edit = { text: string; cursor: number }
const continuation = /^[+*/×÷−^!%\-]/
export function insert(text: string, start: number, end: number, token: string, finished: boolean): Edit {
  if (finished) {
    text = continuation.test(token) ? 'Ans' : ''
    start = end = text.length
  }
  const left = text.slice(0, start)
  const selection = text.slice(start, end)
  const right = text.slice(end)
  if (token === '⌫') {
    const cut = start === end ? Math.max(0, start - 1) : start
    return { text: text.slice(0, cut) + right, cursor: cut }
  }
  if (selection && token.endsWith('(')) token += selection + ')'
  // A keypad press on e always means Euler's number. Literal scientific
  // notation such as 2e+3 is still accepted when typed or pasted as text.
  if (/(?:[0-9),.!%π]|Ans|M|[eixABCDFXYZ])$/.test(left) && /^(?:[a-zA-Zπ√]|\()/.test(token)) token = '×' + token
  if (/^(?:\d|[.,])/.test(token) && /(?:\)|π|Ans|M|[eix!%ABCDFXYZ])$/.test(left)) token = '×' + token
  return { text: left + token + right, cursor: left.length + token.length }
}

export function closeGroups(text: string) {
  let depth = 0
  for (const char of text) {
    if (char === '(') depth++
    if (char === ')' && --depth < 0) return text
  }
  return text + ')'.repeat(Math.min(depth, 25))
}
export const pretty = (s: string) => s.replaceAll('*', '×').replaceAll('/', '÷').replaceAll('-', '−')
  .replaceAll('sqrt(', '√(').replace(/\bpi\b/g, 'π').replace(/\.(?=\d)/g, ',')
export const literal = (raw: string) => /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(raw) ? raw : '(' + raw + ')'

export function restore(item: { expr: string; ans: string; memory: string; variables?: Record<string, string> }) {
  return item.expr.replace(/[a-z]+/gi, token => {
    const name = token.toUpperCase()
    if (name === 'X' && /(?:diff|integral|sum|prod)\s*\(/i.test(item.expr)) return token
    const value = name === 'ANS' ? item.ans : name === 'M' ? item.memory : item.variables?.[name]
    // A value after an implicit multiplier must not merge with its digits.
    return value ? '(' + value + ')' : token
  })
}
