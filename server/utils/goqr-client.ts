import type { QrCodeOptions } from '#shared/types/qrcode'
import { buildGoQrUrl, isGoQrErrorImage } from '#shared/utils/goqr'

/** Imagem devolvida pela API do goQR.me. */
export interface QrCodeImage {
  body: Uint8Array
  contentType: string
}

/**
 * Busca a imagem do QR Code na API do goQR.me.
 * Falhas de rede, timeout e respostas fora do esperado viram erros HTTP com mensagens amigáveis.
 */
export async function fetchQrCodeImage(options: QrCodeOptions): Promise<QrCodeImage> {
  const { goqr } = useRuntimeConfig()
  const url = buildGoQrUrl(goqr.apiUrl, options)

  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(Number(goqr.timeout)) })
  }
  catch (error) {
    throw toConnectionError(error)
  }

  if (!response.ok) {
    console.error(`[goqr] a API respondeu com status ${response.status}`)
    const isServerError = response.status >= 500
    throw createError({
      statusCode: isServerError ? 502 : 400,
      statusMessage: isServerError ? 'Bad Gateway' : 'Bad Request',
      message: isServerError
        ? 'O serviço do goQR.me está instável no momento. Tente novamente em instantes.'
        : 'A API do goQR.me recusou os parâmetros enviados. Revise o conteúdo e as configurações.'
    })
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.startsWith('image/')) {
    console.error(`[goqr] resposta inesperada da API (content-type: ${contentType || 'vazio'})`)
    throw createError({
      statusCode: 502,
      statusMessage: 'Bad Gateway',
      message: 'A API do goQR.me devolveu uma resposta inesperada. Tente novamente.'
    })
  }

  // A conexão pode cair ou o tempo limite estourar no meio do download da imagem, não só no início
  let body: Uint8Array
  try {
    body = new Uint8Array(await response.arrayBuffer())
  }
  catch (error) {
    throw toConnectionError(error)
  }

  // A validação já barra o conteúdo grande demais; isto cobre o que ela não conseguir prever
  if (isGoQrErrorImage(options, contentType, body)) {
    console.error('[goqr] a API devolveu a imagem de erro no lugar do QR Code')
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'A API do goQR.me não conseguiu gerar este QR Code. Diminua o conteúdo ou escolha uma correção de erro menor.'
    })
  }

  return { body, contentType }
}

/** Indica se o fetch foi interrompido pelo tempo limite (AbortSignal.timeout). */
function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
}

/** Converte uma falha de conexão com a API em erro 504 (tempo esgotado) ou 502 (rede). */
function toConnectionError(error: unknown) {
  const timedOut = isTimeoutError(error)
  console.error(`[goqr] falha ao chamar a API: ${error instanceof Error ? error.message : String(error)}`)

  return createError({
    statusCode: timedOut ? 504 : 502,
    statusMessage: timedOut ? 'Gateway Timeout' : 'Bad Gateway',
    message: timedOut
      ? 'A API do goQR.me demorou demais para responder. Tente novamente.'
      : 'Não foi possível conectar à API do goQR.me. Tente novamente em instantes.',
    cause: error
  })
}
