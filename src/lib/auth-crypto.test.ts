import { describe, expect, it } from 'vitest'
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth-crypto.server'

describe('secrets d’authentification', () => {
  it('utilise un sel unique et vérifie le mot de passe sans le normaliser', async () => {
    const password = ' une phrase de passe '
    const first = await hashPassword(password)
    const second = await hashPassword(password)

    expect(first).not.toBe(second)
    expect(first).not.toContain(password)
    await expect(verifyPassword(password, first)).resolves.toBe(true)
    await expect(verifyPassword(password.trim(), first)).resolves.toBe(false)
    await expect(verifyPassword(password, 'hachage corrompu')).resolves.toBe(false)
  })

  it('rejette un jeton de session altéré ou signé avec un autre secret', () => {
    const token = 'a'.repeat(43)
    const secret = 's'.repeat(32)
    const signed = signToken(token, secret)

    expect(verifyToken(signed, secret)).toBe(token)
    expect(verifyToken(`b${signed.slice(1)}`, secret)).toBeNull()
    expect(verifyToken(signed, 'x'.repeat(32))).toBeNull()
  })
})
