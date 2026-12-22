import { calculate } from './engine'
import { runLab } from './labMath'

self.onmessage = ({ data }) => {
  try {
    const value = data.kind === 'lab' ? runLab(data.data) : calculate(data.expression, data.options)
    self.postMessage({ id: data.id, value })
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : 'İşlem tamamlanamadı.' })
  }
}
