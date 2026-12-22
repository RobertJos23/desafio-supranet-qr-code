export type ToastType = 'success' | 'info' | 'error'

export interface Toast {
  id: number
  type: ToastType
  message: string
}

const MAX_VISIBLE_TOASTS = 3
let lastToastId = 0

/** Avisos rápidos (toasts) compartilhados pela aplicação inteira. */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  /** Mostra um aviso que some sozinho depois de alguns segundos. */
  function show(message: string, type: ToastType = 'info', duration = 3500) {
    const id = ++lastToastId
    toasts.value = [...toasts.value, { id, type, message }].slice(-MAX_VISIBLE_TOASTS)

    if (import.meta.client) {
      window.setTimeout(() => dismiss(id), duration)
    }
  }

  /** Fecha um aviso antes do tempo. */
  function dismiss(id: number) {
    toasts.value = toasts.value.filter(toast => toast.id !== id)
  }

  return { toasts, show, dismiss }
}
