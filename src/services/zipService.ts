import JSZip from 'jszip'
import type { RenderResult } from './ffmpegService'

export async function downloadAllAsZip(results: RenderResult[]): Promise<void> {
  const zip = new JSZip()
  for (const result of results) {
    const arrayBuffer = await result.blob.arrayBuffer()
    zip.file(result.filename, arrayBuffer)
  }
  const content = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  const url = URL.createObjectURL(content)
  const a = document.createElement('a')
  a.href = url
  a.download = `klipso_clips_${Date.now()}.zip`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
