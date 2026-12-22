import type { QrCodeOptions } from '#shared/types/qrcode'

export type QrCodeGeneratorStatus = 'idle' | 'loading' | 'success' | 'error'

/** QR Code gerado, pronto para exibir e baixar. */
export interface GeneratedQrCode {
  options: QrCodeOptions
  /** URL local (blob:) da imagem recebida do servidor. */
  imageUrl: string
  fileName: string
}

const GENERIC_ERROR = 'Não foi possível gerar o QR Code. Tente novamente.'

/**
 * Gera QR Codes pelo endpoint /api/qrcode e controla os estados de carregamento, sucesso e erro.
 * A imagem fica em memória como Blob, então a mesma URL serve para exibir e para baixar,
 * sem uma segunda requisição.
 */
export function useQrCodeGenerator() {
  const status = ref<QrCodeGeneratorStatus>('idle')
  const result = shallowRef<GeneratedQrCode | null>(null)
  const errorMessage = ref('')
  const isLoading = computed(() => status.value === 'loading')
  let activeRequest: AbortController | null = null

  /** Busca a imagem para as opções informadas. Devolve true se deu certo. */
  async function generate(options: QrCodeOptions): Promise<boolean> {
    activeRequest?.abort()
    const request = new AbortController()
    activeRequest = request
    status.value = 'loading'
    errorMessage.value = ''

    try {
      const image = await requestQrCodeImage(options, request.signal)
      setResult({
        options: { ...options },
        imageUrl: URL.createObjectURL(image),
        fileName: buildQrCodeFileName(options)
      })
      status.value = 'success'
      return true
    }
    catch (error) {
      // Foi cancelada por uma geração mais nova, que agora é dona do estado
      if (request.signal.aborted) return false

      setResult(null)
      errorMessage.value = error instanceof Error ? error.message : GENERIC_ERROR
      status.value = 'error'
      return false
    }
    finally {
      if (activeRequest === request) activeRequest = null
    }
  }

  /** Troca o QR Code exibido e libera a memória ocupada pela imagem anterior. */
  function setResult(next: GeneratedQrCode | null) {
    if (result.value) URL.revokeObjectURL(result.value.imageUrl)
    result.value = next
  }

  onScopeDispose(() => {
    activeRequest?.abort()
    setResult(null)
  })

  return { status, result, errorMessage, isLoading, generate }
}

/**
 * Chama o endpoint e devolve a imagem. Usa o fetch nativo em vez do $fetch porque a resposta
 * de sucesso é binária e a de erro é JSON, e aqui dá para tratar cada uma do jeito certo.
 */
async function requestQrCodeImage(options: QrCodeOptions, signal: AbortSignal): Promise<Blob> {
  let response: Response
  try {
    response = await fetch(buildQrCodeApiPath(options), { signal })
  }
  catch (error) {
    throw toConnectionError(error, signal)
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  // O download da imagem também pode falhar no meio, depois que o status já chegou
  let image: Blob
  try {
    image = await response.blob()
  }
  catch (error) {
    throw toConnectionError(error, signal)
  }

  if (!image.type.startsWith('image/')) {
    throw new Error(GENERIC_ERROR)
  }
  return image
}

/**
 * Troca o erro do navegador (em inglês, como "Failed to fetch") por uma mensagem em português.
 * Se a requisição foi cancelada por uma geração mais nova, devolve o erro original, que é ignorado.
 */
function toConnectionError(error: unknown, signal: AbortSignal): unknown {
  if (signal.aborted) return error
  return new Error('Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.', { cause: error })
}

/** Lê a mensagem amigável que o servidor manda no JSON de erro, com um texto padrão por status. */
async function readErrorMessage(response: Response): Promise<string> {
  // No status 500 o Nitro esconde os detalhes ("Server Error"), então nem vale ler o corpo
  if (response.status !== 500) {
    try {
      const body: unknown = await response.json()
      if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string' && body.message) {
        return body.message
      }
    }
    catch {
      // Corpo vazio ou que não é JSON: usa a mensagem padrão abaixo
    }
  }

  if (response.status === 400) return 'Alguma configuração do QR Code é inválida. Revise o formulário.'
  if (response.status >= 500) return 'O serviço de QR Codes está indisponível no momento. Tente novamente em instantes.'
  return GENERIC_ERROR
}
