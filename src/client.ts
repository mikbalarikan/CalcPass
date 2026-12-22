import MathWorker from './worker?worker&inline'
import type { Options, Result } from './types'
import type { LabRequest, runLab } from './labMath'

type Request = { kind: 'lab'; data: LabRequest } | { kind: 'calc'; expression: string; options: Options }
let id = 0
let worker: Worker | undefined
type Pending = { resolve: (value: never) => void; reject: (error: Error) => void; timeout: number }
const pending = new Map<number, Pending>()
function reset(message: string) {
  worker?.terminate()
  worker = undefined
  for (const item of pending.values()) {
    clearTimeout(item.timeout)
    item.reject(new Error(message))
  }
  pending.clear()
}

function request<T>(data: Request): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!worker) {
      worker = new MathWorker()
      worker.onmessage = ({ data }) => {
        const item = pending.get(data.id)
        if (!item) return
        pending.delete(data.id)
        clearTimeout(item.timeout)
        if (data.error) item.reject(new Error(data.error))
        else item.resolve(data.value as never)
      }
      worker.onerror = () => reset('Hesap motoru başlatılamadı. Güncel bir tarayıcı deneyin.')
    }
    const timeout = window.setTimeout(() => reset('Süre aşıldı. Daha kısa bir ifade deneyin.'), 5000)
    pending.set(++id, { resolve, reject, timeout })
    worker.postMessage({ ...data, id })
  })
}
export const askCalc = (expression: string, options: Options) => request<Result>({ kind: 'calc', expression, options })
export const askLab = (data: LabRequest) => request<ReturnType<typeof runLab>>({ kind: 'lab', data })
