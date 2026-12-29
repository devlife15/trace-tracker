import type { TraceAPI } from '@shared/ipc'

declare global {
  interface Window {
    api: TraceAPI
  }
}

export {}
