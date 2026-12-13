import { getCookie, getRequestIP, setCookie } from '@tanstack/react-start/server'
import { z } from 'zod'
import { getDatabase as db } from '../db/client.server'
import {
  allowAuthAttempt,
  clearExpiredAuthAttempts,
  getSessionProfile,
  getSessionUserId,
  loginAccount,
  registerAccount,
  revokeSession,
  sessionLifetimeSeconds,
} from './auth.server'
import { signToken, verifyToken } from './auth-crypto.server'

const credentials = z.object({
  email: z.string().trim().max(254).email().toLowerCase(),
  password: z.string().min(15).max(128),
})
const name = z.string().trim().min(1).max(100)
const registration = credentials.extend({
  firstName: name,
  lastName: name,
  institution: z.string().trim().min(1).max(200),
})

function authConfig() {
  const url = new URL(process.env.APP_URL ?? '')
  const secret = process.env.SESSION_SECRET
  const secure = url.protocol === 'https:'
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (!secure && (!local || process.env.NODE_ENV === 'production')) {
    throw new Error('APP_URL doit utiliser HTTPS, sauf en développement sur la boucle locale.')
  }
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('SESSION_SECRET doit contenir au moins 32 octets.')
  }

  return {
    origin: url.origin,
    secret,
    cookie: secure ? '__Host-relab_session' : 'relab_session',
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' } as const,
  }
}

export function redirectTo(location: string) {
  return new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } })
}

export function rejectCrossOrigin(request: Request, origin = authConfig().origin) {
  return request.headers.get('origin') === origin
    ? null
    : new Response('Origine refusée.', { status: 403, headers: { 'Cache-Control': 'no-store' } })
}

export async function readForm(request: Request, maxBytes = 8192) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/x-www-form-urlencoded') return null
  if (Number(request.headers.get('content-length')) > maxBytes || !request.body) return null

  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        await reader.cancel()
        return null
      }
      text += decoder.decode(value, { stream: true })
    }
    return Object.fromEntries(new URLSearchParams(text + decoder.decode()))
  } finally {
    reader.releaseLock()
  }
}

export async function handleRegistration(request: Request) {
  const config = authConfig()
  const denied = rejectCrossOrigin(request, config.origin)
  if (denied) return denied
  const input = registration.safeParse(await readForm(request))
  if (!input.success) return redirectTo('/inscription?erreur=champs')

  const attempt = await allowAuthAttempt(db(), `register:ip:${getRequestIP() ?? 'unknown'}`, config.secret, 15)
  if (!attempt) return redirectTo('/inscription?erreur=limite')
  await clearExpiredAuthAttempts(db())
  await registerAccount(db(), input.data)
  return redirectTo('/connexion?inscription=true')
}

export async function handleLogin(request: Request) {
  const config = authConfig()
  const denied = rejectCrossOrigin(request, config.origin)
  if (denied) return denied
  const input = credentials.safeParse(await readForm(request))
  if (!input.success) return redirectTo('/connexion?erreur=identifiants')

  const addressKey = `login:ip:${getRequestIP() ?? 'unknown'}`
  if (!await allowAuthAttempt(db(), addressKey, config.secret, 50)) {
    return redirectTo('/connexion?erreur=identifiants')
  }
  const accountKey = `login:account:${input.data.email}`
  if (!await allowAuthAttempt(db(), accountKey, config.secret, 10)) {
    return redirectTo('/connexion?erreur=identifiants')
  }

  await clearExpiredAuthAttempts(db())
  const previousToken = verifyToken(getCookie(config.cookie), config.secret)
  const token = await loginAccount(db(), input.data.email, input.data.password, previousToken)
  if (!token) return redirectTo('/connexion?erreur=identifiants')

  setCookie(config.cookie, signToken(token, config.secret), { ...config.options, maxAge: sessionLifetimeSeconds })
  return redirectTo('/espace')
}

export async function handleLogout(request: Request) {
  const config = authConfig()
  const denied = rejectCrossOrigin(request, config.origin)
  if (denied) return denied
  const token = verifyToken(getCookie(config.cookie), config.secret)
  if (token) await revokeSession(db(), token)

  setCookie(config.cookie, '', { ...config.options, maxAge: 0 })
  return redirectTo('/connexion')
}

export async function readOwnProfile() {
  const config = authConfig()
  const token = verifyToken(getCookie(config.cookie), config.secret)
  return token ? getSessionProfile(db(), token) : null
}

export async function readSessionUserId() {
  const config = authConfig()
  const token = verifyToken(getCookie(config.cookie), config.secret)
  return token ? getSessionUserId(db(), token) : null
}
