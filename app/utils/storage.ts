/** Lê um valor do localStorage. Devolve null no servidor ou quando o navegador bloqueia o acesso. */
export function readStorage(key: string): string | null {
  if (!import.meta.client) return null

  try {
    return window.localStorage.getItem(key)
  }
  catch {
    return null
  }
}

/** Apaga um valor do localStorage. Se o navegador bloquear o acesso, não há o que apagar. */
export function removeStorage(key: string): void {
  if (!import.meta.client) return

  try {
    window.localStorage.removeItem(key)
  }
  catch {
    // Acesso bloqueado: nada foi salvo, então não há o que remover
  }
}

/** Grava um valor no localStorage. Devolve false se não der para salvar (cota cheia, acesso bloqueado...). */
export function writeStorage(key: string, value: string): boolean {
  if (!import.meta.client) return false

  try {
    window.localStorage.setItem(key, value)
    return true
  }
  catch {
    return false
  }
}
