import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const options = { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const keyLength = 64
const tokenPattern = /^[A-Za-z0-9_-]{43}$/
export const dummyPasswordHash = `scrypt:v1:${'0'.repeat(32)}:${'0'.repeat(128)}`

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await deriveKey(password, salt)
  return `scrypt:v1:${salt.toString('hex')}:${key.toString('hex')}`
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const match = /^scrypt:v1:([0-9a-f]{32}):([0-9a-f]{128})$/.exec(hash)
  if (!match) return false

  const key = await deriveKey(password, Buffer.from(match[1], 'hex'))
  return timingSafeEqual(key, Buffer.from(match[2], 'hex'))
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function signToken(token: string, secret: string): string {
  const signature = createHmac('sha256', secret).update(`session:${token}`).digest('base64url')
  return `${token}.${signature}`
}

export function verifyToken(value: string | undefined, secret: string): string | null {
  if (!value) return null
  const parts = value.split('.')
  if (parts.length !== 2 || !parts.every((part) => tokenPattern.test(part))) return null

  const [token] = parts
  return timingSafeEqual(Buffer.from(value), Buffer.from(signToken(token, secret))) ? token : null
}
