import { photoMaxBytes, photosPerCheck, photoTypes } from './loan-lifecycle'

export type CheckPhoto = {
  contentType: typeof photoTypes[number]
  bytes: Buffer
}

const pngHeader = Buffer.from('89504e470d0a1a0a', 'hex')
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex')

export function validCheckPhoto({ contentType, bytes }: CheckPhoto) {
  if (bytes.length < 12 || bytes.length > photoMaxBytes) return false
  switch (contentType) {
    case 'image/png':
      return bytes.length >= 45 && bytes.subarray(0, 8).equals(pngHeader)
        && bytes.readUInt32BE(8) === 13 && bytes.toString('ascii', 12, 16) === 'IHDR'
        && bytes.subarray(-12).equals(pngEnd)
    case 'image/jpeg':
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9
    case 'image/webp':
      return bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF'
        && bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString('ascii', 8, 12) === 'WEBP'
        && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))
    default:
      return false
  }
}

export async function readCheckForm(request: Request) {
  const contentType = request.headers.get('content-type')
  const limit = photosPerCheck * photoMaxBytes + 32 * 1024
  if (!contentType?.startsWith('multipart/form-data;') || !request.body
    || Number(request.headers.get('content-length')) > limit) return null

  // Cap the stream even when the request has no Content-Length header.
  let bytes = 0
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength
      if (bytes > limit) controller.error(new Error('Formulaire trop volumineux.'))
      else controller.enqueue(chunk)
    },
  }))
  let form: FormData
  try {
    form = await new Response(stream, { headers: { 'Content-Type': contentType } }).formData()
  } catch {
    return null
  }

  const fields: Record<string, string> = Object.create(null)
  const photos: CheckPhoto[] = []
  for (const [key, value] of form) {
    if (key === 'photos') {
      if (typeof value === 'string') return null
      if (!value.name && value.size === 0) continue
      const type = photoTypes.find((allowed) => allowed === value.type)
      if (!type || value.size > photoMaxBytes || photos.length === photosPerCheck) return null
      const photo = { contentType: type, bytes: Buffer.from(await value.arrayBuffer()) }
      if (!validCheckPhoto(photo)) return null
      photos.push(photo)
    } else {
      if (typeof value !== 'string' || Object.hasOwn(fields, key)) return null
      fields[key] = value
    }
  }
  return { fields, photos }
}
