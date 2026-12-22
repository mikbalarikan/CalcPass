import * as math from 'mathjs'

// Plain structured-clone data for native MathML. Input names only become text.
export type FormulaNode = string | [string, ...FormulaNode[]]
const row = (...children: FormulaNode[]): FormulaNode => ['mrow', ...children]
const op = (value: string): FormulaNode => ['mo', value]
const id = (value: string): FormulaNode => ['mi', value]
const num = (value: string): FormulaNode => ['mn', value.replace('.', ',')]
const group = (item: FormulaNode) => row(op('('), item, op(')'))
const x = id('x')
const at = (value: FormulaNode) => row(x, op('='), value)

// A fraction bar, radical or superscript already groups the whole operand.
function inside(node: math.MathNode) {
  while (math.isParenthesisNode(node)) node = node.content
  return notation(node)
}

function symbol(name: string): FormulaNode {
  switch (name.toLowerCase()) {
    case 'pi': return id('π')
    case 'ans': return id('Ans')
    case 'm': return id('M')
    default: return id(name)
  }
}

function call(name: string, args: math.MathNode[]): FormulaNode {
  const fn = name.toLowerCase()
  const [a, b, c] = args
  switch (fn) {
    case 'sqrt': return ['msqrt', inside(a)]
    case 'cbrt': return ['mroot', inside(a), num('3')]
    case 'nthroot': return ['mroot', inside(a), inside(b)]
    case 'exp': return ['msup', id('e'), inside(a)]
    case 'abs': return row(op('|'), inside(a), op('|'))
    case 'log': case 'log10': {
      const base = b ? inside(b) : num('10')
      return row(['msub', id('log'), base], group(inside(a)))
    }
    case 'integral':
      return row(['msubsup', op('∫'), inside(b), inside(c)], notation(a), id('d'), x)
    case 'diff':
      return row(['mfrac', id('d'), row(id('d'), x)], group(inside(a)), ['msub', op('|'), at(inside(b))])
    case 'sum': case 'prod':
      return row(['munderover', op(fn === 'sum' ? '∑' : '∏'), at(inside(b)), inside(c)], group(inside(a)))
    case 'pi': case 'ans': case 'i': case 'm': case 'e': case 'x':
    case 'a': case 'b': case 'c': case 'd': case 'f': case 'y': case 'z':
      return row(symbol(name), op('×'), group(inside(a)))
    default: {
      const parts: FormulaNode[] = []
      for (const arg of args) {
        if (parts.length) parts.push(op(';'))
        parts.push(inside(arg))
      }
      return row(id(name), group(row(...parts)))
    }
  }
}

/** Convert an engine-validated expression without compiling or evaluating it. */
export function notation(node: math.MathNode): FormulaNode {
  if (math.isConstantNode(node)) return num(String(node.value))
  if (math.isSymbolNode(node)) return symbol(node.name)
  if (math.isParenthesisNode(node)) return group(inside(node))
  if (math.isFunctionNode(node) && math.isSymbolNode(node.fn)) return call(node.fn.name, node.args)
  if (math.isOperatorNode(node)) {
    const [a, b] = node.args
    switch (String(node.fn)) {
      case 'divide': return ['mfrac', inside(a), inside(b)]
      case 'pow': return ['msup', notation(a), inside(b)]
      case 'unaryMinus': return row(op('−'), notation(a))
      case 'unaryPlus': return row(op('+'), notation(a))
      case 'factorial': return row(notation(a), op('!'))
      case 'ctranspose': return row(notation(a), op('%'))
      case 'add': return row(notation(a), op('+'), notation(b))
      case 'subtract': return row(notation(a), op('−'), notation(b))
      case 'multiply':
        if (node.implicit && (math.isSymbolNode(b) || math.isParenthesisNode(b))) return row(notation(a), notation(b))
        return row(notation(a), op('×'), notation(b))
    }
  }
  throw Error('Bu ifade matematiksel gösterime dönüştürülemedi.')
}
