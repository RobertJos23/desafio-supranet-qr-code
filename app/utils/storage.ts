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
