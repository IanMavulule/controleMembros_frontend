import api, { cleanParams } from './api'

function fileNameFrom(disposition, fallback) {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition ?? '')
  return match ? decodeURIComponent(match[1]) : fallback
}

/**
 * Descarrega um ficheiro da API (com o token da sessão) e oferece-o ao browser.
 * Em erro, lê a mensagem JSON que vem dentro do blob.
 */
export async function downloadFile(url, params = {}, fallbackName = 'exportacao.xlsx') {
  try {
    const response = await api.get(url, { params: cleanParams(params), responseType: 'blob' })
    const name = fileNameFrom(response.headers['content-disposition'], fallbackName)
    const href = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = href
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
    return name
  } catch (error) {
    const blob = error?.response?.data
    if (blob instanceof Blob) {
      try {
        error.response.data = JSON.parse(await blob.text())
      } catch {
        /* resposta não-JSON: fica a mensagem genérica */
      }
    }
    throw error
  }
}
