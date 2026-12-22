import { validateQrCodeOptions } from '#shared/utils/qrcode'

/**
 * GET /api/qrcode
 * Proxy da API do goQR.me: valida os parâmetros, busca a imagem e devolve com cache longo,
 * já que as mesmas opções sempre geram a mesma imagem.
 */
export default defineEventHandler(async (event) => {
  const result = validateQrCodeOptions(getQuery(event))
  if (!result.valid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: result.errors.map(error => error.message).join(' '),
      data: { errors: result.errors }
    })
  }

  const image = await fetchQrCodeImage(result.options)

  setResponseHeaders(event, {
    'Content-Type': image.contentType,
    'Cache-Control': 'public, max-age=86400, immutable',
    // O SVG vem de um serviço externo: se a URL for aberta direto no navegador, nada nele executa
    'Content-Security-Policy': 'default-src \'none\'; style-src \'unsafe-inline\'; sandbox',
    'X-Content-Type-Options': 'nosniff'
  })

  return image.body
})
