/**
 * Copia um texto para a área de transferência. Devolve false se o navegador não deixar.
 * A API moderna (navigator.clipboard) só existe em https ou localhost; quando o app é aberto
 * por um IP da rede (ex.: testando no celular), cai no jeito antigo, com um textarea temporário.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    }
    catch {
      // Permissão negada: tenta o jeito antigo abaixo
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()
  try {
    return document.execCommand('copy')
  }
  catch {
    return false
  }
  finally {
    textarea.remove()
  }
}
