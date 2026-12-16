/** Reduz a foto para no máximo `maximo` px no lado maior e gera JPEG */
export async function reduzirImagem(arquivo: Blob, maximo = 1600, qualidade = 0.82): Promise<Blob> {
  const img = await carregar(arquivo)
  const escala = Math.min(1, maximo / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * escala))
  const h = Math.max(1, Math.round(img.height * escala))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img.fonte, 0, 0, w, h)
  img.liberar()
  return await new Promise<Blob>((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível processar a foto'))), 'image/jpeg', qualidade),
  )
}

async function carregar(arquivo: Blob): Promise<{ fonte: CanvasImageSource; width: number; height: number; liberar: () => void }> {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
      return { fonte: bmp, width: bmp.width, height: bmp.height, liberar: () => bmp.close() }
    } catch {
      /* cai para <img> (ex.: HEIC em navegadores antigos) */
    }
  }
  const url = URL.createObjectURL(arquivo)
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  await img.decode()
  return { fonte: img, width: img.naturalWidth, height: img.naturalHeight, liberar: () => URL.revokeObjectURL(url) }
}

export function blobParaDataUrl(b: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = () => erro(r.error)
    r.readAsDataURL(b)
  })
}
